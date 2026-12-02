const express = require("express");
const router = express.Router();

const Book = require("../models/Book");
const Review = require("../models/Review");

const GENRES = [
  "SciFi",
  "Fantasy",
  "Entrepreneurship",
  "Self Help",
  "Fiction",
  "Mystery",
  "Romance"
];

// Helper to determine book genre from author, title, and description
const determineGenre = (book) => {
  if (book.genre && book.genre !== "Fiction") return book.genre;
  if (book.category && book.category.trim()) return book.category.trim();

  const title = (book.title || "").toLowerCase();
  const author = (book.author || "").toLowerCase();
  const desc = (book.description || "").toLowerCase();
  const text = `${title} ${desc}`;

  if (
    /isaac asimov|frank herbert|arthur c\.? clarke|philip k\.? dick|ray bradbury|h\.?g\.? wells|jules verne|orson scott card|william gibson|neal stephenson|robert a?\.? heinlein|ursula k\.? le guin|douglas adams|andy weir|george orwell|aldous huxley/.test(author) ||
    /sci-?fi|science fiction|outer space|galaxy|robot|android|cyborg|alien|starship|star wars|star trek|planet|cosmos|clone|cyberpunk|matrix|quantum|lunar|\bmars\b|nebula|\bdune\b|time machine|dystopia|fahrenheit 451|brave new world|\b1984\b|hitchhiker|ender's game|foundation/.test(text)
  ) {
    return "SciFi";
  }

  if (
    /j\.?r\.?r\.? tolkien|j\.?k\.? rowling|george r\.?r\.? martin|c\.?s\.? lewis|terry pratchett|neil gaiman|brandon sanderson|robert jordan|philip pullman|roald dahl|terry brooks|r\.?a\.? salvatore|mercedes lackey|anne mccaffrey|david eddings|paulo coelho/.test(author) ||
    /\bfantasy\b|\bmagic\b|magical|dragon|wizard|sorcer|\bsword\b|kingdom|throne|\bwitch\b|spell|\belf\b|\belves\b|dwarf|quest|\bmyth\b|narnia|harry potter|hobbit|lord of the rings|discworld|fairy|enchant|wizard of oz|neverending|alchemist/.test(text)
  ) {
    return "Fantasy";
  }

  if (
    /robert t\.? kiyosaki|napoleon hill|peter thiel|eric ries|jim collins|dale carnegie|peter drucker|warren buffett|benjamin graham|seth godin|michael e\.? porter|tom peters|spencer johnson|ken blanchard|jack welch|suze orman/.test(author) ||
    /entrepreneur|startup|business|venture|marketing|invest|investing|leadership|management|company|wealth|\bmoney\b|founder|profit|sales|capital|trade|rich dad|poor dad|finance|financial|stock market|economics|wall street|millionaire|harvard business|corporate|who moved my cheese/.test(text)
  ) {
    return "Entrepreneurship";
  }

  if (
    /james clear|stephen r?\.? covey|eckhart tolle|deepak chopra|robin sharma|anthony robbins|tony robbins|bren[eé] brown|malcolm gladwell|rhonda byrne|norman vincent peale|wayne w\.? dyer|louise l\.? hay|john gray|m\.? scott peck|jack canfield|mark victor hansen/.test(author) ||
    /\bhabit\b|habits|self.?help|mindfulness|meditation|\bheal\b|healing|happiness|inner peace|personal growth|inspire|motivation|discipline|\b7 habits\b|atomic habits|chicken soup|spiritual|\bzen\b|anxiety|confidence|how to win|think and grow|power of now|purpose driven|men are from mars|road less traveled/.test(text)
  ) {
    return "Self Help";
  }

  if (
    /agatha christie|arthur conan doyle|sue grafton|janet evanovich|raymond chandler|dashiell hammett|john le carr|p\.?d\.? james|ruth rendell|louise penny|michael connelly|john grisham|dan brown|patricia cornwell|harlan coben|james patterson|gillian flynn/.test(author) ||
    /\bmystery\b|\bmurder\b|\bcrime\b|detective|sleuth|whodunit|investigat|suspect|\bclue\b|homicide|coroner|forensic|noir|sherlock holmes|poirot|marple|private eye|nancy drew|hardy boys|thriller|suspense|death on|death in|murder on|murder at|murder in/.test(text)
  ) {
    return "Mystery";
  }

  if (
    /nora roberts|danielle steel|nicholas sparks|jane austen|judith mcnaught|julia quinn|johanna lindsey|stephanie laurens|jackie collins|sandra brown|penny jordan|debbie macomber|barbara cartland|lisa kleypas|jude deveraux|maeve binchy|rosamunde pilcher/.test(author) ||
    /\bromance\b|love story|\blove\b|\bheart\b|\bkiss\b|passion|darling|wedding|\bbride\b|groom|\blover\b|beloved|pride and prejudice|sense and sensibility|jane eyre|wuthering heights|notebook\b|desire|highlander/.test(text)
  ) {
    return "Romance";
  }

  return "Fiction";
};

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

// Helper to ensure secure HTTPS covers, genres, and Open Library fallbacks
const enrichBook = (book) => {
  const obj = book.toObject ? book.toObject() : { ...book };
  obj.amazonUrl = generateAmazonUrl(obj);
  obj.genre = determineGenre(obj);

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
// GET ALL BOOKS (WITH AMAZON LINKS, GENRES & SEARCH FILTER)
// GET /api/books
// ==========================================
router.get("/", async (req, res) => {
  try {
    const { genre, search, limit, page, featured, sort } = req.query;
    let query = {};

    if (search && search.trim()) {
      const q = search.trim();
      query.$or = [
        { title: { $regex: q, $options: "i" } },
        { author: { $regex: q, $options: "i" } },
        { isbn: { $regex: q, $options: "i" } }
      ];
    }

    const parsedLimit = parseInt(limit, 10);
    const fetchLimit = !Number.isNaN(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 1000) : 250;
    const parsedPage = parseInt(page, 10);
    const fetchPage = !Number.isNaN(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
    const skip = page ? (fetchPage - 1) * fetchLimit : 0;

    const hasGenreFilter = genre && genre !== "All";
    const dbFetchLimit = hasGenreFilter ? Math.max(fetchLimit * 15, 3000) : fetchLimit;

    let books;
    if (featured === "true") {
      // Query high-rated books without an unindexed full-collection sort
      const featuredQuery = { ...query, rating: { $gte: 4.5 } };
      books = await Book.find(featuredQuery).limit(dbFetchLimit);
      if (books.length === 0) {
        books = await Book.find(query).limit(dbFetchLimit);
      }
      books.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (sort === "newest") {
      // Query recent publication years without an unindexed full-collection sort
      const newestQuery = { ...query, year: { $gte: 2001, $lte: 2026 } };
      books = await Book.find(newestQuery).limit(dbFetchLimit);
      if (books.length === 0) {
        books = await Book.find(query).limit(dbFetchLimit);
      }
      books.sort((a, b) => (b.year || 0) - (a.year || 0));
    } else {
      let cursor = Book.find(query);
      if (skip > 0 && !hasGenreFilter) {
        cursor = cursor.skip(skip);
      }
      books = await cursor.limit(dbFetchLimit);
    }

    let enrichedBooks = books.map(enrichBook);

    if (hasGenreFilter) {
      enrichedBooks = enrichedBooks
        .filter((b) => b.genre && b.genre.toLowerCase() === genre.toLowerCase())
        .slice(0, fetchLimit);
    }

    res.json(enrichedBooks);
  } catch (error) {
    console.error("Fetch books error:", error);
    res.status(500).json({
      message: "Server error loading books"
    });
  }
});

// ==========================================
// GET PAGINATED REVIEWS FOR A BOOK
// GET /api/books/:id/reviews?page=1&limit=5
// ==========================================
router.get("/:id/reviews", async (req, res) => {
  try {
    const parsedPage = parseInt(req.query.page, 10);
    const parsedLimit = parseInt(req.query.limit, 10);
    const page = !Number.isNaN(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
    const limit =
      !Number.isNaN(parsedLimit) && parsedLimit >= 1 ? Math.min(parsedLimit, 20) : 5;

    const totalReviews = await Review.countDocuments({ book: req.params.id });
    const totalPages = Math.max(1, Math.ceil(totalReviews / limit));
    const safePage = Math.min(page, totalPages);
    const skip = (safePage - 1) * limit;

    const reviews = await Review.find({ book: req.params.id })
      .sort({ rating: -1, reviewDate: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    res.json({
      reviews,
      totalReviews,
      page: safePage,
      limit,
      totalPages
    });
  } catch (error) {
    console.error("Fetch book reviews error:", error);
    res.status(500).json({
      message: "Server error loading book reviews"
    });
  }
});

// ==========================================
// GET SINGLE BOOK BY ID (WITH AMAZON LINK, COVERS & FIRST PAGE OF REVIEWS)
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

    const perPage = 5;
    const enriched = enrichBook(book);
    const totalReviews = await Review.countDocuments({ book: book._id });
    const reviews = await Review.find({ book: book._id })
      .sort({ rating: -1, reviewDate: -1 })
      .limit(perPage)
      .lean();

    enriched.reviews = reviews;
    enriched.reviewCount = totalReviews;
    enriched.reviewPage = 1;
    enriched.reviewTotalPages = Math.max(1, Math.ceil(totalReviews / perPage));

    res.json(enriched);
  } catch (error) {
    console.error("Fetch book details error:", error);
    res.status(500).json({
      message: "Server error loading book details"
    });
  }
});

// ==========================================
// CHECK STOCK AVAILABILITY FOR CART ITEMS
// POST /api/books/check-stock
// ==========================================
router.post("/check-stock", async (req, res) => {
  try {
    const { items } = req.body;
    if (!items || !Array.isArray(items)) {
      return res.status(400).json({ message: "Invalid items array" });
    }

    const results = [];
    let allAvailable = true;

    for (const item of items) {
      const bookId = item._id || item.book;
      const requestedQty = Number(item.quantity) || 1;
      const bookDoc = await Book.findById(bookId);

      if (!bookDoc) {
        results.push({
          bookId,
          title: item.title || "Unknown Book",
          requested: requestedQty,
          available: 0,
          inStock: false,
          error: "Book not found in database"
        });
        allAvailable = false;
        continue;
      }

      const available = bookDoc.stock !== undefined ? Number(bookDoc.stock) : 10;
      const canFulfill = available >= requestedQty;
      if (!canFulfill) allAvailable = false;

      results.push({
        bookId: bookDoc._id,
        title: bookDoc.title,
        requested: requestedQty,
        available,
        inStock: canFulfill,
        message: canFulfill
          ? "Sufficient stock available"
          : `Only ${available} copies available in stock (requested ${requestedQty})`
      });
    }

    res.json({
      success: true,
      allAvailable,
      items: results
    });
  } catch (error) {
    console.error("Check stock error:", error);
    res.status(500).json({ message: "Server error checking stock" });
  }
});

module.exports = router;