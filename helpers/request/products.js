import http from "k6/http";
import { baseUrl } from "../../config/env.js";

export function criarProduto(produto, token) {
  return http.post(
    `${baseUrl}/products`,
    JSON.stringify({
      name: produto.name,
      description: produto.description,
      categoryId: produto.categoryId,
      price: produto.price,
      stock: produto.stock,
    }),
    {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    },
  );
}

export function listarProdutos(token) {
  return http.get(`${baseUrl}/products`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}
