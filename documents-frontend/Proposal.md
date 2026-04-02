# Project Proposal — Researcher Module Frontend

## 1. 프로젝트 배경 및 목적

임상시험 연구 환경에서 연구자(Researcher)의 등록, 인증, 권한 관리, 조회, 삭제를 수행하는 웹 클라이언트를 구축한다.

백엔드 API 서버(Spring Boot 3.5 / Java 17 / PostgreSQL)는 별도 레포지토리에서 개발되며, 본 프로젝트는 해당 API를 소비하는 프론트엔드 애플리케이션이다. 연구자는 역할(ADMIN, DM, CRA, CRC)에 따라 접근 가능한 기능과 화면이 다르며, 역할 기반 접근 제어(RBAC)를 클라이언트 레벨에서도 구현하여 사용자 경험을 보호한다.

신규 가입자는 승인 대기(NOT_APPROVAL) 상태에서 시작하며, 관리자(ADMIN)가 권한을 부여하면 활성화된다. 프론트엔드는 이 승인 흐름을 UI로 제공해야 한다.

---

## 2. 시스템 범위

### 포함 (In Scope)

| 기능 | 설명 |
|------|------|
| 회원가입 페이지 | 이메일, 비밀번호, 이름 입력 폼. 프론트 유효성 검증 후 서버 전송 |
| 로그인 페이지 | 이메일/비밀번호 인증 후 JWT 토큰 수신 및 저장 |
| 연구자 목록 페이지 | 권한별 필터링된 연구자 테이블 표시. ADMIN에게 관리 기능 노출 |
| 연구자 상세 조회 | 연구자 목록에서 선택 시 상세 정보 조회 (이메일, 이름, 권한, 가입일, 수정일) |
| 권한 변경 UI | ADMIN이 드롭다운으로 연구자 권한 변경 (인라인) |
| 타 사용자 삭제 UI | ADMIN이 확인 다이얼로그를 거쳐 연구자 삭제 (인라인) |
| 본인 계정 삭제 | DM, CRA, CRC, NOT_APPROVAL이 확인 다이얼로그를 거쳐 본인 삭제 |
| 마이페이지 | 사용자 정보 확인, 본인 삭제, 로그아웃 |
| 인증 상태 관리 | JWT 토큰 저장/제거, payload 디코딩, 401 글로벌 처리 |
| 권한 기반 라우팅 | 인증/권한 상태에 따른 페이지 접근 제어 |
| 공통 네비게이션 | 권한별 메뉴 노출, 사용자 정보 표시, 로그아웃 |

### 미포함 (Out of Scope)

- 백엔드 API 서버 개발 (별도 레포지토리)
- 이메일 인증 / 비밀번호 재설정 UI
- OAuth2 소셜 로그인 UI
- 파일 업로드 / 다운로드
- 연구자 프로필 수정 (이름, 비밀번호 변경)
- 다크 모드
- 국제화(i18n) — 한국어 전용
- 반응형 모바일 레이아웃 (데스크톱 우선)

---

## 3. 사용자 역할 정의

| 역할 | 코드 | 설명 | 비고 |
|------|------|------|------|
| 시스템 관리자 | `ADMIN` | 전체 권한 보유 | 연구자 조회(전체), 삭제, 권한 변경 |
| 데이터 관리자 | `DM` | 데이터 관리 담당 | ADMIN 제외 조회, 본인 삭제 |
| 임상시험 모니터 | `CRA` | 임상시험 모니터링 담당 | ADMIN·DM 제외 조회, 본인 삭제 |
| 현장 조정자 | `CRC` | 임상시험 현장 조정 담당 | 조회 불가, 본인 삭제만 |
| 승인 대기 | `NOT_APPROVAL` | 가입 직후 기본 상태 | 조회 불가, 본인 삭제만. ADMIN 승인 필요 |
| 비로그인 사용자 | - | 미인증 사용자 | 회원가입, 로그인만 가능 |

---

## 4. 권한별 기능 매트릭스

| 기능 | ADMIN | DM | CRA | CRC | NOT_APPROVAL | 비로그인 |
|------|:-----:|:--:|:---:|:---:|:------------:|:-------:|
| 회원가입 | | | | | | O |
| 로그인 | O | O | O | O | O | |
| 연구자 검색 | 전체 | ADMIN 제외 | ADMIN,DM 제외 | X (403) | X (403) | |
| 연구자 상세 조회 | O | O | O | X (403) | X (403) | |
| 타 사용자 삭제 | O | X | X | X | X | |
| 본인 삭제 | X | O | O | O | O | |
| 권한 변경 | O | X | X | X | X | |
| 마이페이지 | O | O | O | O | O | |

### 권한별 UI 노출 규칙

| UI 요소 | ADMIN | DM | CRA | CRC | NOT_APPROVAL |
|---------|:-----:|:--:|:---:|:---:|:------------:|
| 연구자 관리 메뉴 | O | O | O | X | X |
| 목록 테이블 관리 컬럼 | O | X | X | - | - |
| 권한 변경 드롭다운 | O | X | X | - | - |
| 삭제 버튼 (타인) | O | X | X | - | - |
| 본인 삭제 버튼 | X | O | O | O | O |

---

## 5. 기술 아키텍처

### 기술 스택

| 구분 | 기술 | 버전 |
|------|------|------|
| Framework | Next.js | 16.2.1 |
| UI Library | React | 19.2.4 |
| Language | TypeScript | 5.x |
| Styling | Tailwind CSS | 4.x |
| Linter | ESLint | 9.x |
| Package Manager | npm | - |

### 전체 시스템 구조

```
┌─────────────────────────────────┐       HTTPS / JSON       ┌──────────────────────────┐
│  Frontend (이 레포지토리)         │ ───────────────────────▶ │  Backend API Server      │
│                                 │ ◀─────────────────────── │  Spring Boot 3.5         │
│  Next.js 16 / React 19         │    ApiResponse<T> JSON    │  Java 17 / PostgreSQL         │
│  TypeScript / Tailwind CSS     │                           │                          │
└─────────────────────────────────┘                           └──────────────────────────┘
```

### 프론트엔드 내부 구조

```
app/
├── layout.tsx              루트 레이아웃 (Provider, 네비게이션)
├── globals.css             디자인 토큰, 전역 스타일
├── page.tsx                루트 페이지 (리다이렉트)
├── login/page.tsx          로그인
├── signup/page.tsx         회원가입
├── researchers/page.tsx    연구자 목록 + 관리 (권한 변경, 삭제)
├── researchers/[id]/page.tsx  연구자 상세 조회
└── mypage/page.tsx         마이페이지 (정보 확인, 본인 삭제, 로그아웃)

components/
├── Button.tsx              공통 버튼
├── Input.tsx               공통 입력 필드 + 에러 메시지
├── Modal.tsx               확인 다이얼로그
└── Badge.tsx               권한 뱃지

lib/
├── api.ts                  API 클라이언트 (6개 엔드포인트, 401 글로벌 처리)
└── auth.ts                 인증 상태 관리 (토큰 저장/제거, JWT 디코딩)

types/
└── index.ts                공통 타입 (Permission, Researcher, ApiResponse 등)
```

---

## 6. 페이지 설계

### 6.1 회원가입 (`/signup`)

- 대상: 비로그인 사용자
- 폼 필드: 이메일(이메일 형식 검증), 비밀번호(빈 값 검증), 이름(빈 값 검증)
- 연동: `POST /api/auth/signup`
- 성공(201) → 로그인 페이지 이동
- 실패: 이메일 중복(409), 유효성 실패(400)
- 가입 시 서버에서 permission = NOT_APPROVAL 설정
- 이미 로그인 상태면 메인으로 리다이렉트

### 6.2 로그인 (`/login`)

- 대상: 비로그인 사용자
- 폼 필드: 이메일(빈 값 검증), 비밀번호(빈 값 검증)
- 연동: `POST /api/auth/login`
- 성공(200) → JWT accessToken 저장, payload 디코딩(id, email, name, permission), 권한별 이동
  - ADMIN, DM, CRA → `/researchers`
  - CRC, NOT_APPROVAL → `/mypage`
- 실패(401): "이메일 또는 비밀번호가 올바르지 않습니다" (이메일 미존재/비밀번호 불일치 동일 메시지 — 보안)
- 이미 로그인 상태면 메인으로 리다이렉트

### 6.3 연구자 목록 (`/researchers`)

- 대상: ADMIN, DM, CRA (CRC, NOT_APPROVAL 접근 차단)
- 연동: `GET /api/researchers` (목록은 요약 정보만 반환: id, name, permission)
- 서버가 권한에 따라 필터링된 결과 반환 (프론트 추가 필터링 불필요)
  - ADMIN → 전체 / DM → ADMIN 제외 / CRA → ADMIN·DM 제외
- 연구자 이름 클릭 시 상세 페이지(`/researchers/{id}`)로 이동
- ADMIN에게만 관리 컬럼 표시:
  - 권한 변경: 인라인 드롭다운 (5개 Enum 옵션), 변경 시 `PATCH /api/researchers/{id}/permission`
  - 삭제: 버튼 클릭 → 확인 다이얼로그 → `DELETE /api/researchers/{id}` (ADMIN 자기 행 숨김)
- 삭제/권한 변경 완료 후 목록 자동 새로고침

### 6.4 연구자 상세 조회 (`/researchers/{id}`)

- 대상: ADMIN, DM, CRA (연구자 목록에서 진입)
- 연동: `GET /api/researchers/{id}`
- 표시 정보: 이메일, 이름, 권한 뱃지, 가입일(createdAt), 수정일(updatedAt)
- 실패(404) → "연구자를 찾을 수 없습니다" → 목록 페이지 이동
- 목록으로 돌아가기 링크
- 인증된 사용자라면 권한에 관계없이 상세 조회 API 접근 가능 (서버에서 권한 검증 없음)

### 6.5 마이페이지 (`/mypage`)

- 대상: 모든 로그인 사용자
- 사용자 정보 표시: 이메일, 이름, 권한 뱃지 (JWT payload에서 추출, 별도 API 불필요)
- 본인 계정 삭제: ADMIN 외 모든 사용자에게 표시
  - 확인 다이얼로그 → `DELETE /api/researchers/me`
  - 성공 → 토큰 제거, 상태 초기화, `/login` 이동
- 로그아웃: 토큰 제거 → `/login` 이동

---

## 7. API 연동 설계

### 7.1 엔드포인트 목록

| Method | Endpoint | 설명 | 인증 |
|--------|----------|------|:----:|
| POST | `/api/auth/signup` | 회원가입 | X |
| POST | `/api/auth/login` | 로그인 (JWT 발급) | X |
| GET | `/api/researchers` | 연구자 목록 조회 (요약) | O |
| GET | `/api/researchers/{id}` | 연구자 상세 조회 | O |
| DELETE | `/api/researchers/{id}` | 타 사용자 삭제 (ADMIN) | O |
| DELETE | `/api/researchers/me` | 본인 계정 삭제 | O |
| PATCH | `/api/researchers/{id}/permission` | 권한 변경 (ADMIN) | O |

### 7.2 공통 응답 형식

```typescript
interface ApiResponse<T> {
  status: number;   // HTTP 상태 코드
  message: string;  // 결과 메시지
  data: T | null;   // 응답 데이터 (에러 시 null)
}
```

### 7.3 에러 처리 전략

| HTTP 상태 | 에러 코드 | 프론트엔드 처리 |
|-----------|-----------|----------------|
| 400 | VALIDATION_FAILED | 폼 필드별 유효성 오류 표시 |
| 400 | BAD_REQUEST | 토스트/인라인 오류 메시지 (예: ADMIN 자기 삭제 시도) |
| 400 | INVALID_PERMISSION | 권한 변경 실패 안내, 드롭다운 이전 값 복원 |
| 401 | INVALID_CREDENTIALS | 로그인 폼에 실패 메시지 |
| 401 | INVALID_TOKEN | 토큰 제거 → `/login` 리다이렉트 (글로벌 처리) |
| 403 | ACCESS_DENIED | 접근 제한 안내 또는 리다이렉트 |
| 404 | RESEARCHER_NOT_FOUND | 오류 메시지 표시, 목록 새로고침 |
| 409 | DUPLICATE_EMAIL | 이메일 필드에 중복 안내 |

### 7.4 인증 흐름

```
1. 회원가입
   Client → POST /api/auth/signup (email, password, name)
         ← 201 Created (permission = NOT_APPROVAL, 서버 설정)

2. 로그인
   Client → POST /api/auth/login (email, password)
         ← 200 OK (accessToken: JWT)
         → 토큰 저장 + payload 디코딩 (id, email, name, permission)

3. 인증된 API 호출
   Client → GET /api/researchers (Authorization: Bearer {token})
         ← 200 OK (권한별 필터링된 연구자 목록)

4. 토큰 만료/무효
   Client → 아무 인증 API 호출
         ← 401 INVALID_TOKEN
         → 토큰 제거, 상태 초기화, /login 리다이렉트
```

---

## 8. 데이터 모델

### 8.1 서버 측 researcher 테이블

| 컬럼 | 타입 | 제약 조건 | 설명 |
|------|------|-----------|------|
| id | BIGINT | PK, AUTO_INCREMENT | 고유 식별자 |
| email | VARCHAR(255) | UNIQUE, NOT NULL | 로그인 이메일 |
| password | VARCHAR(255) | NOT NULL | BCrypt 해싱 비밀번호 (API 응답에 미포함) |
| name | VARCHAR(100) | NOT NULL | 연구자 이름 |
| permission | VARCHAR(20) | NOT NULL, DEFAULT 'NOT_APPROVAL' | 권한 |
| created_at | DATETIME | NOT NULL | 생성 일시 |
| updated_at | DATETIME | NOT NULL | 수정 일시 |

### 8.2 프론트엔드 타입 정의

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

interface AuthState {
  isAuthenticated: boolean;
  accessToken: string | null;
  user: {
    id: number;
    email: string;
    name: string;
    permission: Permission;
  } | null;
}
```

---

## 9. 디자인 시스템

### 9.1 컬러 팔레트

그라데이션(gradient) 사용 금지. 모든 배경은 단색(solid color)으로 처리한다. 다크 모드 미지원.

| 용도 | 색상 코드 |
|------|-----------|
| 페이지 기본 배경 | `#F5F5F0` |
| 카드, 모달, 입력 필드 배경 | `#FFFFFF` |
| 호버 상태, 서브 섹션 배경 | `#FAFAF7` |
| 테이블 보더, 카드 외곽선, 구분선 | `#EAEAE4` |
| 포커스 보더, 활성 상태 보더 | `#D8D8D2` |
| 비활성 버튼, 태그, 뱃지 배경 | `#F0F0EA` |
| 제목, 본문 텍스트 | `#222222` |
| 부제목, 라벨 | `#444444` |
| 설명 텍스트, placeholder | `#555555` |
| 비활성 텍스트, 힌트 | `#777777` |

### 9.2 UI 패턴

| 요소 | 스타일 |
|------|--------|
| 기본 버튼 | 배경 `#222222`, 텍스트 `#FFFFFF` |
| 비활성 버튼 | 배경 `#F0F0EA`, 텍스트 `#777777` |
| 보조 버튼 | 배경 `#FFFFFF`, 보더 `#EAEAE4`, 텍스트 `#555555` |
| 입력 필드 | 배경 `#FFFFFF`, 보더 `#EAEAE4`, 포커스 보더 `#D8D8D2`, placeholder `#555555` |
| 카드 | 배경 `#FFFFFF`, 보더 `#EAEAE4` |
| 테이블 헤더 | 배경 `#F0F0EA`, 텍스트 `#444444` |
| 테이블 행 | 보더 `#EAEAE4`, 호버 `#FAFAF7` |
| 권한 뱃지 | 배경 `#F0F0EA`, 텍스트 `#444444` |
| 네비게이션 | 배경 `#FFFFFF`, 하단 보더 `#EAEAE4` |
| 링크 | 기본 `#555555`, 호버 `#222222` |
| 모달 오버레이 | 반투명 배경 |
| 모달 본체 | 배경 `#FFFFFF`, 보더 `#EAEAE4` |

---

## 10. 검색 가시성 규칙

연구자 검색 시 서버가 요청자의 권한에 따라 조회 가능한 대상을 필터링한다. 프론트엔드에서 추가 필터링은 불필요하다.

| 요청자 권한 | 조회 가능 대상 | 제외 대상 |
|------------|---------------|-----------|
| ADMIN | 모든 연구자 | 없음 |
| DM | ADMIN 이외의 연구자 | ADMIN |
| CRA | CRA, CRC, NOT_APPROVAL | ADMIN, DM |
| CRC | 조회 불가 (403) | - |
| NOT_APPROVAL | 조회 불가 (403) | - |

---

## 11. 라우팅 및 접근 제어

### 11.1 페이지별 접근 규칙

| 페이지 경로 | 미인증 | ADMIN | DM | CRA | CRC | NOT_APPROVAL |
|------------|:------:|:-----:|:--:|:---:|:---:|:------------:|
| `/signup` | O | → 메인 | → 메인 | → 메인 | → 메인 | → 메인 |
| `/login` | O | → 메인 | → 메인 | → 메인 | → 메인 | → 메인 |
| `/researchers` | → /login | O | O | O | X (403) | X (403) |
| `/researchers/{id}` | → /login | O | O | O | O | O |
| `/mypage` | → /login | O | O | O | O | O |

### 11.2 리다이렉트 규칙

| 상황 | 동작 |
|------|------|
| 미인증 + 보호 페이지 접근 | `/login` 리다이렉트 |
| 인증됨 + `/signup` 또는 `/login` 접근 | 메인 페이지 리다이렉트 |
| CRC/NOT_APPROVAL + `/researchers` 접근 | 접근 불가 안내 (서버 요청 전 클라이언트에서 차단) |
| 401 INVALID_TOKEN 수신 | 토큰 제거 → `/login` 리다이렉트 |
| 본인 계정 삭제 완료 | 토큰 제거 → `/login` 이동 |
| 로그아웃 | 토큰 제거 → `/login` 이동 |

---

## 12. 주요 비즈니스 규칙 요약

| No | 규칙 | 관련 페이지 |
|----|------|------------|
| 1 | 가입 시 permission은 서버에서 NOT_APPROVAL로 설정. 프론트 처리 불필요 | 회원가입 |
| 2 | 이메일은 시스템 전체에서 고유. 중복 시 409 에러를 이메일 필드에 표시 | 회원가입 |
| 3 | 이메일 미존재/비밀번호 불일치는 동일 에러 메시지 (보안) | 로그인 |
| 4 | JWT payload에 id, email, name, permission 포함. 디코딩하여 상태 관리 | 로그인 |
| 5 | ADMIN 전용 UI(삭제 버튼, 권한 드롭다운)는 ADMIN 외 사용자에게 렌더링하지 않음 | 연구자 목록 |
| 6 | 서버가 권한별 필터링을 수행하므로 프론트 추가 필터링 불필요 | 연구자 목록 |
| 7 | ADMIN은 자기 자신을 삭제 API로 삭제 불가 (서버 400). 프론트에서도 자기 행 삭제 버튼 숨김 | 연구자 목록 |
| 8 | 삭제는 물리 삭제(Hard Delete). 복구 불가능함을 확인 다이얼로그에서 안내 | 연구자 목록, 마이페이지 |
| 9 | ADMIN은 본인 삭제 불가 (서버 403). 프론트에서도 삭제 버튼 숨김 | 마이페이지 |
| 10 | 본인 삭제 후 토큰 제거, 상태 초기화, /login 이동 | 마이페이지 |
| 11 | 권한 변경 실패 시 드롭다운을 이전 값으로 복원 (낙관적 업데이트 미사용) | 연구자 목록 |
| 12 | 모든 폼 제출 시 API 응답 대기 중 버튼 비활성화 (중복 요청 방지) | 전체 |
| 13 | 401 INVALID_TOKEN은 글로벌하게 처리 (개별 컴포넌트 중복 처리 금지) | 전역 |
| 14 | 페이지 새로고침 시에도 인증 상태 유지 (저장소에서 토큰 복원) | 전역 |
| 15 | 연구자 목록은 요약 정보(id, name, permission)만 표시. 상세 정보는 상세 페이지에서 조회 | 연구자 목록, 상세 조회 |
| 16 | 인증된 사용자라면 권한 무관하게 연구자 상세 조회 가능 (서버에서 권한 검증 없음) | 상세 조회 |

---

## 13. 향후 확장 가능성

본 프로젝트는 1차 범위로 핵심 기능만 구현하며, 추후 다음 기능을 확장할 수 있다.

- 연구자 프로필 수정 페이지 (이름, 비밀번호 변경)
- Refresh Token 기반 자동 토큰 갱신
- 이메일 인증 / 비밀번호 재설정 페이지
- 연구자 목록 페이징 및 검색 (이름, 이메일 키워드)
- 다크 모드 지원
- 반응형 모바일 레이아웃
- 국제화(i18n) — 영문 지원
- 감사 로그 조회 UI (권한 변경 이력)
- E2E 테스트 (Playwright / Cypress)
