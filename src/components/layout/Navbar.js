import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { GENRES } from "../../utils/genres";

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const token = localStorage.getItem("token");
  const cartItems = useSelector((state) => state.cart?.items || []);
  const cartCount = cartItems.reduce((total, item) => total + item.quantity, 0);

  const searchParams = new URLSearchParams(location.search);
  const urlSearch = searchParams.get("search") || "";
  const urlGenre = searchParams.get("genre") || "All";

  const [headerSearch, setHeaderSearch] = useState(urlSearch);

  useEffect(() => {
    setHeaderSearch(urlSearch);
  }, [urlSearch]);

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const q = headerSearch.trim();
    if (q) {
      navigate(`/books?search=${encodeURIComponent(q)}`);
    } else {
      navigate("/books");
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <header className="site-header">
      {/* TIER 1: LOGO + GLOBAL SEARCH BAR + ACCOUNT & CART */}
      <nav className="navbar">
        <div className="navbar-inner">
          {/* LOGO */}
          <Link to="/" className="brand-logo">
            <span className="brand-icon">📚</span>
            <span className="brand-text">
              Book<span className="brand-accent">Store</span>
            </span>
          </Link>

          {/* GLOBAL SEARCH BAR (Bookswagon-style centered search) */}
          <form className="header-search-form" onSubmit={handleGlobalSearch}>
            <input
              type="text"
              className="header-search-input"
              placeholder="Search by Title, Author, Publisher or ISBN..."
              value={headerSearch}
              onChange={(e) => setHeaderSearch(e.target.value)}
              aria-label="Search books"
            />
            {headerSearch && (
              <button
                type="button"
                onClick={() => {
                  setHeaderSearch("");
                  if (location.pathname === "/books" && urlSearch) {
                    const params = new URLSearchParams(location.search);
                    params.delete("search");
                    const qs = params.toString();
                    navigate(qs ? `/books?${qs}` : "/books");
                  }
                }}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#94a3b8",
                  padding: "0 10px",
                  cursor: "pointer",
                  fontSize: "15px"
                }}
                title="Clear search"
              >
                ✕
              </button>
            )}
            <button type="submit" className="header-search-btn">
              🔍 Search
            </button>
          </form>

          {/* USER ACTIONS & CART */}
          <ul className="header-actions">
            <li>
              <Link to="/cart" className="header-cart-link">
                <span>🛒 Cart</span>
                <span className="cart-count" aria-label={`${cartCount} books in cart`}>
                  {cartCount}
                </span>
              </Link>
            </li>

            {token ? (
              <>
                <li>
                  <Link to="/profile" className="header-nav-link">
                    👤 My Profile
                  </Link>
                </li>
                <li>
                  <a
                    href="#!"
                    onClick={logout}
                    className="header-nav-link header-logout-link"
                  >
                    Logout
                  </a>
                </li>
              </>
            ) : (
              <>
                <li>
                  <Link to="/login" className="header-nav-link">
                    Login
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="header-register-btn">
                    Register
                  </Link>
                </li>
              </>
            )}
          </ul>
        </div>
      </nav>

      {/* TIER 2: CATEGORY NAVIGATION MENU (Bookswagon-style horizontal menu) */}
      <div className="category-subnav">
        <div className="category-subnav-inner">
          {GENRES.map((genre) => {
            const targetUrl =
              genre.id === "All"
                ? "/books"
                : `/books?genre=${encodeURIComponent(genre.id)}`;
            const isActive =
              location.pathname === "/books" &&
              urlGenre.toLowerCase() === genre.id.toLowerCase();

            return (
              <Link
                key={genre.id}
                to={targetUrl}
                className={`category-subnav-link ${isActive ? "active" : ""}`}
              >
                <span className="cat-icon">{genre.icon}</span>
                <span>{genre.id === "All" ? "Books Catalog" : genre.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
