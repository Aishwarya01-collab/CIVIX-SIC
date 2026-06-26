const Complaint = require('../models/Complaint');
const Notification = require('../models/Notification');
const Transfer = require('../models/Transfer');
const User = require('../models/User');
const crypto = require('crypto');
const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');

// Utility for mocking blockchain hash
const generateHash = (data) => {
  return crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex');
};

// @desc    Submit new complaint
// @route   POST /api/complaints
// @access  Private (Citizen)
// @desc    Submit new complaint & handle merging
// @route   POST /api/complaints
// @access  Private (Citizen)
const submitComplaint = async (req, res) => {
  try {
    // ---- Daily Limit Check ----
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const todayCount = await Complaint.countDocuments({
      user: req.user._id,
      createdAt: { $gte: startOfDay, $lte: endOfDay }
    });

    if (todayCount >= 5) {
      return res.status(400).json({ message: "Daily complaint limit reached. You can submit more complaints tomorrow." });
    }
    // ---------------------------

    const { title, description, voiceTranscript, translatedText, locationAddress, department: reqDept, ai_detected_department: reqAiDept, ai_confidence_score: reqAiScore, state, district } = req.body;
    const lat = parseFloat(req.body.lat);
    const lng = parseFloat(req.body.lng);

    if (isNaN(lat) || isNaN(lng)) {
      return res.status(400).json({ message: "Location coordinates (lat, lng) are required." });
    }

    let department = reqDept || "Others";
    let ai_detected_department = reqAiDept || null;
    let ai_confidence_score = reqAiScore ? parseFloat(reqAiScore) : 0;
    let imageUrl = '';

    // 1. Process Image Upload
    if (req.file) {
      // Store local path string
      imageUrl = `http://localhost:5000/uploads/${req.file.filename}`;
      
      // Dispatch to Python AI Service only if not already provided by frontend
      if (!ai_detected_department) {
        try {
          const formData = new FormData();
          formData.append('image', fs.createReadStream(req.file.path));

          const aiRes = await axios.post('http://localhost:8000/api/ai/classify-image', formData, {
            headers: { ...formData.getHeaders() }
          });

          if (aiRes.data && aiRes.data.department) {
            ai_detected_department = aiRes.data.department;
            ai_confidence_score = aiRes.data.confidence;
            department = aiRes.data.department;
          }
        } catch (err) {
          console.error("Image AI Classification failed:", err.message);
        }
      }
    }

    // 2. Process Text Description ONLY If no AI data yet
    if (!ai_detected_department && description) {
      try {
         const textRes = await axios.post('http://localhost:8000/api/ai/predict-department', { text: description });
         if (textRes.data && textRes.data.department) {
            ai_detected_department = textRes.data.department;
            ai_confidence_score = textRes.data.confidence;
            department = textRes.data.department;
         }
      } catch (err) {
         console.error("Text AI Prediction failed:", err.message);
      }
    }

    // Check for nearby complaints (e.g. within 100 meters)
    // 100 meters in radians = 100 / 6378137 (approx earth radius in meters)
    const maxDistanceInRadians = 100 / 6378137;
    
    // Simple text matching for similarity check (in a real app, use vector embeddings or full-text search)
    const queryTokens = title.toLowerCase().split(' ').filter(t => t.length > 3);
    const regexPattern = queryTokens.join('|');

    const nearbySimilarComplaints = await Complaint.find({
       location: {
         $geoWithin: {
           $centerSphere: [[lng, lat], maxDistanceInRadians]
         }
       },
       department: department,
       status: { $nin: ['Resolved', 'Closed'] },
       title: { $regex: regexPattern, $options: 'i' },
       mergedInto: { $exists: false } // Only merge into parent complaints
    }).sort({ priorityScore: -1 });

    if (nearbySimilarComplaints.length > 0) {
      // Merge into the highest priority / oldest complaint found
      const parentComplaint = nearbySimilarComplaints[0];
      
      const complaint = await Complaint.create({
        user: req.user._id,
        title,
        description,
        voiceTranscript,
        translatedText,
        department,
        ai_detected_department,
        ai_confidence_score,
        locationAddress,
        state,
        district,
        location: { type: 'Point', coordinates: [lng, lat] },
        imageUrl,
        status: parentComplaint.status,
        mergedInto: parentComplaint._id,
        statusHistory: [{ status: 'Pending', timestamp: Date.now(), updatedBy: req.user._id }]
      });

      // Add to supporters of parent
      if (!parentComplaint.supporters.includes(req.user._id) && parentComplaint.user.toString() !== req.user._id.toString()) {
         parentComplaint.supporters.push(req.user._id);
         parentComplaint.priorityScore += 1;
         
         // Escalate priority for high number of identical complaints
         if (parentComplaint.supporters.length >= 1) { // 1 means at least 2 people reported (original + 1 supporter)
           parentComplaint.priority = 'High';
         }
         
         await parentComplaint.save();
      }

      return res.status(201).json({ ...complaint.toObject(), wasMerged: true, parentTitle: parentComplaint.title });
    }

    // No merge needed, create normal complaint
    const complaint = await Complaint.create({
      user: req.user._id,
      title,
      description,
      voiceTranscript,
      translatedText,
      department,
      ai_detected_department,
      ai_confidence_score,
      locationAddress,
      state,
      district,
      location: { type: 'Point', coordinates: [lng, lat] },
      imageUrl,
      statusHistory: [{ status: 'Pending', timestamp: Date.now(), updatedBy: req.user._id }]
    });

    // Mock Blockchain Logging
    complaint.blockchainHash = generateHash({
      id: complaint._id,
      status: complaint.status,
      timestamp: Date.now()
    });
    
    await complaint.save();

    // Spawn Verification Requests to nearby users (within 10km radius)
    // 10km in radians = 10000 / 6378137
    const maxRadiusRadians = 10000 / 6378137;
    let nearbyCitizens = await User.find({
       role: 'Citizen',
       _id: { $ne: req.user._id }, // Don't ask the reporter to verify their own
       lastKnownLocation: {
         $geoWithin: {
            $centerSphere: [[lng, lat], maxRadiusRadians]
         }
       }
    }).select('_id');

    // Fallback: If no one is within 10km (common in early app usage/testing), try finding any citizens in the same District or State.
    if (nearbyCitizens.length === 0 && state) {
       let fallbackQuery = {
          role: 'Citizen',
          _id: { $ne: req.user._id },
          state: state
       };
       if (district) fallbackQuery.district = district;
       
       nearbyCitizens = await User.find(fallbackQuery).limit(10).select('_id');
    }

    if (nearbyCitizens.length > 0) {
       const io = req.app.get('io');
       for (const citizen of nearbyCitizens) {
          const notification = await Notification.create({
            user: citizen._id,
            message: `A complaint has been reported near your location. Please verify if this issue exists.`,
            type: 'verification_request',
            complaint: complaint._id
          });
          if (io) {
            const populatedNotification = await Notification.findById(notification._id).populate('complaint');
            io.emit(`new_notification_${citizen._id.toString()}`, populatedNotification);
          }
       }
    }

    res.status(201).json({ ...complaint.toObject(), wasMerged: false });
  } catch (error) {
    console.error("Submission error:", error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all complaints (with filters)
// @route   GET /api/complaints
// @access  Public
const getComplaints = async (req, res) => {
  try {
    const pageSize = 10;
    const page = Number(req.query.pageNumber) || 1;
    
    let queryParams = {};

    if (req.query.keyword) {
      queryParams.title = { $regex: req.query.keyword, $options: 'i' };
    }
    if (req.query.department && req.query.department !== 'All') {
      queryParams.department = req.query.department;
    }
    if (req.query.state && req.query.state !== 'All') {
      queryParams.state = req.query.state;
    }
    if (req.query.district && req.query.district !== 'All') {
      queryParams.district = req.query.district;
    }
    if (req.query.status && req.query.status !== 'All') {
      queryParams.status = req.query.status;
    }
    
    // Overrides for Officer role
    if (req.user && req.user.role === 'Officer') {
      queryParams.department = req.user.department; // Strict enforcement
      if (req.user.state) queryParams.state = req.user.state;
      if (req.user.district) queryParams.district = req.user.district;
    }

    // Get only primary (unmerged) complaints for lists by default, unless specified
    if (req.query.includeMerged !== 'true') {
      queryParams.mergedInto = { $exists: false };
    }

    // Determine Sort options
    // The user requested defaults to date descending
    let sortOptions = { createdAt: -1 };
    if (req.query.sort === 'date_asc') {
      sortOptions = { createdAt: 1 };
    } else if (req.query.sort === 'priority') {
      sortOptions = { priorityScore: -1, createdAt: -1 };
    } else if (req.query.sort === 'status') {
      sortOptions = { status: 1, createdAt: -1 };
    }

    // Check if pagination is sent from client, else fetch larger amount since dashboard does not paginate
    const isDashboard = !req.query.pageNumber && !req.query.pageSize;
    const finalPageSize = isDashboard ? 100 : pageSize; // give dashboard up to 100 default limit so filter works well

    const complaints = await Complaint.find(queryParams)
                                      .populate('user', 'name')
                                      .limit(finalPageSize)
                                      .skip(pageSize * (page - 1))
                                      .sort(sortOptions);

    // For each complaint, if we are returning main ones, count how many duplicates it has
    const isPublicOrCitizen = !req.user || req.user.role !== 'Officer';
    const complaintsWithSupporters = complaints.map(c => {
      const obj = c.toObject();
      // Enforce privacy: Hide name if viewer is public or citizen (and not the author)
      if (isPublicOrCitizen && obj.user && (!req.user || obj.user._id.toString() !== req.user._id.toString())) {
         obj.user.name = "Anonymous Citizen";
      }
      return {
        ...obj,
        totalAffected: 1 + c.supporters.length
      };
    });

    res.json(complaintsWithSupporters);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get incoming transfer requests for officer's department
// @route   GET /api/complaints/transfers/incoming
// @access  Private/Officer
const getIncomingTransfers = async (req, res) => {
  try {
    const transfers = await Transfer.find({ toDepartment: req.user.department, status: 'Pending' })
      .populate({
        path: 'complaint',
        populate: [
           { path: 'user', select: 'name' },
           { path: 'assignedOfficer', select: 'name department' }
        ]
      })
      .populate('requestedBy', 'name department')
      .sort({ createdAt: -1 });

    res.json(transfers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get complaint by ID
// @route   GET /api/complaints/:id
// @access  Public
const getComplaintById = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id)
                                     .populate('user', 'name')
                                     .populate('assignedOfficer', 'name department')
                                     .populate({
                                         path: 'transfers',
                                         populate: { path: 'requestedBy handledBy', select: 'name department' }
                                     });

    if (complaint) {
      const isPublicOrCitizen = !req.user || req.user.role !== 'Officer';
      const obj = complaint.toObject();
      // Enforce privacy: Hide name if viewer is public or citizen (and not the author)
      if (isPublicOrCitizen && obj.user && (!req.user || obj.user._id.toString() !== req.user._id.toString())) {
         obj.user.name = "Anonymous Citizen";
      }
      res.json(obj);
    } else {
      res.status(404).json({ message: 'Complaint not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Upvote a complaint
// @route   PUT /api/complaints/:id/upvote
// @access  Private
const upvoteComplaint = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);

    if (complaint) {
      if (complaint.status === 'Resolved' || complaint.status === 'Closed') {
        return res.status(400).json({ message: 'Cannot upvote a resolved or closed complaint' });
      }

      if (complaint.upvotes.includes(req.user._id)) {
        return res.status(400).json({ message: 'Already upvoted' });
      }

      complaint.upvotes.push(req.user._id);
      complaint.priorityScore += 1;
      await complaint.save();

      res.json(complaint);
    } else {
      res.status(404).json({ message: 'Complaint not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update complaint status
// @route   PUT /api/complaints/:id/status
// @access  Private/Officer
const updateComplaintStatus = async (req, res) => {
  try {
    const { status, department, isProgressUpdate, resolution_comment } = req.body;
    const complaint = await Complaint.findById(req.params.id);

    if (complaint) {
      if (status && status !== complaint.status) {
        complaint.status = status;
        
        if (status === 'Awaiting Citizen Confirmation') {
           complaint.resolution_comment = resolution_comment;
           complaint.citizen_confirmation_status = 'Pending';
           
           // Notify Citizen
           const notification = await Notification.create({
              user: complaint.user,
              message: `Your complaint #${complaint._id.toString().slice(-6)} has been marked as resolved. ${resolution_comment ? `Officer Comment: "${resolution_comment}". ` : ''}Please review and confirm.`,
              type: 'complaint_status_update',
              complaint: complaint._id
           });
           const io = req.app.get('io');
           if (io) io.emit(`new_notification_${complaint.user.toString()}`, notification);
        }

        complaint.statusHistory.push({
          status,
          timestamp: Date.now(),
          updatedBy: req.user._id
        });
      } else if (isProgressUpdate) {
        // Just log a progress update without changing the main status string
        complaint.statusHistory.push({
          status: complaint.status,
          timestamp: Date.now(),
          updatedBy: req.user._id
        });
      }

      if (department) {
        complaint.department = department;
      }
      
      // Update blockchain hash on status change
      complaint.blockchainHash = generateHash({
        id: complaint._id,
        status: complaint.status,
        timestamp: Date.now(),
        previousHash: complaint.blockchainHash
      });

      if (!complaint.assignedOfficer) {
         complaint.assignedOfficer = req.user._id;
      }

      const updatedComplaint = await complaint.save();
      res.json(updatedComplaint);
    } else {
      res.status(404).json({ message: 'Complaint not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get messages for a complaint
// @route   GET /api/complaints/:id/messages
// @access  Private
const getComplaintMessages = async (req, res) => {
  try {
    const Message = require('../models/Message'); // Lazy load or require at top
    const messages = await Message.find({ complaint: req.params.id })
                                  .populate('sender', 'name role')
                                  .sort({ createdAt: 1 });
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update complaint details (like department) API
// @route   PUT /api/complaints/:id
// @access  Private/Officer
const updateComplaintDetails = async (req, res) => {
  try {
    const { department } = req.body;
    const complaint = await Complaint.findById(req.params.id);
    
    if (complaint) {
      if (department) complaint.department = department;
      const updatedComplaint = await complaint.save();
      res.json(updatedComplaint);
    } else {
      res.status(404).json({ message: 'Complaint not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Confirm or reject complaint resolution Let Citizen
// @route   POST /api/complaints/:id/confirm-resolution
// @access  Private/Citizen
const confirmResolution = async (req, res) => {
  try {
    const { confirmed } = req.body;
    const complaint = await Complaint.findById(req.params.id);

    if (complaint) {
      // Make sure the complaint belongs to the citizen
      if (complaint.user.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Not authorized to confirm this complaint' });
      }

      if (complaint.status !== 'Awaiting Citizen Confirmation') {
        return res.status(400).json({ message: 'Complaint is not awaiting confirmation' });
      }

      const newStatus = confirmed ? 'Closed' : 'In Progress';
      complaint.status = newStatus;
      complaint.citizen_confirmation_status = confirmed ? 'Accepted' : 'Rejected';
      
      complaint.statusHistory.push({
        status: newStatus,
        timestamp: Date.now(),
        updatedBy: req.user._id
      });

      // Update blockchain hash
      complaint.blockchainHash = generateHash({
        id: complaint._id,
        status: complaint.status,
        timestamp: Date.now(),
        previousHash: complaint.blockchainHash
      });

      const updatedComplaint = await complaint.save();

      // Trigger notification if rejected
      if (!confirmed && complaint.assignedOfficer) {
        const notification = await Notification.create({
          user: complaint.assignedOfficer,
          message: `The citizen has marked complaint #${complaint._id.toString().slice(-6)} as NOT RESOLVED. Please take further action.`,
          type: 'complaint_rejected_by_citizen',
          complaint: complaint._id
        });

        // Emit real-time socket event
        const io = req.app.get('io');
        if (io) {
            io.emit(`new_notification_${complaint.assignedOfficer.toString()}`, notification);
        }
      }

      res.json(updatedComplaint);
    } else {
      res.status(404).json({ message: 'Complaint not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Request department transfer
// @route   POST /api/complaints/:id/transfer
// @access  Private/Officer
const requestTransfer = async (req, res) => {
  try {
    const { toDepartment, transferReason } = req.body;
    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) return res.status(404).json({ message: 'Complaint not found' });

    // Ensure requesting user is officer and not requesting transfer to same department
    if (complaint.department === toDepartment) {
      return res.status(400).json({ message: 'Cannot transfer to the same department' });
    }

    const transfer = await Transfer.create({
      complaint: complaint._id,
      fromDepartment: complaint.department,
      toDepartment,
      requestedBy: req.user._id,
      transferReason
    });

    complaint.transfers.push(transfer._id);
    await complaint.save();

    // Notify officers in the target department
    const targetOfficers = await User.find({ role: 'Officer', department: toDepartment });
    const io = req.app.get('io');

    for (const officer of targetOfficers) {
      const notification = await Notification.create({
        user: officer._id,
        message: `Transfer Request: Complaint #${complaint._id.toString().slice(-6)} needs your department's attention.`,
        type: 'complaint_status_update',
        complaint: complaint._id
      });

      if (io) io.emit(`new_notification_${officer._id.toString()}`, notification);
    }

    res.status(201).json(transfer);
  } catch (error) {
    console.error('Request Transfer Error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Accept department transfer
// @route   POST /api/complaints/:id/transfer/:transferId/accept
// @access  Private/Officer
const acceptTransfer = async (req, res) => {
  try {
    const transfer = await Transfer.findById(req.params.transferId);
    const complaint = await Complaint.findById(req.params.id);

    if (!transfer || !complaint) return res.status(404).json({ message: 'Data not found' });
    if (transfer.status !== 'Pending') return res.status(400).json({ message: 'Transfer is not pending' });
    
    // Check if handling officer is in the target department
    if (req.user.department !== transfer.toDepartment) {
      return res.status(403).json({ message: 'Unauthorized. You are not in the target department.' });
    }

    transfer.status = 'Accepted';
    transfer.handledBy = req.user._id;
    await transfer.save();

    complaint.department = transfer.toDepartment;
    complaint.assignedOfficer = req.user._id;
    complaint.status = 'Accepted by New Department';
    complaint.statusHistory.push({
        status: 'Accepted by New Department',
        timestamp: Date.now(),
        updatedBy: req.user._id
    });
    
    complaint.blockchainHash = generateHash({
        id: complaint._id,
        status: complaint.status,
        department: complaint.department,
        timestamp: Date.now(),
        previousHash: complaint.blockchainHash
    });

    await complaint.save();

    // Notify requesting officer
    const notification = await Notification.create({
      user: transfer.requestedBy,
      message: `Your transfer request for Complaint #${complaint._id.toString().slice(-6)} was ACCEPTED.`,
      type: 'complaint_status_update',
      complaint: complaint._id
    });

    const io = req.app.get('io');
    if (io) io.emit(`new_notification_${transfer.requestedBy.toString()}`, notification);

    res.json(complaint);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Reject department transfer
// @route   POST /api/complaints/:id/transfer/:transferId/reject
// @access  Private/Officer
const rejectTransfer = async (req, res) => {
  try {
    const { rejectionReason } = req.body;
    const transfer = await Transfer.findById(req.params.transferId);
    const complaint = await Complaint.findById(req.params.id);

    if (!transfer || !complaint) return res.status(404).json({ message: 'Data not found' });
    if (transfer.status !== 'Pending') return res.status(400).json({ message: 'Transfer is not pending' });

    // Check if handling officer is in the target department
    if (req.user.department !== transfer.toDepartment) {
      return res.status(403).json({ message: 'Unauthorized. You are not in the target department.' });
    }

    transfer.status = 'Rejected';
    transfer.rejectionReason = rejectionReason;
    transfer.handledBy = req.user._id;
    await transfer.save();

    complaint.status = 'Transfer Rejected';
    complaint.statusHistory.push({
        status: 'Transfer Rejected',
        timestamp: Date.now(),
        updatedBy: req.user._id
    });

    complaint.blockchainHash = generateHash({
        id: complaint._id,
        status: complaint.status,
        timestamp: Date.now(),
        previousHash: complaint.blockchainHash
    });

    await complaint.save();

    // Notify requesting officer
    const notification = await Notification.create({
      user: transfer.requestedBy,
      message: `Your transfer request for #${complaint._id.toString().slice(-6)} was REJECTED: ${rejectionReason}`,
      type: 'complaint_status_update',
      complaint: complaint._id
    });

    const io = req.app.get('io');
    if (io) io.emit(`new_notification_${transfer.requestedBy.toString()}`, notification);

    res.json(complaint);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Mark complaint chat as read
// @route   PUT /api/complaints/:id/mark-chat-read
// @access  Private
const markChatRead = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ message: 'Complaint not found' });
    
    const Message = require('../models/Message');

    if (req.user && req.user.role === 'Officer') {
       complaint.unreadByOfficerCount = 0;
       await Message.updateMany(
         { complaint: complaint._id, sender_type: 'Citizen', readStatus: false },
         { $set: { readStatus: true } }
       );
    } else {
       complaint.unreadByCitizenCount = 0;
       await Message.updateMany(
         { complaint: complaint._id, sender_type: 'Officer', readStatus: false },
         { $set: { readStatus: true } }
       );
    }

    await complaint.save();
    
    res.json(complaint);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Verify a complaint (Vote by nearby citizen)
// @route   POST /api/complaints/:id/verify
// @access  Private (Citizen)
const verifyComplaint = async (req, res) => {
  try {
    const { response, reason } = req.body;
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ message: 'Complaint not found' });

    // Rules check
    if (complaint.user.toString() === req.user._id.toString()) {
      return res.status(403).json({ message: 'You cannot verify your own complaint' });
    }

    const Verification = require('../models/Verification');
    const existingVote = await Verification.findOne({ complaint: complaint._id, citizen: req.user._id });
    if (existingVote) {
      return res.status(400).json({ message: 'You have already voted on this complaint' });
    }

    if (response === 'Reject' && !reason) {
      return res.status(400).json({ message: 'Reason is required when rejecting a complaint' });
    }

    const verificationRecord = await Verification.create({
      complaint: complaint._id,
      citizen: req.user._id,
      response,
      reason
    });

    // Scoring logic
    if (response === 'Confirm') {
       complaint.confidence_score += 10;
    } else if (response === 'Reject') {
       complaint.confidence_score -= 10;
    }

    // Status mapping
    if (complaint.confidence_score >= 30) {
       complaint.verification_status = 'Community Verified';
    } else if (complaint.confidence_score <= -20) {
       complaint.verification_status = 'Suspicious Complaint';
    } else {
       complaint.verification_status = 'Pending Verification';
    }

    await complaint.save();

    res.status(201).json({ verification: verificationRecord, newScore: complaint.confidence_score, verificationStatus: complaint.verification_status });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get current user's complaint count for today
// @route   GET /api/complaints/today-count
// @access  Private (Citizen)
const getTodayCount = async (req, res) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const todayCount = await Complaint.countDocuments({
      user: req.user._id,
      createdAt: { $gte: startOfDay, $lte: endOfDay }
    });

    res.json({ count: todayCount });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
// @desc    Get Heatmap Data (Public Map Points)
// @route   GET /api/complaints/heatmap-data
// @access  Public
const getHeatmapData = async (req, res) => {
  try {
     const { state, district } = req.query;
     const filter = { mergedInto: { $exists: false } }; // Map only primary complaints
     if (state) filter.state = state;
     if (district) filter.district = district;

     const points = await Complaint.find(filter)
       .select('location department verification_status status state district priorityScore title description createdAt')
       .lean();
     
     // Simplify to lightweight array
     const heatmapData = points.filter(p => p.location && p.location.coordinates).map(p => ({
       id: p._id,
       lat: p.location.coordinates[1],
       lng: p.location.coordinates[0],
       department: p.department,
       status: p.verification_status,
       resolvedStatus: p.status, // new field to track if resolved
       title: p.title,
       description: p.description,
       state: p.state,
       district: p.district,
       weight: p.priorityScore || 1,
       createdAt: p.createdAt
     }));

     res.json(heatmapData);
  } catch (error) {
     res.status(500).json({ message: error.message });
  }
};

// @desc    Get total statistics for dashboard
// @route   GET /api/complaints/statistics
// @access  Public
const getStatistics = async (req, res) => {
  try {
     const { state, district } = req.query;
     const filter = { mergedInto: { $exists: false } }; // Count only primary complaints
     if (state) filter.state = state;
     if (district) filter.district = district;

     const totalComplaints = await Complaint.countDocuments(filter);
     const verifiedComplaints = await Complaint.countDocuments({ ...filter, verification_status: 'Community Verified' });
     const suspiciousComplaints = await Complaint.countDocuments({ ...filter, verification_status: 'Suspicious Complaint' });
     const pendingVerification = await Complaint.countDocuments({ ...filter, verification_status: 'Pending Verification' });
     const resolvedComplaints = await Complaint.countDocuments({ ...filter, status: { $in: ['Resolved', 'Closed'] } });
     const unresolvedComplaints = totalComplaints - resolvedComplaints;

     res.json({
        totalComplaints,
        verifiedComplaints,
        suspiciousComplaints,
        pendingVerification,
        resolvedComplaints,
        unresolvedComplaints
     });
  } catch (error) {
     res.status(500).json({ message: error.message });
  }
};

module.exports = {
  submitComplaint,
  getComplaints,
  getIncomingTransfers,
  getComplaintById,
  upvoteComplaint,
  updateComplaintStatus,
  getComplaintMessages,
  updateComplaintDetails,
  confirmResolution,
  requestTransfer,
  acceptTransfer,
  rejectTransfer,
  markChatRead,
  verifyComplaint,
  getHeatmapData,
  getStatistics,
  getTodayCount
};
