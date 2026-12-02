import React, { useEffect, useState, useRef } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { addToCart } from "../../reducers/cart";
import { getAmazonBookUrl } from "../../utils/amazonLinks";
import { getBookCoverUrl, handleBookImageError } from "../../utils/bookCovers";
import { getGenreBadgeStyle } from "../../utils/genres";
import { apiUrl } from "../../utils/api";
import "./BookDetails.css";

const REVIEWS_PER_PAGE = 5;

const BookDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const cartItems = useSelector((state) => state.cart.items);
  const reviewsSectionRef = useRef(null);

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Paginated reviews state (5 per page)
  const [reviews, setReviews] = useState([]);
  const [totalReviews, setTotalReviews] = useState(0);
  const [reviewPage, setReviewPage] = useState(1);
  const [reviewTotalPages, setReviewTotalPages] = useState(1);
  const [loadingReviews, setLoadingReviews] = useState(false);

  useEffect(() => {
    const fetchBook = async () => {
      try {
        setLoading(true);
        const response = await fetch(apiUrl(`/api/books/${id}`));
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Book not found");
        }

        setBook(data);
        setReviews(Array.isArray(data.reviews) ? data.reviews : []);
        const count =
          typeof data.reviewCount === "number"
            ? data.reviewCount
            : Array.isArray(data.reviews)
            ? data.reviews.length
            : 0;
        setTotalReviews(count);
        setReviewPage(1);
        setReviewTotalPages(Math.max(1, Math.ceil(count / REVIEWS_PER_PAGE)));
        setLoading(false);
      } catch (err) {
        console.error("Book fetch error:", err);
        setError("Could not load book details from server.");
        setLoading(false);
      }
    };

    fetchBook();
  }, [id]);

  const handleReviewPageChange = async (nextPage) => {
    if (nextPage < 1 || nextPage > reviewTotalPages || nextPage === reviewPage) {
      return;
    }

    try {
      setLoadingReviews(true);
      const response = await fetch(
        apiUrl(`/api/books/${id}/reviews?page=${nextPage}&limit=${REVIEWS_PER_PAGE}`)
      );
      const data = await response.json();

      if (response.ok) {
        setReviews(Array.isArray(data.reviews) ? data.reviews : []);
        setReviewPage(data.page || nextPage);
        setTotalReviews(
          typeof data.totalReviews === "number" ? data.totalReviews : totalReviews
        );
        setReviewTotalPages(data.totalPages || reviewTotalPages);

        if (reviewsSectionRef.current) {
          reviewsSectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
    } catch (err) {
      console.error("Error loading reviews page:", err);
    } finally {
      setLoadingReviews(false);
    }
  };

  // ==============================
  // LOADING
  // ==============================
  if (loading) {
    return (
      <div className="container" style={{ padding: "60px 20px", textAlign: "center" }}>
        <h2 style={{ color: "#ffffff", fontSize: "24px" }}>Loading book details...</h2>
      </div>
    );
  }

  // ==============================
  // ERROR
  // ==============================
  if (error || !book) {
    return (
      <div className="container" style={{ padding: "60px 20px", textAlign: "center" }}>
        <h2 style={{ color: "#f87171", marginBottom: "20px", fontSize: "22px" }}>{error || "Book not found"}</h2>
        <Link to="/books" className="btn btn-primary">
          Back to Books
        </Link>
      </div>
    );
  }

  const coverImage = getBookCoverUrl(book, "L");

  const itemInCart = cartItems.find((item) => item._id === book?._id);
  const qtyInCart = itemInCart ? itemInCart.quantity : 0;
  const availableStock = book?.stock !== undefined ? Number(book.stock) : 10;
  const isOutOfStock = availableStock <= 0;
  const isMaxReached = qtyInCart >= availableStock;

  const handleAddToCart = () => {
    if (isOutOfStock) {
      alert(`Sorry, "${book.title}" is currently out of stock.`);
      return;
    }
    if (isMaxReached) {
      alert(`Cannot add more: All ${availableStock} copies in stock are already in your cart.`);
      return;
    }
    dispatch(addToCart(book));
    alert(`"${book.title}" added to your cart! (${qtyInCart + 1} of ${availableStock} in cart)`);
  };

  const handleBuyNowAmazonPay = () => {
    if (isOutOfStock) {
      alert(`Sorry, "${book.title}" is currently out of stock.`);
      return;
    }
    if (isMaxReached) {
      navigate("/cart");
      return;
    }
    dispatch(addToCart(book));
    navigate("/cart");
  };

  return (
    <div style={{ padding: "20px 0 50px" }}>
      <Link
        to="/books"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "6px",
          color: "#38bdf8",
          fontSize: "15px",
          fontWeight: "700",
          marginBottom: "20px",
          textDecoration: "none"
        }}
      >
        ← Back to Books Catalog
      </Link>

      <div
        className="book-details dark-book-details"
        style={{
          background: "#0f172a",
          border: "1px solid #1e293b",
          padding: "36px",
          borderRadius: "14px",
          boxShadow: "0 10px 30px rgba(0, 0, 0, 0.5)",
          color: "#f8fafc"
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
              background: "#162033",
              borderRadius: "10px",
              overflow: "hidden",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 8px 20px rgba(0,0,0,0.4)",
              border: "1px solid #334155"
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
                padding: "14px",
                background: "transparent"
              }}
            />
          </div>

          {book.isbn && (
            <span
              style={{
                marginTop: "14px",
                fontSize: "13.5px",
                fontWeight: "700",
                color: "#e2e8f0",
                fontFamily: "monospace",
                background: "#162033",
                padding: "7px 14px",
                borderRadius: "6px",
                border: "1px solid #334155"
              }}
            >
              ISBN: {book.isbn}
            </span>
          )}
        </div>

        {/* BOOK INFORMATION COLUMN */}
        <div style={{ color: "#f8fafc" }}>
          {book.genre && (
            <div style={{ marginBottom: "12px" }}>
              <span
                style={{
                  display: "inline-block",
                  fontSize: "12.5px",
                  fontWeight: "800",
                  padding: "4px 12px",
                  borderRadius: "20px",
                  border: "1.5px solid",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  ...getGenreBadgeStyle(book.genre)
                }}
              >
                {book.genre}
              </span>
            </div>
          )}

          <h1
            style={{
              fontSize: "32px",
              fontWeight: "800",
              color: "#ffffff",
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
              color: "#cbd5e1",
              marginBottom: "22px"
            }}
          >
            By <span style={{ color: "#ffffff", fontWeight: "700" }}>{book.author || "Unknown Author"}</span>
          </h3>

          {/* PRICE & STOCK BANNER */}
          <div
            className="details-price-banner"
            style={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "24px",
              background: "#162033",
              padding: "18px 22px",
              borderRadius: "10px",
              border: "1px solid #334155",
              marginBottom: "24px"
            }}
          >
            <div>
              <span style={{ fontSize: "12px", color: "#94a3b8", display: "block", textTransform: "uppercase", fontWeight: "700", marginBottom: "4px" }}>
                Price
              </span>
              <span style={{ fontSize: "30px", fontWeight: "800", color: "#38bdf8" }}>
                ₹{book.price || 499}
              </span>
            </div>

            <div style={{ borderLeft: "1px solid #334155", paddingLeft: "24px" }}>
              <span style={{ fontSize: "12px", color: "#94a3b8", display: "block", textTransform: "uppercase", fontWeight: "700", marginBottom: "4px" }}>
                Availability
              </span>
              <span
                style={{
                  fontSize: "16px",
                  fontWeight: "700",
                  color: isOutOfStock ? "#f87171" : "#4ade80"
                }}
              >
                {(book.stock ?? 10) > 0 ? `In Stock (${book.stock ?? 10} available)` : "Out of Stock"}
              </span>
            </div>

            <div style={{ borderLeft: "1px solid #334155", paddingLeft: "24px" }}>
              <span style={{ fontSize: "12px", color: "#94a3b8", display: "block", textTransform: "uppercase", fontWeight: "700", marginBottom: "4px" }}>
                Rating
              </span>
              <span style={{ fontSize: "16px", fontWeight: "700", color: "#fde047" }}>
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
            <div style={{ background: "#162033", padding: "14px 18px", borderRadius: "8px", border: "1px solid #334155" }}>
              <strong style={{ display: "block", fontSize: "12px", color: "#94a3b8", textTransform: "uppercase", fontWeight: "700", marginBottom: "4px" }}>
                Publisher
              </strong>
              <span style={{ fontSize: "15px", fontWeight: "700", color: "#ffffff" }}>
                {book.publisher || "Standard Publisher"}
              </span>
            </div>

            <div style={{ background: "#162033", padding: "14px 18px", borderRadius: "8px", border: "1px solid #334155" }}>
              <strong style={{ display: "block", fontSize: "12px", color: "#94a3b8", textTransform: "uppercase", fontWeight: "700", marginBottom: "4px" }}>
                Publication Year
              </strong>
              <span style={{ fontSize: "15px", fontWeight: "700", color: "#ffffff" }}>
                {book.year || "N/A"}
              </span>
            </div>
          </div>

          {/* DESCRIPTION */}
          <div style={{ marginBottom: "30px" }}>
            <h4
              style={{
                fontSize: "18px",
                fontWeight: "800",
                color: "#ffffff",
                marginBottom: "10px"
              }}
            >
              About This Book
            </h4>
            <p
              style={{
                fontSize: "15.5px",
                lineHeight: "1.75",
                color: "#e2e8f0",
                background: "#162033",
                padding: "18px",
                borderRadius: "8px",
                border: "1px solid #334155"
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
              disabled={isOutOfStock || isMaxReached}
              style={{
                padding: "13px 26px",
                fontSize: "15.5px",
                fontWeight: "700",
                background: isOutOfStock ? "#334155" : isMaxReached ? "#1e40af" : "#2563eb",
                border: "1px solid #3b82f6",
                borderRadius: "8px",
                boxShadow: "0 4px 12px rgba(37, 99, 235, 0.35)",
                color: "#ffffff",
                cursor: isOutOfStock || isMaxReached ? "not-allowed" : "pointer",
                opacity: isOutOfStock || isMaxReached ? 0.7 : 1
              }}
            >
              {isOutOfStock ? "Out of Stock" : isMaxReached ? `In Cart (${qtyInCart})` : "🛒 Add to Cart"}
            </button>

            <button
              type="button"
              onClick={handleBuyNowAmazonPay}
              disabled={isOutOfStock}
              className="btn btn-warning"
              style={{
                backgroundColor: isOutOfStock ? "#334155" : "#ffd814",
                border: isOutOfStock ? "1px solid #475569" : "1px solid #fcd200",
                color: isOutOfStock ? "#94a3b8" : "#0f1111",
                fontWeight: "700",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "13px 24px",
                fontSize: "15.5px",
                borderRadius: "8px",
                cursor: isOutOfStock ? "not-allowed" : "pointer",
                opacity: isOutOfStock ? 0.6 : 1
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
                fontSize: "14px",
                fontWeight: "600",
                color: "#60a5fa",
                textDecoration: "underline",
                padding: "8px 12px"
              }}
            >
              Search on Amazon.in ↗
            </a>
          </div>
        </div>
      </div>

      {/* =========================================
          CUSTOMER REVIEWS SECTION (5 PER PAGE, MONA SANS)
      ========================================= */}
      <div className="book-reviews-section" ref={reviewsSectionRef}>
        <div className="reviews-header">
          <div>
            <h2 className="reviews-title">Customer Reviews</h2>
            {totalReviews > REVIEWS_PER_PAGE && (
              <p className="reviews-page-info">
                Showing {(reviewPage - 1) * REVIEWS_PER_PAGE + 1} –{" "}
                {Math.min(reviewPage * REVIEWS_PER_PAGE, totalReviews)} of{" "}
                {totalReviews} reviews (Page {reviewPage} of {reviewTotalPages})
              </p>
            )}
          </div>
          <span className="reviews-count-badge">
            {totalReviews > 0
              ? `${totalReviews} ${totalReviews === 1 ? "Review" : "Reviews"}`
              : "0 Reviews"}
          </span>
        </div>

        {loadingReviews ? (
          <div className="reviews-empty">Loading reviews page {reviewPage}...</div>
        ) : reviews.length > 0 ? (
          <>
            <div className="reviews-list">
              {reviews.map((rev, index) => {
                const name = rev.reviewerName || "Amazon Customer";
                const initial = name.charAt(0).toUpperCase();
                const formattedDate = rev.reviewDate
                  ? new Date(rev.reviewDate).toLocaleDateString("en-IN", {
                      year: "numeric",
                      month: "short",
                      day: "numeric"
                    })
                  : null;

                return (
                  <div key={rev._id || index} className="book-review-card">
                    <div className="review-card-top">
                      <div className="reviewer-identity">
                        <div className="reviewer-avatar">{initial}</div>
                        <span className="reviewer-name">{name}</span>
                      </div>

                      <div className="review-meta-right">
                        <span className="review-rating-pill">
                          ⭐ {rev.rating !== undefined ? rev.rating : 5} / 5
                        </span>
                        {formattedDate && (
                          <span className="review-date">{formattedDate}</span>
                        )}
                      </div>
                    </div>

                    {rev.summary && (
                      <h4 className="review-summary">{rev.summary}</h4>
                    )}

                    {rev.text && <p className="review-text">{rev.text}</p>}

                    {rev.helpfulness && rev.helpfulness !== "0/0" && (
                      <div className="review-helpfulness">
                        👍 Helpfulness: {rev.helpfulness}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* REVIEW PAGINATION BAR (5 REVIEWS PER PAGE) */}
            {reviewTotalPages > 1 && (
              <div className="reviews-pagination-bar">
                <button
                  type="button"
                  onClick={() => handleReviewPageChange(reviewPage - 1)}
                  disabled={reviewPage <= 1 || loadingReviews}
                  className="review-page-nav-btn"
                >
                  « Prev
                </button>

                {Array.from({ length: reviewTotalPages }, (_, i) => i + 1)
                  .filter(
                    (p) =>
                      p === 1 ||
                      p === reviewTotalPages ||
                      (p >= reviewPage - 2 && p <= reviewPage + 2)
                  )
                  .map((pageNum, idx, arr) => {
                    const prev = arr[idx - 1];
                    const showEllipsis = prev && pageNum - prev > 1;

                    return (
                      <React.Fragment key={pageNum}>
                        {showEllipsis && (
                          <span className="review-page-ellipsis">…</span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleReviewPageChange(pageNum)}
                          disabled={loadingReviews}
                          className={`review-page-num-btn ${
                            pageNum === reviewPage ? "active" : ""
                          }`}
                        >
                          {pageNum}
                        </button>
                      </React.Fragment>
                    );
                  })}

                <button
                  type="button"
                  onClick={() => handleReviewPageChange(reviewPage + 1)}
                  disabled={reviewPage >= reviewTotalPages || loadingReviews}
                  className="review-page-nav-btn"
                >
                  Next »
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="reviews-empty">
            No customer reviews available for this book in the database yet.
          </div>
        )}
      </div>
    </div>
  );
};

export default BookDetails;