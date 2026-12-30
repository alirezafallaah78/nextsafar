import http from 'k6/http';
import { check, sleep } from 'k6';

const API = __ENV.API || 'http://localhost:3000/api/v1';
const WEB = __ENV.WEB || 'http://localhost:3002';
const TOUR = __ENV.TOUR_SLUG || '';
const VISA = __ENV.VISA_SLUG || '';

export const options = {
  scenarios: {
    browse: { executor: 'ramping-vus', startVUs: 0,
      stages: [{ duration: '15s', target: 20 }, { duration: '30s', target: 30 }, { duration: '10s', target: 0 }] },
  },
  thresholds: {
    'http_req_duration{kind:api}': ['p(95)<500'],
    'http_req_failed': ['rate<0.01'],
    'checks': ['rate>0.99'],
  },
};

export default function () {
  const t = { tags: { kind: 'api' } };
  let r = http.get(`${API}/tours?limit=20`, t);
  check(r, { 'tours 200': (x) => x.status === 200 });
  r = http.get(`${API}/hotels?limit=20`, t);
  check(r, { 'hotels ok': (x) => x.status === 200 || x.status === 404 });
  if (TOUR) { r = http.get(`${API}/tours/${TOUR}`, t); check(r, { 'tour detail 200': (x) => x.status === 200 }); }
  if (VISA) { r = http.get(`${API}/visa/public/${encodeURIComponent(VISA)}`, t); check(r, { 'visa 200': (x) => x.status === 200 }); }
  r = http.get(`${WEB}/tours`, { tags: { kind: 'web' } });
  check(r, { 'web /tours 200': (x) => x.status === 200 });
  sleep(1);
}
