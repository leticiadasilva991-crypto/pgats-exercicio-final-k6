const configuredBaseUrl = __ENV.BASE_URL || 'http://localhost:3000';

if (/\/api-docs(?:\/|#|$)/i.test(configuredBaseUrl)) {
  throw new Error('BASE_URL deve ser a origem da API, sem o caminho /api-docs.');
}

export const baseUrl = configuredBaseUrl.replace(/\/+$/, '');
export const loginEmail = __ENV.LOGIN_EMAIL || 'admin@ecommerce.local';
export const loginPassword = __ENV.LOGIN_PASSWORD || '123456';
export const thinkTimeSeconds = Number(__ENV.THINK_TIME_SECONDS || '1');
export const loadModel = (__ENV.LOAD_MODEL || 'closed').toLowerCase();

if (!Number.isFinite(thinkTimeSeconds) || thinkTimeSeconds < 0) {
  throw new Error('THINK_TIME_SECONDS deve ser um número maior ou igual a zero.');
}

if (!['closed', 'open', 'both'].includes(loadModel)) {
  throw new Error('LOAD_MODEL deve ser closed, open ou both.');
}
