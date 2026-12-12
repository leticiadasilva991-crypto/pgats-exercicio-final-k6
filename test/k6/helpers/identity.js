export function uniqueCustomer(index) {
  const suffix = `${Date.now()}-${Math.floor(Math.random() * 1000000000)}-${index}`;
  return {
    name: `Cliente k6 ${suffix}`,
    email: `k6-${suffix}@example.test`,
  };
}
