const mongoose = require("mongoose");
const fs = require("fs");
const csv = require("csv-parser");
const path = require("path");
require("dotenv").config();

const Book = require("./models/Book");
const Review = require("./models/Review");

const RATINGS_CSV_PATH = path.join(__dirname, "data", "Books_rating.csv");

// Natural per-book caps (no "5 or 0" cutoff) while protecting MongoDB Atlas storage
const PRIORITY_BOOK_COUNT = 2500;
const MAX_REVIEWS_PRIORITY = 30;
const MAX_REVIEWS_DEFAULT = 15;
const MAX_GENERAL_REVIEWS = 250000;
const BATCH_SIZE = 2000;

const cleanIsbn = (val) => {
  if (!val) return "";
  return String(val).replace(/[^0-9Xx]/g, "").trim().toUpperCase();
};

const normalizeTitle = (val) => {
  if (!val) return "";
  return String(val).trim().toLowerCase().replace(/\s+/g, " ");
};

const looseTitle = (val) => {
  if (!val) return "";
  return String(val)
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const coreTitle = (val) => {
  if (!val) return "";
  const beforeColon = String(val).split(":")[0];
  return looseTitle(beforeColon);
};

async function run() {
  if (!fs.existsSync(RATINGS_CSV_PATH)) {
    console.error(`Missing CSV file at: ${RATINGS_CSV_PATH}`);
    process.exit(1);
  }

  console.log("Connecting to MongoDB...");
  await mongoose.connect(process.env.MONGO_URI);
  console.log("MongoDB connected.");

  console.log("Loading existing books from database for matching...");
  const dbBooks = await Book.find({}, "_id isbn title").lean();
  console.log(`Loaded ${dbBooks.length} books from MongoDB.`);

  // Mark front-of-catalog + high-rated + recent books as priority so they scan A-Z to EOF
  const priorityDocs = await Book.find({}, "_id").limit(PRIORITY_BOOK_COUNT).lean();
  const featuredDocs = await Book.find({ rating: { $gte: 4.5 } }, "_id").limit(500).lean();
  const newestDocs = await Book.find({ year: { $gte: 2001, $lte: 2026 } }, "_id").limit(500).lean();

  const priorityBookIds = new Set([
    ...priorityDocs.map((d) => String(d._id)),
    ...featuredDocs.map((d) => String(d._id)),
    ...newestDocs.map((d) => String(d._id))
  ]);

  const isbnMap = new Map();
  const titleMap = new Map();
  const looseTitleMap = new Map();
  const coreTitleMap = new Map();

  for (const b of dbBooks) {
    const idStr = String(b._id);
    const isbn = cleanIsbn(b.isbn);
    if (isbn) {
      isbnMap.set(isbn, idStr);
    }

    const norm = normalizeTitle(b.title);
    if (norm && !titleMap.has(norm)) {
      titleMap.set(norm, idStr);
    }

    const loose = looseTitle(b.title);
    if (loose && loose.length >= 6 && !looseTitleMap.has(loose)) {
      looseTitleMap.set(loose, idStr);
    }

    const core = coreTitle(b.title);
    if (core && core.length >= 8 && !coreTitleMap.has(core)) {
      coreTitleMap.set(core, idStr);
    }
  }

  console.log("Clearing previous imported reviews...");
  await Review.deleteMany({});

  console.log(`Streaming full CSV from ${RATINGS_CSV_PATH} (A to Z)...`);

  const countsPerBook = new Map();
  const matchedBooksSet = new Set();
  let batch = [];
  let totalRowsRead = 0;
  let totalInserted = 0;
  let generalReviewsCount = 0;
  let writeChain = Promise.resolve();

  const enqueueFlush = () => {
    if (batch.length === 0) return writeChain;

    const toInsert = batch;
    batch = [];

    writeChain = writeChain.then(async () => {
      try {
        await Review.insertMany(toInsert, { ordered: false });
        totalInserted += toInsert.length;
      } catch (err) {
        console.error("Batch insert warning:", err.message);
      }
    });

    return writeChain;
  };

  await new Promise((resolve, reject) => {
    const fileStream = fs.createReadStream(RATINGS_CSV_PATH);
    const parser = fileStream.pipe(
      csv({
        mapHeaders: ({ header }) => header.trim().replace(/^\uFEFF/, "")
      })
    );

    parser.on("data", (row) => {
      totalRowsRead++;

      if (totalRowsRead % 250000 === 0) {
        console.log(
          `Processed ${totalRowsRead.toLocaleString()} rows | Matched books: ${matchedBooksSet.size.toLocaleString()} | Inserted reviews: ${totalInserted.toLocaleString()}`
        );
      }

      try {
        const rawId = row["Id"] || row["id"] || row["ISBN"] || row["isbn"] || "";
        const rawTitle = row["Title"] || row["title"] || "";

        const isbnKey = cleanIsbn(rawId);
        let matchedBookId = isbnKey ? isbnMap.get(isbnKey) : undefined;

        if (!matchedBookId && rawTitle) {
          const normKey = normalizeTitle(rawTitle);
          matchedBookId = titleMap.get(normKey);
          if (!matchedBookId) {
            const looseKey = looseTitle(rawTitle);
            matchedBookId = looseTitleMap.get(looseKey);
          }
          if (!matchedBookId) {
            const coreKey = coreTitle(rawTitle);
            matchedBookId = coreTitleMap.get(coreKey);
          }
        }

        if (!matchedBookId) return;

        const isPriority = priorityBookIds.has(matchedBookId);
        if (!isPriority && generalReviewsCount >= MAX_GENERAL_REVIEWS) {
          return;
        }

        const cap = isPriority ? MAX_REVIEWS_PRIORITY : MAX_REVIEWS_DEFAULT;
        const currentCount = countsPerBook.get(matchedBookId) || 0;
        if (currentCount >= cap) return;

        const summary = (row["review/summary"] || row["summary"] || "").trim();
        const rawText = (row["review/text"] || row["text"] || "").trim();
        if (!summary && !rawText) return;

        const text =
          rawText.length > 1400 ? `${rawText.slice(0, 1397).trim()}...` : rawText;

        const rawScore = parseFloat(row["review/score"] ?? row["score"] ?? row["rating"]);
        const rating = !Number.isNaN(rawScore)
          ? Math.min(5, Math.max(0, rawScore))
          : 5;

        const unixSec = parseInt(row["review/time"] || row["time"], 10);
        const reviewDate =
          !Number.isNaN(unixSec) && unixSec > 0 ? new Date(unixSec * 1000) : null;

        countsPerBook.set(matchedBookId, currentCount + 1);
        matchedBooksSet.add(matchedBookId);
        if (!isPriority) generalReviewsCount++;

        batch.push({
          book: matchedBookId,
          isbn: isbnKey,
          bookTitle: String(rawTitle).trim(),
          reviewerName: (row["profileName"] || row["ProfileName"] || "").trim() || "Amazon Customer",
          rating,
          helpfulness: (row["review/helpfulness"] || "").trim(),
          summary,
          text,
          reviewDate
        });

        if (batch.length >= BATCH_SIZE) {
          parser.pause();
          enqueueFlush()
            .then(() => {
              parser.resume();
            })
            .catch(reject);
        }
      } catch (_) {
        // Skip malformed CSV row safely
      }
    });

    parser.on("end", () => {
      enqueueFlush().then(resolve).catch(reject);
    });

    parser.on("error", (err) => {
      reject(err);
    });

    fileStream.on("error", (err) => {
      reject(err);
    });
  });

  console.log("==========================================");
  console.log(`Finished scanning CSV rows: ${totalRowsRead.toLocaleString()}`);
  console.log(`Books matched with reviews: ${matchedBooksSet.size.toLocaleString()}`);
  console.log(`Total reviews inserted: ${totalInserted.toLocaleString()}`);
  console.log("==========================================");

  await mongoose.connection.close();
  process.exit(0);
}

run().catch(async (err) => {
  console.error("Failed seeding reviews:", err);
  try {
    await mongoose.connection.close();
  } catch (_) {}
  process.exit(1);
});
