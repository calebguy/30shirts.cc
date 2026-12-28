export function getCatalogView(search: URLSearchParams): "grid" | "focus" {
  const requestedView = search.get("view");
  if (requestedView === "grid" || requestedView === "focus") {
    return requestedView;
  }
  return search.get("product")?.trim() ? "focus" : "grid";
}
