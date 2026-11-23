// Only call this from server functions: the API's address stays on the server.
export function fetchFromApi(path: string) {
  const apiUrl = process.env.API_URL ?? 'http://localhost:3000';
  return fetch(`${apiUrl}${path}`);
}
