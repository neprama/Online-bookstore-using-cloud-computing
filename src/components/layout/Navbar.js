import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";

const Navbar = () => {
  const navigate = useNavigate();

  const token = localStorage.getItem("token");

  // Get cart items from Redux
  const cartItems = useSelector(
    (state) => state.cart?.items || []
  );

  // Calculate total quantity
  const cartCount = cartItems.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    navigate("/login");
  };

  return (
    <nav className="navbar bg-dark">

      {/* LOGO */}

      <h1>
        <Link to="/">
          <i className="fas fa-book"></i>{" "}
          BookStore
        </Link>
      </h1>


      <ul>

        {/* ============================= */}
        {/* USER IS LOGGED IN */}
        {/* ============================= */}

        {token ? (
          <>

            {/* BOOKS */}

            <li>
              <Link to="/books">
                Books
              </Link>
            </li>


            {/* CART */}

            <li>
              <Link to="/cart">
                🛒 Cart
                {cartCount > 0 && (
                  <span className="cart-count">
                    {cartCount}
                  </span>
                )}
              </Link>
            </li>


            {/* PROFILE */}

            <li>
              <Link to="/profile">
                Profile
              </Link>
            </li>


            {/* LOGOUT */}

            <li>
              <a
                href="#!"
                onClick={logout}
              >
                Logout
              </a>
            </li>

          </>
        ) : (

          /* ============================= */
          /* USER IS NOT LOGGED IN */
          /* ============================= */

          <>

            <li>
              <Link to="/register">
                Register
              </Link>
            </li>

            <li>
              <Link to="/login">
                Login
              </Link>
            </li>

          </>

        )}

      </ul>

    </nav>
  );
};

export default Navbar;