import React, { Fragment } from "react";
import { Link } from "react-router-dom";
import "./Landing.css";
import showcase from "../img/showcase.jpg";

const Landing = () => {
  return (
    <Fragment>

      <section
        className="landing"
        style={{
          backgroundImage: `url(${showcase})`
        }}
      >

        {/* Dark overlay */}
        <div className="landing-overlay"></div>

        {/* Content */}
        <div className="landing-content">

          <h1>
            Online Bookstore
          </h1>

          <p>
            Buy & sell books and connect with fellow readers,
            discuss & create your own book network.
          </p>

          <div className="landing-buttons">

            <Link
              to="/register"
              className="btn btn-primary"
            >
              Sign Up
            </Link>

            <Link
              to="/login"
              className="btn btn-light"
            >
              Login
            </Link>

          </div>

        </div>

      </section>

    </Fragment>
  );
};

export default Landing;