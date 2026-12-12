import { checkResponse } from '../helpers/checks.js';
import { testCaseFor } from '../helpers/data.js';
import { searchProducts } from '../services/catalog.js';
import { listOrders } from '../services/orders.js';

export function openWorkload(data) {
  const fixture = testCaseFor(__ITER);
  const searchResponse = searchProducts(fixture, data.openCustomer.token);
  checkResponse(searchResponse, '/search/products', 200, (response) =>
    Array.isArray(response.json('items')),
  );

  const ordersResponse = listOrders(data.openCustomer.token);
  checkResponse(ordersResponse, '/orders', 200, (response) =>
    Array.isArray(response.json('items')),
  );
}
