function numberFromEnv(name, fallback, minimum, integer) {
  const raw = __ENV[name];
  const value = raw === undefined || raw === '' ? fallback : Number(raw);

  if (!Number.isFinite(value) || value < minimum || (integer && !Number.isInteger(value))) {
    const qualifier = integer ? 'inteiro' : 'número';
    throw new Error(`${name} deve ser um ${qualifier} maior ou igual a ${minimum}.`);
  }

  return value;
}

const loadModel = (__ENV.LOAD_MODEL || 'closed').toLowerCase();
if (!['closed', 'open', 'both'].includes(loadModel)) {
  throw new Error('LOAD_MODEL deve ser closed, open ou both.');
}

const configuredBaseUrl = __ENV.BASE_URL || 'http://localhost:3000';
if (/\/api-docs(?:\/|#|$)/i.test(configuredBaseUrl)) {
  throw new Error('BASE_URL deve ser a origem da API, sem o caminho /api-docs.');
}

const runLabel = __ENV.RUN_LABEL || 'run';
if (!/^[a-zA-Z0-9._-]+$/.test(runLabel)) {
  throw new Error('RUN_LABEL pode conter apenas letras, números, ponto, hífen e sublinhado.');
}

export const config = {
  baseUrl: configuredBaseUrl.replace(/\/+$/, ''),
  loginEmail: __ENV.LOGIN_EMAIL || 'admin@ecommerce.local',
  loginPassword: __ENV.LOGIN_PASSWORD || '123456',
  customerPassword: __ENV.TEST_USER_PASSWORD || 'k6-password-2026',
  loadModel,
  closedVus: numberFromEnv('CLOSED_VUS', 3, 1, true),
  openRate: numberFromEnv('OPEN_RATE', 35, 1, true),
  openDurationSeconds: numberFromEnv('OPEN_DURATION_SECONDS', 30, 1, true),
  openPreAllocatedVus: numberFromEnv(
    'OPEN_PRE_ALLOCATED_VUS',
    Math.max(50, numberFromEnv('OPEN_RATE', 35, 1, true) * 3),
    1,
    true,
  ),
  openMaxVus: numberFromEnv(
    'OPEN_MAX_VUS',
    Math.max(100, numberFromEnv('OPEN_RATE', 35, 1, true) * 5),
    1,
    true,
  ),
  rampUpSeconds: numberFromEnv('RAMP_UP_SECONDS', 10, 1, true),
  holdSeconds: numberFromEnv('HOLD_SECONDS', 15, 1, true),
  rampDownSeconds: numberFromEnv('RAMP_DOWN_SECONDS', 10, 1, true),
  thinkTimeSeconds: numberFromEnv('THINK_TIME_SECONDS', 1, 0, false),
  runLabel,
};

if (config.openMaxVus < config.openPreAllocatedVus) {
  throw new Error('OPEN_MAX_VUS deve ser maior ou igual a OPEN_PRE_ALLOCATED_VUS.');
}

export const baseUrl = config.baseUrl;
