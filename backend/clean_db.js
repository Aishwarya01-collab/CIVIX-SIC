const mongoose = require('mongoose');
const Complaint = require('./models/Complaint');
require('dotenv').config();

const mongoURI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/civix';

mongoose.connect(mongoURI).then(async () => {
    try {
        const complaints = await Complaint.find();
        let deleted = 0;
        for (const c of complaints) {
            if (c.location && c.location.coordinates && typeof c.location.coordinates[0] === 'string') {
                await Complaint.findByIdAndDelete(c._id);
                deleted++;
            }
        }
        console.log(`Successfully cleaned ${deleted} corrupted complaints`);
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
});
