// The time a server page is being drawn. A server page renders once for
// each request, so reading the clock there is safe; it is kept in one
// named place so the pages say what they mean, and so the client side
// rule against reading the clock while drawing is left for the client.
export function requestTime(): number {
  return Date.now();
}
