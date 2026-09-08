import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  items: []
};

const cartSlice = createSlice({
  name: "cart",

  initialState,

  reducers: {

    addToCart: (state, action) => {

      console.log(
        "CART REDUCER RECEIVED:",
        action.payload
      );

      const book = action.payload;

      state.items.push({
        ...book,
        quantity: 1
      });

    },

    removeFromCart: (state, action) => {

      state.items = state.items.filter(
        item => item._id !== action.payload
      );

    },

    increaseQuantity: (state, action) => {

      const item = state.items.find(
        item => item._id === action.payload
      );

      if (item) {
        item.quantity += 1;
      }

    },

    decreaseQuantity: (state, action) => {

      const item = state.items.find(
        item => item._id === action.payload
      );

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