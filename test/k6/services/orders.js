import { get } from './http.js';

export function listOrders(token) {
  return get('/orders', '/orders', token);
}
