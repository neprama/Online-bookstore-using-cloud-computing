import React from "react";
import { Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import { addToCart } from "../../reducers/cart";
import { setAlert } from "../../actions/alert";
import { getAmazonBookUrl } from "../../utils/amazonLinks";
import { getBookCoverUrl, handleBookImageError } from "../../utils/bookCovers";

const BookCard = ({ book }) => {
  const dispatch = useDispatch();
  const amazonUrl = getAmazonBookUrl(book);
  const coverUrl = getBookCoverUrl(book, "M");

  const handleAdd = (e) => {
    e.preventDefault();
    dispatch(addToCart(book));
    dispatch(setAlert(`"${book.title}" added to cart!`, "success"));
  };

  return (
    <div
      className="book-card"
      style={{
        background: "#ffffff",
        borderRadius: "10px",
        overflow: "hidden",
        boxShadow: "0 2px 10px rgba(0, 0, 0, 0.08)",
        display: "flex",
        flexDirection: "column",
        height: "100%"
      }}
    >
      <div
        style={{
          width: "100%",
          height: "260px",
          background: "#f1f5f9",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden"
        }}
      >
        <img
          src={coverUrl}
          alt={book.title}
          onError={(e) => handleBookImageError(e, book)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "contain",
            padding: "8px"
          }}
        />
      </div>

      <div
        className="book-card-content"
        style={{
          padding: "16px",
          display: "flex",
          flexDirection: "column",
          flex: 1,
          justifyContent: "space-between",
          color: "#1e293b"
        }}
      >
        <div>
          <h3
            style={{
              fontSize: "16px",
              fontWeight: "800",
              color: "#000000",
              lineHeight: "1.3",
              marginBottom: "6px",
              height: "42px",
              overflow: "hidden",
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical"
            }}
            title={book.title}
          >
            {book.title}
          </h3>

          <p style={{ margin: "4px 0", fontSize: "13px", color: "#000000", fontWeight: "500" }}>
            <strong style={{ color: "#000000", fontWeight: "800" }}>Author:</strong> {book.author || "Unknown Author"}
          </p>

          <p style={{ margin: "4px 0", fontSize: "13px", color: "#000000", fontWeight: "500" }}>
            <strong style={{ color: "#000000", fontWeight: "800" }}>Rating:</strong> ⭐ {book.rating || 4.5}
          </p>

          <p style={{ margin: "6px 0 12px", fontSize: "17px", fontWeight: "800", color: "#000000" }}>
            ₹{book.price || 499}
          </p>
        </div>

        <div style={{ display: "flex", gap: "6px", flexDirection: "column" }}>
          <div style={{ display: "flex", gap: "6px" }}>
            <Link
              to={`/books/${book._id}`}
              className="btn btn-light"
              style={{
                flex: 1,
                textAlign: "center",
                padding: "8px",
                fontSize: "13px",
                color: "#000000",
                fontWeight: "700",
                background: "#e2e8f0",
                border: "1px solid #cbd5e1"
              }}
            >
              Details
            </Link>

            <button
              type="button"
              onClick={handleAdd}
              className="btn btn-primary"
              style={{
                flex: 1,
                padding: "8px",
                fontSize: "13px",
                fontWeight: "600"
              }}
            >
              🛒 Add to Cart
            </button>
          </div>

          <a
            href={amazonUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              fontSize: "12px",
              color: "#007185",
              textAlign: "center",
              marginTop: "4px",
              textDecoration: "underline"
            }}
          >
            Search on Amazon.in ↗
          </a>
        </div>
      </div>
    </div>
  );
};

export default BookCard;