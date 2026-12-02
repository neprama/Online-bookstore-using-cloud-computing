import React, { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import BookCard from "./BookCard";
import "./Books.css";

const Books = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const urlGenre = searchParams.get("genre") || "All";
  const urlSearch = searchParams.get("search") || "";
  const urlSort = searchParams.get("sort") || "default";

  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filter & Sort states synced from URL / Top Navbar
  const [searchQuery, setSearchQuery] = useState(urlSearch);
  const [selectedGenre, setSelectedGenre] = useState(urlGenre);
  const [sortBy, setSortBy] = useState(urlSort);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [isFetchingMore, setIsFetchingMore] = useState(false);

  // Sync state when URL query params change (from Navbar search or category sub-nav)
  useEffect(() => {
    setSelectedGenre(urlGenre);
    setSearchQuery(urlSearch);
    setSortBy(urlSort);
    setCurrentPage(1);
  }, [urlGenre, urlSearch, urlSort]);

  const fetchBooks = useCallback(
    async (limitCount = 250, queryText = "", genreFilter = "All", isInitial = false) => {
      try {
        setError("");
        if (isInitial) setLoading(true);
        else setIsFetchingMore(true);

        const params = new URLSearchParams();
        params.set("limit", String(limitCount));
        if (queryText && queryText.trim()) {
          params.set("search", queryText.trim());
        }
        if (genreFilter && genreFilter !== "All") {
          params.set("genre", genreFilter);
        }

        const response = await fetch(`http://localhost:5000/api/books?${params.toString()}`);
        const text = await response.text();
        let data;
        try {
          data = JSON.parse(text);
        } catch (_) {
          throw new Error(
            `Unexpected non-JSON response (${response.status}). Make sure the backend server is running on port 5000.`
          );
        }

        if (!response.ok) {
          throw new Error(data.message || `Server error (${response.status}) loading books.`);
        }

        if (!Array.isArray(data)) {
          throw new Error("Invalid books payload received from server.");
        }

        setBooks(data);
      } catch (err) {
        console.error("Error loading books:", err);
        const isNetworkError =
          err instanceof TypeError ||
          (err.message && err.message.toLowerCase().includes("failed to fetch"));
        setError(
          isNetworkError
            ? "Cannot reach backend server at http://localhost:5000. Please start the backend server (cd server && npm start) and try again."
            : err.message || "Unable to load books from server."
        );
      } finally {
        setLoading(false);
        setIsFetchingMore(false);
      }
    },
    []
  );

  // Re-fetch when searchQuery or selectedGenre changes so backend returns full genre/search matches
  useEffect(() => {
    fetchBooks(250, searchQuery, selectedGenre, books.length === 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, selectedGenre, fetchBooks]);

  const updateUrlParams = (nextGenre, nextSearch, nextSort) => {
    const params = new URLSearchParams();
    if (nextGenre && nextGenre !== "All") params.set("genre", nextGenre);
    if (nextSearch && nextSearch.trim()) params.set("search", nextSearch.trim());
    if (nextSort && nextSort !== "default") params.set("sort", nextSort);
    setSearchParams(params);
  };

  // Reset all filters
  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedGenre("All");
    setSortBy("default");
    setCurrentPage(1);
    setSearchParams({});
  };

  // Compute filtered & sorted books
  const filteredBooks = books
    .filter((book) => {
      if (selectedGenre !== "All") {
        if (!book.genre || book.genre.toLowerCase() !== selectedGenre.toLowerCase()) {
          return false;
        }
      }

      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const titleMatch = book.title?.toLowerCase().includes(q);
        const authorMatch = book.author?.toLowerCase().includes(q);
        const isbnMatch = book.isbn?.toLowerCase().includes(q);
        const publisherMatch = book.publisher?.toLowerCase().includes(q);
        const genreMatch = book.genre?.toLowerCase().includes(q);

        if (!titleMatch && !authorMatch && !isbnMatch && !publisherMatch && !genreMatch) {
          return false;
        }
      }

      return true;
    })
    .sort((a, b) => {
      const titleA = (a.title || "").trim();
      const titleB = (b.title || "").trim();
      const authorA = (a.author || "").trim();
      const authorB = (b.author || "").trim();

      if (sortBy === "title-asc") {
        return titleA.localeCompare(titleB, undefined, { sensitivity: "base" });
      }
      if (sortBy === "title-desc") {
        return titleB.localeCompare(titleA, undefined, { sensitivity: "base" });
      }
      if (sortBy === "author-asc") {
        return authorA.localeCompare(authorB, undefined, { sensitivity: "base" });
      }
      if (sortBy === "author-desc") {
        return authorB.localeCompare(authorA, undefined, { sensitivity: "base" });
      }
      if (sortBy === "price-low") return (a.price || 0) - (b.price || 0);
      if (sortBy === "price-high") return (b.price || 0) - (a.price || 0);
      if (sortBy === "rating") return (b.rating || 0) - (a.rating || 0);
      if (sortBy === "newest") return (b.year || 0) - (a.year || 0);
      return 0;
    });

  // Calculate pagination
  const totalBooks = filteredBooks.length;
  const isAll = pageSize === "all";
  const numPerPage = isAll ? totalBooks : Number(pageSize);
  const totalPages = isAll ? 1 : Math.max(1, Math.ceil(totalBooks / (numPerPage || 1)));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = isAll ? 0 : (safeCurrentPage - 1) * numPerPage;
  const paginatedBooks = isAll
    ? filteredBooks
    : filteredBooks.slice(startIndex, startIndex + numPerPage);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      window.scrollTo({ top: 140, behavior: "smooth" });
    }
  };

  // Loading screen
  if (loading) {
    return (
      <div className="books-page" style={{ textAlign: "center", padding: "80px 20px" }}>
        <h2 style={{ color: "#ffffff", fontWeight: "800", fontSize: "24px", marginBottom: "8px" }}>
          Loading books...
        </h2>
        <p style={{ color: "#cbd5e1", fontSize: "15px" }}>Connecting to cloud catalog...</p>
      </div>
    );
  }

  // Error screen
  if (error) {
    return (
      <div className="books-page" style={{ textAlign: "center", padding: "80px 20px" }}>
        <h2 style={{ color: "#f87171", fontWeight: "800", fontSize: "24px", marginBottom: "12px" }}>
          Unable to load books
        </h2>
        <p style={{ color: "#e2e8f0", fontSize: "15px", maxWidth: "560px", margin: "0 auto 20px", lineHeight: "1.6" }}>
          {error}
        </p>
        <button
          type="button"
          onClick={() => fetchBooks(250, searchQuery, selectedGenre, true)}
          className="btn btn-primary"
          style={{ padding: "11px 24px", fontSize: "15px", fontWeight: "700" }}
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="books-page">
      {/* HEADER + SORT BAR */}
      <div className="books-header books-header-flex">
        <div>
          <h1>
            {selectedGenre !== "All" ? `${selectedGenre} Books` : "Browse Books Catalog"}
          </h1>
          <p>
            Use the top search bar or category menu to browse across Sci-Fi, Fantasy, Entrepreneurship, Self Help, Fiction, Mystery, and Romance.
          </p>
        </div>

        {/* SORT DROPDOWN */}
        <div className="books-sort-wrap">
          <label htmlFor="catalog-sort" className="sort-label">
            Sort By:
          </label>
          <select
            id="catalog-sort"
            className="sort-select"
            value={sortBy}
            onChange={(e) => {
              const nextSort = e.target.value;
              setSortBy(nextSort);
              setCurrentPage(1);
              updateUrlParams(selectedGenre, searchQuery, nextSort);
            }}
            title="Sort books"
          >
            <option value="default">Featured</option>
            <option value="title-asc">Title: A to Z</option>
            <option value="title-desc">Title: Z to A</option>
            <option value="author-asc">Author: A to Z</option>
            <option value="author-desc">Author: Z to A</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="rating">Rating: Highest First</option>
            <option value="newest">Year: Newest First</option>
          </select>
        </div>
      </div>

      {/* RESULTS INFO BAR */}
      <div className="books-result-info">
        <div>
          <span>Showing </span>
          <strong style={{ color: "#ffffff" }}>
            {totalBooks === 0 ? 0 : startIndex + 1} - {Math.min(startIndex + numPerPage, totalBooks)}
          </strong>
          <span> of </span>
          <strong style={{ color: "#38bdf8" }}>{totalBooks}</strong>
          <span> books</span>
          {selectedGenre !== "All" && (
            <span> in <strong style={{ color: "#d2ff00" }}>{selectedGenre}</strong></span>
          )}
          {searchQuery && (
            <span> matching "<strong style={{ color: "#ffffff" }}>{searchQuery}</strong>"</span>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px" }}>
            <span style={{ color: "#cbd5e1" }}>Per page:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(e.target.value === "all" ? "all" : Number(e.target.value));
                setCurrentPage(1);
              }}
              style={{
                background: "#0f172a",
                color: "#ffffff",
                border: "1px solid #334155",
                borderRadius: "6px",
                padding: "6px 10px",
                fontSize: "14px",
                fontWeight: "600",
                cursor: "pointer"
              }}
            >
              <option value={20}>20</option>
              <option value={40}>40</option>
              <option value={80}>80</option>
              <option value="all">All</option>
            </select>
          </div>

          {books.length < 500 && !searchQuery && (
            <button
              type="button"
              onClick={() => fetchBooks(500, searchQuery, selectedGenre, false)}
              disabled={isFetchingMore}
              style={{
                background: "rgba(37, 99, 235, 0.22)",
                border: "1px solid #3b82f6",
                color: "#93c5fd",
                padding: "6px 12px",
                borderRadius: "6px",
                fontSize: "13px",
                fontWeight: "700",
                cursor: isFetchingMore ? "wait" : "pointer"
              }}
            >
              {isFetchingMore ? "Loading..." : "⚡ Load 500 Books"}
            </button>
          )}

          {(selectedGenre !== "All" || searchQuery || sortBy !== "default") && (
            <button
              type="button"
              onClick={handleResetFilters}
              style={{
                background: "none",
                border: "none",
                color: "#f87171",
                fontSize: "14px",
                fontWeight: "700",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "4px"
              }}
            >
              ✕ Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* BOOKS GRID */}
      {paginatedBooks.length > 0 ? (
        <>
          <div className="books-grid">
            {paginatedBooks.map((book) => (
              <BookCard key={book._id} book={book} />
            ))}
          </div>

          {/* PAGINATION CONTROLS */}
          {!isAll && totalPages > 1 && (
            <div className="pagination-bar">
              <button
                type="button"
                onClick={() => handlePageChange(safeCurrentPage - 1)}
                disabled={safeCurrentPage <= 1}
                className="page-nav-btn"
              >
                « Prev
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter((p) => {
                  return (
                    p === 1 ||
                    p === totalPages ||
                    (p >= safeCurrentPage - 2 && p <= safeCurrentPage + 2)
                  );
                })
                .map((pageNum, idx, arr) => {
                  const prev = arr[idx - 1];
                  const showEllipsis = prev && pageNum - prev > 1;

                  return (
                    <React.Fragment key={pageNum}>
                      {showEllipsis && (
                        <span style={{ color: "#94a3b8", padding: "0 4px" }}>…</span>
                      )}
                      <button
                        type="button"
                        onClick={() => handlePageChange(pageNum)}
                        className={`page-num-btn ${pageNum === safeCurrentPage ? "active" : ""}`}
                      >
                        {pageNum}
                      </button>
                    </React.Fragment>
                  );
                })}

              <button
                type="button"
                onClick={() => handlePageChange(safeCurrentPage + 1)}
                disabled={safeCurrentPage >= totalPages}
                className="page-nav-btn"
              >
                Next »
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="no-books-card">
          <div style={{ fontSize: "48px", marginBottom: "14px" }}>📚</div>
          <h3>No books found</h3>
          <p>
            We couldn't find any books matching your search or selected genre.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="btn btn-primary"
            style={{ padding: "11px 24px", fontSize: "15px", fontWeight: "700" }}
          >
            Reset Filters &amp; View All
          </button>
        </div>
      )}
    </div>
  );
};

export default Books;
