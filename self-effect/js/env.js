// 빌드 설정 — 이 파일 한 곳에서 통계(Google Analytics) 동의 방식을 정한다.
//
// ANALYTICS_MODE
//   'develop' : 지금 develop 브랜치가 GitHub Pages 로 배포하는 빌드. 동의 여부와 관계없이 사이트를 열 때부터 수집하고,
//               첫 방문 때 필수 동의 창을 띄운다(동의하지 않으면 이용할 수 없음). — 2026-12-14 대표 지시
//   'release' : 정식 출시 빌드. 동의한 사용자만 수집(선택 동의, 하단 배너·「통계 설정」).
// release 빌드를 만들 때는 아래 한 줄만 'release' 로 바꾼다. 처리방침 페이지의 문단도 이 값으로 바뀐다.
export const ANALYTICS_MODE = 'develop';

const DEVELOP = ANALYTICS_MODE === 'develop';
/** 첫 방문 때 필수 동의 창을 띄우고, 동의 전에는 서비스를 쓰지 못하게 막는다 */
export const CONSENT_REQUIRED = DEVELOP;
/** 동의(와 DNT/GPC)와 관계없이 사이트를 열 때부터 Google Analytics 를 불러와 수집한다 */
export const COLLECT_BEFORE_CONSENT = DEVELOP;
