const cron = require('node-cron');
const Complaint = require('../models/Complaint');
const Notification = require('../models/Notification');

// Function to start the SLA Monitor cron job
const startSlaMonitor = (io) => {
  // Run every hour to check SLA breaches
  // For testing, one could use '* * * * *' (every minute)
  cron.schedule('0 * * * *', async () => {
    console.log('Running SLA Monitor cron job...');
    try {
      // Find unresolved complaints that haven't triggered SLA notifications yet
      // Active complaints: 'Pending', 'In Progress', 'Awaiting Citizen Confirmation'
      const activeComplaints = await Complaint.find({
        status: { $in: ['Pending', 'In Progress', 'Awaiting Citizen Confirmation'] },
        slaNotified: false
      });

      const now = new Date();

      for (const complaint of activeComplaints) {
        let breach = false;

        const timeSinceCreation = now - new Date(complaint.createdAt);
        const hoursSinceCreation = timeSinceCreation / (1000 * 60 * 60);

        let hoursSinceLastUpdate = 0;
        if (complaint.statusHistory && complaint.statusHistory.length > 0) {
          const lastUpdateObj = complaint.statusHistory[complaint.statusHistory.length - 1];
          const timeSinceLastUpdate = now - new Date(lastUpdateObj.timestamp);
          hoursSinceLastUpdate = timeSinceLastUpdate / (1000 * 60 * 60);
        }

        // SLA Rules Check (Matching frontend indicators)
        // 1. Unacknowledged (Pending) for > 24 hours
        if (complaint.status === 'Pending' && hoursSinceCreation > 24) {
             breach = true;
        }
        // 2. Unresolved for > 7 days (7 * 24 = 168 hours)
        else if (hoursSinceCreation > 168) {
             breach = true;
        }
        // 3. No Update for > 48 hours for an 'In Progress' complaint
        else if (complaint.status === 'In Progress' && hoursSinceLastUpdate > 48) {
             breach = true;
        }

        if (breach) {
          console.log(`SLA Breach detected for Complaint ${complaint._id}`);

          // Determine Officer ID
          const officerId = complaint.assignedOfficer;

          // 1. Notify Officer (if assigned)
          if (officerId) {
             const officerNotification = await Notification.create({
               user: officerId,
               message: `You have not updated complaint #${complaint._id.toString().slice(-6)} within the required time limit. Please respond immediately.`,
               type: 'officer_sla_violation',
               complaint: complaint._id
             });
             
             if (io) {
                io.emit(`new_notification_${officerId.toString()}`, officerNotification);
             }
          }

          // 2. Notify Citizen
          const citizenNotification = await Notification.create({
            user: complaint.user,
            message: `The officer assigned to your complaint #${complaint._id.toString().slice(-6)} has not responded within the expected time. The issue is being escalated.`,
            type: 'citizen_sla_escalation',
            complaint: complaint._id
          });

          if (io) {
             io.emit(`new_notification_${complaint.user.toString()}`, citizenNotification);
          }

          // Mark as notified to avoid spamming every iteration
          complaint.slaNotified = true;
          await complaint.save();
        }
      }

    } catch (error) {
      console.error('Error in SLA Monitor:', error);
    }
  });
};

module.exports = { startSlaMonitor };
