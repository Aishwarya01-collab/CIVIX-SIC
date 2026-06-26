const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['Citizen', 'Officer', 'Admin'],
      default: 'Citizen',
    },
    department: {
      type: String,
      enum: ['Roads & Infrastructure', 'Electricity', 'Water Supply', 'Sanitation', 'Waste Management', 'Public Safety', 'Others'],
      // Only applicable for officers
      required: function() { return this.role === 'Officer'; }
    },
    state: {
      type: String,
      required: function() { return this.role === 'Officer'; }
    },
    district: {
      type: String,
      required: function() { return this.role === 'Officer'; }
    },
    lastKnownLocation: {
      type: {
        type: String,
        enum: ['Point'],
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
      }
    }
  },
  {
    timestamps: true,
  }
);

userSchema.index({ lastKnownLocation: '2dsphere' });

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

const User = mongoose.model('User', userSchema);

module.exports = User;
