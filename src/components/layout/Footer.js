import React from "react";
import { Link } from "react-router-dom";
import { GENRES } from "../../utils/genres";

const Footer = () => {
  const token = localStorage.getItem("token");

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-grid">
          {/* COLUMN 1: STORE */}
          <div className="footer-col">
            <h3 className="footer-col-heading">BOOKSTORE</h3>
            <ul className="footer-links">
              <li>
                <Link to="/">Home</Link>
              </li>
              <li>
                <Link to="/books">Books Catalog</Link>
              </li>
              <li>
                <Link to="/books?sort=rating">Bestsellers</Link>
              </li>
              <li>
                <Link to="/books?sort=newest">New Releases</Link>
              </li>
              <li>
                <Link to="/cart">Shopping Cart</Link>
              </li>
            </ul>
          </div>

          {/* COLUMN 2: CATEGORIES */}
          <div className="footer-col">
            <h3 className="footer-col-heading">CATEGORIES</h3>
            <ul className="footer-links">
              {GENRES.filter((g) => g.id !== "All").map((genre) => (
                <li key={genre.id}>
                  <Link to={`/books?genre=${encodeURIComponent(genre.id)}`}>
                    {genre.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* COLUMN 3: ACCOUNT & CHECKOUT (STACKED LIKE REFERENCE) */}
          <div className="footer-col">
            <h3 className="footer-col-heading">ACCOUNT</h3>
            <ul className="footer-links" style={{ marginBottom: "34px" }}>
              {token ? (
                <li>
                  <Link to="/profile">My Profile &amp; Orders</Link>
                </li>
              ) : (
                <>
                  <li>
                    <Link to="/login">Login</Link>
                  </li>
                  <li>
                    <Link to="/register">Register</Link>
                  </li>
                </>
              )}
            </ul>

            <h3 className="footer-col-heading">PAYMENTS</h3>
            <div className="footer-icon-row">
              <Link to="/cart" className="footer-lime-badge" title="Pay with Amazon Pay">
                🟡 Amazon Pay
              </Link>
              <Link to="/cart" className="footer-lime-badge" title="Pay with Razorpay">
                ⚡ Razorpay
              </Link>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} BookStore Online</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
