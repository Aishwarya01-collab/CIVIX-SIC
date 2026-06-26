require('dotenv').config();
const mongoose = require('mongoose');
const Complaint = require('./models/Complaint');

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log("Connected to MongoDB for fixing data...");
    
    // Using raw mongodb collection update to avoid mongoose schema casting errors while fixing
    const db = mongoose.connection.db;
    const collection = db.collection('complaints');
    
    const complaints = await collection.find({}).toArray();
    let fixed = 0;
    
    for (let c of complaints) {
      if (typeof c.location === 'string') {
        await collection.updateOne(
          { _id: c._id },
          { 
            $set: { 
              locationAddress: c.location,
              location: {
                type: 'Point',
                coordinates: [79.0, 10.0] // fallback mock coords
              }
            }
          }
        );
        fixed++;
      }
    }
    
    console.log(`Fixed ${fixed} complaints.`);
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

run();
