const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Book = require("../models/Book");

const createOrder = async (req, res, next) => {
  try {
    const { shippingAddress } = req.body;

    const cart = await Cart.findOne({ user: req.user._id }).populate("items.book");

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: "Your cart is empty." });
    }

    if (!shippingAddress?.name || !shippingAddress?.street ||
        !shippingAddress?.city || !shippingAddress?.state ||
        !shippingAddress?.pincode) {
      return res.status(400).json({ message: "Complete shipping address is required." });
    }

    for (const item of cart.items) {
      if (!item.book || item.book.stock < item.quantity) {
        return res.status(400).json({
          message: `Insufficient stock for ${item.book?.title || "a book"}.`
        });
      }
    }

    const items = cart.items.map((item) => ({
      book: item.book._id,
      title: item.book.title,
      quantity: item.quantity,
      price: item.price,
      image: item.book.image
    }));

    const order = await Order.create({
      user: req.user._id,
      items,
      shippingAddress,
      totalPrice: cart.totalPrice
    });

    for (const item of cart.items) {
      await Book.findByIdAndUpdate(item.book._id, {
        $inc: { stock: -item.quantity }
      });
    }

    cart.items = [];
    cart.totalPrice = 0;
    await cart.save();

    const populated = await Order.findById(order._id).populate("items.book", "title author image");
    res.status(201).json(populated);
  } catch (error) {
    next(error);
  }
};

const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id })
      .populate("items.book", "title author image")
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    next(error);
  }
};

const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("user", "name email")
      .populate("items.book", "title author image");

    if (!order) return res.status(404).json({ message: "Order not found." });

    if (order.user._id.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to view this order." });
    }

    res.json(order);
  } catch (error) {
    next(error);
  }
};

const getAllOrders = async (req, res, next) => {
  try {
    const orders = await Order.find()
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    next(error);
  }
};

const updateOrderStatus = async (req, res, next) => {
  try {
    const allowed = ["Processing", "Shipped", "Out for Delivery", "Delivered", "Cancelled"];
    const { orderStatus, paymentStatus } = req.body;

    if (orderStatus && !allowed.includes(orderStatus)) {
      return res.status(400).json({ message: "Invalid order status." });
    }

    const update = {};
    if (orderStatus) update.orderStatus = orderStatus;
    if (paymentStatus) update.paymentStatus = paymentStatus;

    const order = await Order.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true
    }).populate("user", "name email");

    if (!order) return res.status(404).json({ message: "Order not found." });

    res.json(order);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus
};
