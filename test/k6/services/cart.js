import { get } from './http.js';

export function getCart(token) {
  return get('/cart', '/cart', token);
}
