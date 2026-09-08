import { combineReducers } from "redux";

import alert from "./alert";
import cart from "./cart";

const rootReducer = combineReducers({
  alert,
  cart
});

export default rootReducer;