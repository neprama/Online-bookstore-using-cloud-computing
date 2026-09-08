const mongoose = require("mongoose");
const fs = require("fs");
const csv = require("csv-parser");
const path = require("path");
require("dotenv").config();

const Book = require("./models/Book");

const csvPath = path.join(
  __dirname,
  "data",
  "books.csv"
);

const books = [];

console.log("Reading CSV...");

fs.createReadStream(csvPath)
  .pipe(
    csv({
      separator: ";"
    })
  )
  .on("data", (row) => {

    const title = row["Book-Title"]?.trim();

    if (!title) {
      return;
    }

    books.push({
      isbn: row["ISBN"]?.trim(),

      title: title,

      author:
        row["Book-Author"]?.trim() ||
        "Unknown Author",

      year:
        parseInt(row["Year-Of-Publication"]) ||
        null,

      publisher:
        row["Publisher"]?.trim() ||
        "Unknown Publisher",

      imageSmall:
        row["Image-URL-S"]?.trim() || "",

      imageMedium:
        row["Image-URL-M"]?.trim() || "",

      imageLarge:
        row["Image-URL-L"]?.trim() || "",

      // Store-specific fields
      price: Math.floor(
        Math.random() * 700
      ) + 199,

      rating:
        Number(
          (Math.random() * 1.5 + 3.5).toFixed(1)
        ),

      stock:
        Math.floor(
          Math.random() * 20
        ) + 1,

      description:
        `A book titled "${title}" by ${
          row["Book-Author"] || "Unknown Author"
        }.`,

      amazonUrl: row["ISBN"]?.trim()
        ? `https://www.amazon.in/s?k=${encodeURIComponent(row["ISBN"].trim())}&i=stripbooks`
        : `https://www.amazon.in/s?k=${encodeURIComponent(`${title} ${row["Book-Author"] || ""}`.trim())}&i=stripbooks`
    });
  })

  .on("end", async () => {

    console.log(
      `CSV loaded: ${books.length} books`
    );

    try {

      await mongoose.connect(
        process.env.MONGO_URI
      );

      console.log(
        "MongoDB connected"
      );

      // Remove previous books
      await Book.deleteMany({});

      console.log(
        "Existing books removed"
      );

      // Insert CSV books
      await Book.insertMany(
        books,
        {
          ordered: false
        }
      );

      console.log(
        `Successfully inserted ${books.length} books`
      );

      await mongoose.connection.close();

      console.log(
        "MongoDB connection closed"
      );

      process.exit(0);

    } catch (error) {

      console.error(
        "Import failed:",
        error
      );

      process.exit(1);
    }
  })

  .on("error", (error) => {

    console.error(
      "CSV reading error:",
      error
    );

    process.exit(1);
  });