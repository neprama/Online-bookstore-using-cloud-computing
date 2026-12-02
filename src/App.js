import React, { Fragment } from "react";
import {
  BrowserRouter,
  Routes,
  Route
} from "react-router-dom";

// ==========================================
// PAGES
// ==========================================

import Landing from "./components/Landing";
import Books from "./components/books/Books";
import BookDetails from "./components/books/BookDetails";
import Cart from "./components/cart/Cart";
import Login from "./components/auth/Login";
import Register from "./components/auth/Register";
import Profile from "./components/profile/Profile";
import RazorpayHostedPage from "./components/cart/RazorpayHostedPage";
import AmazonPayPage from "./components/cart/AmazonPayPage";


// ==========================================
// LAYOUT COMPONENTS
// ==========================================

import Navbar from "./components/layout/Navbar";
import Footer from "./components/layout/Footer";
import Alert from "./components/layout/Alert";
import CursorGlow from "./components/layout/CursorGlow";


// ==========================================
// REDUX
// ==========================================

import { Provider } from "react-redux";
import store from "./store";


// ==========================================
// CSS
// ==========================================

import "./App.css";


// ==========================================
// APP COMPONENT
// ==========================================

const App = () => {

  return (

    <Provider store={store}>

      <BrowserRouter>

        <Fragment>

          {/* =====================================
              CURSOR GLOW EFFECT
          ===================================== */}

          <CursorGlow />


          {/* =====================================
              NAVIGATION BAR
          ===================================== */}

          <Navbar />


          {/* =====================================
              MAIN APPLICATION AREA
          ===================================== */}

          <section className="container">

            {/* Alert messages */}

            <Alert />


            {/* =====================================
                APPLICATION ROUTES
            ===================================== */}

            <Routes>


              {/* ===================================
                  HOME PAGE
              =================================== */}

              <Route
                path="/"
                element={<Landing />}
              />


              {/* ===================================
                  BOOKS PAGE
              =================================== */}

              <Route
                path="/books"
                element={<Books />}
              />


              {/* ===================================
                  BOOK DETAILS PAGE
              =================================== */}

              <Route
                path="/books/:id"
                element={<BookDetails />}
              />


              {/* ===================================
                  CART PAGE
              =================================== */}

              <Route
                path="/cart"
                element={<Cart />}
              />

              {/* ===================================
                  RAZORPAY HOSTED CHECKOUT PAGE
              =================================== */}

              <Route
                path="/checkout/razorpay-hosted"
                element={<RazorpayHostedPage />}
              />

              {/* ===================================
                  AMAZON PAY DIRECT CHECKOUT PAGE
              =================================== */}

              <Route
                path="/checkout/amazon-pay"
                element={<AmazonPayPage />}
              />


              {/* ===================================
                  PROFILE PAGE
              =================================== */}

              <Route
                path="/profile"
                element={<Profile />}
              />


              {/* ===================================
                  REGISTER PAGE
              =================================== */}

              <Route
                path="/register"
                element={<Register />}
              />


              {/* ===================================
                  LOGIN PAGE
              =================================== */}

              <Route
                path="/login"
                element={<Login />}
              />


            </Routes>

          </section>

          <Footer />

        </Fragment>

      </BrowserRouter>

    </Provider>

  );
};


// ==========================================
// EXPORT APP
// ==========================================

export default App;