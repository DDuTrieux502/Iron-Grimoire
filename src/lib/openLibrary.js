// Open Library (Internet Archive) — free book search, no key, no account.
// Docs: https://openlibrary.org/dev/docs/api/search
// Covers are fetched by cover ID, which Open Library does not rate-limit.

import { getJSON } from "./http";

const FIELDS = "key,title,author_name,first_publish_year,number_of_pages_median,cover_i";

export const coverUrl = (coverId, size = "M") => `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg`;
export const workUrl = (key) => `https://openlibrary.org${key}`;

// Search by title, author or ISBN. Returns up to `limit` slim results.
export async function searchBooks(query, { signal, limit = 8 } = {}) {
  const q = (query || "").trim();
  if (!q) return [];
  const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&fields=${FIELDS}&limit=${limit}`;
  const data = await getJSON(url, { signal });
  return (data.docs || []).map((d) => ({
    key: d.key || "",                                    // e.g. "/works/OL15358691W"
    title: (d.title || "").trim() || "Untitled",
    author: (d.author_name || []).slice(0, 2).join(", "),
    year: d.first_publish_year || null,
    // Median across editions — an estimate. Tiny values are catalog noise.
    pages: d.number_of_pages_median >= 20 ? d.number_of_pages_median : null,
    coverUrl: d.cover_i ? coverUrl(d.cover_i, "M") : "",
  }));
}
