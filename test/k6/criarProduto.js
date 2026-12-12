import { check, sleep } from 'k6';
import { thinkTimeSeconds } from '../../config/env.js';
import { productCreateDuration, productCreateRequests, productCreateSuccess } from '../../helpers/metrics.js';
import products from '../../helpers/productData.js';
import { criarProduto } from '../../helpers/request/products.js';

export function createProductFlow(data) {
  const fixture = products[__ITER % products.length];
  const uniqueSuffix = `${Date.now()}-vu${__VU}-iter${__ITER}`;
  const product = {
    ...fixture,
    name: `${fixture.name}-${uniqueSuffix}`,
  };
  const response = criarProduto(product, data.token);
  const success = check(response, {
    'criação do produto retorna 200 ou 201': (res) => res.status === 200 || res.status === 201,
  });

  productCreateRequests.add(1);
  productCreateSuccess.add(success);
  productCreateDuration.add(response.timings.duration);
  sleep(thinkTimeSeconds);
}
