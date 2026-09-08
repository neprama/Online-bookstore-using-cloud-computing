import React, { useEffect, useState } from "react";
import BookCard from "./BookCard";

const Books = () => {
  // This creates the books variable
  const [books, setBooks] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchBooks = async () => {
      try {
        const response = await fetch(
          "http://localhost:5000/api/books"
        );

        const data = await response.json();

        console.log("BOOKS FROM MONGODB:", data);

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to load books"
          );
        }

        setBooks(data);

      } catch (error) {
        console.error(
          "Error loading books:",
          error
        );

        setError(
          "Unable to load books from server."
        );

      } finally {
        setLoading(false);
      }
    };

    fetchBooks();
  }, []);

  // Loading screen
  if (loading) {
    return (
      <div>
        <h2>Loading books...</h2>
      </div>
    );
  }

  // Error screen
  if (error) {
    return (
      <div>
        <h2>{error}</h2>
      </div>
    );
  }

  return (
    <div>
      <h1 className="large text-primary">
        Our Books
      </h1>

      <p className="lead">
        Browse our collection of books
      </p>

      <div className="books-grid">
        {books.map((book) => (
          <BookCard
            key={book._id}
            book={book}
          />
        ))}
      </div>
    </div>
  );
};

export default Books;