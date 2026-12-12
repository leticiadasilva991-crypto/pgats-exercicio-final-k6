import { check, sleep } from 'k6';
import { catalogBrowseDuration, catalogBrowseRequests, catalogBrowseSuccess } from '../../helpers/metrics.js';
import realizarLogin from '../../helpers/request/login.js';
import { listarProdutos } from '../../helpers/request/products.js';
import { loginEmail, loginPassword, loadModel, thinkTimeSeconds } from '../../config/env.js';
import { createProductFlow } from './criarProduto.js';

const closedModel = {
  executor: 'ramping-vus',
  exec: 'createProductFlow',
  startVUs: 0,
  stages: [
    { duration: '15s', target: 5 },
    { duration: '35s', target: 5 },
    { duration: '15s', target: 0 },
  ],
  gracefulRampDown: '3s',
};

const openModel = {
  executor: 'ramping-arrival-rate',
  exec: 'catalogBrowseFlow',
  startRate: 2,
  timeUnit: '1s',
  preAllocatedVUs: 5,
  maxVUs: 30,
  stages: [
    { duration: '15s', target: 3 },
    { duration: '35s', target: 10 },
    { duration: '15s', target: 0 },
  ],
  gracefulStop: '3s',
};

const selectedScenarios =
  loadModel === 'both'
    ? { modelo_fechado: closedModel, modelo_aberto: openModel }
    : loadModel === 'open'
      ? { modelo_aberto: openModel }
      : { modelo_fechado: closedModel };

const thresholds = {
  http_req_duration: ['p(95)<400'],
  http_req_failed: ['rate<0.01'],
};

if (loadModel !== 'open') {
  thresholds.product_create_success = ['rate>0.95'];
  thresholds.product_create_duration = ['p(95)<400'];
}

if (loadModel !== 'closed') {
  thresholds.catalog_browse_success = ['rate>0.95'];
  thresholds.catalog_browse_duration = ['p(95)<400'];
}

export const options = {
  scenarios: selectedScenarios,
  thresholds,
};

export { createProductFlow };

export function setup() {
  const response = realizarLogin(loginEmail, loginPassword);
  const loginSucceeded = check(response, {
    'login retorna status 200': (res) => res.status === 200,
  });

  if (!loginSucceeded) {
    throw new Error(`Falha no login de setup; status recebido: ${response.status}`);
  }

  const token = response.json('token');
  if (typeof token !== 'string' || token.length === 0) {
    throw new Error('O login de setup não retornou um token de autenticação válido.');
  }

  return { token };
}

export function catalogBrowseFlow(data) {
  const response = listarProdutos(data.token);
  const success = check(response, {
    'consulta do catalogo retorna status 200': (res) => res.status === 200,
    'consulta do catalogo retorna conteudo': (res) =>
      typeof res.body === 'string' && res.body.length > 0,
  });

  catalogBrowseRequests.add(1);
  catalogBrowseSuccess.add(success);
  catalogBrowseDuration.add(response.timings.duration);
  sleep(thinkTimeSeconds);
}
