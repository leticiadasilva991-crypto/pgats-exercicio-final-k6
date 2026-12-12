import { get, post } from './http.js';

export function login(email, password) {
  return post('/auth/login', '/auth/login', { email, password });
}

export function register(name, email, password) {
  return post('/auth/register', '/auth/register', { name, email, password });
}

export function currentUser(token) {
  return get('/auth/me', '/auth/me', token);
}
