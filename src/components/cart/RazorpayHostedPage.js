import React, { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { clearCart } from "../../reducers/cart";
import { setAlert } from "../../actions/alert";
import { apiUrl } from "../../utils/api";

const RazorpayHostedPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();

  const orderId = searchParams.get("orderId") || "";
  const amount = searchParams.get("amount") || "0.00";

  const [paymentMethod, setPaymentMethod] = useState("upi");
  const [upiId, setUpiId] = useState("user@upi");
  const [cardNumber, setCardNumber] = useState("4111 2222 3333 4444");
  const [cardExpiry, setCardExpiry] = useState("12/28");
  const [cardCvv, setCardCvv] = useState("123");
  const [isPaying, setIsPaying] = useState(false);
  const [error, setError] = useState("");

  const handleCompletePayment = async (e) => {
    e.preventDefault();
    setError("");
    setIsPaying(true);

    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setError("User session expired. Please log in.");
        setIsPaying(false);
        return;
      }

      const paymentId = `pay_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

      const response = await fetch(apiUrl("/api/payment/complete-hosted"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-auth-token": token
        },
        body: JSON.stringify({
          orderId,
          paymentId
        })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        dispatch(clearCart());
        dispatch(
          setAlert(
            `Payment of ₹${Number(amount).toFixed(2)} successful! Receipt: ${paymentId}`,
            "success"
          )
        );
        navigate("/profile");
      } else {
        setError(data.message || "Failed to process payment");
      }
    } catch (err) {
      console.error("Payment error:", err);
      setError("Server connection failed");
    } finally {
      setIsPaying(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        {/* RAZORPAY HEADER */}
        <div style={styles.header}>
          <div style={styles.brandRow}>
            <div style={styles.rzpBadge}>
              <span style={styles.rzpIcon}>⚡</span>
              <span style={styles.rzpText}>Razorpay Gateway</span>
            </div>
            <span style={styles.trustedTag}>🔒 256-bit Secure</span>
          </div>

          <div style={styles.amountBox}>
            <span style={styles.amountLabel}>Pay to: BookStore Online</span>
            <h2 style={styles.amountValue}>₹{Number(amount).toFixed(2)}</h2>
            {orderId && (
              <span style={styles.orderIdTag}>Order ID: #{orderId.slice(-8).toUpperCase()}</span>
            )}
          </div>
        </div>

        {error && <div style={styles.errorBox}>{error}</div>}

        {/* PAYMENT METHOD TABS */}
        <div style={styles.tabsRow}>
          <button
            type="button"
            style={{
              ...styles.tabBtn,
              ...(paymentMethod === "upi" ? styles.activeTab : {})
            }}
            onClick={() => setPaymentMethod("upi")}
          >
            📱 UPI / QR
          </button>
          <button
            type="button"
            style={{
              ...styles.tabBtn,
              ...(paymentMethod === "card" ? styles.activeTab : {})
            }}
            onClick={() => setPaymentMethod("card")}
          >
            💳 Cards
          </button>
          <button
            type="button"
            style={{
              ...styles.tabBtn,
              ...(paymentMethod === "netbanking" ? styles.activeTab : {})
            }}
            onClick={() => setPaymentMethod("netbanking")}
          >
            🏦 Net Banking
          </button>
        </div>

        {/* PAYMENT BODY */}
        <form onSubmit={handleCompletePayment} style={styles.form}>
          {paymentMethod === "upi" && (
            <div>
              <div style={styles.upiQrBox}>
                <div style={styles.qrPlaceholder}>
                  <span style={{ fontSize: "38px" }}>📱</span>
                  <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#64748b" }}>
                    Scan with GPay, PhonePe, Paytm
                  </p>
                </div>
              </div>

              <div style={{ marginTop: "15px" }}>
                <label style={styles.label}>Or enter UPI ID / VPA</label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  style={styles.input}
                  placeholder="username@bank"
                  required
                />
              </div>
            </div>
          )}

          {paymentMethod === "card" && (
            <div>
              <div style={{ marginBottom: "12px" }}>
                <label style={styles.label}>Card Number</label>
                <input
                  type="text"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  style={styles.input}
                  placeholder="16-digit card number"
                  required
                />
              </div>

              <div style={{ display: "flex", gap: "10px" }}>
                <div style={{ flex: 1 }}>
                  <label style={styles.label}>Expiry</label>
                  <input
                    type="text"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    style={styles.input}
                    placeholder="MM/YY"
                    required
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={styles.label}>CVV</label>
                  <input
                    type="password"
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value)}
                    style={styles.input}
                    placeholder="3 digits"
                    required
                  />
                </div>
              </div>
            </div>
          )}

          {paymentMethod === "netbanking" && (
            <div>
              <label style={styles.label}>Select Popular Bank</label>
              <select style={styles.input} defaultValue="HDFC">
                <option value="HDFC">HDFC Bank</option>
                <option value="SBI">State Bank of India</option>
                <option value="ICICI">ICICI Bank</option>
                <option value="AXIS">Axis Bank</option>
                <option value="KOTAK">Kotak Mahindra Bank</option>
              </select>
            </div>
          )}

          <button
            type="submit"
            style={{
              ...styles.payBtn,
              ...(isPaying ? { opacity: 0.6, cursor: "not-allowed" } : {})
            }}
            disabled={isPaying}
          >
            {isPaying ? "Processing Payment..." : `Pay ₹${Number(amount).toFixed(2)} Now`}
          </button>

          <div style={styles.footerNote}>
            <span>🔒 Secured by Razorpay Payment Systems</span>
          </div>
        </form>
      </div>
    </div>
  );
};

const styles = {
  container: {
    minHeight: "80vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "20px"
  },
  card: {
    background: "#ffffff",
    borderRadius: "16px",
    maxWidth: "460px",
    width: "100%",
    boxShadow: "0 20px 35px -10px rgba(12, 35, 64, 0.15), 0 1px 3px rgba(0,0,0,0.08)",
    overflow: "hidden",
    border: "1px solid #e2e8f0"
  },
  header: {
    background: "linear-gradient(135deg, #0c2340 0%, #1e3a8a 100%)",
    color: "#ffffff",
    padding: "24px"
  },
  brandRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "16px"
  },
  rzpBadge: {
    display: "flex",
    alignItems: "center",
    gap: "6px"
  },
  rzpIcon: {
    fontSize: "18px"
  },
  rzpText: {
    fontSize: "15px",
    fontWeight: "700",
    letterSpacing: "0.5px"
  },
  trustedTag: {
    fontSize: "12px",
    background: "rgba(255, 255, 255, 0.15)",
    padding: "3px 8px",
    borderRadius: "20px"
  },
  amountBox: {
    borderTop: "1px solid rgba(255, 255, 255, 0.15)",
    paddingTop: "12px"
  },
  amountLabel: {
    fontSize: "13px",
    color: "#93c5fd",
    display: "block",
    marginBottom: "4px"
  },
  amountValue: {
    fontSize: "28px",
    fontWeight: "800",
    margin: 0
  },
  orderIdTag: {
    fontSize: "12px",
    color: "#cbd5e1",
    display: "block",
    marginTop: "4px"
  },
  tabsRow: {
    display: "flex",
    borderBottom: "1px solid #e2e8f0",
    background: "#f8fafc"
  },
  tabBtn: {
    flex: 1,
    padding: "12px 6px",
    border: "none",
    background: "transparent",
    fontSize: "13px",
    fontWeight: "600",
    color: "#64748b",
    cursor: "pointer",
    transition: "all 0.15s ease"
  },
  activeTab: {
    color: "#1e3a8a",
    borderBottom: "2px solid #1e3a8a",
    background: "#ffffff"
  },
  form: {
    padding: "24px"
  },
  label: {
    display: "block",
    fontSize: "13px",
    fontWeight: "600",
    color: "#334155",
    marginBottom: "6px"
  },
  input: {
    width: "100%",
    padding: "10px 12px",
    borderRadius: "6px",
    border: "1px solid #cbd5e1",
    fontSize: "14px",
    boxSizing: "border-box",
    outline: "none"
  },
  upiQrBox: {
    textAlign: "center",
    padding: "12px",
    background: "#f8fafc",
    borderRadius: "8px",
    border: "1px dashed #cbd5e1"
  },
  qrPlaceholder: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center"
  },
  payBtn: {
    width: "100%",
    background: "#0284c7",
    color: "#ffffff",
    border: "none",
    padding: "14px",
    borderRadius: "8px",
    fontSize: "16px",
    fontWeight: "700",
    cursor: "pointer",
    marginTop: "20px",
    boxShadow: "0 4px 12px rgba(2, 132, 199, 0.35)",
    transition: "background 0.2s"
  },
  errorBox: {
    margin: "12px 24px 0",
    padding: "10px 14px",
    background: "#fef2f2",
    border: "1px solid #fecaca",
    color: "#b91c1c",
    borderRadius: "6px",
    fontSize: "13px"
  },
  footerNote: {
    textAlign: "center",
    marginTop: "16px",
    fontSize: "12px",
    color: "#94a3b8"
  }
};

export default RazorpayHostedPage;
