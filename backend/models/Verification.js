const mongoose = require('mongoose');

const verificationSchema = mongoose.Schema(
  {
    complaint: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'Complaint',
    },
    citizen: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'User',
    },
    response: {
      type: String,
      enum: ['Confirm', 'Reject'],
      required: true,
    },
    reason: {
      type: String,
      // Only required if response is Reject
      required: function() { return this.response === 'Reject'; }
    }
  },
  {
    timestamps: true,
  }
);

// Prevent citizens from voting more than once per complaint
verificationSchema.index({ complaint: 1, citizen: 1 }, { unique: true });

const Verification = mongoose.model('Verification', verificationSchema);

module.exports = Verification;
