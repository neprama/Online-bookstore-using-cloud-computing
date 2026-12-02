const mongoose = require("mongoose");

const ReviewSchema = new mongoose.Schema(
  {
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Book",
      required: true,
      index: true
    },
    isbn: {
      type: String,
      default: ""
    },
    bookTitle: {
      type: String,
      default: ""
    },
    reviewerName: {
      type: String,
      default: "Amazon Customer"
    },
    rating: {
      type: Number,
      min: 0,
      max: 5,
      default: 5
    },
    helpfulness: {
      type: String,
      default: ""
    },
    summary: {
      type: String,
      default: ""
    },
    text: {
      type: String,
      default: ""
    },
    reviewDate: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Review", ReviewSchema);
