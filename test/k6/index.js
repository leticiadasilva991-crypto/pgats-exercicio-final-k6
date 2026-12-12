import { config } from './config/env.js';
import { options } from './config/options.js';
import { prepareData } from './setup.js';
import { closedJourney } from './scenarios/closed.js';
import { openWorkload } from './scenarios/open.js';

export { options, closedJourney, openWorkload };

export function setup() {
  return prepareData();
}

export function handleSummary(data) {
  const summaryPath = `test/k6/results/summary-${config.runLabel}.json`;
  const safeSummary = Object.assign({}, data);
  delete safeSummary.setup_data;

  const endpointMetrics = {};
  Object.keys(data.metrics).forEach((name) => {
    if (/^endpoint_(duration|app_errors|requests)\{endpoint:/.test(name)) {
      endpointMetrics[name] = data.metrics[name];
    }
  });

  return {
    [summaryPath]: JSON.stringify(safeSummary, null, 2),
    stdout: JSON.stringify(endpointMetrics, null, 2),
  };
}
