import { Counter, Rate, Trend } from 'k6/metrics';

export const productCreateRequests = new Counter('product_create_requests');
export const productCreateSuccess = new Rate('product_create_success');
export const productCreateDuration = new Trend('product_create_duration');
export const catalogBrowseRequests = new Counter('catalog_browse_requests');
export const catalogBrowseSuccess = new Rate('catalog_browse_success');
export const catalogBrowseDuration = new Trend('catalog_browse_duration');
