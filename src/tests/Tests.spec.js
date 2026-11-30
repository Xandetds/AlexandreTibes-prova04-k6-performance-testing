import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/latest/dist/bundle.js';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.0.1/index.js';
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend, Rate } from 'k6/metrics';

export const getSelicDuration = new Trend('get_selic', true);
export const RateContentOK = new Rate('content_OK');

export const options = {
  vus: 7,
  stages: [
    { duration: '30s', target: 7 },
    { duration: '1m', target: 50 },
    { duration: '1m30s', target: 92 },
    { duration: '30s', target: 0 }
  ],
  thresholds: {
    http_req_duration: ['p(90)<6800'],
    http_req_failed: ['rate<0.25']
  }
};

export function handleSummary(data) {
  return {
    './src/output/index.html': htmlReport(data),
    stdout: textSummary(data, { indent: ' ', enableColors: true })
  };
}

export default function () {
  const baseUrl = 'https://api.bcb.gov.br';
  const endpoint = '/dados/serie/bcdata.sgs.11/dados/ultimos/3?formato=json';

  const params = {
    headers: {
      'Content-Type': 'application/json'
    }
  };

  const OK = 200;

  const res = http.get(`${baseUrl}${endpoint}`, params);

  getSelicDuration.add(res.timings.duration);

  RateContentOK.add(res.status === OK);

  check(res, {
    'GET Selic - Status 200': () => res.status === OK
  });

  sleep(1);
}
