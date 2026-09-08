const Cart = require("../models/Cart");
const Book = require("../models/Book");

const recalculate = (cart) => {
  cart.totalPrice = cart.items.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );
};

const getCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id }).populate("items.book");

    if (!cart) {
      return res.json({ user: req.user._id, items: [], totalPrice: 0 });
    }

    res.json(cart);
  } catch (error) {
    next(error);
  }
};

const addToCart = async (req, res, next) => {
  try {
    const { bookId, quantity = 1 } = req.body;
    const book = await Book.findById(bookId);

    if (!book) return res.status(404).json({ message: "Book not found." });

    const qty = Number(quantity);

    if (!Number.isInteger(qty) || qty < 1) {
      return res.status(400).json({ message: "Quantity must be at least 1." });
    }

    if (book.stock < qty) {
      return res.status(400).json({ message: "Not enough stock available." });
    }

    let cart = await Cart.findOne({ user: req.user._id });

    if (!cart) {
      cart = await Cart.create({
        user: req.user._id,
        items: [{ book: book._id, quantity: qty, price: book.discountPrice ?? book.price }]
      });
    } else {
      const item = cart.items.find((i) => i.book.toString() === bookId);

      if (item) {
        if (book.stock < item.quantity + qty) {
          return res.status(400).json({ message: "Not enough stock available." });
        }
        item.quantity += qty;
        item.price = book.discountPrice ?? book.price;
      } else {
        cart.items.push({
          book: book._id,
          quantity: qty,
          price: book.discountPrice ?? book.price
        });
      }

      recalculate(cart);
      await cart.save();
    }

    await cart.populate("items.book");
    res.status(201).json(cart);
  } catch (error) {
    next(error);
  }
};

const updateCartItem = async (req, res, next) => {
  try {
    const { quantity } = req.body;
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.status(404).json({ message: "Cart not found." });

    const item = cart.items.find((i) => i.book.toString() === req.params.bookId);
    if (!item) return res.status(404).json({ message: "Book is not in the cart." });

    const book = await Book.findById(req.params.bookId);
    if (!book) return res.status(404).json({ message: "Book not found." });

    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      return res.status(400).json({ message: "Quantity must be at least 1." });
    }
    if (qty > book.stock) {
      return res.status(400).json({ message: "Not enough stock available." });
    }

    item.quantity = qty;
    item.price = book.discountPrice ?? book.price;

    recalculate(cart);
    await cart.save();
    await cart.populate("items.book");

    res.json(cart);
  } catch (error) {
    next(error);
  }
};

const removeFromCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.status(404).json({ message: "Cart not found." });

    cart.items = cart.items.filter(
      (item) => item.book.toString() !== req.params.bookId
    );

    recalculate(cart);
    await cart.save();
    await cart.populate("items.book");

    res.json(cart);
  } catch (error) {
    next(error);
  }
};

const clearCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });

    if (!cart) {
      return res.json({ user: req.user._id, items: [], totalPrice: 0 });
    }

    cart.items = [];
    cart.totalPrice = 0;
    await cart.save();

    res.json(cart);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart
};
