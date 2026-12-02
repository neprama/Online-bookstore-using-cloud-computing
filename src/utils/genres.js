export const GENRES = [
  { id: "All", label: "All Genres", icon: "📚" },
  { id: "SciFi", label: "Sci-Fi", icon: "🚀" },
  { id: "Fantasy", label: "Fantasy", icon: "🧙‍♂️" },
  { id: "Entrepreneurship", label: "Entrepreneurship", icon: "💼" },
  { id: "Self Help", label: "Self Help", icon: "🧘" },
  { id: "Fiction", label: "Fiction", icon: "📖" },
  { id: "Mystery", label: "Mystery", icon: "🔍" },
  { id: "Romance", label: "Romance", icon: "💖" }
];

export const getGenreBadgeStyle = (genre) => {
  switch (genre?.toLowerCase()) {
    case "scifi":
    case "sci-fi":
      return { background: "#ede9fe", color: "#6d28d9", borderColor: "#c4b5fd" };
    case "fantasy":
      return { background: "#fef3c7", color: "#b45309", borderColor: "#fde68a" };
    case "entrepreneurship":
      return { background: "#dcfce7", color: "#15803d", borderColor: "#bbf7d0" };
    case "self help":
      return { background: "#e0f2fe", color: "#0369a1", borderColor: "#bae6fd" };
    case "mystery":
      return { background: "#f1f5f9", color: "#334155", borderColor: "#cbd5e1" };
    case "romance":
      return { background: "#ffe4e6", color: "#be123c", borderColor: "#fecdd3" };
    default:
      return { background: "#f3f4f6", color: "#1f2937", borderColor: "#e5e7eb" };
  }
};
