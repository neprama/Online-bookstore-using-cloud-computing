const router = require("express").Router();
const protect = require("../middleware/authMiddleware");
const { getBookReviews, createReview } = require("../controllers/reviewController");

router.get("/book/:bookId", getBookReviews);
router.post("/book/:bookId", protect, createReview);

module.exports = router;
