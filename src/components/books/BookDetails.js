import React, { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { addToCart } from "../../reducers/cart";
import { getAmazonBookUrl } from "../../utils/amazonLinks";
import { getBookCoverUrl, handleBookImageError } from "../../utils/bookCovers";
import "./BookDetails.css";

const BookDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchBook = async () => {
      try {
        console.log("Book ID:", id);

        const response = await fetch(`http://localhost:5000/api/books/${id}`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Book not found");
        }

        setBook(data);
        setLoading(false);
      } catch (err) {
        console.error("Book fetch error:", err);
        setError("Could not load book details from server.");
        setLoading(false);
      }
    };

    fetchBook();
  }, [id]);

  // ==============================
  // LOADING
  // ==============================
  if (loading) {
    return (
      <div className="container" style={{ padding: "60px 20px", textAlign: "center" }}>
        <h2 style={{ color: "#1e293b" }}>Loading book details...</h2>
      </div>
    );
  }

  // ==============================
  // ERROR
  // ==============================
  if (error || !book) {
    return (
      <div className="container" style={{ padding: "60px 20px", textAlign: "center" }}>
        <h2 style={{ color: "#e11d48", marginBottom: "20px" }}>{error || "Book not found"}</h2>
        <Link to="/books" className="btn btn-primary">
          Back to Books
        </Link>
      </div>
    );
  }

  const coverImage = getBookCoverUrl(book, "L");

  const handleAddToCart = () => {
    dispatch(addToCart(book));
    alert(`"${book.title}" has been added to your cart!`);
  };

  const handleBuyNowAmazonPay = () => {
    dispatch(addToCart(book));
    navigate("/cart");
  };

  return (
    <div className="container" style={{ padding: "40px 0" }}>
      <Link
        to="/books"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "6px",
          color: "#0284c7",
          fontWeight: "600",
          marginBottom: "20px",
          textDecoration: "none"
        }}
      >
        ← Back to Books Catalog
      </Link>

      <div
        className="book-details"
        style={{
          display: "grid",
          gridTemplateColumns: "320px 1fr",
          gap: "40px",
          background: "#ffffff",
          padding: "36px",
          borderRadius: "14px",
          boxShadow: "0 4px 20px rgba(0, 0, 0, 0.08)",
          color: "#1e293b"
        }}
      >
        {/* BOOK COVER COLUMN */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center"
          }}
        >
          <div
            style={{
              width: "100%",
              height: "440px",
              background: "#f1f5f9",
              borderRadius: "10px",
              overflow: "hidden",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 8px 18px rgba(0,0,0,0.1)",
              border: "1px solid #e2e8f0"
            }}
          >
            <img
              src={coverImage}
              alt={book.title}
              onError={(e) => handleBookImageError(e, book)}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "contain",
                padding: "12px"
              }}
            />
          </div>

          {book.isbn && (
            <span
              style={{
                marginTop: "12px",
                fontSize: "13px",
                fontWeight: "700",
                color: "#000000",
                fontFamily: "monospace",
                background: "#f1f5f9",
                padding: "6px 12px",
                borderRadius: "6px",
                border: "1px solid #cbd5e1"
              }}
            >
              ISBN: {book.isbn}
            </span>
          )}
        </div>

        {/* BOOK INFORMATION COLUMN */}
        <div style={{ color: "#000000" }}>
          <h1
            style={{
              fontSize: "32px",
              fontWeight: "900",
              color: "#000000",
              lineHeight: "1.25",
              marginBottom: "10px"
            }}
          >
            {book.title}
          </h1>

          <h3
            style={{
              fontSize: "19px",
              fontWeight: "600",
              color: "#000000",
              marginBottom: "18px"
            }}
          >
            By <span style={{ color: "#000000", fontWeight: "800" }}>{book.author || "Unknown Author"}</span>
          </h3>

          {/* PRICE & STOCK BANNER */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "20px",
              background: "#f8fafc",
              padding: "16px 20px",
              borderRadius: "10px",
              border: "2px solid #e2e8f0",
              marginBottom: "24px"
            }}
          >
            <div>
              <span style={{ fontSize: "12px", color: "#000000", display: "block", textTransform: "uppercase", fontWeight: "900" }}>
                Price
              </span>
              <span style={{ fontSize: "28px", fontWeight: "900", color: "#000000" }}>
                ₹{book.price || 499}
              </span>
            </div>

            <div style={{ borderLeft: "2px solid #cbd5e1", paddingLeft: "20px" }}>
              <span style={{ fontSize: "12px", color: "#000000", display: "block", textTransform: "uppercase", fontWeight: "900" }}>
                Availability
              </span>
              <span style={{ fontSize: "16px", fontWeight: "800", color: "#000000" }}>
                {(book.stock ?? 10) > 0 ? `In Stock (${book.stock ?? 10} available)` : "Out of Stock"}
              </span>
            </div>

            <div style={{ borderLeft: "2px solid #cbd5e1", paddingLeft: "20px" }}>
              <span style={{ fontSize: "12px", color: "#000000", display: "block", textTransform: "uppercase", fontWeight: "900" }}>
                Rating
              </span>
              <span style={{ fontSize: "16px", fontWeight: "800", color: "#000000" }}>
                ⭐ {book.rating || 4.5} / 5.0
              </span>
            </div>
          </div>

          {/* METADATA GRID */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "12px",
              marginBottom: "24px"
            }}
          >
            <div style={{ background: "#f8fafc", padding: "14px 18px", borderRadius: "8px", border: "2px solid #e2e8f0" }}>
              <strong style={{ display: "block", fontSize: "12px", color: "#000000", textTransform: "uppercase", fontWeight: "900" }}>
                Publisher
              </strong>
              <span style={{ fontSize: "15px", fontWeight: "700", color: "#000000" }}>
                {book.publisher || "Standard Publisher"}
              </span>
            </div>

            <div style={{ background: "#f8fafc", padding: "14px 18px", borderRadius: "8px", border: "2px solid #e2e8f0" }}>
              <strong style={{ display: "block", fontSize: "12px", color: "#000000", textTransform: "uppercase", fontWeight: "900" }}>
                Publication Year
              </strong>
              <span style={{ fontSize: "15px", fontWeight: "700", color: "#000000" }}>
                {book.year || "N/A"}
              </span>
            </div>
          </div>

          {/* DESCRIPTION */}
          <div style={{ marginBottom: "30px" }}>
            <h4
              style={{
                fontSize: "18px",
                fontWeight: "900",
                color: "#000000",
                marginBottom: "10px"
              }}
            >
              About This Book
            </h4>
            <p
              style={{
                fontSize: "16px",
                lineHeight: "1.75",
                color: "#000000",
                fontWeight: "500",
                background: "#f8fafc",
                padding: "18px",
                borderRadius: "8px",
                border: "2px solid #e2e8f0"
              }}
            >
              {book.description ||
                `"${book.title}" is an engaging title by ${book.author || "Unknown Author"}. Available now for online purchase with fast cloud-verified checkout.`}
            </p>
          </div>

          {/* ACTIONS */}
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleAddToCart}
              style={{
                padding: "12px 24px",
                fontSize: "15px",
                fontWeight: "700",
                background: "#2c3e50",
                color: "#ffffff"
              }}
            >
              🛒 Add to Cart
            </button>

            <button
              type="button"
              onClick={handleBuyNowAmazonPay}
              className="btn btn-warning"
              style={{
                backgroundColor: "#ffd814",
                border: "1px solid #fcd200",
                color: "#0f1111",
                fontWeight: "700",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "12px 24px",
                fontSize: "15px"
              }}
            >
              🟡 Buy with Amazon Pay
            </button>

            <a
              href={getAmazonBookUrl(book)}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                fontSize: "13px",
                color: "#007185",
                textDecoration: "underline",
                padding: "8px 12px"
              }}
            >
              Search on Amazon.in ↗
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookDetails;