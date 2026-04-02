# 일일 진행 보고서

| 항목 | 내용 |
|------|------|
| 날짜 | 2026-04-02 |
| 프로젝트 | Researcher Module Frontend |
| 작업 구분 | 프론트엔드 전체 구현 (Phase 1~7) + 에이전트 리뷰 + 버그 수정 |

---

## 1. 작업 요약

프론트엔드 구현 Phase 1~6 전체 완료, Phase 7 테스트 환경 설정 및 테스트 코드 작성(49건 전체 통과), 에이전트 4개 생성 및 1회차 실행(doc-writer, code-tester, code-refactor), 리뷰 결과 반영(8건), 백엔드 연동 시 발견된 CORS/라우팅/렌더링 버그 3건 수정 완료.

---

## 2. 완료 항목

### 2.1 Phase 1~6: 프론트엔드 코드 구현

| Phase | 작업 | 산출물 | 상태 |
|-------|------|--------|:----:|
| 1 | 프로젝트 기반 설정 | `globals.css`, `types/index.ts`, `lib/api.ts`, `lib/auth.tsx`, `layout.tsx`, `page.tsx` | 완료 |
| 2 | 인증 페이지 | `app/signup/page.tsx`, `app/login/page.tsx` | 완료 |
| 3 | 라우팅 및 레이아웃 | `proxy.ts`, `components/Navigation.tsx` | 완료 |
| 4 | 연구자 관리 | `app/researchers/page.tsx`, `app/researchers/[id]/page.tsx` | 완료 |
| 5 | 마이페이지 | `app/mypage/page.tsx` | 완료 |
| 6 | 공통 컴포넌트 | `Button.tsx`, `Input.tsx`, `Modal.tsx`, `Badge.tsx` + 리팩터링 | 완료 |

### 2.2 에이전트 생성

`.claude/agents/` 디렉토리에 4개 에이전트를 생성하였다.

| 에이전트 | 파일 | 역할 |
|----------|------|------|
| doc-writer | `doc-writer.md` | 문서 작성/수정, 코드 변경에 따른 문서 동기화 |
| code-writer | `code-writer.md` | Phase별 코드 작성/수정 |
| code-tester | `code-tester.md` | 빌드/린트 검증, T-01~T-24 시나리오 검증, 테스트 코드 작성 |
| code-refactor | `code-refactor.md` | 코드 품질 검토, 리팩터링 제안 및 실행 |

### 2.3 에이전트 1회차 실행 결과

3개 에이전트를 병렬 실행하여 코드 리뷰 및 문서 업데이트를 수행하였다.

**doc-writer 결과:**
- `daily_progress_260402.md` 초안 생성
- `plan.md` Phase 1~6 완료 상태 반영

**code-tester 결과:**

| 구분 | 건수 | 상세 |
|------|:----:|------|
| PASS | 19건 | T-01~T-04, T-06~T-11, T-14~T-20, T-23~T-24 |
| FAIL | 2건 | proxy.ts 미들웨어 등록(빌드 로그 확인 결과 정상), 401 로그인 충돌 |
| WARN | 4건 | 클라이언트 권한 가드 미비, 이중 JWT 디코딩, setTimeout 미정리 |

**code-refactor 결과:**

| 우선순위 | 건수 | 핵심 사항 |
|:--------:|:----:|-----------|
| 즉시 수정 | 4건 | 401 로그인 충돌, getInitialAuth 이중호출, cookie SameSite, proxy 등록 |
| 권장 개선 | 6건 | PERMISSION_LABELS 3중 중복, 리다이렉트 4중 중복, 에러 무시, NaN 미검증 |
| 선택적 | 4건 | 팔레트 외 색상, Badge use client 불필요, ESLint deps, API_BASE 환경변수 |

### 2.4 에이전트 리뷰 결과 반영 (8건)

| # | 이슈 | 수정 내용 | 파일 |
|---|------|-----------|------|
| 1 | 401 글로벌 핸들러가 로그인 실패를 가로챔 | `/api/auth/*` 엔드포인트 제외 | `lib/api.ts` |
| 2 | getInitialAuth() 이중 호출 | `useState(getInitialAuth)` 한 번만 호출 | `lib/auth.tsx` |
| 3 | cookie SameSite 미설정 | `SameSite=Lax` 추가 | `lib/auth.tsx` |
| 4 | PERMISSION_LABELS 3중 중복 | `types/index.ts`에 공통 상수 추출, 3곳에서 import | `types/index.ts`, `Badge.tsx`, `Navigation.tsx`, `researchers/page.tsx` |
| 5 | 리다이렉트 로직 4중 중복 | `getMainRoute()` 유틸 추출, 4곳에서 사용 | `types/index.ts`, `page.tsx`, `signup/page.tsx`, `login/page.tsx` |
| 6 | [id] NaN 미검증 | `isNaN(id)` 체크 + 에러 메시지 추가 | `researchers/[id]/page.tsx` |
| 7 | setTimeout 미정리 | cleanup 함수로 `clearTimeout` 추가 | `researchers/[id]/page.tsx` |
| 8 | 삭제/권한 변경 에러 무시 | `actionMessage` 상태 추가, 에러 피드백 표시 | `researchers/page.tsx` |

### 2.5 Phase 7: 테스트 환경 설정 및 코드 작성

#### 패키지 설치

```
jest, @testing-library/react, @testing-library/jest-dom,
@testing-library/user-event, @types/jest, ts-jest,
jest-environment-jsdom, @playwright/test
```

#### 설정 파일 생성

| 파일 | 내용 |
|------|------|
| `jest.config.ts` | Jest 설정 (jsdom, ts-jest, path alias, 테스트 경로) |
| `jest.setup.ts` | `@testing-library/jest-dom` 로드 |
| `playwright.config.ts` | Playwright 설정 (baseURL, Chromium, webServer) |
| `package.json` | `test`, `test:e2e` 스크립트 추가 |

#### 단위 테스트 (Jest + RTL) — 49건 전체 통과

| 파일 | 테스트 수 | 대상 |
|------|:---------:|------|
| `__tests__/unit/common/apiClient.test.ts` | 10 | API 클라이언트, 토큰 첨부, 401 핸들러 |
| `__tests__/unit/common/auth.test.tsx` | 5 | JWT 디코딩, 토큰 저장/제거, AuthProvider |
| `__tests__/unit/auth/SignupForm.test.tsx` | 7 | 회원가입 폼 유효성, API 연동, 에러 표시 |
| `__tests__/unit/auth/LoginForm.test.tsx` | 7 | 로그인 폼, 토큰 저장, 권한별 이동 |
| `__tests__/unit/researchers/ResearcherList.test.tsx` | 6 | 목록 렌더링, 권한별 UI, ADMIN 관리 |
| `__tests__/unit/researchers/ResearcherDetail.test.tsx` | 3 | 상세 정보, 404, NaN |
| `__tests__/unit/mypage/MyPage.test.tsx` | 5 | 사용자 정보, 삭제, 로그아웃 |
| `__tests__/unit/common/Navigation.test.tsx` | 3 | 권한별 메뉴 표시 |

```
Test Suites: 8 passed, 8 total
Tests:       49 passed, 49 total
```

#### E2E 테스트 (Playwright) — 작성 완료, 백엔드 연동 시 실행

| 파일 | 테스트 수 | 시나리오 |
|------|:---------:|----------|
| `__tests__/e2e/helpers.ts` | - | 로그인 헬퍼, 테스트 계정 상수 |
| `__tests__/e2e/auth.spec.ts` | 5 | T-01, T-02, T-04, T-05, T-06 |
| `__tests__/e2e/researchers.spec.ts` | 5 | T-07~T-10, T-12, T-19 |
| `__tests__/e2e/mypage.spec.ts` | 3 | T-17, T-18, T-23 |
| `__tests__/e2e/routing.spec.ts` | 4 | T-21, T-22, T-24 |

### 2.6 백엔드 연동 시 발견된 버그 수정 (3건)

| # | 문제 | 원인 | 수정 내용 | 파일 |
|---|------|------|-----------|------|
| 1 | 로그인/회원가입 시 "서버에 연결할 수 없습니다" | 프론트(`localhost:3000`) → 백엔드(`localhost:8080`) CORS 차단 | Next.js rewrites로 API 프록시 설정 (`/api/*` → `localhost:8080/api/*`), API_BASE를 빈 문자열로 변경 | `next.config.ts`, `lib/api.ts` |
| 2 | API 요청이 `/login`으로 리다이렉트됨 | `proxy.ts`가 `/api/*` 경로도 미인증으로 판단하여 리다이렉트 | proxy matcher에서 `api/` 경로 제외 | `proxy.ts` |
| 3 | 콘솔 에러: "Cannot update Router while rendering LoginPage" | `router.replace()`를 렌더링 중 직접 호출 | `useEffect` 안으로 이동 | `login/page.tsx`, `signup/page.tsx` |

---

## 3. 주요 기술 결정사항

| 항목 | 결정 내용 | 사유 |
|------|-----------|------|
| 라우트 가드 | `proxy.ts` 사용 (Next.js 16) | 빌드 로그에 `ƒ Proxy (Middleware)` 정상 표시 |
| 동적 라우트 파라미터 | `useParams()` 사용 | Next.js 16 클라이언트 컴포넌트 방식 |
| 토큰 저장 | localStorage + cookie 이중 저장 | proxy는 cookie, 클라이언트는 localStorage |
| AuthProvider 초기화 | lazy initialization (`useState(getInitialAuth)`) | ESLint `react-hooks/set-state-in-effect` 준수 |
| API 프록시 | Next.js rewrites (`next.config.ts`) | CORS 우회, 프론트-백 동일 origin |
| 단위 테스트 | Jest + React Testing Library | 컴포넌트 격리 검증, API Mock |
| E2E 테스트 | Playwright | 브라우저 기반 실제 API 연동 검증 |
| window.location mock | try-catch 방식 | jsdom에서 `Object.defineProperty(window, "location")` 불가 |

---

## 4. 현재 프로젝트 상태

### 4.1 코드 구현 진행률

| Phase | 작업 | 상태 |
|-------|------|:----:|
| Phase 1 | 프로젝트 기반 설정 | 완료 |
| Phase 2 | 인증 페이지 (회원가입, 로그인) | 완료 |
| Phase 3 | 라우팅 및 레이아웃 (라우트 가드, 네비게이션) | 완료 |
| Phase 4 | 연구자 관리 페이지 (목록, 상세, 권한 변경, 삭제) | 완료 |
| Phase 5 | 마이페이지 (정보, 본인 삭제, 로그아웃) | 완료 |
| Phase 6 | 공통 컴포넌트 및 마무리 | 완료 |
| Phase 7 | 테스트 (단위 49건 통과, E2E 17건 작성) | 완료 |

### 4.2 검증 상태

| 검증 항목 | 결과 |
|-----------|:----:|
| `npm run build` | 통과 |
| `npm run lint` | 통과 (경고 7건 — 미사용 import) |
| `npm run test` (Jest 단위) | 49/49 전체 통과 |
| `npx playwright test` (E2E) | 작성 완료, 백엔드 연동 시 실행 가능 |
| 백엔드 연동 수동 검증 | 로그인/회원가입 동작 확인 |

### 4.3 에이전트 활용 현황

| 에이전트 | 실행 횟수 | 작업 내용 |
|----------|:---------:|-----------|
| doc-writer | 1회 | daily_progress, plan.md 업데이트 |
| code-writer | 2회 (병렬) | 단위 테스트 8파일 + E2E 테스트 5파일 작성 |
| code-tester | 1회 | T-01~T-24 코드 레벨 검증 (19 PASS / 2 FAIL / 4 WARN) |
| code-refactor | 1회 | 17개 파일 품질 리뷰 (4 즉시 / 6 권장 / 4 선택적) |

---

## 5. 생성/수정 파일 전체 목록 (오늘 작업분)

### 소스 코드 (17개)

| Phase | 파일 | 작업 |
|-------|------|------|
| 1 | `app/globals.css` | 수정 |
| 1 | `types/index.ts` | 신규 (+ 리팩터링: PERMISSION_LABELS, getMainRoute 추가) |
| 1 | `lib/api.ts` | 신규 (+ 수정: 401 auth 제외, API_BASE 빈 문자열) |
| 1 | `lib/auth.tsx` | 신규 (+ 수정: 이중호출, SameSite) |
| 1 | `app/layout.tsx` | 수정 |
| 1 | `app/page.tsx` | 수정 (+ getMainRoute 적용) |
| 2 | `app/signup/page.tsx` | 신규 (+ 수정: useEffect 리다이렉트) |
| 2 | `app/login/page.tsx` | 신규 (+ 수정: useEffect 리다이렉트) |
| 3 | `proxy.ts` | 신규 (+ 수정: api/ 경로 제외) |
| 3 | `components/Navigation.tsx` | 신규 (+ 리팩터링: 공통 상수 import) |
| 4 | `app/researchers/page.tsx` | 신규 (+ 리팩터링: Badge/Modal 사용, actionMessage 추가) |
| 4 | `app/researchers/[id]/page.tsx` | 신규 (+ 수정: NaN 검증, setTimeout 정리) |
| 5 | `app/mypage/page.tsx` | 신규 (+ 리팩터링: Badge/Button/Modal 사용) |
| 6 | `components/Button.tsx` | 신규 |
| 6 | `components/Input.tsx` | 신규 |
| 6 | `components/Modal.tsx` | 신규 |
| 6 | `components/Badge.tsx` | 신규 (+ 리팩터링: 공통 상수 import) |

### 설정 파일 (4개)

| 파일 | 내용 |
|------|------|
| `next.config.ts` | 수정 — API rewrites 추가 |
| `jest.config.ts` | 신규 — Jest 설정 |
| `jest.setup.ts` | 신규 — Jest 셋업 |
| `playwright.config.ts` | 신규 — Playwright 설정 |

### 테스트 파일 (14개)

| 파일 | 테스트 수 |
|------|:---------:|
| `__tests__/unit/helpers.ts` | (공통 헬퍼) |
| `__tests__/unit/common/apiClient.test.ts` | 10 |
| `__tests__/unit/common/auth.test.tsx` | 5 |
| `__tests__/unit/common/Navigation.test.tsx` | 3 |
| `__tests__/unit/auth/SignupForm.test.tsx` | 7 |
| `__tests__/unit/auth/LoginForm.test.tsx` | 7 |
| `__tests__/unit/researchers/ResearcherList.test.tsx` | 6 |
| `__tests__/unit/researchers/ResearcherDetail.test.tsx` | 3 |
| `__tests__/unit/mypage/MyPage.test.tsx` | 5 |
| `__tests__/e2e/helpers.ts` | (E2E 헬퍼) |
| `__tests__/e2e/auth.spec.ts` | 5 |
| `__tests__/e2e/researchers.spec.ts` | 5 |
| `__tests__/e2e/mypage.spec.ts` | 3 |
| `__tests__/e2e/routing.spec.ts` | 4 |

### 에이전트 파일 (4개)

| 파일 | 역할 |
|------|------|
| `.claude/agents/doc-writer.md` | 문서 작성/수정 |
| `.claude/agents/code-writer.md` | 코드 작성/수정 |
| `.claude/agents/code-tester.md` | 코드 테스트 |
| `.claude/agents/code-refactor.md` | 코드 검토/리팩터링 |

---

## 6. 다음 계획

- Playwright E2E 테스트 실행 (`npx playwright test`) — 백엔드 서버 가동 상태에서
- 전체 수동 검증 (T-01~T-24 시나리오)
- 린트 경고 정리 (미사용 import 7건)
- code-refactor 2회차 실행으로 수정 결과 재검증
