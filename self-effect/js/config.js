// 화면이 부를 서버(API) 주소.
// - 서버가 화면을 함께 내보내는 경우(로컬, k8s 주소로 직접 접속): 같은 주소의 상대 경로 'api/…'
// - GitHub Pages(https://vexspace.github.io/self-effect/)로 열린 경우: 화면만 Pages에 있고 서버는 k8s에 있다.
//   그 서버 주소를 적는다. 서버는 CORS_ORIGINS에 Pages 주소가 있어야 요청을 받아 준다(backend/k8s/dev/api-deployment.yaml).
const PAGES_API = 'https://vexspace-api.tail545d7d.ts.net/self-effect-dev/';

export const API_BASE = typeof location !== 'undefined' && location.hostname.endsWith('github.io') ? PAGES_API : '';
export const api = (path) => `${API_BASE}api/${path}`;
