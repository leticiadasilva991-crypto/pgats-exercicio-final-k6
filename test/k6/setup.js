import { config } from './config/env.js';
import { checkResponse } from './helpers/checks.js';
import { testCaseFor } from './helpers/data.js';
import { uniqueCustomer } from './helpers/identity.js';
import { createProduct } from './services/catalog.js';
import { login, register } from './services/auth.js';

function requireResponse(response, endpoint, expectedStatus, contentCheck) {
  if (!checkResponse(response, endpoint, expectedStatus, contentCheck)) {
    throw new Error(
      `Preparação interrompida: ${endpoint} retornou HTTP ${response.status}; esperado HTTP ${expectedStatus}.`,
    );
  }
  return response.json();
}

function numberOfCustomers() {
  const closedCount = config.loadModel === 'open' ? 0 : config.closedVus;
  const openCount = config.loadModel === 'closed' ? 0 : 1;
  return closedCount + openCount;
}

export function prepareData() {
  const adminLogin = login(config.loginEmail, config.loginPassword);
  const adminResult = requireResponse(
    adminLogin,
    '/auth/login',
    200,
    (response) =>
      typeof response.json('token') === 'string' && response.json('token').length > 0,
  );
  const adminToken = adminResult.token;
  const customers = [];

  for (let index = 0; index < numberOfCustomers(); index += 1) {
    const identity = uniqueCustomer(index);
    const registration = register(
      identity.name,
      identity.email,
      config.customerPassword,
    );
    const registered = requireResponse(
      registration,
      '/auth/register',
      201,
      (response) => Number.isInteger(response.json('user.id')),
    );

    const customerLogin = login(identity.email, config.customerPassword);
    const customerResult = requireResponse(
      customerLogin,
      '/auth/login',
      200,
      (response) =>
        typeof response.json('token') === 'string' && response.json('token').length > 0,
    );
    customers.push({
      id: registered.user.id,
      token: customerResult.token,
    });
  }

  if (customers.length === 0) {
    throw new Error('O setup não preparou nenhum usuário para autenticação.');
  }

  const fixture = testCaseFor(0);
  const product = {
    ...fixture.product,
    name: `${fixture.product.name}-${Date.now()}-${Math.floor(Math.random() * 1000000)}`,
  };
  const productResponse = createProduct(product, adminToken);
  const createdProduct = requireResponse(
    productResponse,
    '/products',
    201,
    (response) => Number.isInteger(response.json('id')),
  );

  const closedCount = config.loadModel === 'open' ? 0 : config.closedVus;
  return {
    adminToken,
    customers,
    openCustomer: customers[closedCount] || customers[0],
    product: { id: createdProduct.id },
  };
}
