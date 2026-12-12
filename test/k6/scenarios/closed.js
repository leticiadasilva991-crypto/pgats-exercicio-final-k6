import { sleep } from 'k6';
import { config } from '../config/env.js';
import { checkResponse } from '../helpers/checks.js';
import { testCaseFor } from '../helpers/data.js';
import { currentUser } from '../services/auth.js';
import { getCart } from '../services/cart.js';
import {
  listCategories,
  listProducts,
  productById,
  productStock,
  searchProducts,
} from '../services/catalog.js';
import { listOrders } from '../services/orders.js';
import { getProfile } from '../services/users.js';

function validate(response, endpoint, contentCheck) {
  checkResponse(response, endpoint, 200, contentCheck);
  sleep(config.thinkTimeSeconds);
}

export function closedJourney(data) {
  const customer = data.customers[(__VU - 1) % data.customers.length];
  const fixture = testCaseFor(__ITER);
  const productId = data.product.id;

  validate(
    listProducts(fixture, customer.token),
    '/products',
    (response) => Array.isArray(response.json('items')),
  );
  validate(
    searchProducts(fixture, customer.token),
    '/search/products',
    (response) => Array.isArray(response.json('items')),
  );
  validate(
    productById(productId, customer.token),
    '/products/{id}',
    (response) => response.json('id') === productId,
  );
  validate(
    productStock(productId, customer.token),
    '/products/{id}/stock',
    (response) => response.json('productId') === productId,
  );
  validate(
    listCategories(customer.token),
    '/categories',
    (response) => Array.isArray(response.json('items')),
  );
  validate(
    currentUser(customer.token),
    '/auth/me',
    (response) => response.json('user.id') === customer.id,
  );
  validate(
    getCart(customer.token),
    '/cart',
    (response) => Array.isArray(response.json('items')),
  );
  validate(
    listOrders(customer.token),
    '/orders',
    (response) => Array.isArray(response.json('items')),
  );
  validate(
    getProfile(customer.token),
    '/users/me',
    (response) => response.json('id') === customer.id,
  );
}
