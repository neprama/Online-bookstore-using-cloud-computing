const router = require("express").Router();
const protect = require("../middleware/authMiddleware");
const {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart
} = require("../controllers/cartController");

router.use(protect);

router.get("/", getCart);
router.post("/", addToCart);
router.put("/:bookId", updateCartItem);
router.delete("/:bookId", removeFromCart);
router.delete("/", clearCart);

module.exports = router;
