const express = require('express');
const { 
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
} = require('../controllers/complaintController');
const { protect, officer, optionalAuth } = require('../middleware/authMiddleware');
const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, 'uploads/');
  },
  filename(req, file, cb) {
    cb(null, `${file.fieldname}-${Date.now()}${path.extname(file.originalname)}`);
  },
});
function checkFileType(file, cb) {
  const filetypes = /jpg|jpeg|png/;
  const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = filetypes.test(file.mimetype);

  if (extname && mimetype) {
    return cb(null, true);
  } else {
    cb('Images only!');
  }
}
const upload = multer({
  storage,
  fileFilter: function (req, file, cb) {
    checkFileType(file, cb);
  },
});

const router = express.Router();

router.route('/')
  .post(protect, upload.single('image'), submitComplaint)
  .get(optionalAuth, getComplaints);

router.route('/heatmap-data')
  .get(getHeatmapData);

router.route('/statistics')
  .get(getStatistics);

router.route('/today-count')
  .get(protect, getTodayCount);

router.route('/transfers/incoming')
  .get(protect, officer, getIncomingTransfers);

router.route('/:id')
  .get(getComplaintById)
  .put(protect, officer, updateComplaintDetails);

router.route('/:id/upvote')
  .put(protect, upvoteComplaint);

router.route('/:id/mark-chat-read')
  .put(protect, markChatRead);

router.route('/:id/confirm-resolution')
  .post(protect, confirmResolution);

router.route('/:id/status')
  .put(protect, officer, updateComplaintStatus);

router.route('/:id/verify')
  .post(protect, verifyComplaint);

router.route('/:id/messages')
  .get(protect, getComplaintMessages);

router.route('/:id/transfer')
  .post(protect, officer, requestTransfer);

router.route('/:id/transfer/:transferId/accept')
  .post(protect, officer, acceptTransfer);

router.route('/:id/transfer/:transferId/reject')
  .post(protect, officer, rejectTransfer);

module.exports = router;
