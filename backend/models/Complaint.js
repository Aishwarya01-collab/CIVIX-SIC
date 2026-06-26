const mongoose = require('mongoose');

const complaintSchema = mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'User',
    },
    assignedOfficer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    title: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    voiceTranscript: {
      type: String,
    },
    translatedText: {
      type: String,
    },
    department: {
      type: String,
      required: true,
    },
    state: {
      type: String,
    },
    district: {
      type: String,
    },
    locationAddress: {
      type: String,
    },
    location: {
      type: mongoose.Schema.Types.Mixed,
      index: '2dsphere'
    },
    imageUrl: {
      type: String,
    },
    ai_detected_department: {
      type: String
    },
    ai_confidence_score: {
      type: Number
    },
    status: {
      type: String,
      enum: ['Pending', 'In Progress', 'Awaiting Citizen Confirmation', 'Resolved', 'Closed', 'Accepted by New Department', 'Transfer Rejected'],
      default: 'Pending',
    },
    statusHistory: [{
      status: {
        type: String,
        enum: ['Pending', 'In Progress', 'Awaiting Citizen Confirmation', 'Resolved', 'Closed', 'Accepted by New Department', 'Transfer Rejected'],
      },
      timestamp: {
        type: Date,
        default: Date.now
      },
      updatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    }],
    priorityScore: {
      type: Number,
      default: 0,
    },
    priority: {
      type: String,
      enum: ['Normal', 'High'],
      default: 'Normal',
    },
    upvotes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      }
    ],
    supporters: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      }
    ],
    blockchainHash: {
      type: String, // Mock blockchain tracking
    },
    mergedInto: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint', // For merged complaints
    },
    transfers: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Transfer'
    }],
    slaNotified: {
      type: Boolean,
      default: false
    },
    unreadByOfficerCount: {
      type: Number,
      default: 0
    },
    unreadByCitizenCount: {
      type: Number,
      default: 0
    },
    confidence_score: {
      type: Number,
      default: 0
    },
    verification_status: {
      type: String,
      enum: ['Pending Verification', 'Community Verified', 'Suspicious Complaint'],
      default: 'Pending Verification'
    },
    resolution_comment: {
      type: String,
    },
    citizen_confirmation_status: {
      type: String,
      enum: ['Pending', 'Accepted', 'Rejected']
    }
  },
  {
    timestamps: true,
  }
);

const Complaint = mongoose.model('Complaint', complaintSchema);

module.exports = Complaint;
