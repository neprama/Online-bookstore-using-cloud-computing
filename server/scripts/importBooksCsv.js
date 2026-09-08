const fs = require("fs");
const path = require("path");
const csv = require("csv-parser");
const dotenv = require("dotenv");

const connectDB = require("../config/db");
const Book = require("../models/Book");

dotenv.config();

const filePath = path.join(__dirname, "../data/books.csv");

const MAX_BOOKS = Number(process.argv[2] || 5000);

const clean = (value) => {
  if (value === undefined || value === null) {
    return "";
  }

  return String(value).trim();
};

const convertYear = (year) => {
  const value = Number(clean(year));

  if (!value || value < 1000 || value > new Date().getFullYear()) {
    return undefined;
  }

  return new Date(`${value}-01-01`);
};

const createPrice = () => {
  // Temporary store price in INR.
  // We can replace this later with real pricing data.
  return Math.floor(Math.random() * 700) + 199;
};

const createDiscountPrice = (price) => {
  return Math.round(price * 0.85);
};

async function importBooks() {
  await connectDB();

  if (!fs.existsSync(filePath)) {
    console.error(`CSV file not found: ${filePath}`);
    process.exit(1);
  }

  console.log("Starting CSV import...");
  console.log(`Maximum books: ${MAX_BOOKS}`);

  const books = [];
  let processed = 0;
  let skipped = 0;

  fs.createReadStream(filePath)
    .pipe(
      csv({
        separator: ";",
        mapHeaders: ({ header }) => header.replace(/^"|"$/g, "").trim()
      })
    )
    .on("data", (row) => {
      if (processed >= MAX_BOOKS) {
        return;
      }

      const title = clean(row["Book-Title"]);
      const author = clean(row["Book-Author"]);
      const isbn = clean(row["ISBN"]);
      const publisher = clean(row["Publisher"]);
      const year = clean(row["Year-Of-Publication"]);

      const image =
        clean(row["Image-URL-L"]) ||
        clean(row["Image-URL-M"]) ||
        clean(row["Image-URL-S"]);

      if (!title || !author) {
        skipped++;
        return;
      }

      const price = createPrice();

      books.push({
        title,
        author,
        isbn,
        publisher,
        publishedDate: convertYear(year),

        image,

        category: "Other",

        price,

        discountPrice: createDiscountPrice(price),

        stock: Math.floor(Math.random() * 30) + 5,

        rating: 0,

        numReviews: 0,

        language: "English"
      });

      processed++;

      if (processed % 500 === 0) {
        console.log(`Prepared ${processed} books...`);
      }
    })
    .on("end", async () => {
      try {
        console.log("CSV reading completed.");

        if (books.length === 0) {
          console.log("No valid books found.");
          process.exit(0);
        }

        console.log(`Saving ${books.length} books to MongoDB...`);

        await Book.deleteMany({});

        await Book.insertMany(books, {
          ordered: false
        });

        console.log("--------------------------------");
        console.log("BOOK IMPORT COMPLETED");
        console.log("--------------------------------");
        console.log(`Imported: ${books.length}`);
        console.log(`Skipped: ${skipped}`);

        process.exit(0);
      } catch (error) {
        console.error("MongoDB import failed:");
        console.error(error);
        process.exit(1);
      }
    })
    .on("error", (error) => {
      console.error("CSV reading failed:");
      console.error(error);
      process.exit(1);
    });
}

importBooks();