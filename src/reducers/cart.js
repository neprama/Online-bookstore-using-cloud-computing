import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  items: []
};

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    addToCart: (state, action) => {
      const book = action.payload;
      const maxStock = book.stock !== undefined ? Number(book.stock) : 10;

      // Cannot add if completely out of stock
      if (maxStock <= 0) {
        return;
      }

      const existingIndex = state.items.findIndex(
        (item) => item._id === book._id
      );

      if (existingIndex > -1) {
        const currentQty = state.items[existingIndex].quantity || 1;
        // Only increment if below available stock
        if (currentQty < maxStock) {
          state.items[existingIndex].quantity += 1;
        }
      } else {
        state.items.push({
          ...book,
          stock: maxStock,
          quantity: 1
        });
      }
    },

    removeFromCart: (state, action) => {
      state.items = state.items.filter((item) => item._id !== action.payload);
    },

    increaseQuantity: (state, action) => {
      const item = state.items.find((item) => item._id === action.payload);
      if (item) {
        const maxStock = item.stock !== undefined ? Number(item.stock) : 10;
        if (item.quantity < maxStock) {
          item.quantity += 1;
        }
      }
    },

    decreaseQuantity: (state, action) => {
      const item = state.items.find((item) => item._id === action.payload);
      if (item && item.quantity > 1) {
        item.quantity -= 1;
      }
    },

    clearCart: (state) => {
      state.items = [];
    }
  }
});

export const {
  addToCart,
  removeFromCart,
  increaseQuantity,
  decreaseQuantity,
  clearCart
} = cartSlice.actions;

export default cartSlice.reducer;