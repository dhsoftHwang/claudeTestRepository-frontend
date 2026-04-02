# 소프트웨어 요구사항 정의서 (SRS)

## Researcher Module Frontend

| 항목 | 내용 |
|------|------|
| 문서 버전 | 1.0 |
| 작성일 | 2026-03-31 |
| 프로젝트명 | Researcher Module Frontend |
| 기술 스택 | Next.js 16.2.1 / React 19.2.4 / TypeScript / Tailwind CSS 4.x |

---

## 1. 소개

### 1.1 목적

본 문서는 Researcher Module Frontend의 소프트웨어 요구사항을 정의한다. 프론트엔드 개발자가 시스템을 구현하고 검증하기 위한 기준 문서로 사용된다.

### 1.2 시스템 개요

임상시험 연구 환경에서 연구자(Researcher)의 가입, 인증, 권한 관리, 조회, 삭제를 수행하는 웹 클라이언트이다. 별도의 백엔드 API 서버(Spring Boot 3.5 / Java 17 / PostgreSQL)와 REST 통신하며, 역할 기반 접근 제어(RBAC)를 클라이언트 레벨에서도 구현하여 권한에 따라 페이지 접근과 UI 요소 노출을 제어한다.

### 1.3 용어 정의

| 용어 | 설명 |
|------|------|
| Researcher | 시스템에 등록된 연구자 사용자 |
| Permission | 연구자에게 부여된 역할/권한 (ADMIN, DM, CRA, CRC, NOT_APPROVAL) |
| JWT | JSON Web Token — 서버에서 발급하는 인증 토큰 |
| RBAC | Role-Based Access Control — 역할 기반 접근 제어 |
| 라우트 가드 | 인증/권한 상태에 따라 페이지 접근을 제어하는 클라이언트 메커니즘 |
| 글로벌 에러 처리 | 모든 API 호출에서 공통으로 적용되는 에러 핸들링 (401 등) |
| 디자인 토큰 | CSS 변수로 관리되는 컬러, 간격 등의 디자인 시스템 값 |

### 1.4 참조 문서

| 문서 | 설명 | 위치 |
|------|------|------|
| Frontend_INFO.md | 프론트엔드 프로젝트 기본 정보 | 프로젝트 루트 |
| CLAUDE.md | 기술 스택 및 개발 가이드 | 프로젝트 루트 |
| Proposal.md | 프론트엔드 프로젝트 기획서 | documents-frontend/ |
| FS.md | 프론트엔드 기능명세서 | documents-frontend/ |
| plan.md | 프론트엔드 구현 계획서 | documents-frontend/ |
| (백엔드) SRS.md | 백엔드 API 요구사항 정의서 | documents-api/ |
| (백엔드) FS.md | 백엔드 기능명세서 | documents-api/ |

---

## 2. 전체 시스템 설명

### 2.1 시스템 컨텍스트

```
┌──────────────────────────────────┐       HTTPS / JSON       ┌──────────────────────────┐
│  Frontend (이 프로젝트)            │ ───────────────────────▶ │  Backend API Server      │
│                                  │ ◀─────────────────────── │  Spring Boot 3.5         │
│  페이지 렌더링                     │    ApiResponse<T> JSON    │  Java 17 / PostgreSQL         │
│  폼 유효성 검증                    │                           │                          │
│  JWT 토큰 관리                    │                           │  인증, 권한 검증           │
│  권한 기반 UI 분기                 │                           │  데이터 영속화            │
│  라우트 가드                      │                           │                          │
└──────────────────────────────────┘                           └──────────────────────────┘
```

**역할 분담**:
- 프론트엔드: 화면 렌더링, 폼 입력 유효성 검증, JWT 토큰 저장/관리, 권한 기반 UI 분기, 라우트 가드
- 백엔드: 비즈니스 로직, 데이터 영속화, BCrypt 비밀번호 해싱, JWT 발급/검증, 권한별 데이터 필터링

### 2.2 사용자 분류

| ID | 사용자 유형 | 설명 | 접근 가능 페이지 |
|----|------------|------|-----------------|
| U-01 | 비로그인 사용자 | 인증되지 않은 사용자 | `/signup`, `/login` |
| U-02 | ADMIN | 시스템 관리자 | `/researchers`, `/mypage` |
| U-03 | DM | Data Manager | `/researchers`, `/mypage` |
| U-04 | CRA | Clinical Research Associate | `/researchers`, `/mypage` |
| U-05 | CRC | Clinical Research Coordinator | `/mypage` |
| U-06 | NOT_APPROVAL | 승인 대기 사용자 | `/mypage` |

### 2.3 시스템 제약 조건

| ID | 제약 조건 |
|----|-----------|
| C-01 | Next.js 16.2.1 App Router 기반 |
| C-02 | React 19.2.4 사용 |
| C-03 | TypeScript strict 모드 |
| C-04 | Tailwind CSS 4.x로 스타일링 |
| C-05 | 백엔드 API와 REST JSON 통신 |
| C-06 | 인증은 JWT Bearer Token 방식 (세션 미사용) |
| C-07 | 다크 모드 미지원 — 라이트 모드 전용 |
| C-08 | 그라데이션 사용 금지 — 단색 배경만 허용 |
| C-09 | 한국어 전용 (국제화 미지원) |

---

## 3. 기능 요구사항

### FR-FE-01: 회원가입 페이지

| 항목 | 내용 |
|------|------|
| ID | FR-FE-01 |
| 이름 | 회원가입 페이지 |
| 우선순위 | 필수 |
| 접근 권한 | 비로그인 사용자 (U-01) |
| 페이지 경로 | `/signup` |
| 연동 API | `POST /api/auth/signup` |

**설명**: 비로그인 사용자가 이메일, 비밀번호, 이름을 입력하여 연구자로 가입한다.

**입력 필드**:

| 필드 | 타입 | 필수 | 프론트 검증 | 서버 검증 |
|------|------|:----:|------------|-----------|
| email | `<input type="email">` | O | 이메일 형식 확인 | `@Email`, UNIQUE |
| password | `<input type="password">` | O | 빈 값 확인 | `@NotBlank` |
| name | `<input type="text">` | O | 빈 값 확인 | `@NotBlank` |

**화면 요소**:

| 요소 | 설명 |
|------|------|
| 페이지 제목 | "회원가입" |
| 이메일 입력 | placeholder: "이메일을 입력하세요" |
| 비밀번호 입력 | placeholder: "비밀번호를 입력하세요" |
| 이름 입력 | placeholder: "이름을 입력하세요" |
| 가입 버튼 | "회원가입" — 제출 중 비활성화 |
| 로그인 링크 | "이미 계정이 있으신가요? 로그인" → `/login` |
| 에러 메시지 | 필드별 인라인 표시 |

**처리 규칙**:

1. 프론트엔드 유효성 검증 → 실패 시 필드별 인라인 에러 표시, 제출 차단
2. `POST /api/auth/signup` 요청
3. 성공(201) → "회원가입이 완료되었습니다" 안내 → `/login` 이동
4. 실패(409 DUPLICATE_EMAIL) → 이메일 필드에 "이미 사용 중인 이메일입니다" 표시
5. 실패(400 VALIDATION_FAILED) → 서버 검증 실패 메시지 표시

**출력**:
- 성공: `/login` 페이지로 이동 + 성공 메시지
- 실패: 해당 필드에 에러 메시지 인라인 표시

**부가 규칙**:
- 이미 로그인 상태(토큰 존재)면 메인 페이지로 리다이렉트
- 가입 버튼 클릭 후 API 응답 대기 중 버튼 비활성화 (중복 요청 방지)
- 가입 시 permission은 서버에서 `NOT_APPROVAL`로 설정. 프론트 처리 불필요

---

### FR-FE-02: 로그인 페이지

| 항목 | 내용 |
|------|------|
| ID | FR-FE-02 |
| 이름 | 로그인 페이지 |
| 우선순위 | 필수 |
| 접근 권한 | 비로그인 사용자 (U-01) |
| 페이지 경로 | `/login` |
| 연동 API | `POST /api/auth/login` |

**설명**: 이메일과 비밀번호로 인증 후 JWT 토큰을 수신하여 저장한다.

**입력 필드**:

| 필드 | 타입 | 필수 | 프론트 검증 | 서버 검증 |
|------|------|:----:|------------|-----------|
| email | `<input type="email">` | O | 빈 값 확인 | `@NotBlank` |
| password | `<input type="password">` | O | 빈 값 확인 | `@NotBlank` |

**화면 요소**:

| 요소 | 설명 |
|------|------|
| 페이지 제목 | "로그인" |
| 이메일 입력 | placeholder: "이메일을 입력하세요" |
| 비밀번호 입력 | placeholder: "비밀번호를 입력하세요" |
| 로그인 버튼 | "로그인" — 제출 중 비활성화 |
| 회원가입 링크 | "계정이 없으신가요? 회원가입" → `/signup` |
| 에러 메시지 | 폼 상단 공통 영역 |

**처리 규칙**:

1. 프론트엔드 유효성 검증 → 실패 시 인라인 에러 표시
2. `POST /api/auth/login` 요청
3. 성공(200) → `accessToken` 저장 → JWT payload 디코딩(id, email, name, permission) → 권한별 이동
   - ADMIN, DM, CRA → `/researchers`
   - CRC, NOT_APPROVAL → `/mypage`
4. 실패(401 INVALID_CREDENTIALS) → "이메일 또는 비밀번호가 올바르지 않습니다" 표시

**출력**:
- 성공: 토큰 저장 + 권한별 메인 페이지 이동
- 실패: 에러 메시지 표시

**부가 규칙**:
- 이메일 미존재와 비밀번호 불일치는 서버에서 동일 에러(`INVALID_CREDENTIALS`)로 응답 (보안). 프론트도 동일 메시지 표시
- JWT payload에 연구자 ID, email, name, permission 포함. 디코딩하여 클라이언트 상태 관리
- 이미 로그인 상태면 메인 페이지로 리다이렉트
- 로그인 버튼 중복 요청 방지

---

### FR-FE-03: 연구자 목록 조회

| 항목 | 내용 |
|------|------|
| ID | FR-FE-03 |
| 이름 | 연구자 목록 조회 |
| 우선순위 | 필수 |
| 접근 권한 | ADMIN (U-02), DM (U-03), CRA (U-04) |
| 페이지 경로 | `/researchers` |
| 연동 API | `GET /api/researchers` |

**설명**: 인증된 사용자가 자신의 권한에 따라 필터링된 연구자 목록을 테이블로 조회한다.

**화면 요소**:

| 요소 | 설명 |
|------|------|
| 페이지 제목 | "연구자 관리" |
| 테이블 | ID, 이름, 권한, [관리] 컬럼 |
| 이름 클릭 | 연구자 상세 페이지(`/researchers/{id}`)로 이동 (FR-FE-03-2) |
| 권한 뱃지 | 각 연구자의 권한을 뱃지 형태로 표시 |
| 관리 컬럼 | 권한 변경 드롭다운 + 삭제 버튼 (ADMIN에게만) |
| 로딩 상태 | 스피너 또는 스켈레톤 |
| 빈 상태 | "연구자가 없습니다" |

**서버 응답 데이터**:

```typescript
interface ResearcherSummaryResponse {
  id: number;
  name: string;
  permission: "ADMIN" | "DM" | "CRA" | "CRC" | "NOT_APPROVAL";
}
```

> 목록 조회는 요약 정보(id, name, permission)만 반환한다. 상세 정보는 FR-FE-03-2 참조.

**권한별 서버 필터링 (프론트 추가 필터링 불필요)**:

| 요청자 권한 | 반환 대상 | 제외 대상 |
|------------|-----------|-----------|
| ADMIN | 모든 연구자 | 없음 |
| DM | ADMIN을 제외한 연구자 | ADMIN |
| CRA | ADMIN, DM을 제외한 연구자 | ADMIN, DM |

**권한별 UI 차이**:

| UI 요소 | ADMIN | DM | CRA |
|---------|:-----:|:--:|:---:|
| 테이블 (ID, 이름, 권한) | O | O | O |
| 이름 클릭 → 상세 페이지 이동 | O | O | O |
| 관리 컬럼 | O | X | X |
| 권한 변경 드롭다운 | O | X | X |
| 삭제 버튼 | O | X | X |

**처리 규칙**:

1. 페이지 진입 → 인증 확인 (미인증 → `/login` 리다이렉트)
2. 권한 확인 → CRC, NOT_APPROVAL → 접근 불가 안내 (서버 요청 전 클라이언트에서 차단)
3. `GET /api/researchers` 요청 (Bearer Token)
4. 성공(200) → 테이블 렌더링, ADMIN이면 관리 컬럼 표시
5. 실패(403) → 접근 권한 없음 안내
6. 실패(401) → 토큰 제거 → `/login` 리다이렉트

**부가 규칙**:
- 요청자 본인도 조회 결과에 포함될 수 있음
- 응답에 비밀번호(password) 미포함
- 타 사용자 삭제(FR-FE-04) 또는 권한 변경(FR-FE-06) 완료 후 목록 자동 새로고침

---

### FR-FE-03-2: 연구자 상세 조회

| 항목 | 내용 |
|------|------|
| ID | FR-FE-03-2 |
| 이름 | 연구자 상세 조회 |
| 우선순위 | 필수 |
| 접근 권한 | ADMIN (U-02), DM (U-03), CRA (U-04) — 연구자 목록에서 진입 |
| 페이지 경로 | `/researchers/{id}` |
| 연동 API | `GET /api/researchers/{id}` |

**설명**: 연구자 목록에서 선택한 연구자의 상세 정보를 조회한다.

**화면 요소**:

| 요소 | 설명 |
|------|------|
| 상세 정보 카드 | 이메일, 이름, 권한 뱃지, 가입일(createdAt), 수정일(updatedAt) |
| 목록 돌아가기 | `/researchers`로 이동하는 링크 |

**서버 응답 데이터**:

```typescript
interface ResearcherResponse {
  id: number;
  email: string;
  name: string;
  permission: "ADMIN" | "DM" | "CRA" | "CRC" | "NOT_APPROVAL";
  createdAt: string;
  updatedAt: string;
}
```

**처리 규칙**:

1. 페이지 진입 → 인증 확인 (미인증 → `/login` 리다이렉트)
2. `GET /api/researchers/{id}` 요청 (Bearer Token)
3. 성공(200) → 상세 정보 렌더링
4. 실패(404 RESEARCHER_NOT_FOUND) → "연구자를 찾을 수 없습니다" → `/researchers` 이동
5. 실패(401) → 토큰 제거 → `/login` 리다이렉트

**부가 규칙**:
- 인증된 사용자라면 권한에 관계없이 상세 조회 가능 (서버에서 권한 검증 없음)
- 응답에 비밀번호(password) 미포함
- 상세 조회는 email, createdAt, updatedAt을 포함한다

---

### FR-FE-04: 타 사용자 삭제

| 항목 | 내용 |
|------|------|
| ID | FR-FE-04 |
| 이름 | 타 사용자 삭제 |
| 우선순위 | 필수 |
| 접근 권한 | ADMIN (U-02) |
| 위치 | `/researchers` 페이지 내 인라인 |
| 연동 API | `DELETE /api/researchers/{id}` |

**설명**: ADMIN이 연구자 목록에서 다른 연구자를 삭제한다.

**화면 요소**:

| 요소 | 설명 |
|------|------|
| 삭제 버튼 | 테이블 각 행의 관리 컬럼 (ADMIN에게만 렌더링) |
| 확인 다이얼로그 | "정말 삭제하시겠습니까?" + 대상 이름/이메일 + "복구할 수 없습니다" 안내 |
| 확인 버튼 | "삭제" — 요청 중 비활성화 |
| 취소 버튼 | "취소" → 다이얼로그 닫기 |

**처리 규칙**:

1. ADMIN이 삭제 버튼 클릭 → 확인 다이얼로그 표시
2. "취소" → 다이얼로그 닫기
3. "삭제" → `DELETE /api/researchers/{id}` 요청
4. 성공(200) → "연구자가 삭제되었습니다" → 다이얼로그 닫기 → 목록 새로고침
5. 실패(400 BAD_REQUEST) → "본인 계정은 이 기능으로 삭제할 수 없습니다" 표시
6. 실패(404 RESEARCHER_NOT_FOUND) → "연구자를 찾을 수 없습니다" → 목록 새로고침

**부가 규칙**:
- ADMIN만 삭제 버튼을 볼 수 있음. DM, CRA에게는 렌더링하지 않음
- ADMIN 자기 자신의 행에는 삭제 버튼 숨김 처리 (서버도 400 반환)
- 물리 삭제(Hard Delete) — 복구 불가능함을 다이얼로그에서 안내
- 삭제 요청 중 확인 버튼 비활성화 (중복 요청 방지)

---

### FR-FE-05: 본인 계정 삭제

| 항목 | 내용 |
|------|------|
| ID | FR-FE-05 |
| 이름 | 본인 계정 삭제 |
| 우선순위 | 필수 |
| 접근 권한 | DM (U-03), CRA (U-04), CRC (U-05), NOT_APPROVAL (U-06) |
| 위치 | `/mypage` |
| 연동 API | `DELETE /api/researchers/me` |

**설명**: 로그인한 사용자가 자신의 계정을 삭제한다.

**화면 요소**:

| 요소 | 설명 |
|------|------|
| 계정 삭제 버튼 | "계정 삭제" (ADMIN에게는 숨김) |
| 확인 다이얼로그 | "계정을 삭제하면 복구할 수 없습니다. 정말 삭제하시겠습니까?" |
| 확인 버튼 | "삭제" — 요청 중 비활성화 |
| 취소 버튼 | "취소" → 다이얼로그 닫기 |

**처리 규칙**:

1. 사용자가 계정 삭제 버튼 클릭 → 확인 다이얼로그 표시
2. "취소" → 다이얼로그 닫기
3. "삭제" → `DELETE /api/researchers/me` 요청
4. 성공(200) → 토큰 제거 → 사용자 상태 초기화 → `/login` 이동 → "계정이 삭제되었습니다" 안내
5. 실패(403 ACCESS_DENIED) → "관리자 계정은 삭제할 수 없습니다" (정상 시 도달 안 함)

**부가 규칙**:
- ADMIN에게는 삭제 버튼을 렌더링하지 않음 (서버도 403 반환)
- DM, CRA, CRC, NOT_APPROVAL만 본인 삭제 가능
- 삭제 후 반드시 토큰 제거 + 상태 초기화 (삭제된 사용자의 토큰이 남아 있으면 안 됨)
- 물리 삭제(Hard Delete) — 복구 불가능함을 다이얼로그에서 안내

---

### FR-FE-06: 권한 변경

| 항목 | 내용 |
|------|------|
| ID | FR-FE-06 |
| 이름 | 권한 변경 |
| 우선순위 | 필수 |
| 접근 권한 | ADMIN (U-02) |
| 위치 | `/researchers` 페이지 내 인라인 |
| 연동 API | `PATCH /api/researchers/{id}/permission` |

**설명**: ADMIN이 연구자 목록에서 다른 연구자의 권한을 변경한다.

**화면 요소**:

| 요소 | 설명 |
|------|------|
| 권한 변경 드롭다운 | 테이블 각 행의 관리 컬럼 (ADMIN에게만 렌더링) |
| 드롭다운 옵션 | ADMIN, DM, CRA, CRC, NOT_APPROVAL |

**처리 규칙**:

1. 드롭다운 기본값 = 대상 연구자의 현재 권한
2. 값 변경 시 현재 값과 동일하면 무시
3. 변경되면 `PATCH /api/researchers/{id}/permission` 요청 (body: `{ permission: "DM" }`)
4. 성공(200) → "권한이 변경되었습니다" → 목록 새로고침
5. 실패(400 INVALID_PERMISSION) → "유효하지 않은 권한입니다" → 드롭다운 이전 값 복원
6. 실패(404 RESEARCHER_NOT_FOUND) → "연구자를 찾을 수 없습니다" → 목록 새로고침

**부가 규칙**:
- ADMIN만 드롭다운을 볼 수 있음. DM, CRA에게는 권한을 텍스트/뱃지로만 표시
- permission은 5개 Enum 값만 허용: `ADMIN`, `DM`, `CRA`, `CRC`, `NOT_APPROVAL`
- 요청 중 드롭다운 비활성화 (중복 요청 방지)
- 실패 시 드롭다운을 변경 이전 값으로 되돌림 (낙관적 업데이트 미사용)
- 주요 사용 시나리오: `NOT_APPROVAL` → `DM`/`CRA`/`CRC` 신규 가입자 승인

---

### FR-FE-07: 인증 상태 관리

| 항목 | 내용 |
|------|------|
| ID | FR-FE-07 |
| 이름 | 인증 상태 관리 |
| 우선순위 | 필수 |
| 위치 | 전역 (모든 페이지) |

**설명**: JWT 토큰의 저장, 제거, 디코딩을 관리하고, 인증 상태를 전역으로 제공한다.

**상태 구조**:

```typescript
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

**처리 규칙**:

| 동작 | 시점 | 처리 |
|------|------|------|
| 토큰 저장 | 로그인 성공 (FR-FE-02) | accessToken 저장 + payload 디코딩 → user 상태 설정 |
| 토큰 제거 | 로그아웃, 본인 삭제 (FR-FE-05), 401 수신 | accessToken 제거 + user 상태 초기화 |
| 토큰 복원 | 페이지 새로고침 | 저장소에서 토큰 로드 → user 상태 복원 |
| 401 처리 | 모든 API 호출에서 401 INVALID_TOKEN 수신 | 토큰 제거 → 상태 초기화 → `/login` 리다이렉트 |

**부가 규칙**:
- 페이지 새로고침 시에도 인증 상태 유지 (저장소에서 토큰 복원)
- 401 응답은 글로벌하게 처리 (개별 컴포넌트에서 중복 처리하지 않음)
- 토큰 만료 여부는 서버가 판단. 클라이언트는 토큰 존재 여부만 확인

---

### FR-FE-08: 권한 기반 라우팅

| 항목 | 내용 |
|------|------|
| ID | FR-FE-08 |
| 이름 | 권한 기반 라우팅 |
| 우선순위 | 필수 |
| 위치 | 전역 (라우트 가드) |

**설명**: 인증 상태와 사용자 권한에 따라 페이지 접근을 제어한다.

**접근 제어 매트릭스**:

| 페이지 | 미인증 | ADMIN | DM | CRA | CRC | NOT_APPROVAL |
|--------|:------:|:-----:|:--:|:---:|:---:|:------------:|
| `/signup` | O | → 메인 | → 메인 | → 메인 | → 메인 | → 메인 |
| `/login` | O | → 메인 | → 메인 | → 메인 | → 메인 | → 메인 |
| `/researchers` | → /login | O | O | O | X (403) | X (403) |
| `/mypage` | → /login | O | O | O | O | O |

**리다이렉트 규칙**:

| 상황 | 동작 |
|------|------|
| 미인증 + 보호 페이지 접근 | `/login` 리다이렉트 |
| 인증됨 + `/signup` 또는 `/login` 접근 | 메인 페이지 리다이렉트 |
| CRC/NOT_APPROVAL + `/researchers` 접근 | 접근 불가 안내 (서버 요청 전 클라이언트에서 차단) |
| 401 INVALID_TOKEN 수신 | 토큰 제거 → `/login` 리다이렉트 |

---

### FR-FE-09: 마이페이지

| 항목 | 내용 |
|------|------|
| ID | FR-FE-09 |
| 이름 | 마이페이지 |
| 우선순위 | 필수 |
| 접근 권한 | 모든 로그인 사용자 (U-02 ~ U-06) |
| 페이지 경로 | `/mypage` |

**설명**: 로그인한 사용자가 자신의 정보를 확인하고, 본인 삭제 및 로그아웃을 수행한다.

**화면 요소**:

| 요소 | 설명 |
|------|------|
| 사용자 정보 카드 | 이메일, 이름, 권한 뱃지 |
| 계정 삭제 버튼 | ADMIN에게는 숨김 (FR-FE-05) |
| 로그아웃 버튼 | 토큰 제거 → `/login` 이동 |

**처리 규칙**:
- 사용자 정보는 JWT payload에서 디코딩한 데이터 사용 (별도 API 호출 불필요)
- 계정 삭제: FR-FE-05 참조
- 로그아웃: 토큰 제거 → 사용자 상태 초기화 → `/login` 이동

---

### FR-FE-10: 공통 네비게이션

| 항목 | 내용 |
|------|------|
| ID | FR-FE-10 |
| 이름 | 공통 네비게이션 |
| 우선순위 | 필수 |
| 위치 | 전역 레이아웃 |

**설명**: 인증 상태와 권한에 따라 네비게이션 메뉴를 동적으로 구성한다.

**미인증 상태 메뉴**:

| 메뉴 | 경로 |
|------|------|
| 로그인 | `/login` |
| 회원가입 | `/signup` |

**인증됨 상태 메뉴**:

| 메뉴 | 경로 | 표시 대상 |
|------|------|-----------|
| 연구자 관리 | `/researchers` | ADMIN, DM, CRA |
| 마이페이지 | `/mypage` | 모든 로그인 사용자 |
| 로그아웃 | (동작) | 모든 로그인 사용자 |

**부가 요소**:
- 현재 사용자 이름 및 권한 뱃지 표시
- 로그아웃 클릭 → 토큰 제거 → `/login` 이동

---

## 4. 비기능 요구사항

### NFR-FE-01: 디자인 일관성

| ID | 요구사항 |
|----|----------|
| NFR-FE-01-1 | 모든 페이지에 지정된 컬러 팔레트만 사용한다 (10색) |
| NFR-FE-01-2 | 그라데이션(gradient) 사용을 금지한다. 모든 배경은 단색(solid color) |
| NFR-FE-01-3 | 다크 모드를 지원하지 않는다. 라이트 모드 전용 |
| NFR-FE-01-4 | Tailwind CSS 유틸리티 클래스를 우선 사용하고, 인라인 스타일을 지양한다 |
| NFR-FE-01-5 | 디자인 토큰은 CSS 변수로 관리하며, `globals.css`에 정의한다 |

**컬러 팔레트**:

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

**UI 요소별 스타일 규격**:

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
| 모달 본체 | 배경 `#FFFFFF`, 보더 `#EAEAE4` |

### NFR-FE-02: 보안

| ID | 요구사항 |
|----|----------|
| NFR-FE-02-1 | JWT 토큰을 클라이언트에 안전하게 저장한다 |
| NFR-FE-02-2 | 인증이 필요한 API 요청 시 `Authorization: Bearer {token}` 헤더를 포함한다 |
| NFR-FE-02-3 | 401 INVALID_TOKEN 응답 수신 시 즉시 토큰 제거 후 로그인 페이지로 리다이렉트한다 |
| NFR-FE-02-4 | 로그인 실패 시 이메일 미존재/비밀번호 불일치를 구분하지 않는 동일 메시지를 표시한다 |
| NFR-FE-02-5 | 비밀번호를 클라이언트에 저장하거나 로그에 노출하지 않는다 |
| NFR-FE-02-6 | API 응답의 password 필드가 포함되지 않음을 전제한다 (서버 보장) |

### NFR-FE-03: 접근 제어

| ID | 요구사항 |
|----|----------|
| NFR-FE-03-1 | 미인증 사용자가 보호 페이지에 접근하면 `/login`으로 리다이렉트한다 |
| NFR-FE-03-2 | 인증된 사용자가 `/signup`, `/login`에 접근하면 메인 페이지로 리다이렉트한다 |
| NFR-FE-03-3 | CRC, NOT_APPROVAL이 `/researchers`에 접근하면 서버 요청 전 클라이언트에서 차단한다 |
| NFR-FE-03-4 | ADMIN 전용 UI(삭제 버튼, 권한 드롭다운)는 ADMIN 외 사용자에게 렌더링하지 않는다 |
| NFR-FE-03-5 | ADMIN에게 본인 삭제 버튼을 렌더링하지 않는다 |

### NFR-FE-04: 사용성

| ID | 요구사항 |
|----|----------|
| NFR-FE-04-1 | 모든 폼 제출 시 API 응답 대기 중 버튼을 비활성화하여 중복 요청을 방지한다 |
| NFR-FE-04-2 | 삭제 동작 전 반드시 확인 다이얼로그를 표시한다 |
| NFR-FE-04-3 | 삭제 확인 다이얼로그에 "복구할 수 없습니다" 안내를 포함한다 |
| NFR-FE-04-4 | API 호출 중 로딩 상태를 시각적으로 표시한다 (버튼 비활성, 스피너 등) |
| NFR-FE-04-5 | 에러 발생 시 사용자에게 이해 가능한 메시지를 표시한다 (서버 에러 코드를 그대로 노출하지 않음) |
| NFR-FE-04-6 | 폼 유효성 검증 실패 시 해당 필드에 인라인으로 에러를 표시한다 |
| NFR-FE-04-7 | 권한 변경 실패 시 드롭다운을 이전 값으로 복원한다 (낙관적 업데이트 미사용) |

### NFR-FE-05: 응답 일관성

| ID | 요구사항 |
|----|----------|
| NFR-FE-05-1 | 백엔드의 모든 API 응답은 `ApiResponse<T>` 형식(`{ status, message, data }`)을 따른다. 프론트엔드는 이 구조를 기준으로 파싱한다 |
| NFR-FE-05-2 | 에러 응답도 동일 구조(`data: null`)를 따르며, `message` 필드를 사용자에게 표시하거나 매핑한다 |

### NFR-FE-06: 유지보수성

| ID | 요구사항 |
|----|----------|
| NFR-FE-06-1 | API 호출 로직은 `lib/api.ts`에 집중하여 관리한다 |
| NFR-FE-06-2 | 인증 상태 관리는 `lib/auth.ts`에 집중하여 관리한다 |
| NFR-FE-06-3 | 공통 타입은 `types/index.ts`에 정의한다 |
| NFR-FE-06-4 | 재사용 가능한 UI 요소(버튼, 입력, 모달, 뱃지)는 `components/`에 공통 컴포넌트로 분리한다 |
| NFR-FE-06-5 | `tsconfig.json`의 `@/*` path alias를 사용하여 import 경로를 간결하게 유지한다 |

### NFR-FE-07: 테스트

| ID | 요구사항 |
|----|----------|
| NFR-FE-07-1 | 단위 테스트는 Jest + React Testing Library로 작성한다 |
| NFR-FE-07-2 | 통합 테스트(E2E)는 Playwright로 작성한다 |
| NFR-FE-07-3 | 단위 테스트는 API를 Mock 처리하여 컴포넌트를 격리 검증한다 |
| NFR-FE-07-4 | 통합 테스트는 실제 백엔드 API 서버(`http://localhost:8080`)와 연동하여 브라우저 기반으로 검증한다 |
| NFR-FE-07-5 | 단위 테스트 범위: 폼 유효성 검증, 권한별 UI 분기, API 클라이언트(401 글로벌 처리), JWT 디코딩, 라우트 가드, 네비게이션 |
| NFR-FE-07-6 | 통합 테스트 범위: 인증 흐름(가입→로그인→이동), 권한별 접근 제어, CRUD 전체 흐름, 에러 케이스 |
| NFR-FE-07-7 | 단위 테스트 실행 명령: `npm run test` |
| NFR-FE-07-8 | 통합 테스트 실행 명령: `npx playwright test` |

---

## 5. 데이터 요구사항

### 5.1 서버 측 researcher 테이블 (참조)

| 컬럼 | 타입 | 제약 조건 | 설명 |
|------|------|-----------|------|
| id | BIGINT | PK, AUTO_INCREMENT | 고유 식별자 |
| email | VARCHAR(255) | UNIQUE, NOT NULL | 로그인 이메일 |
| password | VARCHAR(255) | NOT NULL | BCrypt 해싱 비밀번호 (**API 응답에 미포함**) |
| name | VARCHAR(100) | NOT NULL | 연구자 이름 |
| permission | VARCHAR(20) | NOT NULL, DEFAULT 'NOT_APPROVAL' | 권한 |
| created_at | DATETIME | NOT NULL | 생성 일시 |
| updated_at | DATETIME | NOT NULL | 수정 일시 |

### 5.2 Permission Enum 값

| 값 | 설명 | UI 표시 |
|----|------|---------|
| `ADMIN` | 시스템 관리자 | 뱃지 "ADMIN" |
| `DM` | Data Manager | 뱃지 "DM" |
| `CRA` | Clinical Research Associate | 뱃지 "CRA" |
| `CRC` | Clinical Research Coordinator | 뱃지 "CRC" |
| `NOT_APPROVAL` | 승인 대기 (기본값) | 뱃지 "NOT_APPROVAL" |

### 5.3 프론트엔드 타입 정의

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

## 6. 인터페이스 요구사항

### 6.1 API 엔드포인트 목록

| ID | Method | Endpoint | 설명 | 인증 | 권한 |
|----|--------|----------|------|:----:|------|
| API-01 | POST | `/api/auth/signup` | 회원가입 | X | 없음 |
| API-02 | POST | `/api/auth/login` | 로그인 | X | 없음 |
| API-03 | GET | `/api/researchers` | 연구자 검색 (목록) | O | ADMIN, DM, CRA |
| API-03-2 | GET | `/api/researchers/{id}` | 연구자 상세 조회 | O | 인증된 모든 사용자 |
| API-04 | DELETE | `/api/researchers/{id}` | 타 사용자 삭제 | O | ADMIN |
| API-05 | DELETE | `/api/researchers/me` | 본인 삭제 | O | DM, CRA, CRC, NOT_APPROVAL |
| API-06 | PATCH | `/api/researchers/{id}/permission` | 권한 변경 | O | ADMIN |

### 6.2 공통 요청 헤더

| 헤더 | 값 | 적용 대상 |
|------|------|-----------|
| Content-Type | `application/json` | 모든 요청 |
| Authorization | `Bearer {JWT 토큰}` | 인증 필요 API (API-03 ~ API-06, API-03-2) |

### 6.3 공통 응답 형식

```json
{
  "status": 200,
  "message": "요청 성공",
  "data": {}
}
```

### 6.4 에러 코드 정의 및 프론트엔드 처리

| 에러 코드 | HTTP 상태 | 서버 메시지 | 프론트엔드 처리 |
|-----------|-----------|------------|----------------|
| VALIDATION_FAILED | 400 | 입력값이 올바르지 않습니다 | 폼 필드별 유효성 오류 표시 |
| BAD_REQUEST | 400 | 잘못된 요청입니다 | 토스트/인라인 오류 (예: ADMIN 자기 삭제) |
| INVALID_PERMISSION | 400 | 유효하지 않은 권한입니다 | 권한 변경 실패 안내 + 드롭다운 복원 |
| INVALID_CREDENTIALS | 401 | 이메일 또는 비밀번호가 올바르지 않습니다 | 로그인 폼에 실패 메시지 |
| INVALID_TOKEN | 401 | 유효하지 않은 토큰입니다 | 토큰 제거 → `/login` 리다이렉트 (글로벌) |
| ACCESS_DENIED | 403 | 접근 권한이 없습니다 | 접근 제한 안내 또는 리다이렉트 |
| RESEARCHER_NOT_FOUND | 404 | 연구자를 찾을 수 없습니다 | 오류 메시지 + 목록 새로고침 (FR-FE-03-2, FR-FE-04, FR-FE-05, FR-FE-06) |
| DUPLICATE_EMAIL | 409 | 이미 사용 중인 이메일입니다 | 이메일 필드에 중복 안내 |

---

## 7. 요구사항 추적 매트릭스

| 요구사항 ID | 구현 파일 | Plan Phase |
|------------|-----------|------------|
| FR-FE-01 (회원가입) | `app/signup/page.tsx`, `lib/api.ts` | Phase 2 |
| FR-FE-02 (로그인) | `app/login/page.tsx`, `lib/api.ts`, `lib/auth.ts` | Phase 2 |
| FR-FE-03 (연구자 조회) | `app/researchers/page.tsx`, `lib/api.ts` | Phase 4 |
| FR-FE-03-2 (연구자 상세 조회) | `app/researchers/[id]/page.tsx`, `lib/api.ts` | Phase 4 |
| FR-FE-04 (타 사용자 삭제) | `app/researchers/page.tsx`, `components/Modal.tsx` | Phase 4 |
| FR-FE-05 (본인 삭제) | `app/mypage/page.tsx`, `components/Modal.tsx` | Phase 5 |
| FR-FE-06 (권한 변경) | `app/researchers/page.tsx` | Phase 4 |
| FR-FE-07 (인증 관리) | `lib/auth.ts` | Phase 1 |
| FR-FE-08 (라우트 가드) | 미들웨어 또는 래퍼 컴포넌트 | Phase 3 |
| FR-FE-09 (마이페이지) | `app/mypage/page.tsx` | Phase 5 |
| FR-FE-10 (네비게이션) | 레이아웃 내 네비게이션 컴포넌트 | Phase 3 |
| NFR-FE-01 (디자인) | `app/globals.css`, 전체 컴포넌트 | Phase 1 |
| NFR-FE-02 (보안) | `lib/api.ts`, `lib/auth.ts` | Phase 1 |
| NFR-FE-03 (접근 제어) | 라우트 가드, 각 페이지 | Phase 3 |
| NFR-FE-04 (사용성) | 전체 폼/버튼/다이얼로그 | Phase 2~5 |
| NFR-FE-05 (응답 일관성) | `lib/api.ts` | Phase 1 |
| NFR-FE-06 (유지보수성) | 전체 프로젝트 구조 | Phase 1, 6 |