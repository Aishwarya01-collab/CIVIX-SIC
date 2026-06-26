const express = require('express');
const router = express.Router();
const {
  getUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead
} = require('../controllers/notificationController');
const { protect } = require('../middleware/authMiddleware');

router.route('/').get(protect, getUserNotifications);
router.route('/read-all').put(protect, markAllNotificationsAsRead);
router.route('/:id/read').put(protect, markNotificationAsRead);

module.exports = router;
