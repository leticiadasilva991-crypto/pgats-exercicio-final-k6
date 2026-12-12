import { get } from './http.js';

export function getProfile(token) {
  return get('/users/me', '/users/me', token);
}
