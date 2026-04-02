# 구현 계획 — Researcher Module Frontend

## 현재 상태

- Phase 1~6 구현 완료 (2026-04-02)
- `npm run build` 및 `npm run lint` 통과 확인
- Phase 7 (테스트) 미착수

---

## Phase 1: 프로젝트 기반 설정 -- [완료 2026-04-02]

> 목표: 공통 타입, 디자인 토큰, API 클라이언트, 인증 상태 관리 기반 구축

### 1-1. globals.css 수정 — 디자인 토큰 적용

- 다크 모드 관련 코드 제거 (라이트 모드 전용)
- 컬러 팔레트 CSS 변수 등록

```
--color-bg-page: #F5F5F0
--color-bg-card: #FFFFFF
--color-bg-sub: #FAFAF7
--color-border: #EAEAE4
--color-border-strong: #D8D8D2
--color-bg-muted: #F0F0EA
--color-text-primary: #222222
--color-text-secondary: #444444
--color-text-description: #555555
--color-text-muted: #777777
```

- 그라데이션 사용 금지 — 모든 배경은 단색

### 1-2. 공통 타입 정의

- 파일: `types/index.ts`
- 내용:

```typescript
type Permission = "ADMIN" | "DM" | "CRA" | "CRC" | "NOT_APPROVAL";

interface ResearcherSummary {
  id: number;
  name: string;
  permission: Permission;
}

interface Researcher {
  id: number;
  email: string;
  name: string;
  permission: Permission;
  createdAt?: string;
  updatedAt?: string;
}

interface ApiResponse<T> {
  status: number;
  message: string;
  data: T | null;
}

interface SignupRequest {
  email: string;
  password: string;
  name: string;
}

interface LoginRequest {
  email: string;
  password: string;
}

interface LoginResponse {
  accessToken: string;
}

interface PermissionUpdateRequest {
  permission: Permission;
}
```

### 1-3. API 클라이언트 설정

- 파일: `lib/api.ts`
- 역할:
  - 백엔드 base URL 설정
  - 공통 요청 헤더 (`Content-Type: application/json`)
  - 인증 토큰 자동 첨부 (`Authorization: Bearer {token}`)
  - 401 `INVALID_TOKEN` 응답 글로벌 처리 → 토큰 제거 → `/login` 리다이렉트
- API 함수 정의:
  - `signup(data: SignupRequest): Promise<ApiResponse<null>>`
  - `login(data: LoginRequest): Promise<ApiResponse<LoginResponse>>`
  - `getResearchers(): Promise<ApiResponse<ResearcherSummary[]>>`
  - `getResearcher(id: number): Promise<ApiResponse<Researcher>>`
  - `deleteResearcher(id: number): Promise<ApiResponse<null>>`
  - `deleteMyAccount(): Promise<ApiResponse<null>>`
  - `updatePermission(id: number, data: PermissionUpdateRequest): Promise<ApiResponse<null>>`

### 1-4. 인증 상태 관리

- 파일: `lib/auth.tsx` (JSX 포함으로 .tsx 확장자 사용)
- 역할:
  - JWT 토큰 저장/조회/제거
  - JWT payload 디코딩 → 사용자 정보(id, email, name, permission) 추출
  - 인증 상태 제공: `isAuthenticated`, `user`, `accessToken`
  - 로그아웃 처리: 토큰 제거 + 상태 초기화
- 페이지 새로고침 시 저장소에서 토큰 복원하여 인증 상태 유지

### 1-5. layout.tsx 수정

- 페이지 `lang` 속성: `ko` 로 변경
- `metadata` 수정: title, description 프로젝트에 맞게 변경
- 배경색 `#F5F5F0` 적용
- 인증 상태 Provider 래핑
- 다크 모드 관련 클래스 제거

**완료 기준**: 빌드 성공(`npm run build`), 공통 타입(ResearcherSummary 포함)/API 클라이언트(7개 함수)/인증 관리 코드 존재, 디자인 토큰 적용 확인

> **구현 참고**: AuthProvider는 lazy initialization(useState 초기값 함수)으로 구현하여 ESLint react-hooks/set-state-in-effect 규칙 준수. 토큰은 localStorage + cookie 이중 저장 (proxy.ts는 cookie, 클라이언트는 localStorage에서 읽음).

---

## Phase 2: 인증 페이지 (회원가입 / 로그인) -- [완료 2026-04-02]

> 목표: 회원가입, 로그인 페이지 완성. 로그인 후 JWT 토큰 저장 및 페이지 이동 동작

### 2-1. 회원가입 페이지

- 파일: `app/signup/page.tsx`
- 관련 기능: FE-01
- 화면 요소:
  - 페이지 제목 "회원가입"
  - 이메일 입력 (`<input type="email">`, placeholder: "이메일을 입력하세요")
  - 비밀번호 입력 (`<input type="password">`, placeholder: "비밀번호를 입력하세요")
  - 이름 입력 (`<input type="text">`, placeholder: "이름을 입력하세요")
  - 가입 버튼 "회원가입"
  - 로그인 링크 "이미 계정이 있으신가요? 로그인" → `/login`
  - 필드별 인라인 에러 메시지 영역
- 프론트엔드 유효성 검증:
  - email: 이메일 형식 확인
  - password: 빈 값 확인
  - name: 빈 값 확인
- API 연동: `POST /api/auth/signup`
  - 성공(201) → "회원가입이 완료되었습니다" 안내 → `/login` 이동
  - 실패(409) → 이메일 필드에 "이미 사용 중인 이메일입니다" 표시
  - 실패(400) → 서버 검증 실패 메시지 표시
- 제출 중 버튼 비활성화 (중복 요청 방지)
- 이미 로그인 상태면 메인 페이지로 리다이렉트
- 스타일:
  - 페이지 배경 `#F5F5F0`, 폼 카드 배경 `#FFFFFF` 보더 `#EAEAE4`
  - 입력 필드 배경 `#FFFFFF` 보더 `#EAEAE4` 포커스 보더 `#D8D8D2`
  - placeholder `#555555`, 라벨 `#444444`
  - 가입 버튼 배경 `#222222` 텍스트 `#FFFFFF`, 비활성 배경 `#F0F0EA` 텍스트 `#777777`
  - 링크 `#555555` 호버 `#222222`

### 2-2. 로그인 페이지

- 파일: `app/login/page.tsx`
- 관련 기능: FE-02
- 화면 요소:
  - 페이지 제목 "로그인"
  - 이메일 입력 (`<input type="email">`, placeholder: "이메일을 입력하세요")
  - 비밀번호 입력 (`<input type="password">`, placeholder: "비밀번호를 입력하세요")
  - 로그인 버튼 "로그인"
  - 회원가입 링크 "계정이 없으신가요? 회원가입" → `/signup`
  - 에러 메시지 영역 (폼 상단)
- 프론트엔드 유효성 검증:
  - email: 빈 값 확인
  - password: 빈 값 확인
- API 연동: `POST /api/auth/login`
  - 성공(200) → accessToken 저장 → JWT payload 디코딩(id, email, name, permission) → 권한별 이동
    - ADMIN, DM, CRA → `/researchers`
    - CRC, NOT_APPROVAL → `/mypage`
  - 실패(401) → "이메일 또는 비밀번호가 올바르지 않습니다" 표시
    - 이메일 미존재와 비밀번호 불일치 동일 메시지 (보안)
- 제출 중 버튼 비활성화 (중복 요청 방지)
- 이미 로그인 상태면 메인 페이지로 리다이렉트
- 스타일: 2-1 회원가입 페이지와 동일 패턴

**완료 기준**: 회원가입 → 로그인 → JWT 토큰 저장 → 페이지 이동 동작 확인. 유효성 검증, 에러 메시지 표시 확인

> **구현 참고**: 모든 페이지는 'use client' 컴포넌트로 구현 (폼, 상태 관리, API 호출 필요).

---

## Phase 3: 권한 기반 라우팅 및 레이아웃 -- [완료 2026-04-02]

> 목표: 인증/권한에 따른 페이지 접근 제어, 공통 네비게이션 구성

### 3-1. 라우트 가드

- 관련 기능: FE-08
- 접근 제어 규칙:

| 페이지 | 미인증 | ADMIN | DM | CRA | CRC | NOT_APPROVAL |
|--------|:------:|:-----:|:--:|:---:|:---:|:------------:|
| `/signup` | O | → 메인 | → 메인 | → 메인 | → 메인 | → 메인 |
| `/login` | O | → 메인 | → 메인 | → 메인 | → 메인 | → 메인 |
| `/researchers` | → /login | O | O | O | X (403) | X (403) |
| `/mypage` | → /login | O | O | O | O | O |

- 미인증 + 보호 페이지 → `/login` 리다이렉트
- 인증됨 + 공개 페이지(`/signup`, `/login`) → 메인 페이지 리다이렉트
- CRC, NOT_APPROVAL + `/researchers` → 접근 불가 안내 (서버 요청 전 클라이언트에서 차단)

### 3-2. 공통 네비게이션

- 인증 상태에 따른 네비게이션 표시:
  - 미인증: 로그인, 회원가입 링크
  - 인증됨: 연구자 관리(ADMIN/DM/CRA만), 마이페이지, 로그아웃
- 현재 사용자 정보 표시 (이름, 권한 뱃지)
- 로그아웃 버튼 → 토큰 제거 → `/login` 이동
- 스타일:
  - 네비게이션 배경 `#FFFFFF`, 하단 보더 `#EAEAE4`
  - 링크 텍스트 `#555555`, 활성 `#222222`
  - 권한 뱃지 배경 `#F0F0EA` 텍스트 `#444444`

**완료 기준**: 미인증 시 보호 페이지 접근 차단, 로그인 상태에서 공개 페이지 리다이렉트, CRC/NOT_APPROVAL의 `/researchers` 접근 차단 확인

> **구현 참고**: Next.js 16에서는 middleware.ts 대신 `proxy.ts`를 사용하여 라우트 가드를 구현. 네비게이션은 `components/Navigation.tsx`로 구현.

---

## Phase 4: 연구자 관리 페이지 -- [완료 2026-04-02]

> 목표: 연구자 목록 조회, 상세 조회, 권한 변경, 타 사용자 삭제 기능 완성

### 4-1. 연구자 목록 조회

- 파일: `app/researchers/page.tsx`
- 관련 기능: FE-03
- 화면 요소:
  - 페이지 제목 "연구자 관리"
  - 연구자 목록 테이블 (ID, 이름, 권한, [관리])
  - 이름 클릭 시 상세 페이지(`/researchers/{id}`)로 이동
  - 로딩 상태 (스피너 또는 스켈레톤)
  - 빈 상태 안내 "연구자가 없습니다"
- API 연동: `GET /api/researchers` (Authorization: Bearer {token})
- 목록은 요약 정보(id, name, permission)만 반환. 상세 정보는 상세 조회(4-4) 참조
- 서버가 권한에 따라 필터링된 결과 반환:
  - ADMIN → 전체, DM → ADMIN 제외, CRA → ADMIN·DM 제외
  - 프론트엔드 추가 필터링 불필요
- 권한별 UI 차이:
  - ADMIN: 관리 컬럼 표시 (권한 변경 드롭다운 + 삭제 버튼)
  - DM, CRA: 관리 컬럼 숨김, 읽기 전용 테이블
- 테이블 스타일:
  - 카드 배경 `#FFFFFF` 보더 `#EAEAE4`
  - 헤더 배경 `#F0F0EA` 텍스트 `#444444`
  - 행 보더 `#EAEAE4`, 호버 `#FAFAF7`
  - 권한 뱃지 배경 `#F0F0EA` 텍스트 `#444444`

### 4-2. 권한 변경 (ADMIN 전용)

- 관련 기능: FE-06
- 연구자 목록 테이블의 관리 컬럼 내 인라인 드롭다운
- ADMIN에게만 렌더링 (DM, CRA에게는 권한을 텍스트/뱃지로 표시)
- 드롭다운 옵션: `ADMIN`, `DM`, `CRA`, `CRC`, `NOT_APPROVAL`
- 기본 선택값 = 대상 연구자의 현재 권한
- 값 변경 시:
  - 현재 값과 동일하면 무시
  - 변경되면 `PATCH /api/researchers/{id}/permission` 요청 (body: `{ permission: "DM" }`)
  - 성공(200) → "권한이 변경되었습니다" 안내 → 목록 새로고침
  - 실패(400 INVALID_PERMISSION) → 드롭다운 이전 값 복원
  - 실패(404) → "연구자를 찾을 수 없습니다" → 목록 새로고침
- 요청 중 드롭다운 비활성화 (중복 요청 방지)
- 낙관적 업데이트 미사용 — 서버 응답 확인 후 반영
- 주요 사용 시나리오: NOT_APPROVAL → DM/CRA/CRC 신규 가입자 승인

### 4-3. 타 사용자 삭제 (ADMIN 전용)

- 관련 기능: FE-04
- 연구자 목록 테이블의 관리 컬럼 내 삭제 버튼
- ADMIN에게만 렌더링
- ADMIN 자기 자신의 행에는 삭제 버튼 숨김 (서버도 400 반환)
- 클릭 시:
  - 확인 다이얼로그 표시: "정말 삭제하시겠습니까?" + 대상 이름
  - "복구할 수 없습니다" 안내 (물리 삭제)
  - "취소" → 다이얼로그 닫기
  - "삭제" → `DELETE /api/researchers/{id}` 요청
    - 성공(200) → "연구자가 삭제되었습니다" → 다이얼로그 닫기 → 목록 새로고침
    - 실패(404) → "연구자를 찾을 수 없습니다" → 목록 새로고침
- 삭제 요청 중 확인 버튼 비활성화
- 다이얼로그 스타일:
  - 배경 `#FFFFFF` 보더 `#EAEAE4`, 오버레이 반투명
  - "삭제" 버튼 배경 `#222222` 텍스트 `#FFFFFF`
  - "취소" 버튼 배경 `#FFFFFF` 보더 `#EAEAE4` 텍스트 `#555555`

### 4-4. 연구자 상세 조회

- 파일: `app/researchers/[id]/page.tsx`
- 관련 기능: FE-03-2
- 화면 요소:
  - 상세 정보 카드: 이메일, 이름, 권한 뱃지, 가입일(createdAt), 수정일(updatedAt)
  - 목록으로 돌아가기 링크
- API 연동: `GET /api/researchers/{id}` (Authorization: Bearer {token})
  - 성공(200) → 상세 정보 렌더링
  - 실패(404) → "연구자를 찾을 수 없습니다" → `/researchers` 이동
- 스타일:
  - 상세 카드 배경 `#FFFFFF` 보더 `#EAEAE4`
  - 라벨 `#444444`, 값 `#222222`
  - 권한 뱃지 배경 `#F0F0EA` 텍스트 `#444444`

**완료 기준**: ADMIN으로 연구자 전체 조회, 이름 클릭으로 상세 조회(이메일, 가입일, 수정일 표시), 권한 변경(드롭다운), 타 사용자 삭제(확인 다이얼로그) 동작. DM/CRA로 읽기 전용 조회. CRC/NOT_APPROVAL 접근 차단

> **구현 참고**: 상세 조회 페이지(`app/researchers/[id]/page.tsx`)는 Next.js 16 클라이언트 컴포넌트에서 `useParams()`로 동적 파라미터 접근.

---

## Phase 5: 마이페이지 및 본인 계정 삭제 -- [완료 2026-04-02]

> 목표: 사용자 정보 확인, 본인 계정 삭제, 로그아웃 기능 완성

### 5-1. 마이페이지

- 파일: `app/mypage/page.tsx`
- 접근 권한: 모든 로그인 사용자
- 화면 요소:
  - 사용자 정보 카드 (이메일, 이름, 권한 뱃지)
  - 계정 삭제 버튼 (ADMIN에게는 숨김)
  - 로그아웃 버튼
- 정보 소스: JWT payload에서 디코딩한 사용자 정보 (별도 API 호출 불필요)
- 스타일:
  - 정보 카드 배경 `#FFFFFF` 보더 `#EAEAE4`
  - 라벨 `#444444`, 값 `#222222`
  - 권한 뱃지 배경 `#F0F0EA` 텍스트 `#444444`

### 5-2. 본인 계정 삭제

- 관련 기능: FE-05
- ADMIN에게는 삭제 버튼 숨김 (서버도 403 반환)
- DM, CRA, CRC, NOT_APPROVAL에게만 표시
- 클릭 시:
  - 확인 다이얼로그: "계정을 삭제하면 복구할 수 없습니다. 정말 삭제하시겠습니까?"
  - "취소" → 닫기
  - "삭제" → `DELETE /api/researchers/me` 요청
    - 성공(200) → 토큰 제거 → 사용자 상태 초기화 → `/login` 이동 → "계정이 삭제되었습니다" 안내
    - 실패(403) → "관리자 계정은 삭제할 수 없습니다" (정상 시 도달 안 함)
- 삭제 요청 중 확인 버튼 비활성화

### 5-3. 로그아웃

- 로그아웃 버튼 클릭 시:
  - 저장된 JWT 토큰 제거
  - 클라이언트 사용자 상태 초기화
  - `/login` 페이지로 이동

**완료 기준**: 마이페이지에서 사용자 정보 확인, ADMIN 외 본인 삭제 동작, 로그아웃 동작 확인

---

## Phase 6: 공통 컴포넌트 및 마무리 -- [완료 2026-04-02]

> 목표: 재사용 컴포넌트 정리, 에러 처리 통합, 빌드 검증

### 6-1. 공통 UI 컴포넌트

필요에 따라 Phase 2~5에서 생성된 중복 UI를 공통 컴포넌트로 추출:

| 컴포넌트 | 용도 |
|----------|------|
| `Button` | 기본/비활성 버튼 스타일 통합 |
| `Input` | 텍스트/이메일/비밀번호 입력 필드 + 에러 메시지 |
| `Modal` | 확인 다이얼로그 (삭제 확인용) |
| `Badge` | 권한 뱃지 |
| `Table` | 연구자 목록 테이블 (선택) |

- 모든 컴포넌트는 디자인 토큰(CSS 변수)을 사용
- 그라데이션 사용 금지

### 6-2. 에러 처리 통합

- API 클라이언트의 401 글로벌 처리 확인
- 각 페이지별 에러 상태 UI 확인:
  - 400: 폼 필드별 에러 또는 토스트
  - 403: 접근 제한 안내
  - 404: 대상 없음 안내
  - 409: 중복 안내
  - 네트워크 에러: 공통 에러 메시지

### 6-3. 빌드 및 검증

- `npm run build` 성공 확인
- `npm run lint` 통과 확인
- 전체 흐름 수동 검증:
  - 회원가입 → 로그인 → 연구자 조회 → 상세 조회 → 권한 변경 → 삭제 → 로그아웃
  - 권한별 UI 분기 확인 (ADMIN / DM / CRA / CRC / NOT_APPROVAL)
  - 에러 케이스 확인 (중복 이메일, 잘못된 비밀번호, 권한 부족 등)

**완료 기준**: 빌드/린트 통과, 전체 기능 흐름 수동 검증 통과

> **구현 참고**: Badge 컴포넌트는 서버 컴포넌트로 구현 ('use client' 지시자 불필요). `npm run build` 및 `npm run lint` 모두 통과 확인 완료.

---

## Phase 7: 테스트

> 목표: 단위 테스트(Jest + RTL)와 통합 테스트(Playwright) 작성 및 전체 통과

### 7-1. 테스트 환경 설정

- 파일: `jest.config.ts`, `jest.setup.ts`, `playwright.config.ts`
- Jest + React Testing Library:
  - TypeScript 지원 (`ts-jest` 또는 `@swc/jest`)
  - Path alias 설정 (`moduleNameMapper`: `@/*` → 프로젝트 루트)
  - CSS/이미지 Mock 설정
  - `jest.setup.ts`에 `@testing-library/jest-dom` import
- Playwright:
  - `baseURL`: `http://localhost:3000` (프론트엔드 개발 서버)
  - 백엔드 API: `http://localhost:8080`
  - 브라우저: Chromium (기본)

### 7-2. 단위 테스트 (Jest + React Testing Library)

API 호출은 Mock 처리하여 컴포넌트를 격리 검증한다.

**Mock 대상**:
- `lib/api.ts` — API 함수 mock (성공/실패 응답 시뮬레이션)
- `lib/auth.ts` — 인증 상태 mock (다양한 권한 시뮬레이션)
- `next/navigation` — `useRouter`, `redirect` mock

#### 인증 테스트 (`__tests__/unit/auth/`)

| 테스트 | 검증 항목 |
|--------|-----------|
| 회원가입 폼 렌더링 | 이메일, 비밀번호, 이름 입력 필드 + 가입 버튼 + 로그인 링크 |
| 유효성 검증 | 빈 이메일/비밀번호/이름 → 에러 메시지, 잘못된 이메일 형식 → 에러 |
| 가입 성공 | API 201 → `/login` 이동 |
| 이메일 중복 | API 409 → 이메일 필드에 "이미 사용 중인 이메일입니다" |
| 제출 중 비활성화 | API 호출 중 버튼 비활성 확인 |
| 로그인 폼 렌더링 | 이메일, 비밀번호 입력 + 로그인 버튼 + 회원가입 링크 |
| 로그인 성공 | API 200 → 토큰 저장 → 권한별 리다이렉트 |
| 로그인 실패 | API 401 → 에러 메시지 |

#### 연구자 관리 테스트 (`__tests__/unit/researchers/`)

| 테스트 | 검증 항목 |
|--------|-----------|
| 목록 렌더링 | API 응답 데이터 → 테이블 표시 (ID, 이름, 권한 뱃지) |
| ADMIN 관리 컬럼 | ADMIN → 권한 드롭다운 + 삭제 버튼 표시 |
| DM/CRA 읽기 전용 | DM/CRA → 관리 컬럼 없음 |
| ADMIN 자기 행 | 자기 ID 행에 삭제 버튼 숨김 |
| 로딩/빈 상태 | 로딩 중 스피너, 빈 데이터 "연구자가 없습니다" |
| 상세 조회 렌더링 | 이메일, 이름, 권한, 가입일, 수정일 표시 |
| 상세 조회 404 | API 404 → 에러 메시지 + 목록 이동 |
| 권한 변경 | 드롭다운 변경 → API 호출 → 성공/실패 처리 |
| 삭제 다이얼로그 | 버튼 클릭 → 다이얼로그 표시 → 삭제/취소 |

#### 마이페이지 테스트 (`__tests__/unit/mypage/`)

| 테스트 | 검증 항목 |
|--------|-----------|
| 정보 표시 | 이메일, 이름, 권한 뱃지 (JWT payload 기반) |
| ADMIN 삭제 숨김 | ADMIN → 삭제 버튼 미렌더링 |
| 비ADMIN 삭제 | 삭제 → 다이얼로그 → API 호출 → 토큰 제거 → `/login` |
| 로그아웃 | 버튼 → 토큰 제거 → `/login` |

#### 공통 모듈 테스트 (`__tests__/unit/common/`)

| 테스트 | 검증 항목 |
|--------|-----------|
| API 401 처리 | 401 응답 → 토큰 제거 + `/login` 리다이렉트 |
| 토큰 자동 첨부 | 인증 API → Authorization 헤더 포함 |
| JWT 디코딩 | 토큰 → { id, email, name, permission } 추출 |
| 라우트 가드 (미인증) | 토큰 없음 + 보호 페이지 → `/login` |
| 라우트 가드 (CRC) | CRC + `/researchers` → 접근 불가 |
| 네비게이션 (ADMIN) | "연구자 관리", "마이페이지", "로그아웃" 표시 |
| 네비게이션 (CRC) | "마이페이지", "로그아웃"만 표시, "연구자 관리" 숨김 |

### 7-3. 통합 테스트 (Playwright)

실제 백엔드 서버와 연동하여 브라우저 기반 E2E 흐름을 검증한다.

#### 인증 E2E (`__tests__/e2e/auth.spec.ts`)

| 시나리오 | 검증 항목 |
|----------|-----------|
| 회원가입 → 로그인 | 폼 입력 → 가입 → 로그인 → 토큰 저장 → 페이지 이동 |
| 중복 이메일 | 기존 이메일 → 409 에러 표시 |
| 잘못된 비밀번호 | 틀린 비밀번호 → 401 에러 표시 |
| 미존재 이메일 | 없는 이메일 → 401 에러 (동일 메시지) |

#### 연구자 관리 E2E (`__tests__/e2e/researchers.spec.ts`)

| 시나리오 | 검증 항목 |
|----------|-----------|
| ADMIN 전체 조회 | 로그인 → `/researchers` → 전체 목록 + 관리 컬럼 |
| DM ADMIN 제외 | DM 로그인 → ADMIN 미포함 + 읽기 전용 |
| CRC 접근 차단 | CRC 로그인 → `/researchers` 차단 |
| 상세 조회 | 이름 클릭 → 상세 페이지 → 정보 확인 |
| ADMIN 권한 변경 | 드롭다운 변경 → 서버 반영 확인 |
| ADMIN 타삭제 | 삭제 → 다이얼로그 → 삭제 후 목록 갱신 |

#### 마이페이지 E2E (`__tests__/e2e/mypage.spec.ts`)

| 시나리오 | 검증 항목 |
|----------|-----------|
| 정보 표시 | 로그인 → `/mypage` → 이메일, 이름, 권한 확인 |
| 본인 삭제 | 삭제 → 다이얼로그 → 삭제 → 토큰 제거 → `/login` |
| ADMIN 삭제 숨김 | ADMIN → 삭제 버튼 없음 |
| 로그아웃 | 로그아웃 → `/login` 이동 |

#### 라우팅 E2E (`__tests__/e2e/routing.spec.ts`)

| 시나리오 | 검증 항목 |
|----------|-----------|
| 미인증 접근 | `/researchers` → `/login` 리다이렉트 |
| 로그인 상태 공개 페이지 | `/login` → 메인 리다이렉트 |
| 네비게이션 메뉴 | 권한별 메뉴 표시 확인 |

**완료 기준**: `npm run test` 전체 통과, `npx playwright test` 전체 통과

---

## 구현 순서 요약

```
Phase 1  프로젝트 기반 설정       디자인 토큰, 타입, API 클라이언트, 인증 관리       [완료]
  ↓
Phase 2  인증 페이지              회원가입, 로그인                                  [완료]
  ↓
Phase 3  라우팅 및 레이아웃        라우트 가드, 네비게이션                            [완료]
  ↓
Phase 4  연구자 관리 페이지        목록 조회, 상세 조회, 권한 변경, 타 사용자 삭제      [완료]
  ↓
Phase 5  마이페이지               사용자 정보, 본인 삭제, 로그아웃                    [완료]
  ↓
Phase 6  마무리                   공통 컴포넌트 추출, 에러 처리, 빌드 검증             [완료]
  ↓
Phase 7  테스트                   단위 테스트 (Jest + RTL), 통합 테스트 (Playwright)  [미착수]
```

## 생성 파일 목록

| Phase | 파일 경로 | 설명 |
|-------|----------|------|
| 1 | `app/globals.css` | 수정 — 디자인 토큰 적용, 다크 모드 제거 |
| 1 | `types/index.ts` | 공통 타입 정의 (Permission, ResearcherSummary, Researcher, ApiResponse 등) |
| 1 | `lib/api.ts` | API 클라이언트 (7개 엔드포인트 함수, 401 글로벌 처리) |
| 1 | `lib/auth.tsx` | 인증 상태 관리 (토큰 저장/제거, JWT 디코딩, Provider) — JSX 포함으로 .tsx |
| 1 | `app/layout.tsx` | 수정 — lang="ko", metadata, 배경색, Provider 래핑 |
| 2 | `app/signup/page.tsx` | 회원가입 페이지 |
| 2 | `app/login/page.tsx` | 로그인 페이지 |
| 3 | `proxy.ts` | 라우트 가드 — Next.js 16 proxy (middleware.ts 아님) |
| 3 | `components/Navigation.tsx` | 공통 네비게이션 (인증 상태별 메뉴, 권한 뱃지) |
| 4 | `app/researchers/page.tsx` | 연구자 목록 + 관리(권한 변경, 삭제) 페이지 |
| 4 | `app/researchers/[id]/page.tsx` | 연구자 상세 조회 페이지 |
| 5 | `app/mypage/page.tsx` | 마이페이지 (사용자 정보, 본인 삭제, 로그아웃) |
| 6 | `components/Button.tsx` | 공통 버튼 컴포넌트 |
| 6 | `components/Input.tsx` | 공통 입력 필드 컴포넌트 |
| 6 | `components/Modal.tsx` | 확인 다이얼로그 컴포넌트 |
| 6 | `components/Badge.tsx` | 권한 뱃지 컴포넌트 |
| 7 | `jest.config.ts` | Jest 설정 (TypeScript, path alias, CSS mock) |
| 7 | `jest.setup.ts` | Jest 셋업 (`@testing-library/jest-dom`) |
| 7 | `playwright.config.ts` | Playwright 설정 (baseURL, 브라우저) |
| 7 | `__tests__/unit/auth/` | 회원가입/로그인 폼 단위 테스트 |
| 7 | `__tests__/unit/researchers/` | 연구자 목록/상세/권한/삭제 단위 테스트 |
| 7 | `__tests__/unit/mypage/` | 마이페이지 단위 테스트 |
| 7 | `__tests__/unit/common/` | API 클라이언트, JWT, 라우트 가드, 네비게이션 단위 테스트 |
| 7 | `__tests__/e2e/auth.spec.ts` | 인증 E2E 테스트 |
| 7 | `__tests__/e2e/researchers.spec.ts` | 연구자 관리 E2E 테스트 |
| 7 | `__tests__/e2e/mypage.spec.ts` | 마이페이지 E2E 테스트 |
| 7 | `__tests__/e2e/routing.spec.ts` | 라우팅 E2E 테스트 |