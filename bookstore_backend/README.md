# BookStore Backend

Node.js + Express + MongoDB/Mongoose REST API for the React BookStore project.

## 1. Install

Open a terminal in this `server` folder:

```bash
npm install
```

## 2. Configure MongoDB

Copy `.env.example` to `.env` and set:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
JWT_EXPIRES_IN=7d
```

Recommended database: MongoDB Atlas.

## 3. Seed sample books

```bash
npm run seed
```

This creates sample books and:

- Email: `admin@bookstore.com`
- Password: `Admin123!`

Change this password for any real deployment.

## 4. Run

Development:

```bash
npm run dev
```

Production-style:

```bash
npm start
```

API:

`http://localhost:5000`

## Main endpoints

### Authentication

- POST `/api/auth/register`
- POST `/api/auth/login`
- GET `/api/auth/me`

### Books

- GET `/api/books`
- GET `/api/books/:id`
- GET `/api/books/categories`
- POST `/api/books` (admin)
- PUT `/api/books/:id` (admin)
- DELETE `/api/books/:id` (admin)

Search/filter examples:

- `/api/books?search=atomic`
- `/api/books?category=Programming`
- `/api/books?author=James`
- `/api/books?minPrice=200&maxPrice=700`
- `/api/books?page=1&limit=12`

### Cart (login required)

- GET `/api/cart`
- POST `/api/cart`
- PUT `/api/cart/:bookId`
- DELETE `/api/cart/:bookId`
- DELETE `/api/cart`

### Orders

- POST `/api/orders`
- GET `/api/orders/my`
- GET `/api/orders/:id`
- GET `/api/orders` (admin)
- PUT `/api/orders/:id/status` (admin)

### Reviews

- GET `/api/reviews/book/:bookId`
- POST `/api/reviews/book/:bookId` (login required)

## Frontend connection

Your React app runs on `http://localhost:3000` and this API runs on `http://localhost:5000`.

Example:

```js
fetch("http://localhost:5000/api/books")
```

For protected requests:

```js
fetch("http://localhost:5000/api/cart", {
  headers: {
    Authorization: `Bearer ${token}`
  }
})
```
