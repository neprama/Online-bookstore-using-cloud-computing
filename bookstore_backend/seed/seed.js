const dotenv = require("dotenv");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const connectDB = require("../config/db");
const Book = require("../models/Book");
const User = require("../models/User");

dotenv.config();

const books = [
  {
    title: "Atomic Habits",
    author: "James Clear",
    description: "A practical guide to building good habits and breaking bad ones.",
    category: "Self Help",
    price: 599,
    discountPrice: 399,
    isbn: "9780735211292",
    publisher: "Avery",
    publishedDate: "2018-10-16",
    pages: 320,
    language: "English",
    image: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=500&q=80",
    stock: 25,
    rating: 4.7,
    numReviews: 120
  },
  {
    title: "Clean Code",
    author: "Robert C. Martin",
    description: "A handbook of agile software craftsmanship and readable code.",
    category: "Programming",
    price: 899,
    discountPrice: 699,
    isbn: "9780132350884",
    publisher: "Prentice Hall",
    publishedDate: "2008-08-01",
    pages: 464,
    language: "English",
    image: "https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&w=500&q=80",
    stock: 15
  },
  {
    title: "The Alchemist",
    author: "Paulo Coelho",
    description: "A philosophical novel about following a dream and discovering one's purpose.",
    category: "Fiction",
    price: 399,
    discountPrice: 299,
    isbn: "9780062315007",
    publisher: "HarperOne",
    publishedDate: "1988-01-01",
    pages: 208,
    language: "English",
    image: "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=500&q=80",
    stock: 30
  },
  {
    title: "Introduction to Algorithms",
    author: "Thomas H. Cormen",
    description: "A comprehensive introduction to algorithms and data structures.",
    category: "Computer Science",
    price: 1299,
    discountPrice: 1099,
    isbn: "9780262046305",
    publisher: "MIT Press",
    publishedDate: "2022-04-05",
    pages: 1312,
    language: "English",
    image: "https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=500&q=80",
    stock: 10
  }
];

const seed = async () => {
  try {
    await connectDB();

    await Book.deleteMany({});
    await User.deleteMany({});

    await Book.insertMany(books);

    const password = await bcrypt.hash("Admin123!", 12);

    await User.create({
      name: "BookStore Admin",
      email: "admin@bookstore.com",
      password,
      role: "admin"
    });

    console.log("Books and admin user seeded successfully.");
    console.log("Admin login: admin@bookstore.com / Admin123!");
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

seed();
