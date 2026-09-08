/**
 * Generates an Amazon India purchase/search link for a book
 * @param {Object} book - Book object containing isbn, title, author, amazonUrl
 * @returns {string} Amazon India URL
 */
export const getAmazonBookUrl = (book) => {
  if (!book) return "https://www.amazon.in/books";

  if (book.amazonUrl) {
    return book.amazonUrl;
  }

  // If ISBN exists, try direct ASIN / ISBN link
  if (book.isbn) {
    const cleanIsbn = book.isbn.replace(/[^0-9X]/gi, "").trim();
    if (cleanIsbn.length === 10) {
      return `https://www.amazon.in/dp/${cleanIsbn}`;
    }
    return `https://www.amazon.in/s?k=${encodeURIComponent(cleanIsbn)}&i=stripbooks`;
  }

  // Fallback to title and author search
  const query = `${book.title || ""} ${book.author || ""}`.trim();
  return `https://www.amazon.in/s?k=${encodeURIComponent(query || "book")}&i=stripbooks`;
};

/**
 * Generates an Amazon Multi-Item Cart URL to load all books into an Amazon cart at once
 * @param {Array} cartItems - Array of books in the cart
 * @returns {string} Amazon Multi-Item Cart URL
 */
export const getAmazonCartUrl = (cartItems) => {
  if (!cartItems || cartItems.length === 0) {
    return "https://www.amazon.in/cart";
  }

  // Filter items with 10-digit ISBN/ASIN
  const itemsWithAsin = cartItems
    .map((item) => {
      const clean = item.isbn ? item.isbn.replace(/[^0-9X]/gi, "").trim() : "";
      return {
        asin: clean.length === 10 ? clean : null,
        title: item.title,
        quantity: item.quantity || 1
      };
    })
    .filter((item) => item.asin);

  // If we have ASINs, use Amazon's remote cart add endpoint
  if (itemsWithAsin.length > 0) {
    const params = new URLSearchParams();
    itemsWithAsin.forEach((item, index) => {
      params.append(`ASIN.${index + 1}`, item.asin);
      params.append(`Quantity.${index + 1}`, item.quantity);
    });
    return `https://www.amazon.in/gp/aws/cart/add.html?${params.toString()}`;
  }

  // Fallback: search query combining book titles
  const searchTerms = cartItems
    .slice(0, 3)
    .map((i) => i.title)
    .join(" ");
  return `https://www.amazon.in/s?k=${encodeURIComponent(searchTerms)}&i=stripbooks`;
};
