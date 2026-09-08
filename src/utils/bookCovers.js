/**
 * Utility to reliably fetch and fallback book covers
 */

export const getBookCoverUrl = (book, size = "M") => {
  if (!book) return "/book-placeholder.svg";

  // Check existing image fields
  let img = "";
  if (size === "L") {
    img = book.imageLarge || book.imageMedium || book.imageSmall || book.image || "";
  } else {
    img = book.imageMedium || book.imageSmall || book.imageLarge || book.image || "";
  }

  // Upgrade insecure http:// to https://
  if (img && typeof img === "string" && img.trim().length > 0) {
    if (img.startsWith("http://")) {
      img = img.replace("http://", "https://");
    }
    return img.trim();
  }

  // If no direct image URL, use Open Library with ISBN
  if (book.isbn) {
    const cleanIsbn = book.isbn.replace(/[^0-9X]/gi, "").trim();
    if (cleanIsbn) {
      return `https://covers.openlibrary.org/b/isbn/${cleanIsbn}-${size.toUpperCase()}.jpg`;
    }
  }

  return "/book-placeholder.svg";
};

/**
 * Robust image error handler with multi-stage fallbacks:
 * Amazon -> Open Library -> Google Books -> SVG Placeholder
 */
export const handleBookImageError = (e, book) => {
  const currentSrc = e.target.src || "";
  const isbn = book?.isbn ? book.isbn.replace(/[^0-9X]/gi, "").trim() : "";

  // Step 1: If Amazon image failed and we have an ISBN, try Open Library
  if (isbn && !currentSrc.includes("openlibrary.org") && !currentSrc.includes("books.google.com")) {
    e.target.src = `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`;
    return;
  }

  // Step 2: If Open Library failed, try Google Books
  if (isbn && currentSrc.includes("openlibrary.org")) {
    e.target.src = `https://books.google.com/books/content?vid=isbn${isbn}&printsec=frontcover&img=1&zoom=1`;
    return;
  }

  // Step 3: Final fallback to public SVG
  if (!currentSrc.includes("book-placeholder")) {
    e.target.src = "/book-placeholder.svg";
  }
};
