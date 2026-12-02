import React, { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { clearCart } from "../../reducers/cart";
import { setAlert } from "../../actions/alert";
import { apiUrl } from "../../utils/api";

const AmazonPayPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();

  const orderId = searchParams.get("orderId") || "";
  const amount = searchParams.get("amount") || "0.00";

  const [selectedMethod, setSelectedMethod] = useState("balance");
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");

  const handlePay = async (e) => {
    e.preventDefault();
    setError("");
    setIsProcessing(true);

    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setError("User session expired. Please log in.");
        setIsProcessing(false);
        return;
      }

      const amazonTxnId = `AMZN_PAY_${Date.now()}_${Math.random()
        .toString(36)
        .substring(2, 7)
        .toUpperCase()}`;

      // Complete order on backend
      const response = await fetch(apiUrl("/api/payment/complete-amazon-order"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-auth-token": token
        },
        body: JSON.stringify({
          orderId,
          paymentId: amazonTxnId
        })
      });

      let data;
      const text = await response.text();
      try {
        data = JSON.parse(text);
      } catch (_) {
        if (text.startsWith("<!DOCTYPE") || text.includes("<html")) {
          throw new Error(
            "Backend server returned an HTML error. Please restart backend with 'npm start' in server/ folder."
          );
        }
        throw new Error(text || "Server error");
      }

      if (response.ok && data.success) {
        dispatch(clearCart());
        dispatch(
          setAlert(
            `Amazon Pay payment of ₹${Number(amount).toFixed(2)} successful! Txn: ${amazonTxnId}`,
            "success"
          )
        );
        // Return to bookstore website with payment confirmation
        navigate(`/profile?payment_status=success&provider=amazon_pay&order_id=${orderId}`);
      } else {
        setError(data.message || "Failed to process Amazon Pay payment");
      }
    } catch (err) {
      console.error("Amazon Pay error:", err);
      setError("Unable to connect to bookstore server");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div style={styles.page}>
      {/* AMAZON HEADER */}
      <header style={styles.amazonHeader}>
        <div style={styles.headerInner}>
          <div style={styles.logoContainer}>
            <span style={styles.amazonText}>amazon</span>
            <span style={styles.payText}>pay</span>
            <span style={styles.smileArrow}>◡</span>
          </div>

          <div style={styles.secureBadge}>
            <span>🔒 100% Secure Checkout</span>
          </div>
        </div>
      </header>

      {/* MAIN CHECKOUT CONTAINER */}
      <div style={styles.container}>
        <div style={styles.checkoutCard}>
          {/* MERCHANT & ORDER BANNER */}
          <div style={styles.merchantBanner}>
            <div>
              <span style={styles.merchantLabel}>Paying Merchant</span>
              <h3 style={styles.merchantName}>BookStore Online</h3>
              {orderId && (
                <span style={styles.orderIdText}>Order #{orderId.slice(-8).toUpperCase()}</span>
              )}
            </div>

            <div style={styles.amountBadge}>
              <span style={styles.amountLabel}>Total Due</span>
              <h2 style={styles.amountValue}>₹{Number(amount).toFixed(2)}</h2>
            </div>
          </div>

          {error && <div style={styles.errorBox}>⚠️ {error}</div>}

          {/* AMAZON PAY METHODS */}
          <form onSubmit={handlePay} style={styles.form}>
            <h4 style={styles.sectionTitle}>Select Amazon Pay Payment Method:</h4>

            {/* OPTION 1: AMAZON PAY BALANCE */}
            <label
              style={{
                ...styles.methodCard,
                ...(selectedMethod === "balance" ? styles.selectedMethodCard : {})
              }}
            >
              <input
                type="radio"
                name="amazonMethod"
                value="balance"
                checked={selectedMethod === "balance"}
                onChange={() => setSelectedMethod("balance")}
                style={styles.radio}
              />
              <div style={styles.methodInfo}>
                <div style={styles.methodTitleRow}>
                  <strong>Amazon Pay Balance</strong>
                  <span style={styles.fastTag}>⚡ Instant</span>
                </div>
                <p style={styles.methodSubtext}>
                  Available Balance: <span style={{ color: "#007600", fontWeight: "700" }}>₹10,000.00</span>
                </p>
              </div>
            </label>

            {/* OPTION 2: AMAZON PAY UPI */}
            <label
              style={{
                ...styles.methodCard,
                ...(selectedMethod === "upi" ? styles.selectedMethodCard : {})
              }}
            >
              <input
                type="radio"
                name="amazonMethod"
                value="upi"
                checked={selectedMethod === "upi"}
                onChange={() => setSelectedMethod("upi")}
                style={styles.radio}
              />
              <div style={styles.methodInfo}>
                <div style={styles.methodTitleRow}>
                  <strong>Amazon Pay UPI</strong>
                  <span style={styles.upiTag}>Linked Bank</span>
                </div>
                <p style={styles.methodSubtext}>State Bank of India (Ending in **4092)</p>
              </div>
            </label>

            {/* OPTION 3: SAVED CARDS ON AMAZON */}
            <label
              style={{
                ...styles.methodCard,
                ...(selectedMethod === "card" ? styles.selectedMethodCard : {})
              }}
            >
              <input
                type="radio"
                name="amazonMethod"
                value="card"
                checked={selectedMethod === "card"}
                onChange={() => setSelectedMethod("card")}
                style={styles.radio}
              />
              <div style={styles.methodInfo}>
                <div style={styles.methodTitleRow}>
                  <strong>Credit / Debit Card</strong>
                  <span style={styles.cardTag}>Saved on Amazon</span>
                </div>
                <p style={styles.methodSubtext}>HDFC Bank Visa ending in 9812</p>
              </div>
            </label>

            {/* OPTION 4: AMAZON PAY LATER */}
            <label
              style={{
                ...styles.methodCard,
                ...(selectedMethod === "later" ? styles.selectedMethodCard : {})
              }}
            >
              <input
                type="radio"
                name="amazonMethod"
                value="later"
                checked={selectedMethod === "later"}
                onChange={() => setSelectedMethod("later")}
                style={styles.radio}
              />
              <div style={styles.methodInfo}>
                <div style={styles.methodTitleRow}>
                  <strong>Amazon Pay Later</strong>
                  <span style={styles.emiTag}>0% EMI</span>
                </div>
                <p style={styles.methodSubtext}>Approved Credit Limit: ₹25,000.00</p>
              </div>
            </label>

            {/* PAY NOW BUTTON */}
            <button
              type="submit"
              disabled={isProcessing}
              style={{
                ...styles.payButton,
                ...(isProcessing ? { opacity: 0.7, cursor: "not-allowed" } : {})
              }}
            >
              {isProcessing
                ? "Processing on Amazon..."
                : `Pay ₹${Number(amount).toFixed(2)} with Amazon Pay`}
            </button>

            {/* RETURN BUTTON */}
            <div style={styles.returnRow}>
              <button
                type="button"
                onClick={() => navigate("/cart")}
                style={styles.cancelLink}
              >
                ← Cancel and return to BookStore
              </button>
            </div>

            {/* EXTERNAL AMAZON PORTAL LINK */}
            <div style={styles.externalPortalBox}>
              <p style={{ margin: "0 0 4px", fontSize: "12px", color: "#565959" }}>
                Official Amazon Pay India:
              </p>
              <a
                href="https://www.amazon.in/amazonpay/home"
                target="_blank"
                rel="noreferrer"
                style={styles.externalLink}
              >
                Visit Amazon Pay Portal (amazon.in/amazonpay) ↗
              </a>
            </div>
          </form>

          {/* FOOTER */}
          <footer style={styles.cardFooter}>
            <p style={{ margin: 0 }}>
              By confirming your purchase, you agree to Amazon Pay's Terms & Conditions.
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
};

const styles = {
  page: {
    minHeight: "90vh",
    backgroundColor: "#eaeded",
    fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif"
  },
  amazonHeader: {
    backgroundColor: "#131921",
    color: "#ffffff",
    padding: "14px 24px",
    boxShadow: "0 2px 5px rgba(0,0,0,0.2)"
  },
  headerInner: {
    maxWidth: "800px",
    margin: "0 auto",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center"
  },
  logoContainer: {
    display: "flex",
    alignItems: "baseline",
    position: "relative"
  },
  amazonText: {
    fontSize: "24px",
    fontWeight: "900",
    letterSpacing: "-0.5px",
    color: "#ffffff"
  },
  payText: {
    fontSize: "24px",
    fontWeight: "900",
    color: "#ff9900",
    marginLeft: "4px"
  },
  smileArrow: {
    color: "#ff9900",
    fontSize: "18px",
    position: "absolute",
    bottom: "-10px",
    left: "14px"
  },
  secureBadge: {
    fontSize: "13px",
    color: "#999999",
    background: "rgba(255, 255, 255, 0.08)",
    padding: "6px 12px",
    borderRadius: "20px"
  },
  container: {
    display: "flex",
    justifyContent: "center",
    alignItems: "flex-start",
    padding: "30px 15px"
  },
  checkoutCard: {
    backgroundColor: "#ffffff",
    borderRadius: "8px",
    width: "100%",
    maxWidth: "520px",
    boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
    border: "1px solid #d5d9d9",
    overflow: "hidden"
  },
  merchantBanner: {
    backgroundColor: "#f7fafa",
    borderBottom: "1px solid #d5d9d9",
    padding: "20px 24px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center"
  },
  merchantLabel: {
    fontSize: "12px",
    color: "#565959",
    display: "block",
    textTransform: "uppercase",
    letterSpacing: "0.5px"
  },
  merchantName: {
    fontSize: "18px",
    color: "#0f1111",
    margin: "2px 0 0"
  },
  orderIdText: {
    fontSize: "12px",
    color: "#007185",
    display: "block",
    marginTop: "2px"
  },
  amountBadge: {
    textAlign: "right"
  },
  amountLabel: {
    fontSize: "12px",
    color: "#565959",
    display: "block"
  },
  amountValue: {
    fontSize: "24px",
    color: "#b12704",
    margin: "2px 0 0",
    fontWeight: "800"
  },
  errorBox: {
    backgroundColor: "#fff4f4",
    border: "1px solid #d00",
    color: "#c00",
    padding: "12px 18px",
    margin: "16px 24px 0",
    borderRadius: "4px",
    fontSize: "13px"
  },
  form: {
    padding: "24px"
  },
  sectionTitle: {
    fontSize: "15px",
    color: "#0f1111",
    marginBottom: "14px",
    marginTop: 0
  },
  methodCard: {
    display: "flex",
    alignItems: "flex-start",
    padding: "14px",
    border: "1px solid #d5d9d9",
    borderRadius: "8px",
    marginBottom: "12px",
    cursor: "pointer",
    backgroundColor: "#ffffff",
    transition: "all 0.15s ease"
  },
  selectedMethodCard: {
    borderColor: "#ff9900",
    backgroundColor: "#fef8f2",
    boxShadow: "0 0 0 1px #ff9900"
  },
  radio: {
    marginTop: "4px",
    marginRight: "12px",
    accentColor: "#ff9900",
    cursor: "pointer"
  },
  methodInfo: {
    flex: 1
  },
  methodTitleRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center"
  },
  fastTag: {
    fontSize: "11px",
    background: "#e7f4e8",
    color: "#007600",
    padding: "2px 6px",
    borderRadius: "4px",
    fontWeight: "700"
  },
  upiTag: {
    fontSize: "11px",
    background: "#f0f2f2",
    color: "#565959",
    padding: "2px 6px",
    borderRadius: "4px"
  },
  cardTag: {
    fontSize: "11px",
    background: "#f0f2f2",
    color: "#565959",
    padding: "2px 6px",
    borderRadius: "4px"
  },
  emiTag: {
    fontSize: "11px",
    background: "#fff8e7",
    color: "#b12704",
    padding: "2px 6px",
    borderRadius: "4px",
    fontWeight: "700"
  },
  methodSubtext: {
    fontSize: "13px",
    color: "#565959",
    margin: "4px 0 0"
  },
  payButton: {
    width: "100%",
    backgroundColor: "#ffd814",
    border: "1px solid #fcd200",
    borderRadius: "8px",
    padding: "14px",
    fontSize: "16px",
    fontWeight: "700",
    color: "#0f1111",
    cursor: "pointer",
    boxShadow: "0 2px 5px rgba(213,217,217,0.5)",
    marginTop: "16px",
    transition: "background-color 0.15s ease"
  },
  returnRow: {
    textAlign: "center",
    marginTop: "14px"
  },
  cancelLink: {
    background: "transparent",
    border: "none",
    color: "#007185",
    fontSize: "13px",
    cursor: "pointer",
    textDecoration: "underline"
  },
  externalPortalBox: {
    marginTop: "20px",
    padding: "12px",
    backgroundColor: "#f7fafa",
    borderRadius: "6px",
    border: "1px dashed #d5d9d9",
    textAlign: "center"
  },
  externalLink: {
    fontSize: "12px",
    color: "#007185",
    fontWeight: "600",
    textDecoration: "none"
  },
  cardFooter: {
    backgroundColor: "#f7fafa",
    borderTop: "1px solid #d5d9d9",
    padding: "12px 24px",
    fontSize: "11px",
    color: "#565959",
    textAlign: "center"
  }
};

export default AmazonPayPage;
