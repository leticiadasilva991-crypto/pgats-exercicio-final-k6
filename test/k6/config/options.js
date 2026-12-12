import { config } from './env.js';
import { endpointThresholds } from '../helpers/metrics.js';

const closedScenario = {
  executor: 'ramping-vus',
  exec: 'closedJourney',
  startVUs: 0,
  stages: [
    { duration: `${config.rampUpSeconds}s`, target: config.closedVus },
    { duration: `${config.holdSeconds}s`, target: config.closedVus },
    { duration: `${config.rampDownSeconds}s`, target: 0 },
  ],
  gracefulRampDown: `${Math.max(5, config.thinkTimeSeconds * 9 + 3)}s`,
};

const openScenario = {
  executor: 'constant-arrival-rate',
  exec: 'openWorkload',
  rate: config.openRate,
  timeUnit: '1s',
  duration: `${config.openDurationSeconds}s`,
  preAllocatedVUs: config.openPreAllocatedVus,
  maxVUs: config.openMaxVus,
};

const scenarios = {};
if (config.loadModel === 'closed' || config.loadModel === 'both') {
  scenarios.closed_journey = closedScenario;
}
if (config.loadModel === 'open' || config.loadModel === 'both') {
  scenarios.open_constant_arrival = openScenario;
}

export const options = {
  scenarios,
  thresholds: endpointThresholds(config.loadModel),
  discardResponseBodies: false,
};

export { closedScenario, openScenario };
