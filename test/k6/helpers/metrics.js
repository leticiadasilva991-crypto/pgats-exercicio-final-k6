import { Counter, Rate, Trend } from 'k6/metrics';

export const endpointDuration = new Trend('endpoint_duration', true);
export const endpointAppErrors = new Rate('endpoint_app_errors');
export const endpointRequests = new Counter('endpoint_requests');

const endpointGroups = {
  setup: ['/auth/login', '/auth/register', '/products'],
  closed: [
    '/products',
    '/search/products',
    '/products/{id}',
    '/products/{id}/stock',
    '/categories',
    '/auth/me',
    '/cart',
    '/orders',
    '/users/me',
  ],
  open: ['/search/products', '/orders'],
};

export function recordEndpoint(endpoint, response) {
  const tags = { endpoint };
  const status = response.status;

  endpointRequests.add(1, tags);
  endpointDuration.add(response.timings.duration, tags);
  endpointAppErrors.add(status < 200 || status >= 400, tags);
}

export function endpointThresholds(loadModel) {
  const endpoints = new Set(endpointGroups.setup);
  if (loadModel === 'closed' || loadModel === 'both') {
    endpointGroups.closed.forEach((endpoint) => endpoints.add(endpoint));
  }
  if (loadModel === 'open' || loadModel === 'both') {
    endpointGroups.open.forEach((endpoint) => endpoints.add(endpoint));
  }

  const thresholds = {};
  endpoints.forEach((endpoint) => {
    const selector = `{endpoint:${endpoint}}`;
    thresholds[`endpoint_duration${selector}`] = ['avg<=400'];
    thresholds[`endpoint_app_errors${selector}`] = ['rate<=0.01'];
  });
  return thresholds;
}
