import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { connect } from "react-redux";
import { setAlert } from "../../actions/alert";
import PropTypes from "prop-types";
import { apiUrl } from "../../utils/api";

const Login = ({ setAlert }) => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "",
    password: ""
  });

  const { email, password } = formData;

  const onChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const onSubmit = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch(
        apiUrl("/api/auth/login"),
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify({
            email: email.trim(),
            password
          })
        }
      );

      const data = await response.json();

      // Backend returned an error
      if (!response.ok) {
        setAlert(
          data.message || "Login failed",
          "danger"
        );

        return;
      }

      // Save JWT
      localStorage.setItem(
        "token",
        data.token
      );

      // Save user information
      if (data.user) {
        localStorage.setItem(
          "user",
          JSON.stringify(data.user)
        );
      }

      // Success message
      setAlert(
        "Login successful!",
        "success"
      );

      // Redirect to profile
      navigate("/profile");

    } catch (error) {
      console.error(
        "Login error:",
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
      <h1 className="large text-primary">Sign In</h1>

      <p className="lead">
        <i className="fas fa-user"></i> Sign into your account
      </p>

      <form className="form" onSubmit={onSubmit}>
        {/* EMAIL */}
        <div className="form-group">
          <input
            type="email"
            name="email"
            placeholder="Email Address"
            value={email}
            onChange={onChange}
            required
          />
        </div>

        {/* PASSWORD */}
        <div className="form-group">
          <input
            type="password"
            name="password"
            placeholder="Password"
            value={password}
            onChange={onChange}
            required
          />
        </div>

        {/* LOGIN BUTTON */}
        <input
          type="submit"
          className="btn btn-primary"
          style={{ width: "100%", padding: "12px", fontSize: "16px", fontWeight: "700", marginRight: 0 }}
          value="Login"
        />
      </form>

      <p className="auth-footer-text">
        Don't have an account?{" "}
        <Link to="/register" className="auth-link">
          Register
        </Link>
      </p>
    </div>
  );
};

Login.propTypes = {
  setAlert: PropTypes.func.isRequired
};

export default connect(
  null,
  { setAlert }
)(Login);