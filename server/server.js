const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

const connectDB = require("./config/db");

dotenv.config();

connectDB();

const app = express();


// Middleware

app.use(
  cors()
);

app.use(
  express.json()
);


// Routes

app.use(
  "/api/auth",
  require("./routes/auth")
);

app.use(
  "/api/books",
  require("./routes/books")
);

app.use(
  "/api/payment",
  require("./routes/payment")
);

app.use(
  "/api/orders",
  require("./routes/orders")
);


// Test route

app.get("/", (req, res) => {
  res.json({
    message: "Bookstore API is running"
  });
});


const PORT =
  process.env.PORT || 5000;


app.listen(
  PORT,
  () => {
    console.log(
      `Server running on port ${PORT}`
    );
  }
);