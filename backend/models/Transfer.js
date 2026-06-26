const mongoose = require('mongoose');

const transferSchema = mongoose.Schema(
  {
    complaint: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      required: true,
    },
    fromDepartment: {
      type: String,
      required: true,
    },
    toDepartment: {
      type: String,
      required: true,
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    transferReason: {
      type: String,
      required: true,
    },
    rejectionReason: {
      type: String,
    },
    status: {
      type: String,
      enum: ['Pending', 'Accepted', 'Rejected'],
      default: 'Pending',
    },
    handledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    }
  },
  {
    timestamps: true,
  }
);

const Transfer = mongoose.model('Transfer', transferSchema);

module.exports = Transfer;
