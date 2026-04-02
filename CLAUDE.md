애@AGENTS.md

# Researcher Module Frontend — 개발 가이드

## 1. 프로젝트 개요

임상시험 연구 환경에서 연구자(Researcher)의 등록, 인증, 권한 관리, 조회, 삭제를 처리하는 웹 클라이언트이다.
별도의 백엔드 API 서버(Spring Boot 3.5 / Java 17 / PostgreSQL)와 REST 통신으로 동작한다.

상세 프론트엔드 프로젝트 정보는 `Frontend_INFO.md`, 백엔드 API 원본 설계 문서는 `documents-api/` 폴더를 참고한다.

### documents-api 문서 목록

| 문서 | 설명 |
|------|------|
| `API_References.md` | API 엔드포인트별 요청/응답 명세 (최종 레퍼런스) |
| `FS.md` | 기능명세서 (Functional Specification) |
| `SRS.md` | 소프트웨어 요구사항 정의서 |
| `SOW.md` | 작업 범위 기술서 |
| `Proposal.md` | 프로젝트 기획서 |
| `WBS.md` | 작업 분해 구조 |
| `plan.md` | 구현 단계별 계획 |
| `MockTest.md` | 백엔드 테스트 설계 문서 (41건) |
| `MockTest_Result.md` | 테스트 실행 결과 (42/42 전체 통과) |

### 시스템 구조

```
┌─────────────────────────────┐        HTTPS / JSON        ┌──────────────────────────┐
│  Frontend (이 레포지토리)     │ ────────────────────────▶  │  Backend API Server      │
│  Next.js 16 / React 19      │ ◀────────────────────────  │  Spring Boot 3.5         │
└─────────────────────────────┘    ApiResponse<T> JSON      └───────────┬──────────────┘
                                                                        │ JPA
                                                                        ▼
                                                                 ┌─────────────┐
                                                                 │    PostgreSQL     │
                                                                 └─────────────┘
```

### 범위

| 포함 | 미포함 |
|------|--------|
| 회원가입 폼 | 이메일 인증 / 비밀번호 재설정 |
| 로그인 / JWT 관리 | OAuth2 소셜 로그인 |
| 연구자 목록 조회 (권한별 필터링) | 파일 업로드 / 다운로드 |
| 연구자 상세 조회 | 연구자 프로필 수정 (이름, 비밀번호 변경) |
| 권한 변경 UI (ADMIN 전용) | |
| 타 사용자 삭제 (ADMIN 전용) | |
| 본인 계정 삭제 | |

---

## 2. 기술 스택

| 구분 | 기술 | 버전 |
|------|------|------|
| Framework | Next.js | 16.2.1 |
| UI | React | 19.2.4 |
| Language | TypeScript | 5.x |
| Styling | Tailwind CSS | 4.x |
| Linter | ESLint | 9.x |
| Unit Test | Jest + React Testing Library | - |
| E2E Test | Playwright | - |

- Path alias: `@/*` → 프로젝트 루트 (`tsconfig.json`)
- App Router 사용 (`app/` 디렉토리)

### 테스트 전략

프론트엔드 테스트를 **2단계**로 나누어 진행한다.

```
Phase 1: 단위 테스트 (Unit Test) — Jest + React Testing Library
  └─ 컴포넌트 렌더링, 사용자 인터랙션, 훅, 유틸리티 함수 검증
       ├─ 인증 관련: 회원가입/로그인 폼 유효성, 에러 표시
       ├─ 연구자 관리: 목록 렌더링, 권한별 UI 분기, 삭제 다이얼로그
       ├─ 마이페이지: 사용자 정보 표시, 권한별 버튼 노출
       └─ 공통: API 클라이언트 (401 글로벌 처리), JWT 디코딩, 라우트 가드

Phase 2: 통합 테스트 (E2E Test) — Playwright
  └─ 실제 브라우저에서 전체 사용자 흐름 검증
       ├─ 회원가입 → 로그인 → 페이지 이동
       ├─ 권한별 접근 제어 (ADMIN/DM/CRA/CRC/NOT_APPROVAL)
       ├─ 연구자 목록 조회 → 상세 조회 → 권한 변경 → 삭제
       ├─ 본인 삭제 → 토큰 제거 → 로그인 이동
       └─ 라우트 가드, 네비게이션 권한별 메뉴
```

#### 단위 테스트 (Jest + React Testing Library) 범위

| 테스트 대상 | 검증 항목 |
|------------|-----------|
| 회원가입 폼 | 유효성 검증 동작, 에러 메시지 표시, 제출 버튼 비활성화, 성공/실패 처리 |
| 로그인 폼 | 유효성 검증, 토큰 저장, 권한별 리다이렉트, 에러 메시지 |
| 연구자 목록 | 테이블 렌더링, 권한별 관리 컬럼 표시/숨김, 로딩/빈 상태 |
| 연구자 상세 | 상세 정보 렌더링, 404 에러 처리 |
| 권한 변경 | 드롭다운 렌더링(ADMIN만), 변경 요청, 실패 시 복원 |
| 삭제 다이얼로그 | 다이얼로그 표시/닫기, ADMIN 자기 행 숨김, 삭제 요청 |
| 마이페이지 | 사용자 정보 표시, ADMIN 삭제 버튼 숨김, 로그아웃 |
| API 클라이언트 | 401 글로벌 처리, 토큰 자동 첨부, 에러 응답 파싱 |
| 인증 관리 | JWT 디코딩, 토큰 저장/제거, 상태 복원 |
| 라우트 가드 | 미인증 리다이렉트, 인증+공개페이지 리다이렉트, CRC/NOT_APPROVAL 차단 |
| 네비게이션 | 권한별 메뉴 표시/숨김 |

#### 통합 테스트 (Playwright) 범위

백엔드 API 서버와 실제 연동하여 브라우저 기반 E2E 흐름을 검증한다.

| 테스트 시나리오 | 검증 항목 |
|---------------|-----------|
| 인증 흐름 | 회원가입 → 로그인 → 토큰 저장 → 권한별 이동 |
| 검색 권한 | ADMIN 전체/DM ADMIN제외/CRA ADMIN·DM제외, CRC·NOT_APPROVAL 차단 |
| 상세 조회 | 이름 클릭 → 상세 페이지 → 정보 표시 |
| 삭제 흐름 | ADMIN 타삭제, 본인 삭제 → 토큰 제거 → 로그인 이동 |
| 권한 변경 | ADMIN 드롭다운 변경 → 서버 반영 → 목록 새로고침 |
| 라우트 가드 | 미인증 접근 차단, 로그인 상태 공개 페이지 리다이렉트 |
| 네비게이션 | 권한별 메뉴 동적 표시, 로그아웃 동작 |

---

## 3. 디자인 시스템

### 3.1 컬러 팔레트

그라데이션 사용 금지. 아래 컬러만 사용한다.

| 용도 | 색상 코드 | 설명 |
|------|-----------|------|
| 배경 (기본) | `#F5F5F0` | 페이지 기본 배경 |
| 배경 (카드/섹션) | `#FFFFFF` | 카드, 모달, 입력 필드 배경 |
| 배경 (보조) | `#FAFAF7` | 호버 상태, 서브 섹션 배경 |
| 보더/구분선 | `#EAEAE4` | 테이블 보더, 카드 외곽선, 구분선 |
| 보더 (강조) | `#D8D8D2` | 포커스 보더, 활성 상태 보더 |
| 비활성 배경 | `#F0F0EA` | 비활성 버튼 배경, 태그 배경, 뱃지 배경 |
| 텍스트 (기본) | `#222222` | 제목, 본문 텍스트 |
| 텍스트 (보조) | `#444444` | 부제목, 라벨 |
| 텍스트 (설명) | `#555555` | 설명 텍스트, placeholder |
| 텍스트 (비활성) | `#777777` | 비활성 텍스트, 힌트 |

### 3.2 스타일 규칙

- 그라데이션(gradient) 사용 금지 — 모든 배경은 단색(solid color)으로 처리
- 다크 모드 미지원 — 라이트 모드 전용
- Tailwind CSS 유틸리티 클래스 우선 사용
- 인라인 스타일 지양

---

## 4. 사용자 역할 및 권한 체계

### 4.1 역할 정의

| 역할 | 코드 | 설명 |
|------|------|------|
| 시스템 관리자 | `ADMIN` | 전체 권한 보유. 연구자 조회(전체), 삭제, 권한 변경 가능 |
| 데이터 관리자 | `DM` | 데이터 관리 담당. ADMIN 제외 조회 가능 |
| 임상시험 모니터 | `CRA` | 임상시험 모니터링 담당. ADMIN·DM 제외 조회 가능 |
| 현장 조정자 | `CRC` | 임상시험 현장 조정 담당. 조회 불가, 본인 삭제만 가능 |
| 승인 대기 | `NOT_APPROVAL` | 가입 직후 기본 상태. 조회 불가, 본인 삭제만 가능. ADMIN 승인 필요 |

### 4.2 기능별 접근 권한 매트릭스

| 기능 | ADMIN | DM | CRA | CRC | NOT_APPROVAL | 비로그인 |
|------|:-----:|:--:|:---:|:---:|:------------:|:-------:|
| 회원가입 | | | | | | O |
| 로그인 | O | O | O | O | O | |
| 연구자 검색 | 전체 | ADMIN 제외 | ADMIN,DM 제외 | X (403) | X (403) | |
| 연구자 상세 조회 | O | O | O | O | O | |
| 타 사용자 삭제 | O | X (403) | X (403) | X (403) | X (403) | |
| 본인 삭제 | X (403) | O | O | O | O | |
| 권한 변경 | O | X (403) | X (403) | X (403) | X (403) | |

### 4.3 프론트엔드 UI 분기 규칙

- **ADMIN 전용 UI**: 타 사용자 삭제 버튼, 권한 변경 드롭다운 — ADMIN이 아닌 사용자에게 렌더링하지 않는다
- **검색 페이지 접근**: CRC, NOT_APPROVAL은 연구자 검색 페이지 자체에 접근 불가 → 접근 시도 시 403 안내 또는 리다이렉트
- **연구자 상세 조회**: 연구자 목록에서 이름 클릭 시 상세 페이지(`/researchers/{id}`)로 이동. 인증된 사용자라면 권한 무관 조회 가능
- **본인 삭제**: ADMIN을 제외한 모든 로그인 사용자에게 노출
- **연구자 검색 결과 가시성**: 서버가 권한에 따라 필터링된 요약 정보(id, name, permission)를 반환하므로 프론트엔드에서 추가 필터링 불필요. 상세 정보(email, createdAt 등)는 상세 조회 API에서 별도 조회

### 4.4 검색 가시성 매트릭스

| 요청자 | ADMIN 보임 | DM 보임 | CRA 보임 | CRC 보임 | NOT_APPROVAL 보임 |
|--------|:----------:|:-------:|:--------:|:--------:|:-----------------:|
| ADMIN | O | O | O | O | O |
| DM | X | O | O | O | O |
| CRA | X | X | O | O | O |

---

## 5. 백엔드 API 연동 상세

### 5.1 공통 사항

#### Base URL

```
http://localhost:8080
```

#### 응답 형식

모든 API는 `ApiResponse<T>` 형식으로 응답한다.

```typescript
interface ApiResponse<T> {
  status: number;   // HTTP 상태 코드
  message: string;  // 결과 메시지
  data: T | null;   // 응답 데이터 (에러 시 null)
}
```

#### 인증 헤더

인증이 필요한 API는 요청 헤더에 JWT 토큰을 포함해야 한다.

```
Authorization: Bearer {accessToken}
```

#### 에러 코드 전체 목록

| 에러 코드 | HTTP 상태 | 서버 메시지 | 프론트엔드 처리 |
|-----------|-----------|------------|----------------|
| VALIDATION_FAILED | 400 | 입력값이 올바르지 않습니다 | 폼 필드별 유효성 오류 표시 |
| BAD_REQUEST | 400 | 잘못된 요청입니다 | 오류 메시지 표시 (예: ADMIN이 자기 자신을 삭제 시도) |
| INVALID_PERMISSION | 400 | 유효하지 않은 권한입니다 | 권한 변경 실패 안내 |
| INVALID_CREDENTIALS | 401 | 이메일 또는 비밀번호가 올바르지 않습니다 | 로그인 폼에 실패 메시지 표시 |
| INVALID_TOKEN | 401 | 유효하지 않은 토큰입니다 | 로그인 페이지로 리다이렉트 |
| ACCESS_DENIED | 403 | 접근 권한이 없습니다 | 접근 제한 안내 페이지 또는 메시지 |
| RESEARCHER_NOT_FOUND | 404 | 연구자를 찾을 수 없습니다 | 오류 메시지 표시 |
| DUPLICATE_EMAIL | 409 | 이미 사용 중인 이메일입니다 | 가입 폼에서 이메일 필드에 중복 안내 |
| (서버 에러) | 500 | 서버 내부 오류가 발생했습니다 | 일반 에러 안내 메시지 표시 |

---

### 5.2 회원가입 — `POST /api/auth/signup`

| 항목 | 내용 |
|------|------|
| 인증 | 불필요 |
| 접근 권한 | 비로그인 사용자 |

#### 요청 필드

| 필드 | 타입 | 필수 | 검증 규칙 | 비고 |
|------|------|:----:|-----------|------|
| email | string | O | 이메일 형식 | 로그인 ID로 사용, 시스템 전체에서 고유 |
| password | string | O | 공백 불가 | 서버에서 BCrypt로 암호화 |
| name | string | O | 공백 불가 | 연구자 표시명 |

#### 프론트엔드 유효성 검증 (서버 전송 전)

- email: 이메일 형식 확인
- password: 빈 값 확인
- name: 빈 값 확인

#### 처리 흐름

```
1. 사용자가 폼 입력 → 프론트엔드 유효성 검증
2. POST /api/auth/signup 요청
3. 성공(201) → 가입 완료 안내, 로그인 페이지로 이동
4. 실패(409) → 이메일 중복 메시지 표시
5. 실패(400) → 유효성 검증 실패 메시지 표시
```

#### 응답

- 성공: `201 Created` — `{ status: 201, message: "회원가입이 완료되었습니다", data: null }`
- 가입 시 permission은 항상 `NOT_APPROVAL`로 설정됨 (서버 측)

---

### 5.3 로그인 — `POST /api/auth/login`

| 항목 | 내용 |
|------|------|
| 인증 | 불필요 |
| 접근 권한 | 비로그인 사용자 |

#### 요청 필드

| 필드 | 타입 | 필수 | 검증 규칙 |
|------|------|:----:|-----------|
| email | string | O | 공백 불가 |
| password | string | O | 공백 불가 |

#### 응답

```typescript
// 성공 (200 OK)
{
  status: 200,
  message: "로그인 성공",
  data: {
    accessToken: "eyJhbGciOiJIUzI1NiJ9..."  // JWT 토큰
  }
}
```

#### JWT 토큰 payload 구조

토큰에는 연구자 ID, email, name, permission이 포함된다. 디코딩하여 클라이언트 상태로 활용 가능.

#### 인증 흐름

```
1. 사용자가 이메일/비밀번호 입력
2. POST /api/auth/login 요청
3. 성공(200) → accessToken 저장 → 메인 페이지 이동
4. 실패(401) → "이메일 또는 비밀번호가 올바르지 않습니다" 표시
```

#### 비즈니스 규칙

- 이메일 미존재와 비밀번호 불일치는 동일한 에러 메시지(`INVALID_CREDENTIALS`)로 응답한다 (보안상 구분하지 않음)
- 토큰에 만료 시간이 설정되며, 만료 시 `INVALID_TOKEN(401)` 반환

---

### 5.4 연구자 검색 — `GET /api/researchers`

| 항목 | 내용 |
|------|------|
| 인증 | 필요 (Bearer Token) |
| 접근 권한 | ADMIN, DM, CRA |

#### 요청 파라미터

없음. JWT 토큰에서 요청자 정보를 추출하여 서버가 권한별 필터링을 수행한다.

#### 응답 데이터 구조

```typescript
interface ResearcherSummaryResponse {
  id: number;
  name: string;
  permission: "ADMIN" | "DM" | "CRA" | "CRC" | "NOT_APPROVAL";
}

// 성공 (200 OK)
{
  status: 200,
  message: "조회 성공",
  data: ResearcherSummaryResponse[]
}
```

> 목록 조회는 요약 정보(id, name, permission)만 반환한다. 상세 정보는 5.4-2 참조.

#### 권한별 서버 응답 차이

| 요청자 권한 | 반환 대상 | 제외 대상 |
|------------|-----------|-----------|
| ADMIN | 모든 연구자 | 없음 |
| DM | ADMIN을 제외한 연구자 | ADMIN |
| CRA | ADMIN, DM을 제외한 연구자 | ADMIN, DM |
| CRC | 403 Forbidden | - |
| NOT_APPROVAL | 403 Forbidden | - |

#### 비즈니스 규칙

- 요청자 본인도 조회 결과에 포함될 수 있다
- 응답에 비밀번호(password)는 포함되지 않는다
- 서버가 필터링을 수행하므로 프론트엔드에서 추가 필터링 불필요

---

### 5.4-2 연구자 상세 조회 — `GET /api/researchers/{id}`

| 항목 | 내용 |
|------|------|
| 인증 | 필요 (Bearer Token) |
| 접근 권한 | 인증된 모든 사용자 |

#### 요청 파라미터

| 필드 | 위치 | 타입 | 설명 |
|------|------|------|------|
| id | Path Variable | number | 조회할 연구자의 ID |

#### 응답 데이터 구조

```typescript
interface ResearcherResponse {
  id: number;
  email: string;
  name: string;
  permission: "ADMIN" | "DM" | "CRA" | "CRC" | "NOT_APPROVAL";
  createdAt: string;
  updatedAt: string;
}

// 성공 (200 OK)
{
  status: 200,
  message: "조회 성공",
  data: ResearcherResponse
}
```

#### 비즈니스 규칙

- 인증된 사용자라면 권한에 관계없이 상세 조회 가능
- 응답에 비밀번호(password)는 포함되지 않는다
- 존재하지 않는 ID 조회 시 `RESEARCHER_NOT_FOUND(404)` 반환

---

### 5.5 타 사용자 삭제 — `DELETE /api/researchers/{id}`

| 항목 | 내용 |
|------|------|
| 인증 | 필요 (Bearer Token) |
| 접근 권한 | ADMIN 전용 |

#### 요청 파라미터

| 필드 | 위치 | 타입 | 설명 |
|------|------|------|------|
| id | Path Variable | number | 삭제할 연구자의 ID |

#### 처리 흐름

```
1. ADMIN이 연구자 목록에서 삭제 대상 선택
2. 확인 다이얼로그 표시 ("정말 삭제하시겠습니까?")
3. DELETE /api/researchers/{id} 요청
4. 성공(200) → "연구자가 삭제되었습니다" → 목록 새로고침
5. 실패(400) → "본인 삭제는 /me 사용" (ADMIN이 자기 ID를 대상으로 지정한 경우)
6. 실패(403) → ADMIN이 아닌 사용자의 시도
7. 실패(404) → 대상 연구자 미존재
```

#### 비즈니스 규칙

- ADMIN만 타 사용자를 삭제할 수 있다
- ADMIN이 자기 자신의 ID로 이 API를 호출하면 `400 BAD_REQUEST` 반환
- 물리 삭제(Hard Delete) — DB에서 레코드가 완전히 제거된다

---

### 5.6 본인 계정 삭제 — `DELETE /api/researchers/me`

| 항목 | 내용 |
|------|------|
| 인증 | 필요 (Bearer Token) |
| 접근 권한 | DM, CRA, CRC, NOT_APPROVAL |

#### 요청 파라미터

없음. JWT 토큰에서 사용자 ID를 추출한다.

#### 처리 흐름

```
1. 사용자가 계정 삭제 요청
2. 확인 다이얼로그 표시 ("계정을 삭제하면 복구할 수 없습니다")
3. DELETE /api/researchers/me 요청
4. 성공(200) → "계정이 삭제되었습니다" → 토큰 제거 → 로그인 페이지로 이동
5. 실패(403) → ADMIN은 본인 삭제 불가 안내
6. 실패(404) → 연구자 레코드 미존재
```

#### 비즈니스 규칙

- ADMIN은 본인 삭제 불가 (시스템 관리자 보호) → `403 ACCESS_DENIED`
- 삭제 후 기존 JWT 토큰은 더 이상 유효한 사용자를 참조하지 않게 됨 → 클라이언트에서 토큰 제거 필요

---

### 5.7 권한 변경 — `PATCH /api/researchers/{id}/permission`

| 항목 | 내용 |
|------|------|
| 인증 | 필요 (Bearer Token) |
| 접근 권한 | ADMIN 전용 |

#### 요청 파라미터

| 필드 | 위치 | 타입 | 필수 | 검증 규칙 |
|------|------|------|:----:|-----------|
| id | Path Variable | number | O | 대상 연구자 ID |
| permission | Request Body | string | O | `ADMIN`, `DM`, `CRA`, `CRC`, `NOT_APPROVAL` 중 하나 |

#### 처리 흐름

```
1. ADMIN이 연구자 목록에서 대상 선택
2. 권한 선택 드롭다운에서 새 권한 선택
3. PATCH /api/researchers/{id}/permission 요청 (body: { permission: "DM" })
4. 성공(200) → "권한이 변경되었습니다" → 목록 새로고침 (변경된 권한 반영)
5. 실패(400) → 유효하지 않은 권한 값
6. 실패(403) → ADMIN이 아닌 사용자의 시도
7. 실패(404) → 대상 연구자 미존재
```

#### 비즈니스 규칙

- ADMIN만 다른 연구자의 권한을 변경할 수 있다
- permission 값은 정의된 5개 Enum 값만 허용한다
- 주요 사용 시나리오: `NOT_APPROVAL` → `DM`/`CRA`/`CRC`로 승인

---

## 6. 데이터 모델

### researcher 테이블 (서버 측)

| 컬럼 | 타입 | 제약 조건 | 설명 |
|------|------|-----------|------|
| id | BIGINT | PK, AUTO_INCREMENT | 고유 식별자 |
| email | VARCHAR(255) | UNIQUE, NOT NULL | 로그인 이메일 |
| password | VARCHAR(255) | NOT NULL | BCrypt 해싱된 비밀번호 (API 응답에 미포함) |
| name | VARCHAR(100) | NOT NULL | 연구자 이름 |
| permission | VARCHAR(20) | NOT NULL, DEFAULT 'NOT_APPROVAL' | 권한 |
| created_at | DATETIME | NOT NULL | 생성 일시 |
| updated_at | DATETIME | NOT NULL | 수정 일시 |

---

## 7. 백엔드 API 구현 현황

백엔드 API 서버는 구현 완료 및 테스트 통과 상태이다. 프론트엔드 개발 시 실제 API 서버와 연동 가능하다.

| 항목 | 내용 |
|------|------|
| Base URL | `http://localhost:8080` |
| 테스트 총 건수 | 42건 (단위 14 + 통합 6 + API 21 + 기본 1) |
| 테스트 결과 | **42/42 전체 통과** |
| 패키지 구조 | `com.dhsoft.test.testapp` |

### API별 검증 현황

| API | 테스트 ID | 검증 내용 |
|-----|-----------|-----------|
| POST /api/auth/signup | T-01~T-03 | 정상 가입, 중복 이메일(409), 필드 누락(400) |
| POST /api/auth/login | T-04~T-06 | 정상 로그인, 잘못된 비밀번호(401), 미존재 이메일(401) |
| GET /api/researchers | T-07~T-11 | ADMIN/DM/CRA 권한별 필터링, CRC/NOT_APPROVAL 거부(403) |
| DELETE /api/researchers/{id} | T-12~T-14 | ADMIN 삭제, 자기삭제 거부(400), 비ADMIN 거부(403) |
| DELETE /api/researchers/me | T-15~T-16 | DM 본인삭제, ADMIN 거부(403) |
| PATCH /api/researchers/{id}/permission | T-17~T-19 | ADMIN 변경, 비ADMIN 거부(403), 잘못된 값(400) |
| 토큰 검증 | T-20~T-21 | 토큰 없이 접근(401), 위조 토큰(401) |

> 상세 테스트 설계: `documents-api/MockTest.md`, 실행 결과: `documents-api/MockTest_Result.md`

---

### 프론트엔드 타입 정의 참고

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
```