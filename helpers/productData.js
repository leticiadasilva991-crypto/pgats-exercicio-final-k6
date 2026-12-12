import { SharedArray } from 'k6/data';

const products = new SharedArray('products', () =>
  JSON.parse(open('../fixtures/massa_de_testes.json')),
);

if (products.length === 0) {
  throw new Error('A massa de testes de produtos não pode estar vazia.');
}

export default products;
