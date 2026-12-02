import React from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { addToCart } from "../../reducers/cart";
import { setAlert } from "../../actions/alert";
import { getAmazonBookUrl } from "../../utils/amazonLinks";
import { getBookCoverUrl, handleBookImageError } from "../../utils/bookCovers";
import { getGenreBadgeStyle } from "../../utils/genres";

const BookCard = ({ book }) => {
  const dispatch = useDispatch();
  const amazonUrl = getAmazonBookUrl(book);
  const coverUrl = getBookCoverUrl(book, "M");

  const cartItems = useSelector((state) => state.cart.items);
  const itemInCart = cartItems.find((item) => item._id === book._id);
  const qtyInCart = itemInCart ? itemInCart.quantity : 0;
  const availableStock = book.stock !== undefined ? Number(book.stock) : 10;
  const isOutOfStock = availableStock <= 0;
  const isMaxReached = qtyInCart >= availableStock;

  const handleAdd = (e) => {
    e.preventDefault();

    if (isOutOfStock) {
      dispatch(setAlert(`"${book.title}" is out of stock!`, "danger"));
      return;
    }

    if (isMaxReached) {
      dispatch(
        setAlert(
          `Cannot add more: All ${availableStock} available copies of "${book.title}" are already in your cart!`,
          "danger"
        )
      );
      return;
    }

    dispatch(addToCart(book));
    dispatch(
      setAlert(
        `"${book.title}" added to cart! (${qtyInCart + 1}/${availableStock} in cart)`,
        "success"
      )
    );
  };

  return (
    <div
      className="book-card dark-book-card"
      style={{
        background: "#0f172a",
        border: "1px solid #1e293b",
        borderRadius: "10px",
        overflow: "hidden",
        boxShadow: "0 4px 18px rgba(0, 0, 0, 0.45)",
        display: "flex",
        flexDirection: "column",
        height: "100%"
      }}
    >
      {/* BOOK COVER CONTAINER */}
      <Link
        to={`/books/${book._id}`}
        style={{
          width: "100%",
          height: "245px",
          background: "#162033",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          borderBottom: "1px solid #1e293b"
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
            padding: "10px",
            background: "transparent"
          }}
        />
      </Link>

      {/* CARD CONTENT */}
      <div
        className="book-card-content"
        style={{
          padding: "16px",
          display: "flex",
          flexDirection: "column",
          flex: 1,
          justifyContent: "space-between",
          color: "#f8fafc"
        }}
      >
        <div>
          {book.genre && (
            <div style={{ marginBottom: "8px" }}>
              <span
                style={{
                  display: "inline-block",
                  fontSize: "11px",
                  fontWeight: "800",
                  padding: "3px 9px",
                  borderRadius: "12px",
                  border: "1px solid",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  ...getGenreBadgeStyle(book.genre)
                }}
              >
                {book.genre}
              </span>
            </div>
          )}

          <Link to={`/books/${book._id}`} style={{ textDecoration: "none" }}>
            <h3
              style={{
                fontSize: "16px",
                fontWeight: "700",
                color: "#ffffff",
                lineHeight: "1.35",
                marginBottom: "8px",
                height: "44px",
                overflow: "hidden",
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical"
              }}
              title={book.title}
            >
              {book.title}
            </h3>
          </Link>

          <p
            style={{
              margin: "4px 0",
              fontSize: "13.5px",
              color: "#cbd5e1",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis"
            }}
            title={book.author || "Unknown Author"}
          >
            <strong style={{ color: "#f8fafc", fontWeight: "700" }}>By:</strong>{" "}
            {book.author || "Unknown Author"}
          </p>

          <p style={{ margin: "4px 0", fontSize: "13.5px", color: "#fde047", fontWeight: "600" }}>
            ⭐ {book.rating || 4.5}
          </p>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              margin: "10px 0 12px"
            }}
          >
            <span style={{ fontSize: "19px", fontWeight: "800", color: "#38bdf8" }}>
              ₹{book.price || 499}
            </span>
            <span
              style={{
                fontSize: "12.5px",
                fontWeight: "700",
                color: isOutOfStock ? "#f87171" : availableStock <= 3 ? "#fbbf24" : "#4ade80"
              }}
            >
              {isOutOfStock ? "Out of Stock" : `In Stock: ${availableStock}`}
            </span>
          </div>
        </div>

        {/* ACTIONS */}
        <div style={{ display: "flex", gap: "8px", flexDirection: "column" }}>
          <div style={{ display: "flex", gap: "8px" }}>
            <Link
              to={`/books/${book._id}`}
              className="btn btn-light book-card-action-btn"
              style={{
                flex: 1,
                textAlign: "center",
                padding: "9px 8px",
                fontFamily: "'Playfair Display', Georgia, 'Times New Roman', serif",
                fontSize: "14.5px",
                color: "#f8fafc",
                fontWeight: "600",
                letterSpacing: "0.01em",
                background: "#1e293b",
                border: "1px solid #334155",
                borderRadius: "6px",
                marginRight: 0
              }}
            >
              Details
            </Link>

            <button
              type="button"
              onClick={handleAdd}
              disabled={isOutOfStock || isMaxReached}
              className="btn btn-primary book-card-action-btn"
              style={{
                flex: 1.3,
                padding: "9px 8px",
                fontFamily: "'Playfair Display', Georgia, 'Times New Roman', serif",
                fontSize: "14.5px",
                fontWeight: "700",
                letterSpacing: "0.01em",
                background: isOutOfStock ? "#334155" : isMaxReached ? "#1e40af" : "#2563eb",
                border: "1px solid #3b82f6",
                borderRadius: "6px",
                color: "#ffffff",
                cursor: isOutOfStock || isMaxReached ? "not-allowed" : "pointer",
                opacity: isOutOfStock || isMaxReached ? 0.7 : 1,
                marginRight: 0
              }}
              title={
                isOutOfStock
                  ? "Book is currently out of stock"
                  : isMaxReached
                  ? "Maximum available copies in cart"
                  : "Add to cart"
              }
            >
              {isOutOfStock ? "Out of Stock" : isMaxReached ? `In Cart (${qtyInCart})` : "🛒 Add"}
            </button>
          </div>

          <a
            href={amazonUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              fontSize: "12.5px",
              color: "#60a5fa",
              textAlign: "center",
              marginTop: "2px",
              fontWeight: "600",
              textDecoration: "underline"
            }}
          >
            View on Amazon.in ↗
          </a>
        </div>
      </div>
    </div>
  );
};

export default BookCard;
