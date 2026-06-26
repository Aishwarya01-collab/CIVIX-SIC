const mongoose = require('mongoose');
require('dotenv').config();
const Complaint = require('./models/Complaint');

const run = async () => {
    await mongoose.connect(process.env.MONGO_URI);
    const complaint = await Complaint.findOne();
    if (complaint) {
        console.log("Testing status update mock...");
        try {
            complaint.status = 'In Progress';
            complaint.statusHistory.push({
                status: 'In Progress',
                timestamp: Date.now()
            });
            await complaint.save();
            console.log("Save successful!");
        } catch (e) {
            console.error("Save failed!", e);
        }
    } else {
        console.log("No complaint found");
    }
    process.exit(0);
};

run();
