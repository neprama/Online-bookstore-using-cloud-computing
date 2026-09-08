const Review = require("../models/Review");
const Book = require("../models/Book");

const getBookReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ book: req.params.bookId })
      .populate("user", "name")
      .sort({ createdAt: -1 });

    res.json(reviews);
  } catch (error) {
    next(error);
  }
};

const createReview = async (req, res, next) => {
  try {
    const { rating, comment } = req.body;
    const book = await Book.findById(req.params.bookId);

    if (!book) return res.status(404).json({ message: "Book not found." });

    if (!rating || !comment) {
      return res.status(400).json({ message: "Rating and comment are required." });
    }

    const existing = await Review.findOne({
      user: req.user._id,
      book: book._id
    });

    if (existing) {
      return res.status(400).json({ message: "You have already reviewed this book." });
    }

    const review = await Review.create({
      user: req.user._id,
      book: book._id,
      rating,
      comment
    });

    const reviews = await Review.find({ book: book._id });
    book.numReviews = reviews.length;
    book.rating = reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length;
    await book.save();

    await review.populate("user", "name");
    res.status(201).json(review);
  } catch (error) {
    next(error);
  }
};

module.exports = { getBookReviews, createReview };
