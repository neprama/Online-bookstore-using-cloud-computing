const express = require("express");
const crypto = require("crypto");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const Order = require("../models/Order");
const Book = require("../models/Book");

// GET /api/payment/key
router.get("/key", (req, res) => {
  res.json({
    key: process.env.RAZORPAY_KEY_ID || ""
  });
});

async function callRazorpayCreateOrder(amountInPaise, currency = "INR", receipt) {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret || keyId === "your_razorpay_key_id") {
    throw new Error(
      "Razorpay credentials are not configured. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env"
    );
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
    const errMsg = data.error?.description || "Failed to create Razorpay order";
    throw new Error(errMsg);
  }

  return data;
}

// POST /api/payment/create-order
router.post("/create-order", protect, async (req, res) => {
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
        message: "Complete shipping address is required."
      });
    }

    const calculatedTotal = Number(totalAmount);
    if (!calculatedTotal || calculatedTotal <= 0) {
      return res.status(400).json({ message: "Invalid order amount" });
    }

    const amountInPaise = Math.round(calculatedTotal * 100);
    const receipt = `rcpt_${Date.now()}_${req.user._id.toString().slice(-4)}`;

    const razorpayOrder = await callRazorpayCreateOrder(amountInPaise, "INR", receipt);

    const orderItems = items.map((item) => ({
      book: item._id || item.book,
      title: item.title,
      author: item.author || "Unknown Author",
      quantity: Number(item.quantity) || 1,
      price: Number(item.price) || 0,
      image: item.imageLarge || item.imageMedium || item.imageSmall || item.image || ""
    }));

    const order = await Order.create({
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
      totalPrice: calculatedTotal,
      currency: "INR",
      razorpayOrderId: razorpayOrder.id,
      paymentStatus: "created",
      orderStatus: "Processing"
    });

    res.status(201).json({
      success: true,
      orderId: order._id,
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      keyId: process.env.RAZORPAY_KEY_ID
    });
  } catch (error) {
    console.error("Create order error:", error);
    res.status(500).json({ message: error.message || "Server error creating order" });
  }
});

// POST /api/payment/verify
router.post("/verify", protect, async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderId
    } = req.body;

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
    await order.save();

    if (order.items && order.items.length > 0) {
      for (const item of order.items) {
        if (item.book) {
          try {
            await Book.findByIdAndUpdate(item.book, {
              $inc: { stock: -item.quantity }
            });
          } catch (e) {}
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

// POST /api/payment/create-amazon-order
router.post("/create-amazon-order", protect, async (req, res) => {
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
      return res.status(400).json({ message: "Complete shipping address is required" });
    }

    const calculatedTotal = Number(totalAmount);
    if (!calculatedTotal || calculatedTotal <= 0) {
      return res.status(400).json({ message: "Invalid order amount" });
    }

    const orderItems = items.map((item) => ({
      book: item._id || item.book,
      title: item.title,
      author: item.author || "Unknown Author",
      quantity: Number(item.quantity) || 1,
      price: Number(item.price) || 0,
      image: item.imageLarge || item.imageMedium || item.imageSmall || item.image || ""
    }));

    const amazonOrderId = `AMZN_${Date.now()}_${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    const order = await Order.create({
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
      totalPrice: calculatedTotal,
      currency: "INR",
      razorpayOrderId: amazonOrderId,
      paymentStatus: "created",
      orderStatus: "Processing"
    });

    res.status(201).json({
      success: true,
      orderId: order._id,
      amazonOrderId,
      amount: calculatedTotal,
      redirectUrl: `/checkout/amazon-pay?orderId=${order._id}&amount=${calculatedTotal}`
    });
  } catch (error) {
    console.error("Create Amazon order error:", error);
    res.status(500).json({ message: "Server error creating Amazon Pay order" });
  }
});

// POST /api/payment/complete-amazon-order
router.post("/complete-amazon-order", protect, async (req, res) => {
  try {
    const { orderId, paymentId } = req.body;

    const order = await Order.findOne({ _id: orderId, user: req.user._id });

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    const txnId = paymentId || `AMZN_PAY_${Date.now()}_${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

    order.paymentStatus = "paid";
    order.razorpayPaymentId = txnId;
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
