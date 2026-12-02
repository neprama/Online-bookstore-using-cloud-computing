import React, { useState, useEffect, Fragment } from "react";
import { Link } from "react-router-dom";
import BookCard from "./books/BookCard";
import { GENRES } from "../utils/genres";
import "./Landing.css";
import showcase from "../img/showcase.jpg";

const Landing = () => {
  const token = localStorage.getItem("token");

  const [featuredBooks, setFeaturedBooks] = useState([]);
  const [newestBooks, setNewestBooks] = useState([]);
  const [spotlightBooks, setSpotlightBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingSpotlight, setLoadingSpotlight] = useState(false);
  const [booksError, setBooksError] = useState("");
  const [selectedGenre, setSelectedGenre] = useState("SciFi");

  const fetchHomeShelves = async () => {
    try {
      setBooksError("");
      setLoading(true);

      const [featRes, newRes] = await Promise.all([
        fetch("http://localhost:5000/api/books?limit=10&featured=true"),
        fetch("http://localhost:5000/api/books?limit=10&sort=newest")
      ]);

      const featText = await featRes.text();
      const newText = await newRes.text();

      let featData;
      let newData;
      try {
        featData = JSON.parse(featText);
        newData = JSON.parse(newText);
      } catch (_) {
        throw new Error(
          "Backend returned an unexpected response. Make sure the backend server is running on port 5000."
        );
      }

      if (!featRes.ok) {
        throw new Error(featData.message || `Server error (${featRes.status})`);
      }

      setFeaturedBooks(Array.isArray(featData) ? featData : []);
      setNewestBooks(Array.isArray(newData) ? newData : []);
    } catch (err) {
      console.error("Error loading homepage books:", err);
      const isNetworkError =
        err instanceof TypeError ||
        (err.message && err.message.toLowerCase().includes("failed to fetch"));
      setBooksError(
        isNetworkError
          ? "Cannot reach backend server at http://localhost:5000. Start the backend server (cd server && npm start) and try again."
          : err.message || "Unable to load books from server."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHomeShelves();
  }, []);

  // Fetch real books for the selected genre spotlight shelf
  useEffect(() => {
    const fetchGenreShelf = async () => {
      try {
        setLoadingSpotlight(true);
        const query =
          selectedGenre === "All"
            ? "limit=10"
            : `genre=${encodeURIComponent(selectedGenre)}&limit=100`;
        const res = await fetch(`http://localhost:5000/api/books?${query}`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) {
            setSpotlightBooks(data.slice(0, 10));
          }
        }
      } catch (err) {
        console.error("Error loading genre spotlight:", err);
      } finally {
        setLoadingSpotlight(false);
      }
    };

    fetchGenreShelf();
  }, [selectedGenre]);

  return (
    <Fragment>
      {/* =========================================
          1. HERO BANNER (Bookswagon-style full showcase)
      ========================================= */}
      <section
        className="landing"
        style={{
          backgroundImage: `url(${showcase})`
        }}
      >
        <div className="landing-overlay"></div>

        <div className="landing-content">
          <span className="landing-eyebrow">📚 Online Cloud Bookstore</span>
          <h1>Discover Your Next Favorite Book</h1>

          <p>
            Browse books across Sci-Fi, Fantasy, Business, Self Help, Mystery, and Fiction.
            Check live stock availability and pay securely via Amazon Pay or Razorpay.
          </p>

          <div className="landing-buttons">
            <Link to="/books" className="btn btn-primary hero-primary-btn">
              📚 Browse Full Catalog
            </Link>

            {token ? (
              <Link to="/profile" className="btn hero-secondary-btn">
                👤 My Orders & Account
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn hero-secondary-btn">
                  Sign Up
                </Link>
                <Link to="/login" className="btn hero-secondary-btn">
                  Login
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* =========================================
          2. TRUST & CAPABILITY ICON STRIP
      ========================================= */}
      <section className="home-highlights-strip">
        <div className="highlight-tile">
          <span className="highlight-icon">📦</span>
          <div>
            <h4>Live Stock Verification</h4>
            <p>Real-time inventory checked at checkout</p>
          </div>
        </div>

        <div className="highlight-tile">
          <span className="highlight-icon">🟡</span>
          <div>
            <h4>Amazon Pay Checkout</h4>
            <p>Fast wallet, UPI & saved cards flow</p>
          </div>
        </div>

        <div className="highlight-tile">
          <span className="highlight-icon">⚡</span>
          <div>
            <h4>Razorpay Gateway</h4>
            <p>UPI, Debit/Credit Cards & Net Banking</p>
          </div>
        </div>

        <Link to={token ? "/profile" : "/books"} className="highlight-tile highlight-link">
          <span className="highlight-icon">☁️</span>
          <div>
            <h4>Cloud Order Sync</h4>
            <p>{token ? "View your order history ➔" : "Browse cloud book library ➔"}</p>
          </div>
        </Link>
      </section>

      {/* =========================================
          3. SHOP BY CATEGORY ICON ROW
      ========================================= */}
      <section className="home-section">
        <div className="shelf-header">
          <div>
            <h2 className="shelf-title">Browse by Category</h2>
            <p className="shelf-subtitle">Jump straight into a genre from our catalog</p>
          </div>
          <Link to="/books" className="shelf-view-all">
            View All Books ➔
          </Link>
        </div>

        <div className="category-icon-grid">
          {GENRES.map((genre) => {
            const target =
              genre.id === "All"
                ? "/books"
                : `/books?genre=${encodeURIComponent(genre.id)}`;
            return (
              <Link key={genre.id} to={target} className="category-icon-card">
                <div className="category-icon-circle">{genre.icon}</div>
                <span className="category-icon-label">{genre.label}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ERROR / LOADING BANNER FOR BOOK SHELVES */}
      {booksError && (
        <section className="home-error-box">
          <h3>Unable to load books</h3>
          <p>{booksError}</p>
          <button type="button" onClick={fetchHomeShelves} className="btn btn-primary">
            Retry Loading Books
          </button>
        </section>
      )}

      {/* =========================================
          4. SHELF 1: POPULAR & TOP RATED BOOKS
      ========================================= */}
      {!booksError && (
        <section className="home-section">
          <div className="shelf-header">
            <div>
              <h2 className="shelf-title">🔥 Bestsellers & Top Rated</h2>
              <p className="shelf-subtitle">Highly rated titles available in stock right now</p>
            </div>
            <Link to="/books?sort=rating" className="shelf-view-all">
              See All Top Rated ➔
            </Link>
          </div>

          {loading ? (
            <div className="shelf-loading">Loading top-rated books...</div>
          ) : featuredBooks.length > 0 ? (
            <div className="books-grid">
              {featuredBooks.slice(0, 10).map((book) => (
                <BookCard key={book._id} book={book} />
              ))}
            </div>
          ) : (
            <div className="shelf-empty">No featured books found.</div>
          )}
        </section>
      )}

      {/* =========================================
          5. SHELF 2: NEW RELEASES
      ========================================= */}
      {!booksError && (
        <section className="home-section">
          <div className="shelf-header">
            <div>
              <h2 className="shelf-title">🆕 New Releases & Recent Titles</h2>
              <p className="shelf-subtitle">Latest publication years from our cloud catalog</p>
            </div>
            <Link to="/books?sort=newest" className="shelf-view-all">
              See All New Releases ➔
            </Link>
          </div>

          {loading ? (
            <div className="shelf-loading">Loading new releases...</div>
          ) : newestBooks.length > 0 ? (
            <div className="books-grid">
              {newestBooks.slice(0, 10).map((book) => (
                <BookCard key={book._id} book={book} />
              ))}
            </div>
          ) : (
            <div className="shelf-empty">No recent books available.</div>
          )}
        </section>
      )}

      {/* =========================================
          6. SHELF 3: GENRE SPOTLIGHT
      ========================================= */}
      {!booksError && (
        <section className="home-section">
          <div className="shelf-header">
            <div>
              <h2 className="shelf-title">🎯 Spotlight by Genre</h2>
              <p className="shelf-subtitle">Switch categories to preview matching books immediately</p>
            </div>
            <Link
              to={
                selectedGenre === "All"
                  ? "/books"
                  : `/books?genre=${encodeURIComponent(selectedGenre)}`
              }
              className="shelf-view-all"
            >
              Browse More {selectedGenre === "All" ? "Books" : selectedGenre} ➔
            </Link>
          </div>

          <div className="spotlight-tabs">
            {GENRES.map((genre) => {
              const isActive = selectedGenre.toLowerCase() === genre.id.toLowerCase();
              return (
                <button
                  key={genre.id}
                  type="button"
                  onClick={() => setSelectedGenre(genre.id)}
                  className={`spotlight-tab-btn ${isActive ? "active" : ""}`}
                >
                  <span>{genre.icon}</span>
                  <span>{genre.label}</span>
                </button>
              );
            })}
          </div>

          {loadingSpotlight ? (
            <div className="shelf-loading">Loading {selectedGenre} books...</div>
          ) : spotlightBooks.length > 0 ? (
            <div className="books-grid">
              {spotlightBooks.slice(0, 10).map((book) => (
                <BookCard key={book._id} book={book} />
              ))}
            </div>
          ) : (
            <div className="shelf-empty">
              No books found for this genre in the preview.{" "}
              <Link to="/books" style={{ color: "#38bdf8", textDecoration: "underline" }}>
                Open full catalog
              </Link>
            </div>
          )}
        </section>
      )}
    </Fragment>
  );
};

export default Landing;
