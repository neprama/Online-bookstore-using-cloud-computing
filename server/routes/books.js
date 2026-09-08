const express = require("express");
const router = express.Router();

const Book = require("../models/Book");

// Helper to ensure every book has an Amazon link
const generateAmazonUrl = (book) => {
  if (book.amazonUrl) return book.amazonUrl;
  if (book.isbn) {
    const cleanIsbn = book.isbn.replace(/[^0-9X]/gi, "").trim();
    if (cleanIsbn.length === 10) {
      return `https://www.amazon.in/dp/${cleanIsbn}`;
    }
    return `https://www.amazon.in/s?k=${encodeURIComponent(cleanIsbn)}&i=stripbooks`;
  }
  return `https://www.amazon.in/s?k=${encodeURIComponent(`${book.title || ""} ${book.author || ""}`.trim())}&i=stripbooks`;
};

// Helper to ensure secure HTTPS covers and Open Library fallbacks
const enrichBook = (book) => {
  const obj = book.toObject ? book.toObject() : { ...book };
  obj.amazonUrl = generateAmazonUrl(obj);

  // Upgrade insecure http:// images to https://
  ["imageLarge", "imageMedium", "imageSmall"].forEach((key) => {
    if (obj[key] && typeof obj[key] === "string" && obj[key].startsWith("http://")) {
      obj[key] = obj[key].replace("http://", "https://");
    }
  });

  // If all images are empty and we have an ISBN, set Open Library covers
  if (!obj.imageLarge && !obj.imageMedium && !obj.imageSmall && obj.isbn) {
    const cleanIsbn = obj.isbn.replace(/[^0-9X]/gi, "").trim();
    if (cleanIsbn) {
      obj.imageLarge = `https://covers.openlibrary.org/b/isbn/${cleanIsbn}-L.jpg`;
      obj.imageMedium = `https://covers.openlibrary.org/b/isbn/${cleanIsbn}-M.jpg`;
      obj.imageSmall = `https://covers.openlibrary.org/b/isbn/${cleanIsbn}-S.jpg`;
    }
  }

  return obj;
};

// ==========================================
// GET ALL BOOKS (WITH AMAZON LINKS & ENRICHED COVERS)
// GET /api/books
// ==========================================
router.get("/", async (req, res) => {
  try {
    const books = await Book.find().limit(100);
    const enrichedBooks = books.map(enrichBook);

    res.json(enrichedBooks);
  } catch (error) {
    console.error("Fetch books error:", error);
    res.status(500).json({
      message: "Server error loading books"
    });
  }
});

// ==========================================
// GET SINGLE BOOK BY ID (WITH AMAZON LINK & ENRICHED COVERS)
// GET /api/books/:id
// ==========================================
router.get("/:id", async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({
        message: "Book not found"
      });
    }

    res.json(enrichBook(book));
  } catch (error) {
    console.error("Fetch book details error:", error);
    res.status(500).json({
      message: "Server error loading book details"
    });
  }
});

module.exports = router;