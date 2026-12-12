import { check } from 'k6';

export function checkResponse(response, endpoint, expectedStatus, contentCheck) {
  return check(response, {
    [`${endpoint}: status HTTP ${expectedStatus}`]: (res) => res.status === expectedStatus,
    [`${endpoint}: conteúdo esperado`]: (res) =>
      res.status === expectedStatus && contentCheck(res),
  });
}
