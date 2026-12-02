import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { clearCart } from "../../reducers/cart";
import { getBookCoverUrl, handleBookImageError } from "../../utils/bookCovers";
import { apiUrl } from "../../utils/api";
import "./Profile.css";

const Profile = () => {
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();

  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [error, setError] = useState("");
  const [paymentSuccessMsg, setPaymentSuccessMsg] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      setError("You are not logged in.");
      setLoading(false);
      setLoadingOrders(false);
      return;
    }

    // Check if redirected back after payment (Amazon Pay or Razorpay)
    const paymentStatus = searchParams.get("payment_status");
    const redirectedOrderId = searchParams.get("order_id");
    const rzpPaymentId = searchParams.get("razorpay_payment_id");
    const provider = searchParams.get("provider");

    if (paymentStatus === "success" || rzpPaymentId) {
      dispatch(clearCart());
      if (provider === "amazon_pay") {
        setPaymentSuccessMsg("🎉 Payment via Amazon Pay was successful! Your order has been placed and confirmed.");
      } else {
        setPaymentSuccessMsg("🎉 Payment successful! Your order has been placed and confirmed.");
      }

      if (redirectedOrderId && provider !== "amazon_pay") {
        fetch(apiUrl("/api/payment/complete-hosted"), {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-auth-token": token
          },
          body: JSON.stringify({
            orderId: redirectedOrderId,
            paymentId: rzpPaymentId || `pay_link_${Date.now()}`
          })
        })
          .then(() => getOrders())
          .catch((e) => console.error(e));
      }
    }

    // Fetch user profile
    const getProfile = async () => {
      try {
        const response = await fetch(apiUrl("/api/auth/me"), {
          method: "GET",
          headers: {
            "x-auth-token": token
          }
        });

        const data = await response.json();

        if (!response.ok) {
          setError(data.message || "Unable to load profile");
          setLoading(false);
          return;
        }

        setUser(data);
        setLoading(false);
      } catch (err) {
        console.error("Profile error:", err);
        setError("Unable to connect to the server");
        setLoading(false);
      }
    };

    // Fetch user orders
    const getOrders = async () => {
      try {
        const response = await fetch(apiUrl("/api/orders/my"), {
          method: "GET",
          headers: {
            "x-auth-token": token
          }
        });

        if (response.ok) {
          const data = await response.json();
          setOrders(data);
        } else {
          console.warn("Could not fetch order history");
        }
      } catch (err) {
        console.error("Orders error:", err);
      } finally {
        setLoadingOrders(false);
      }
    };

    getProfile();
    getOrders();
  }, [searchParams, dispatch]);

  if (loading) {
    return (
      <div className="profile-container">
        <h2>Loading profile...</h2>
      </div>
    );
  }

  if (error) {
    return (
      <div className="profile-container">
        <h1>My Profile</h1>
        <div className="profile-card">
          <p>{error}</p>
          <Link to="/login" className="btn btn-primary" style={{ marginTop: "15px" }}>
            Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-container">
      {/* REDIRECT PAYMENT SUCCESS BANNER */}
      {paymentSuccessMsg && (
        <div
          style={{
            background: "#ecfdf5",
            border: "1px solid #6ee7b7",
            color: "#065f46",
            padding: "16px 20px",
            borderRadius: "10px",
            marginBottom: "24px",
            fontSize: "15px",
            fontWeight: "600",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between"
          }}
        >
          <span>{paymentSuccessMsg}</span>
          <button
            onClick={() => setPaymentSuccessMsg("")}
            style={{
              background: "transparent",
              border: "none",
              color: "#065f46",
              cursor: "pointer",
              fontSize: "16px"
            }}
          >
            ✕
          </button>
        </div>
      )}

      <h1>My Account & Dashboard</h1>

      {/* USER INFO CARD */}
      <div className="profile-card">
        <div className="profile-avatar">
          {user?.name ? user.name.charAt(0).toUpperCase() : "U"}
        </div>
        <h2>{user.name}</h2>
        <p className="profile-email">{user.email}</p>

        {user.createdAt && (
          <p className="profile-member-date">
            <strong>Member since:</strong>{" "}
            {new Date(user.createdAt).toLocaleDateString("en-IN", {
              year: "numeric",
              month: "short",
              day: "numeric"
            })}
          </p>
        )}
      </div>

      {/* ORDER HISTORY SECTION */}
      <div className="orders-dashboard-section">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginBottom: "15px" }}>
          <h2 style={{ margin: 0 }}>☁️ Cloud Orders & Payment History</h2>
          <span style={{ fontSize: "12.5px", background: "rgba(37, 99, 235, 0.22)", border: "1px solid rgba(59, 130, 246, 0.4)", color: "#93c5fd", padding: "5px 12px", borderRadius: "14px", fontWeight: "700" }}>
            ⚡ Synced with MongoDB Atlas Cloud
          </span>
        </div>

        {loadingOrders ? (
          <p>Loading your orders...</p>
        ) : orders.length === 0 ? (
          <div className="no-orders-box">
            <p>You have not placed any orders yet.</p>
            <Link to="/books" className="btn btn-primary">
              Explore Books
            </Link>
          </div>
        ) : (
          <div className="orders-list">
            {orders.map((order) => {
              const dateStr = new Date(order.createdAt).toLocaleDateString(
                "en-IN",
                {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit"
                }
              );

              return (
                <div key={order._id} className="order-card">
                  {/* ORDER HEADER */}
                  <div className="order-header">
                    <div>
                      <h3>
                        Order #{order._id.slice(-8).toUpperCase()}
                        <span style={{ fontSize: "11.5px", background: "#1e293b", color: "#93c5fd", border: "1px solid #334155", padding: "2px 8px", borderRadius: "4px", marginLeft: "8px", fontWeight: "600" }}>
                          Cloud DB
                        </span>
                      </h3>
                      <span className="order-date">{dateStr}</span>
                    </div>

                    <div className="order-status-group">
                      <span
                        className={`status-badge ${
                          order.paymentProvider === "Amazon Pay" && order.paymentStatus === "paid"
                            ? "payment-amazon"
                            : `payment-${order.paymentStatus}`
                        }`}
                      >
                        {order.paymentStatus === "paid"
                          ? order.paymentProvider === "Amazon Pay"
                            ? "✓ Paid via Amazon Pay"
                            : "✓ Paid via Razorpay"
                          : order.paymentStatus === "created"
                          ? "⏳ Pending Payment"
                          : "✕ Payment Failed"}
                      </span>
                    </div>
                  </div>

                  {/* ORDER IDS & RECEIPTS */}
                  <div className="order-meta">
                    <p>
                      <strong>
                        {order.paymentProvider === "Amazon Pay"
                          ? "Amazon Order ID:"
                          : "Razorpay Order ID:"}
                      </strong>{" "}
                      <code>{order.razorpayOrderId}</code>
                    </p>
                    {order.razorpayPaymentId && (
                      <p>
                        <strong>
                          {order.paymentProvider === "Amazon Pay"
                            ? "Amazon Transaction ID:"
                            : "Payment ID:"}
                        </strong>{" "}
                        <code>{order.razorpayPaymentId}</code>
                      </p>
                    )}
                  </div>

                  {/* ORDER ITEMS */}
                  <div className="order-items-list">
                    <h4>Purchased Items ({order.items.length})</h4>
                    {order.items.map((item, idx) => (
                      <div key={idx} className="order-item-row">
                        <img
                          src={getBookCoverUrl(item, "S")}
                          alt={item.title}
                          className="order-item-img"
                          onError={(e) => handleBookImageError(e, item)}
                        />
                        <div className="order-item-details">
                          <p className="order-item-title">{item.title}</p>
                          <p className="order-item-author">By {item.author}</p>
                          <p className="order-item-qty">
                            ₹{item.price} × {item.quantity} ={" "}
                            <strong>₹{(item.price * item.quantity).toFixed(2)}</strong>
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* SHIPPING & TOTAL FOOTER */}
                  <div className="order-footer">
                    {order.shippingAddress && (
                      <div className="order-shipping">
                        <strong>Shipping to:</strong>
                        <p>
                          {order.shippingAddress.name} ({order.shippingAddress.phone})
                          <br />
                          {order.shippingAddress.street}, {order.shippingAddress.city},{" "}
                          {order.shippingAddress.state} - {order.shippingAddress.pincode}
                        </p>
                      </div>
                    )}

                    <div className="order-total-box">
                      <span>Total Paid:</span>
                      <strong className="order-total-amount">
                        ₹{Number(order.totalAmount).toFixed(2)}
                      </strong>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;