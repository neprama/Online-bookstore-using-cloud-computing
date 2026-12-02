import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { connect } from "react-redux";
import { setAlert } from "../../actions/alert";
import PropTypes from "prop-types";
import { apiUrl } from "../../utils/api";

const Register = ({ setAlert }) => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    password2: ""
  });

  const {
    name,
    email,
    password,
    password2
  } = formData;

  const onChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const onSubmit = async (e) => {
    e.preventDefault();

    // -----------------------------
    // Check passwords
    // -----------------------------
    if (password !== password2) {
      setAlert("Passwords do not match", "danger");
      return;
    }

    // -----------------------------
    // Check password length
    // -----------------------------
    if (password.length < 6) {
      setAlert(
        "Password must be at least 6 characters",
        "danger"
      );
      return;
    }

    try {
      // -----------------------------
      // Send registration request
      // -----------------------------
      const response = await fetch(
        apiUrl("/api/auth/register"),
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            password
          })
        }
      );

      const data = await response.json();

      // -----------------------------
      // Backend returned an error
      // -----------------------------
      if (!response.ok) {
        setAlert(
          data.message || "Registration failed",
          "danger"
        );

        return;
      }

      // -----------------------------
      // Save JWT token
      // -----------------------------
      localStorage.setItem(
        "token",
        data.token
      );

      // -----------------------------
      // Save user information
      // -----------------------------
      if (data.user) {
        localStorage.setItem(
          "user",
          JSON.stringify(data.user)
        );
      }

      // -----------------------------
      // Show success message
      // -----------------------------
      setAlert(
        "Registration successful!",
        "success"
      );

      // -----------------------------
      // Redirect to profile
      // -----------------------------
      navigate("/profile");

    } catch (error) {
      console.error(
        "Registration error:",
        error
      );

      setAlert(
        "Unable to connect to server",
        "danger"
      );
    }
  };

  return (
    <div className="auth-card">
      <h1 className="large text-primary">Sign Up</h1>

      <p className="lead">
        <i className="fas fa-user"></i> Create Your Account
      </p>

      <form className="form" onSubmit={onSubmit}>
        {/* NAME */}
        <div className="form-group">
          <input
            type="text"
            placeholder="Name"
            name="name"
            value={name}
            onChange={onChange}
            required
          />
        </div>

        {/* EMAIL */}
        <div className="form-group">
          <input
            type="email"
            placeholder="Email Address"
            name="email"
            value={email}
            onChange={onChange}
            required
          />
        </div>

        {/* PASSWORD */}
        <div className="form-group">
          <input
            type="password"
            placeholder="Password"
            name="password"
            value={password}
            onChange={onChange}
            minLength="6"
            required
          />
        </div>

        {/* CONFIRM PASSWORD */}
        <div className="form-group">
          <input
            type="password"
            placeholder="Confirm Password"
            name="password2"
            value={password2}
            onChange={onChange}
            minLength="6"
            required
          />
        </div>

        {/* SUBMIT */}
        <input
          type="submit"
          className="btn btn-primary"
          style={{ width: "100%", padding: "12px", fontSize: "16px", fontWeight: "700", marginRight: 0 }}
          value="Register"
        />
      </form>

      <p className="auth-footer-text">
        Already have an account?{" "}
        <Link to="/login" className="auth-link">
          Sign In
        </Link>
      </p>
    </div>
  );
};

Register.propTypes = {
  setAlert: PropTypes.func.isRequired
};

export default connect(
  null,
  { setAlert }
)(Register);