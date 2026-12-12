import http from 'k6/http';
import { baseUrl } from '../../config/env.js';

export default function realizarLogin(email, senha) {
  return http.post(
    `${baseUrl}/auth/login`,
    JSON.stringify({
      email,
      password: senha,
    }),
    {
      headers: {
        "Content-Type": "application/json",
      },
    },
  );
}
