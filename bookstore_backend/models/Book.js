const mongoose = require("mongoose");

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },
    author: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      required: true
    },
    category: {
      type: String,
      required: true,
      index: true
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    discountPrice: {
      type: Number,
      min: 0
    },
    isbn: {
      type: String,
      trim: true
    },
    publisher: String,
    publishedDate: Date,
    pages: Number,
    language: {
      type: String,
      default: "English"
    },
    image: {
      type: String,
      default: ""
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    numReviews: {
      type: Number,
      default: 0
    }
  },
  { timestamps: true }
);

bookSchema.index({
  title: "text",
  author: "text",
  category: "text",
  description: "text"
});

module.exports = mongoose.model("Book", bookSchema);
