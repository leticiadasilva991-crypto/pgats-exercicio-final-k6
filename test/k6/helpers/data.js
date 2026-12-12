import { SharedArray } from 'k6/data';

const testData = new SharedArray('massa-de-testes-ecommerce', () =>
  JSON.parse(open('../fixtures/massa_de_testes.json')),
);

if (testData.length === 0) {
  throw new Error('A massa externa de testes não pode estar vazia.');
}

export function testCaseFor(iteration) {
  return testData[iteration % testData.length];
}

export default testData;
