const mongoose = require('mongoose');

const linkSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true, // creates a unique index
      trim: true,
    },
    url: {
      type: String,
      required: true,
    },
    clicks: {
      type: Number,
      default: 0,
    },
    lastVisitedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true } // adds createdAt and updatedAt automatically
);

module.exports = mongoose.model('Link', linkSchema);
