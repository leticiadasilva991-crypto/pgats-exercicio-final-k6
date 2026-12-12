import { get, post } from './http.js';

function searchParams(testCase) {
  return `page=${testCase.page}&limit=${testCase.limit}&category=${encodeURIComponent(
    testCase.category,
  )}`;
}

export function listProducts(testCase, token) {
  const query = searchParams(testCase);
  return get('/products', `/products?${query}`, token);
}

export function searchProducts(testCase, token) {
  const query = `${searchParams(testCase)}&q=${encodeURIComponent(testCase.query)}`;
  return get('/search/products', `/search/products?${query}`, token);
}

export function productById(productId, token) {
  return get('/products/{id}', `/products/${productId}`, token);
}

export function productStock(productId, token) {
  return get('/products/{id}/stock', `/products/${productId}/stock`, token);
}

export function createProduct(product, token) {
  return post('/products', '/products', product, token);
}

export function listCategories(token) {
  return get('/categories', '/categories', token);
}
