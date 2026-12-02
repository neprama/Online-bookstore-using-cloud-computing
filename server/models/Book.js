const mongoose = require("mongoose");

const BookSchema = new mongoose.Schema(
  {
    isbn: {
      type: String,
      unique: true,
      sparse: true
    },

    title: {
      type: String,
      required: true
    },

    author: {
      type: String,
      default: "Unknown Author"
    },

    year: {
      type: Number
    },

    publisher: {
      type: String,
      default: "Unknown Publisher"
    },

    imageSmall: {
      type: String,
      default: ""
    },

    imageMedium: {
      type: String,
      default: ""
    },

    imageLarge: {
      type: String,
      default: ""
    },

    price: {
      type: Number,
      default: 499
    },

    rating: {
      type: Number,
      default: 4
    },

    stock: {
      type: Number,
      default: 10
    },

    description: {
      type: String,
      default: "No description available for this book."
    },

    amazonUrl: {
      type: String,
      default: ""
    },

    genre: {
      type: String,
      default: "Fiction"
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Book", BookSchema);