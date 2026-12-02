import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import {
  removeFromCart,
  increaseQuantity,
  decreaseQuantity,
  clearCart
} from "../../reducers/cart";
import { setAlert } from "../../actions/alert";
import { loadRazorpay } from "../../utils/loadRazorpay";
import { getAmazonBookUrl } from "../../utils/amazonLinks";
import { getBookCoverUrl, handleBookImageError } from "../../utils/bookCovers";

const parseResponseJson = async (res) => {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch (err) {
    if (text.startsWith("<!DOCTYPE") || text.includes("<html") || text.includes("<pre>")) {
      throw new Error(
        `Server returned an HTML response (${res.status}). Your backend server on port 5000 is likely stopped or needs a restart with: cd server && npm start`
      );
    }
    throw new Error(text || `Request failed with status ${res.status}`);
  }
};

const Cart = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const cartItems = useSelector((state) => state.cart.items);

  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [isAuthError, setIsAuthError] = useState(false);

  // Payment method: "amazon" (Amazon Pay) vs "popup" (Razorpay Modal) vs "redirect" (Website)
  const [paymentMode, setPaymentMode] = useState("amazon");

  // Allow switching to demo mode if keys are not ready
  const [useDemoMode, setUseDemoMode] = useState(false);

  const [shippingAddress, setShippingAddress] = useState({
    name: "",
    phone: "",
    street: "",
    city: "",
    state: "",
    pincode: ""
  });

  // Prefill user's name if logged in & check key status safely
  useEffect(() => {
    try {
      const storedUser = localStorage.getItem("user");
      if (storedUser) {
        const user = JSON.parse(storedUser);
        if (user.name) {
          setShippingAddress((prev) => ({ ...prev, name: user.name }));
        }
      }

      // Check if backend has placeholder keys safely
      fetch("http://localhost:5000/api/payment/key")
        .then((res) => {
          const contentType = res.headers.get("content-type");
          if (res.ok && contentType && contentType.includes("application/json")) {
            return res.json();
          }
          return null;
        })
        .then((data) => {
          if (data && !data.isConfigured) {
            setUseDemoMode(true);
          }
        })
        .catch(() => {});
    } catch (err) {
      console.error("Error initializing cart/checkout:", err);
    }
  }, []);

  // Calculate total price
  const total = cartItems.reduce(
    (sum, item) => sum + (Number(item.price) || 0) * item.quantity,
    0
  );

  const handleInputChange = (e) => {
    setShippingAddress({
      ...shippingAddress,
      [e.target.name]: e.target.value
    });
  };

  const handleProceedToCheckout = (preferredMode = "amazon") => {
    const token = localStorage.getItem("token");
    if (!token) {
      dispatch(setAlert("Please sign in to proceed with checkout", "danger"));
      navigate("/login");
      return;
    }

    // Verify stock availability for all cart items
    for (const item of cartItems) {
      const available = item.stock !== undefined ? Number(item.stock) : 10;
      if (available <= 0) {
        dispatch(setAlert(`"${item.title}" is out of stock. Please remove it to proceed.`, "danger"));
        return;
      }
      if (item.quantity > available) {
        dispatch(
          setAlert(
            `Quantity for "${item.title}" (${item.quantity}) exceeds available stock (${available} copies). Please adjust quantity.`,
            "danger"
          )
        );
        return;
      }
    }

    setPaymentMode(preferredMode);
    setCheckoutError("");
    setIsAuthError(false);
    setIsCheckoutOpen(true);
  };

  // Main payment handler
  const handlePayment = async (e) => {
    e.preventDefault();
    setCheckoutError("");
    setIsAuthError(false);

    const token = localStorage.getItem("token");
    if (!token) {
      dispatch(setAlert("Session expired. Please log in again.", "danger"));
      navigate("/login");
      return;
    }

    if (
      !shippingAddress.name.trim() ||
      !shippingAddress.phone.trim() ||
      !shippingAddress.street.trim() ||
      !shippingAddress.city.trim() ||
      !shippingAddress.state.trim() ||
      !shippingAddress.pincode.trim()
    ) {
      setCheckoutError("Please fill in all required shipping address fields.");
      return;
    }

    setIsProcessing(true);

    // =========================================================================
    // MODE 0: AMAZON PAY (SIMULATED PORTAL IF DEMO, OR REAL GATEWAY IF LIVE)
    // =========================================================================
    if (paymentMode === "amazon" && useDemoMode) {
      try {
        const res = await fetch("http://localhost:5000/api/payment/create-amazon-order", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-auth-token": token
          },
          body: JSON.stringify({
            items: cartItems,
            shippingAddress,
            totalAmount: total
          })
        });

        const data = await parseResponseJson(res);

        if (!res.ok) {
          throw new Error(data.message || "Failed to initiate Amazon Pay order");
        }

        if (data.redirectUrl) {
          navigate(data.redirectUrl);
          return;
        }
      } catch (err) {
        console.error("Amazon Pay checkout error:", err);
        setCheckoutError(err.message || "Unable to redirect to Amazon Pay");
        setIsProcessing(false);
        return;
      }
    }

    // =========================================================================
    // MODE 1: REDIRECT TO RAZORPAY WEBSITE (OR HOSTED PAYMENT PAGE)
    // =========================================================================
    if (paymentMode === "redirect") {
      try {
        const res = await fetch("http://localhost:5000/api/payment/create-payment-link", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-auth-token": token
          },
          body: JSON.stringify({
            items: cartItems,
            shippingAddress,
            totalAmount: total,
            useDemoMode
          })
        });

        const data = await parseResponseJson(res);

        if (!res.ok) {
          if (data.isAuthError || res.status === 401) {
            setIsAuthError(true);
          }
          throw new Error(data.message || "Failed to create payment redirect link");
        }

        if (data.paymentUrl) {
          if (data.paymentUrl.startsWith("http")) {
            // Redirect to official Razorpay website (https://rzp.io/...)
            window.location.href = data.paymentUrl;
          } else {
            // Redirect to internal hosted checkout page
            navigate(data.paymentUrl);
          }
          return;
        }
      } catch (err) {
        console.error("Redirect checkout error:", err);
        setCheckoutError(err.message || "Unable to redirect to payment website");
        setIsProcessing(false);
        return;
      }
    }

    // =========================================================================
    // MODE 2: POPUP ON THE SAME PAGE
    // =========================================================================
    try {
      // 1. Request backend to create Order
      const res = await fetch("http://localhost:5000/api/payment/create-order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-auth-token": token
        },
        body: JSON.stringify({
          items: cartItems,
          shippingAddress,
          totalAmount: total,
          useDemoMode
        })
      });

      const orderData = await parseResponseJson(res);

      if (!res.ok) {
        if (orderData.isAuthError || res.status === 401) {
          setIsAuthError(true);
        }
        throw new Error(orderData.message || "Failed to create order on server");
      }

      const { orderId, razorpayOrderId, amount, currency, keyId, isDemo } = orderData;

      // Handle Demo Mode Popup
      if (isDemo) {
        const confirmSim = window.confirm(
          `[Razorpay Demo Sandbox]\n\nSimulate successful payment of ₹${total.toFixed(
            2
          )} for BookStore?\n\n(Click OK to simulate payment success, or Cancel to abort)`
        );

        if (confirmSim) {
          const verifyRes = await fetch("http://localhost:5000/api/payment/verify", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-auth-token": token
            },
            body: JSON.stringify({
              razorpay_order_id: razorpayOrderId,
              razorpay_payment_id: `pay_demo_${Date.now()}`,
              razorpay_signature: "demo_signature",
              orderId,
              isDemo: true
            })
          });

          const verifyData = await parseResponseJson(verifyRes);
          if (verifyRes.ok && verifyData.success) {
            dispatch(clearCart());
            setIsCheckoutOpen(false);
            dispatch(
              setAlert(
                "Payment successful (Demo Mode)! Your order has been placed.",
                "success"
              )
            );
            navigate("/profile");
          } else {
            setCheckoutError(verifyData.message || "Payment verification failed.");
          }
        }
        setIsProcessing(false);
        return;
      }

      // Live / Test Mode: Load Razorpay Checkout SDK
      const isLoaded = await loadRazorpay();
      if (!isLoaded) {
        setCheckoutError(
          "Failed to load Razorpay SDK. Please check your internet connection."
        );
        setIsProcessing(false);
        return;
      }

      let userEmail = "";
      try {
        const u = JSON.parse(localStorage.getItem("user") || "{}");
        userEmail = u.email || "";
      } catch (_) {}

      // Open Razorpay Modal (with Amazon Pay prioritized if selected)
      const options = {
        key: keyId,
        amount: amount,
        currency: currency || "INR",
        name: "BookStore Online",
        description: `Order for ${cartItems.length} book(s)`,
        order_id: razorpayOrderId,
        prefill: {
          name: shippingAddress.name,
          contact: shippingAddress.phone,
          email: userEmail
        },
        theme: {
          color: paymentMode === "amazon" ? "#ff9900" : "#2c3e50"
        },
        ...(paymentMode === "amazon"
          ? {
              config: {
                display: {
                  blocks: {
                    amazonpay: {
                      name: "Pay with Amazon Pay",
                      instruments: [
                        {
                          method: "wallet",
                          wallets: ["amazonpay"]
                        }
                      ]
                    },
                    other: {
                      name: "Other Payment Options (UPI / Cards / Net Banking)",
                      instruments: [
                        { method: "upi" },
                        { method: "card" },
                        { method: "netbanking" }
                      ]
                    }
                  },
                  sequence: ["block.amazonpay", "block.other"],
                  preferences: {
                    show_default_blocks: true
                  }
                }
              }
            }
          : {}),
        handler: async function (response) {
          try {
            const verifyRes = await fetch(
              "http://localhost:5000/api/payment/verify",
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  "x-auth-token": token
                },
                body: JSON.stringify({
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                  orderId: orderId,
                  paymentProvider: paymentMode === "amazon" ? "Amazon Pay" : "Razorpay"
                })
              }
            );

            const verifyData = await parseResponseJson(verifyRes);

            if (verifyRes.ok && verifyData.success) {
              dispatch(clearCart());
              setIsCheckoutOpen(false);
              dispatch(
                setAlert(
                  "Payment successful! Your order has been placed.",
                  "success"
                )
              );
              navigate("/profile");
            } else {
              setCheckoutError(
                verifyData.message || "Payment verification failed."
              );
            }
          } catch (err) {
            console.error("Verification error:", err);
            setCheckoutError("Error connecting to server to verify payment.");
          } finally {
            setIsProcessing(false);
          }
        },
        prefill: {
          name: shippingAddress.name,
          email: userEmail,
          contact: shippingAddress.phone
        },
        theme: {
          color: "#2563eb"
        },
        modal: {
          ondismiss: function () {
            setIsProcessing(false);
          }
        }
      };

      const razorpayInstance = new window.Razorpay(options);
      razorpayInstance.on("payment.failed", function (response) {
        console.error("Razorpay Payment Failed:", response.error);
        setCheckoutError(`Payment failed: ${response.error.description}`);
        setIsProcessing(false);
      });

      razorpayInstance.open();
    } catch (error) {
      console.error("Payment error:", error);
      setCheckoutError(error.message || "Unable to initiate payment");
      setIsProcessing(false);
    }
  };

  // Empty cart display
  if (cartItems.length === 0) {
    return (
      <div className="cart-empty">
        <h1>Your Cart is Empty</h1>
        <p>You haven't added any books yet.</p>
        <Link to="/books" className="btn btn-primary">
          Browse Books
        </Link>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <h1 className="large text-primary">Shopping Cart</h1>
      <p className="lead">
        {cartItems.length} {cartItems.length === 1 ? "book" : "books"} in your cart
      </p>

      <div className="cart-container">
        {/* CART ITEMS */}
        <div className="cart-items">
          {cartItems.map((item) => {
            const image = getBookCoverUrl(item, "M");

            return (
              <div className="cart-item" key={item._id}>
                <div className="cart-image">
                  <img
                    src={image}
                    alt={item.title}
                    onError={(e) => handleBookImageError(e, item)}
                  />
                </div>

                <div className="cart-item-info">
                  <h2>{item.title}</h2>
                  <p>
                    <strong>Author:</strong> {item.author || "Unknown Author"}
                  </p>
                  <p>
                    <strong>Price:</strong> ₹{item.price || 0}
                  </p>
                  <p style={{ margin: "4px 0 8px", fontSize: "13px", fontWeight: "700", color: (item.stock ?? 10) > 2 ? "#4ade80" : "#fbbf24" }}>
                    {(item.stock ?? 10) > 0 ? `In Stock: ${item.stock ?? 10} available` : "Out of Stock"}
                  </p>

                  <div className="quantity">
                    <button
                      type="button"
                      onClick={() => dispatch(decreaseQuantity(item._id))}
                    >
                      −
                    </button>
                    <span>{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const max = item.stock !== undefined ? Number(item.stock) : 10;
                        if (item.quantity >= max) {
                          dispatch(setAlert(`Cannot add more. Only ${max} copies available in stock!`, "danger"));
                        } else {
                          dispatch(increaseQuantity(item._id));
                        }
                      }}
                      disabled={item.quantity >= (item.stock !== undefined ? Number(item.stock) : 10)}
                      style={{
                        cursor: item.quantity >= (item.stock !== undefined ? Number(item.stock) : 10) ? "not-allowed" : "pointer",
                        opacity: item.quantity >= (item.stock !== undefined ? Number(item.stock) : 10) ? 0.4 : 1
                      }}
                      title={item.quantity >= (item.stock !== undefined ? Number(item.stock) : 10) ? "Maximum available stock reached" : "Increase quantity"}
                    >
                      +
                    </button>
                    {item.quantity >= (item.stock !== undefined ? Number(item.stock) : 10) && (
                      <span style={{ fontSize: "12px", color: "#f87171", fontWeight: "700", marginLeft: "6px" }}>
                        (Max stock)
                      </span>
                    )}
                  </div>

                  <div style={{ display: "flex", gap: "12px", marginTop: "8px", alignItems: "center" }}>
                    <button
                      className="remove-btn"
                      onClick={() => dispatch(removeFromCart(item._id))}
                    >
                      Remove
                    </button>

                    <a
                      href={getAmazonBookUrl(item)}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        fontSize: "13px",
                        color: "#60a5fa",
                        fontWeight: "600",
                        textDecoration: "underline"
                      }}
                    >
                      View on Amazon ↗
                    </a>
                  </div>
                </div>

                <div className="item-total">
                  ₹{((Number(item.price) || 0) * item.quantity).toFixed(2)}
                </div>
              </div>
            );
          })}
        </div>

        {/* CART SUMMARY */}
        <div className="cart-summary">
          <h2>Order Summary</h2>
          <p>
            Items:{" "}
            {cartItems.reduce((sum, item) => sum + item.quantity, 0)}
          </p>
          <hr />
          <h2>Total: ₹{total.toFixed(2)}</h2>

          {/* PRIMARY: AMAZON PAY CLOUD CHECKOUT */}
          <button
            type="button"
            className="btn btn-warning"
            onClick={() => handleProceedToCheckout("amazon")}
            style={{
              backgroundColor: "#ffd814",
              border: "1px solid #fcd200",
              color: "#0f1111",
              fontWeight: "700",
              width: "100%",
              marginBottom: "10px",
              padding: "13px",
              fontSize: "15px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              cursor: "pointer"
            }}
          >
            <span>🟡</span> Pay with Amazon Pay (₹{total.toFixed(2)}) ➔
          </button>

          {/* SECONDARY: RAZORPAY CLOUD CHECKOUT */}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => handleProceedToCheckout("popup")}
            style={{
              width: "100%",
              marginBottom: "10px",
              padding: "11px",
              fontSize: "14px",
              fontWeight: "600",
              cursor: "pointer",
              background: "#2563eb",
              border: "1px solid #3b82f6",
              borderRadius: "6px",
              boxShadow: "0 4px 12px rgba(37, 99, 235, 0.35)"
            }}
          >
            ⚡ Pay with Razorpay (₹{total.toFixed(2)})
          </button>

          <button
            className="btn btn-danger"
            onClick={() => dispatch(clearCart())}
            style={{ width: "100%", marginBottom: "8px" }}
          >
            Clear Cart
          </button>

          <Link to="/books" className="btn btn-light" style={{ display: "block", textAlign: "center" }}>
            Continue Shopping
          </Link>
        </div>
      </div>

      {/* CHECKOUT MODAL */}
      {isCheckoutOpen && (
        <div className="checkout-modal-overlay">
          <div className="checkout-modal">
            <div className="checkout-modal-header">
              <div>
                <h2 style={{ margin: 0, color: "#ffffff" }}>☁️ Cloud Checkout & Payment</h2>
                <span style={{ fontSize: "13px", color: "#cbd5e1" }}>
                  Orders & payment transactions saved in MongoDB Atlas Cloud
                </span>
              </div>
              <button
                className="close-modal-btn"
                onClick={() => !isProcessing && setIsCheckoutOpen(false)}
                disabled={isProcessing}
              >
                ✕
              </button>
            </div>

            {/* ERROR NOTICE & GUIDANCE */}
            {checkoutError && (
              <div className="checkout-error-box">
                <strong>Notice: </strong> {checkoutError}
                {isAuthError && (
                  <div style={{ marginTop: "10px", fontSize: "13px", lineHeight: "1.5" }}>
                    <p style={{ margin: "4px 0" }}>
                      💡 <strong>Why this happened:</strong> Razorpay's authentication rejected the API keys. In <code>server/.env</code>, the keys are either empty or using placeholders (e.g. <code>rzp_test_yourKeyIdHere</code>).
                    </p>
                    <p style={{ margin: "6px 0 2px" }}>
                      👉 <strong>Instant Solution:</strong> Switch to <strong>"Demo / Sandbox Mode"</strong> below to test complete checkout right now, or generate free keys at <a href="https://dashboard.razorpay.com/app/keys" target="_blank" rel="noreferrer" style={{ textDecoration: "underline", color: "#93c5fd" }}>Razorpay Dashboard</a>.
                    </p>
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handlePayment} className="checkout-form">
              {/* PAYMENT OPTION SELECTOR */}
              <div style={{ marginBottom: "18px" }}>
                <label style={{ display: "block", marginBottom: "8px", fontWeight: "700", color: "#ffffff" }}>
                  Select How You Want to Pay:
                </label>

                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  {/* OPTION 1: AMAZON PAY (DIRECT REDIRECT & RETURN) */}
                  <label
                    style={{
                      flex: "1 1 100%",
                      padding: "12px",
                      border: paymentMode === "amazon" ? "2px solid #f59e0b" : "1px solid #334155",
                      borderRadius: "8px",
                      background: paymentMode === "amazon" ? "rgba(245, 158, 11, 0.12)" : "#06090e",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      marginBottom: "4px"
                    }}
                  >
                    <input
                      type="radio"
                      name="paymentMode"
                      value="amazon"
                      checked={paymentMode === "amazon"}
                      onChange={() => setPaymentMode("amazon")}
                      style={{ accentColor: "#f59e0b", width: "auto" }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <strong style={{ color: "#ffffff", fontSize: "15px" }}>🟡 Amazon Pay</strong>
                        <span style={{ fontSize: "11px", background: "#f59e0b", color: "#0f1111", padding: "2px 6px", borderRadius: "4px", fontWeight: "700" }}>
                          Direct Redirect & Return
                        </span>
                      </div>
                      <span style={{ display: "block", fontSize: "12.5px", color: "#cbd5e1", marginTop: "3px" }}>
                        Redirects directly to Amazon to pay (Balance, UPI, Cards) & returns to BookStore
                      </span>
                    </div>
                  </label>

                  {/* OPTION 2: RAZORPAY POPUP */}
                  <label
                    style={{
                      flex: "1 1 calc(50% - 5px)",
                      padding: "10px",
                      border: paymentMode === "popup" ? "2px solid #3b82f6" : "1px solid #334155",
                      borderRadius: "8px",
                      background: paymentMode === "popup" ? "rgba(37, 99, 235, 0.16)" : "#06090e",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px"
                    }}
                  >
                    <input
                      type="radio"
                      name="paymentMode"
                      value="popup"
                      checked={paymentMode === "popup"}
                      onChange={() => setPaymentMode("popup")}
                      style={{ width: "auto" }}
                    />
                    <div>
                      <strong style={{ color: "#ffffff" }}>⚡ Razorpay Popup</strong>
                      <span style={{ display: "block", fontSize: "12px", color: "#cbd5e1" }}>
                        Pay inside this webpage
                      </span>
                    </div>
                  </label>

                  {/* OPTION 3: RAZORPAY WEBSITE REDIRECT */}
                  <label
                    style={{
                      flex: "1 1 calc(50% - 5px)",
                      padding: "10px",
                      border: paymentMode === "redirect" ? "2px solid #3b82f6" : "1px solid #334155",
                      borderRadius: "8px",
                      background: paymentMode === "redirect" ? "rgba(37, 99, 235, 0.16)" : "#06090e",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px"
                    }}
                  >
                    <input
                      type="radio"
                      name="paymentMode"
                      value="redirect"
                      checked={paymentMode === "redirect"}
                      onChange={() => setPaymentMode("redirect")}
                      style={{ width: "auto" }}
                    />
                    <div>
                      <strong style={{ color: "#ffffff" }}>🌐 Razorpay Website</strong>
                      <span style={{ display: "block", fontSize: "12px", color: "#cbd5e1" }}>
                        Redirect to Razorpay
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* DEMO SANDBOX TOGGLE */}
              <div
                style={{
                  background: "#06090e",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  border: "1px dashed #475569",
                  marginBottom: "16px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between"
                }}
              >
                <div>
                  <span style={{ fontSize: "13.5px", fontWeight: "700", color: "#f8fafc" }}>
                    🧪 Sandbox / Demo Simulation
                  </span>
                  <p style={{ margin: "2px 0 0", fontSize: "12px", color: "#cbd5e1" }}>
                    Enables full checkout even without Razorpay live keys
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={useDemoMode}
                  onChange={(e) => setUseDemoMode(e.target.checked)}
                  style={{ width: "18px", height: "18px", cursor: "pointer" }}
                />
              </div>

              {/* SHIPPING ADDRESS FIELDS */}
              <div className="form-group">
                <label>Full Name *</label>
                <input
                  type="text"
                  name="name"
                  value={shippingAddress.name}
                  onChange={handleInputChange}
                  placeholder="Enter full recipient name"
                  required
                />
              </div>

              <div className="form-group">
                <label>Phone Number *</label>
                <input
                  type="tel"
                  name="phone"
                  value={shippingAddress.phone}
                  onChange={handleInputChange}
                  placeholder="10-digit mobile number"
                  required
                />
              </div>

              <div className="form-group">
                <label>Street Address *</label>
                <input
                  type="text"
                  name="street"
                  value={shippingAddress.street}
                  onChange={handleInputChange}
                  placeholder="House/Flat No, Street, Landmark"
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>City *</label>
                  <input
                    type="text"
                    name="city"
                    value={shippingAddress.city}
                    onChange={handleInputChange}
                    placeholder="City"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>State *</label>
                  <input
                    type="text"
                    name="state"
                    value={shippingAddress.state}
                    onChange={handleInputChange}
                    placeholder="State"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>PIN Code *</label>
                  <input
                    type="text"
                    name="pincode"
                    value={shippingAddress.pincode}
                    onChange={handleInputChange}
                    placeholder="6-digit PIN"
                    required
                  />
                </div>
              </div>

              {/* SUMMARY */}
              <div className="checkout-order-summary">
                <div className="summary-line">
                  <span>Total Items:</span>
                  <span>
                    {cartItems.reduce((sum, item) => sum + item.quantity, 0)}
                  </span>
                </div>
                <div className="summary-line total">
                  <strong>Total Amount:</strong>
                  <strong>₹{total.toFixed(2)}</strong>
                </div>
              </div>

              {/* ACTIONS */}
              <div className="checkout-actions">
                <button
                  type="button"
                  className="btn btn-light"
                  onClick={() => setIsCheckoutOpen(false)}
                  disabled={isProcessing}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary pay-now-btn"
                  style={{
                    backgroundColor: paymentMode === "amazon" ? "#ffd814" : "#2563eb",
                    borderColor: paymentMode === "amazon" ? "#fcd200" : "#3b82f6",
                    color: paymentMode === "amazon" ? "#0f1111" : "#ffffff",
                    fontWeight: "700"
                  }}
                  disabled={isProcessing}
                >
                  {isProcessing
                    ? "Processing..."
                    : paymentMode === "amazon"
                    ? `Proceed to Amazon Pay (₹${total.toFixed(2)}) ➔`
                    : paymentMode === "redirect"
                    ? `Proceed to Razorpay Website (₹${total.toFixed(2)})`
                    : `Pay ₹${total.toFixed(2)} via Razorpay`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Cart;