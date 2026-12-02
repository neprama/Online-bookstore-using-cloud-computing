const express = require("express");
const crypto = require("crypto");
const router = express.Router();

const auth = require("../middleware/auth");
const Order = require("../models/Order");
const Book = require("../models/Book");

// Helper to check if credentials are placeholders
function isPlaceholderConfig() {
  const keyId = process.env.RAZORPAY_KEY_ID || "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET || "";

  return (
    !keyId ||
    !keySecret ||
    keyId.includes("yourKeyId") ||
    keyId.includes("your_key_id") ||
    keySecret.includes("yourKeySecret") ||
    keySecret.includes("your_key_secret") ||
    keyId === "your_razorpay_key_id" ||
    keyId === "rzp_test_yourKeyIdHere"
  );
}

// ==========================================
// GET RAZORPAY KEY & STATUS
// GET /api/payment/key
// ==========================================
router.get("/key", (req, res) => {
  const isPlaceholder = isPlaceholderConfig();
  res.json({
    key: process.env.RAZORPAY_KEY_ID || "",
    isConfigured: !isPlaceholder
  });
});

// Helper: Call Razorpay /v1/orders
async function callRazorpayCreateOrder(amountInPaise, currency = "INR", receipt) {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (isPlaceholderConfig()) {
    const err = new Error(
      "Razorpay API Keys in server/.env are currently placeholder test keys. Please set your real Razorpay Test Key ID and Secret from https://dashboard.razorpay.com, or use Demo Mode."
    );
    err.isAuthError = true;
    throw err;
  }

  const basicAuth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");

  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${basicAuth}`
    },
    body: JSON.stringify({
      amount: amountInPaise,
      currency,
      receipt
    })
  });

  const data = await response.json();

  if (!response.ok) {
    const isAuth =
      response.status === 401 ||
      data.error?.description?.toLowerCase().includes("authentication failed");

    const errMsg = isAuth
      ? "Razorpay Authentication Failed: Your Key ID or Secret in server/.env is invalid. Check your keys at https://dashboard.razorpay.com/app/keys or switch to Demo Mode."
      : data.error?.description || "Failed to create Razorpay order";

    const error = new Error(errMsg);
    error.isAuthError = isAuth;
    throw error;
  }

  return data;
}

// Helper: Call Razorpay /v1/payment_links for website redirect
async function callRazorpayCreatePaymentLink(amountInPaise, customer, orderId, returnUrl) {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (isPlaceholderConfig()) {
    const err = new Error(
      "Razorpay credentials are placeholder keys. Please configure them in server/.env or use Demo Mode."
    );
    err.isAuthError = true;
    throw err;
  }

  const basicAuth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");

  const response = await fetch("https://api.razorpay.com/v1/payment_links", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${basicAuth}`
    },
    body: JSON.stringify({
      amount: amountInPaise,
      currency: "INR",
      accept_partial: false,
      description: "BookStore Purchase",
      customer: {
        name: customer.name,
        email: customer.email || "customer@example.com",
        contact: customer.phone
      },
      notify: {
        sms: false,
        email: false
      },
      reminder_enable: false,
      notes: {
        orderId: orderId.toString()
      },
      callback_url: returnUrl,
      callback_method: "get"
    })
  });

  const data = await response.json();

  if (!response.ok) {
    const isAuth =
      response.status === 401 ||
      data.error?.description?.toLowerCase().includes("authentication failed");

    const errMsg = isAuth
      ? "Razorpay Authentication Failed: Your Key ID or Secret is invalid. Verify at https://dashboard.razorpay.com/app/keys or use Demo Mode."
      : data.error?.description || "Failed to create Razorpay Payment Link";

    const error = new Error(errMsg);
    error.isAuthError = isAuth;
    throw error;
  }

  return data;
}

// Helper: Validate items stock in MongoDB Atlas before creating any order
async function validateStock(items) {
  for (const item of items) {
    const bookId = item._id || item.book;
    if (!bookId) continue;

    const bookDoc = await Book.findById(bookId);
    if (!bookDoc) {
      const err = new Error(`Book "${item.title || "Unknown"}" was not found in catalog.`);
      err.statusCode = 404;
      throw err;
    }

    const availableStock = bookDoc.stock !== undefined ? Number(bookDoc.stock) : 10;
    const requestedQty = Number(item.quantity) || 1;

    if (availableStock <= 0) {
      const err = new Error(`"${bookDoc.title}" is currently out of stock.`);
      err.statusCode = 400;
      throw err;
    }

    if (requestedQty > availableStock) {
      const err = new Error(
        `Insufficient stock for "${bookDoc.title}". You requested ${requestedQty}, but only ${availableStock} are available in stock.`
      );
      err.statusCode = 400;
      throw err;
    }
  }
}

// ==========================================
// CREATE ORDER (FOR RAZORPAY POPUP)
// POST /api/payment/create-order
// ==========================================
router.post("/create-order", auth, async (req, res) => {
  try {
    const { items, shippingAddress, totalAmount, useDemoMode } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Cart is empty" });
    }

    if (
      !shippingAddress ||
      !shippingAddress.name ||
      !shippingAddress.phone ||
      !shippingAddress.street ||
      !shippingAddress.city ||
      !shippingAddress.state ||
      !shippingAddress.pincode
    ) {
      return res.status(400).json({
        message: "Please provide complete shipping address including name and phone"
      });
    }

    const calculatedTotal = Number(totalAmount);
    if (!calculatedTotal || calculatedTotal <= 0) {
      return res.status(400).json({ message: "Invalid order amount" });
    }

    // 0. Validate that items are available in stock
    await validateStock(items);

    const amountInPaise = Math.round(calculatedTotal * 100);
    const receipt = `rcpt_${Date.now()}_${req.user._id.toString().slice(-4)}`;

    const orderItems = items.map((item) => ({
      book: item._id || item.book,
      title: item.title,
      author: item.author || "Unknown Author",
      quantity: Number(item.quantity) || 1,
      price: Number(item.price) || 0,
      image: item.imageLarge || item.imageMedium || item.imageSmall || item.image || ""
    }));

    // If Demo Mode requested or placeholder keys
    const isDemo = useDemoMode || isPlaceholderConfig();

    if (isDemo) {
      const demoOrderId = `order_demo_${Date.now()}`;

      const order = new Order({
        user: req.user._id,
        items: orderItems,
        shippingAddress,
        totalAmount: calculatedTotal,
        currency: "INR",
        razorpayOrderId: demoOrderId,
        paymentStatus: "created",
        orderStatus: "Processing"
      });

      await order.save();

      return res.status(201).json({
        success: true,
        orderId: order._id,
        razorpayOrderId: demoOrderId,
        amount: amountInPaise,
        currency: "INR",
        keyId: process.env.RAZORPAY_KEY_ID || "rzp_test_demo",
        isDemo: true
      });
    }

    // Call real Razorpay API
    let razorpayOrder;
    try {
      razorpayOrder = await callRazorpayCreateOrder(amountInPaise, "INR", receipt);
    } catch (err) {
      console.error("Razorpay Order API Error:", err.message);
      return res.status(err.isAuthError ? 401 : 500).json({
        message: err.message,
        isAuthError: err.isAuthError
      });
    }

    const order = new Order({
      user: req.user._id,
      items: orderItems,
      shippingAddress,
      totalAmount: calculatedTotal,
      currency: "INR",
      razorpayOrderId: razorpayOrder.id,
      paymentStatus: "created",
      orderStatus: "Processing"
    });

    await order.save();

    res.status(201).json({
      success: true,
      orderId: order._id,
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      isDemo: false
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    console.error("Create order error:", error);
    res.status(500).json({ message: "Server error creating order" });
  }
});

// =========================================================
// CREATE PAYMENT LINK (FOR REDIRECT TO RAZORPAY WEBSITE)
// POST /api/payment/create-payment-link
// =========================================================
router.post("/create-payment-link", auth, async (req, res) => {
  try {
    const { items, shippingAddress, totalAmount, useDemoMode } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Cart is empty" });
    }

    if (
      !shippingAddress ||
      !shippingAddress.name ||
      !shippingAddress.phone ||
      !shippingAddress.street ||
      !shippingAddress.city ||
      !shippingAddress.state ||
      !shippingAddress.pincode
    ) {
      return res.status(400).json({
        message: "Please provide complete shipping address including name and phone"
      });
    }

    const calculatedTotal = Number(totalAmount);
    if (!calculatedTotal || calculatedTotal <= 0) {
      return res.status(400).json({ message: "Invalid order amount" });
    }

    // 0. Validate stock in MongoDB Atlas
    await validateStock(items);

    const amountInPaise = Math.round(calculatedTotal * 100);

    const orderItems = items.map((item) => ({
      book: item._id || item.book,
      title: item.title,
      author: item.author || "Unknown Author",
      quantity: Number(item.quantity) || 1,
      price: Number(item.price) || 0,
      image: item.imageLarge || item.imageMedium || item.imageSmall || item.image || ""
    }));

    // Pre-create Order in DB
    const placeholderOrderId = `plink_${Date.now()}`;
    const order = new Order({
      user: req.user._id,
      items: orderItems,
      shippingAddress,
      totalAmount: calculatedTotal,
      currency: "INR",
      razorpayOrderId: placeholderOrderId,
      paymentStatus: "created",
      orderStatus: "Processing"
    });

    await order.save();

    const isDemo = useDemoMode || isPlaceholderConfig();

    // In Demo Mode: Redirect to internal simulated Razorpay hosted gateway
    if (isDemo) {
      const demoUrl = `/checkout/razorpay-hosted?orderId=${order._id}&amount=${calculatedTotal}`;

      return res.status(201).json({
        success: true,
        orderId: order._id,
        paymentUrl: demoUrl,
        isDemo: true,
        message: "Redirecting to Razorpay Hosted Checkout"
      });
    }

    // Call Real Razorpay Payment Links API (https://rzp.io/...)
    const clientOrigin = (
      process.env.CLIENT_URL ||
      req.headers.origin ||
      "http://localhost:3000"
    ).replace(/\/$/, "");
    const returnUrl = `${clientOrigin}/profile?payment_status=success&order_id=${order._id}`;

    let linkData;
    try {
      linkData = await callRazorpayCreatePaymentLink(
        amountInPaise,
        {
          name: shippingAddress.name,
          phone: shippingAddress.phone,
          email: req.user.email
        },
        order._id,
        returnUrl
      );
    } catch (err) {
      console.error("Payment Link Error:", err.message);
      return res.status(err.isAuthError ? 401 : 500).json({
        message: err.message,
        isAuthError: err.isAuthError
      });
    }

    // Update with official Razorpay Payment Link ID
    order.razorpayOrderId = linkData.id;
    await order.save();

    res.status(201).json({
      success: true,
      orderId: order._id,
      paymentUrl: linkData.short_url,
      isDemo: false,
      message: "Redirecting to official Razorpay website"
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    console.error("Create payment link error:", error);
    res.status(500).json({ message: "Server error creating payment redirect link" });
  }
});

// ==========================================
// VERIFY PAYMENT (POPUP / STANDARD)
// POST /api/payment/verify
// ==========================================
router.post("/verify", auth, async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderId,
      isDemo
    } = req.body;

    const query = orderId
      ? { _id: orderId, user: req.user._id }
      : { razorpayOrderId: razorpay_order_id, user: req.user._id };

    const order = await Order.findOne(query);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Associated order not found"
      });
    }

    // Handle Demo Payment verification
    if (isDemo || razorpay_order_id?.startsWith("order_demo_")) {
      order.paymentStatus = "paid";
      order.razorpayPaymentId = razorpay_payment_id || `pay_demo_${Date.now()}`;
      order.razorpaySignature = "verified_demo_signature";
      await order.save();

      // Decrement stock
      if (order.items && order.items.length > 0) {
        for (const item of order.items) {
          if (item.book) {
            try {
              await Book.findByIdAndUpdate(item.book, { $inc: { stock: -item.quantity } });
            } catch (_) {}
          }
        }
      }

      return res.json({
        success: true,
        message: "Payment verified successfully (Demo Mode)",
        order
      });
    }

    // Standard Razorpay Verification
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: "Missing required payment verification details"
      });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return res.status(500).json({
        success: false,
        message: "Razorpay Key Secret is not configured on server"
      });
    }

    const generatedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const isMatch = generatedSignature === razorpay_signature;

    if (!isMatch) {
      order.paymentStatus = "failed";
      await order.save();
      return res.status(400).json({
        success: false,
        message: "Payment verification failed: Invalid signature"
      });
    }

    order.paymentStatus = "paid";
    order.razorpayPaymentId = razorpay_payment_id;
    order.razorpaySignature = razorpay_signature;
    if (req.body.paymentProvider) {
      order.paymentProvider = req.body.paymentProvider;
    }
    await order.save();

    // Decrement stock
    if (order.items && order.items.length > 0) {
      for (const item of order.items) {
        if (item.book) {
          try {
            await Book.findByIdAndUpdate(item.book, { $inc: { stock: -item.quantity } });
          } catch (_) {}
        }
      }
    }

    res.json({
      success: true,
      message: "Payment verified successfully",
      order
    });
  } catch (error) {
    console.error("Payment verification error:", error);
    res.status(500).json({
      success: false,
      message: "Server error during payment verification"
    });
  }
});

// ==========================================
// COMPLETE HOSTED PAYMENT (FROM REDIRECT)
// POST /api/payment/complete-hosted
// ==========================================
router.post("/complete-hosted", auth, async (req, res) => {
  try {
    const { orderId, paymentId } = req.body;

    const order = await Order.findOne({ _id: orderId, user: req.user._id });

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    order.paymentStatus = "paid";
    order.razorpayPaymentId = paymentId || `pay_hosted_${Date.now()}`;
    await order.save();

    if (order.items && order.items.length > 0) {
      for (const item of order.items) {
        if (item.book) {
          try {
            await Book.findByIdAndUpdate(item.book, { $inc: { stock: -item.quantity } });
          } catch (_) {}
        }
      }
    }

    res.json({
      success: true,
      message: "Hosted payment completed successfully",
      order
    });
  } catch (error) {
    console.error("Complete hosted payment error:", error);
    res.status(500).json({ success: false, message: "Server error completing hosted payment" });
  }
});

// ==========================================
// CREATE AMAZON PAY ORDER
// POST /api/payment/create-amazon-order
// ==========================================
router.post("/create-amazon-order", auth, async (req, res) => {
  try {
    const { items, shippingAddress, totalAmount } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Cart is empty" });
    }

    if (
      !shippingAddress ||
      !shippingAddress.name ||
      !shippingAddress.phone ||
      !shippingAddress.street ||
      !shippingAddress.city ||
      !shippingAddress.state ||
      !shippingAddress.pincode
    ) {
      return res.status(400).json({
        message: "Complete shipping address is required"
      });
    }

    const calculatedTotal = Number(totalAmount);
    if (!calculatedTotal || calculatedTotal <= 0) {
      return res.status(400).json({ message: "Invalid order amount" });
    }

    // 0. Validate stock in MongoDB Atlas
    await validateStock(items);

    const orderItems = items.map((item) => ({
      book: item._id || item.book,
      title: item.title,
      author: item.author || "Unknown Author",
      quantity: Number(item.quantity) || 1,
      price: Number(item.price) || 0,
      image: item.imageLarge || item.imageMedium || item.imageSmall || item.image || ""
    }));

    const amazonOrderId = `AMZN_${Date.now()}_${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    const order = new Order({
      user: req.user._id,
      items: orderItems,
      shippingAddress: {
        name: shippingAddress.name.trim(),
        phone: shippingAddress.phone.trim(),
        street: shippingAddress.street.trim(),
        city: shippingAddress.city.trim(),
        state: shippingAddress.state.trim(),
        pincode: shippingAddress.pincode.trim()
      },
      totalAmount: calculatedTotal,
      currency: "INR",
      razorpayOrderId: amazonOrderId,
      paymentProvider: "Amazon Pay",
      paymentStatus: "created",
      orderStatus: "Processing"
    });

    await order.save();

    res.status(201).json({
      success: true,
      orderId: order._id,
      amazonOrderId,
      amount: calculatedTotal,
      redirectUrl: `/checkout/amazon-pay?orderId=${order._id}&amount=${calculatedTotal}`
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    console.error("Create Amazon order error:", error);
    res.status(500).json({ message: "Server error creating Amazon Pay order" });
  }
});

// ==========================================
// COMPLETE AMAZON PAY ORDER (AFTER RETURN)
// POST /api/payment/complete-amazon-order
// ==========================================
router.post("/complete-amazon-order", auth, async (req, res) => {
  try {
    const { orderId, paymentId } = req.body;

    const order = await Order.findOne({ _id: orderId, user: req.user._id });

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    const txnId = paymentId || `AMZN_PAY_${Date.now()}_${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

    order.paymentStatus = "paid";
    order.paymentProvider = "Amazon Pay";
    order.razorpayPaymentId = txnId;
    await order.save();

    // Decrement stock
    if (order.items && order.items.length > 0) {
      for (const item of order.items) {
        if (item.book) {
          try {
            await Book.findByIdAndUpdate(item.book, { $inc: { stock: -item.quantity } });
          } catch (_) {}
        }
      }
    }

    res.json({
      success: true,
      message: "Amazon Pay payment confirmed successfully",
      paymentId: txnId,
      order
    });
  } catch (error) {
    console.error("Complete Amazon order error:", error);
    res.status(500).json({ success: false, message: "Server error completing Amazon Pay order" });
  }
});

module.exports = router;
