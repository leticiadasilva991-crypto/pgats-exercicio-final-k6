import http from 'k6/http';
import { config } from '../config/env.js';
import { recordEndpoint } from '../helpers/metrics.js';

function requestParams(method, endpoint, token, hasBody) {
  const headers = {};
  if (hasBody) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return {
    headers,
    tags: {
      endpoint,
      name: `${method} ${endpoint}`,
    },
  };
}

function request(method, endpoint, path, body, token) {
  const params = requestParams(method, endpoint, token, body !== undefined);
  const url = `${config.baseUrl}${path}`;
  let response;

  if (method === 'GET') {
    response = http.get(url, params);
  } else if (method === 'POST') {
    response = http.post(url, JSON.stringify(body), params);
  } else {
    throw new Error(`Método HTTP não suportado pelo cliente de teste: ${method}`);
  }

  recordEndpoint(endpoint, response);
  return response;
}

export function get(endpoint, path, token) {
  return request('GET', endpoint, path, undefined, token);
}

export function post(endpoint, path, body, token) {
  return request('POST', endpoint, path, body, token);
}
