# 소프트웨어 요구사항 정의서 (SRS) — 통합본

## Researcher Module (Backend API + Frontend)

| 항목 | 내용 |
|------|------|
| 문서 버전 | 1.0 |
| 작성일 | 2026-04-02 |
| 프로젝트명 | Researcher Module |
| 원본 문서 | `documents-api/SRS.md` (v1.1), `documents-frontend/SRS.md` (v1.0) |

---

## 1. 소개

### 1.1 목적

본 문서는 Researcher Module의 백엔드 API와 프론트엔드를 포함한 전체 시스템의 소프트웨어 요구사항을 통합 정의한다. 개발자가 시스템 전체를 구현하고 검증하기 위한 기준 문서로 사용된다.

### 1.2 시스템 개요

임상시험 연구 환경에서 연구자(Researcher)의 가입, 인증, 권한 관리, 조회, 삭제를 처리하는 웹 애플리케이션이다. 백엔드 REST API 서버와 프론트엔드 웹 클라이언트로 구성되며, 역할 기반 접근 제어(RBAC)를 서버와 클라이언트 양쪽에서 구현한다.

### 1.3 용어 정의

| 용어 | 설명 |
|------|------|
| Researcher | 시스템에 등록된 연구자 사용자 |
| Permission | 연구자에게 부여된 역할/권한 (ADMIN, DM, CRA, CRC, NOT_APPROVAL) |
| JWT | JSON Web Token — 서버에서 발급하는 인증 토큰 |
| RBAC | Role-Based Access Control — 역할 기반 접근 제어 |
| BCrypt | 단방향 비밀번호 해시 알고리즘 |
| 라우트 가드 | 인증/권한 상태에 따라 페이지 접근을 제어하는 클라이언트 메커니즘 |
| 디자인 토큰 | CSS 변수로 관리되는 컬러 등의 디자인 시스템 값 |

### 1.4 참조 문서

| 문서 | 설명 | 위치 |
|------|------|------|
| CLAUDE.md | 전체 개발 가이드 | 프로젝트 루트 |
| Frontend_INFO.md | 프론트엔드 프로젝트 정보 | 프로젝트 루트 |
| documents-api/FS.md | 백엔드 기능명세서 | documents-api/ |
| documents-api/API_References.md | 백엔드 API 레퍼런스 | documents-api/ |
| documents-api/MockTest.md | 백엔드 테스트 설계 | documents-api/ |
| documents-frontend/FS.md | 프론트엔드 기능명세서 | documents-frontend/ |
| documents-frontend/plan.md | 프론트엔드 구현 계획 | documents-frontend/ |
| documents-frontend/WBS.md | 프론트엔드 작업 분류 체계 | documents-frontend/ |

---

## 2. 전체 시스템 설명

### 2.1 시스템 아키텍처

```
┌──────────────────────────────────┐       HTTPS / JSON       ┌──────────────────────────┐
│  Frontend                        │ ───────────────────────▶ │  Backend API Server      │
│  Next.js 16.2.1 / React 19.2.4  │ ◀─────────────────────── │  Spring Boot 3.5         │
│                                  │    ApiResponse<T> JSON   │  Java 17                 │
│  페이지 렌더링                     │                          │                          │
│  폼 유효성 검증                    │                          │  인증 (JWT 발급/검증)      │
│  JWT 토큰 관리                    │                          │  권한별 데이터 필터링       │
│  권한 기반 UI 분기                 │                          │  BCrypt 비밀번호 해싱      │
│  라우트 가드 (proxy.ts)           │                          │  데이터 영속화 (JPA)       │
└──────────────────────────────────┘                          └───────────┬──────────────┘
                                                                         │
                                                                         ▼
                                                                  ┌─────────────┐
                                                                  │  PostgreSQL  │
                                                                  │   16.13      │
                                                                  └─────────────┘
```

### 2.2 역할 분담

| 영역 | 프론트엔드 | 백엔드 |
|------|-----------|--------|
| 화면 렌더링 | O | - |
| 폼 유효성 검증 (1차) | O | - |
| 서버 유효성 검증 (2차) | - | O |
| JWT 토큰 발급 | - | O |
| JWT 토큰 저장/관리 | O | - |
| 권한 기반 UI 분기 | O | - |
| 권한별 데이터 필터링 | - | O |
| 라우트 접근 제어 | O (proxy.ts) | O (Security Filter) |
| 비밀번호 해싱 | - | O (BCrypt) |
| 데이터 영속화 | - | O (JPA/PostgreSQL) |
| 에러 메시지 표시 | O | - |
| 에러 코드 정의/반환 | - | O |

### 2.3 기술 스택

| 구분 | 백엔드 | 프론트엔드 |
|------|--------|-----------|
| Language | Java 17 | TypeScript 5.x (strict) |
| Framework | Spring Boot 3.5 | Next.js 16.2.1 (App Router) |
| UI | - | React 19.2.4 |
| Styling | - | Tailwind CSS 4.x |
| DB | PostgreSQL 16.13 | - |
| ORM | JPA/Hibernate | - |
| 인증 | Spring Security + JWT | JWT 토큰 관리 (localStorage + cookie) |
| Build | Gradle | Turbopack (Next.js 16 기본) |
| Linter | - | ESLint 9.x |
| Unit Test | JUnit 5 + Mockito | Jest + React Testing Library |
| Integration Test | MockMvc + H2 | Playwright |

### 2.4 사용자 분류

| ID | 사용자 유형 | 설명 | 접근 가능 페이지 |
|----|------------|------|-----------------|
| U-01 | 비로그인 사용자 | 인증되지 않은 사용자 | `/signup`, `/login` |
| U-02 | ADMIN | 시스템 관리자. 전체 권한 보유 | `/researchers`, `/mypage` |
| U-03 | DM | Data Manager. 데이터 관리 담당 | `/researchers`, `/mypage` |
| U-04 | CRA | Clinical Research Associate. 모니터링 담당 | `/researchers`, `/mypage` |
| U-05 | CRC | Clinical Research Coordinator. 현장 조정 담당 | `/mypage` |
| U-06 | NOT_APPROVAL | 승인 대기. 가입 직후 기본 상태 | `/mypage` |

### 2.5 시스템 제약 조건

#### 백엔드 제약 (C-BE)

| ID | 제약 조건 |
|----|-----------|
| C-BE-01 | Java 17 (JDK 17.0.12) 환경에서 실행 |
| C-BE-02 | Spring Boot 3.5.13 프레임워크 사용 |
| C-BE-03 | PostgreSQL 데이터베이스 사용 |
| C-BE-04 | REST API 방식 (JSON 요청/응답) |
| C-BE-05 | 인증은 JWT 토큰 기반 (세션 미사용) |
| C-BE-06 | 비밀번호는 BCrypt로 암호화 저장 |

#### 프론트엔드 제약 (C-FE)

| ID | 제약 조건 |
|----|-----------|
| C-FE-01 | Next.js 16.2.1 App Router 기반 |
| C-FE-02 | React 19.2.4 사용 |
| C-FE-03 | TypeScript strict 모드 |
| C-FE-04 | Tailwind CSS 4.x로 스타일링 |
| C-FE-05 | 백엔드 API와 REST JSON 통신 (Next.js rewrites 프록시) |
| C-FE-06 | 인증은 JWT Bearer Token 방식 (세션 미사용) |
| C-FE-07 | 다크 모드 미지원 — 라이트 모드 전용 |
| C-FE-08 | 그라데이션 사용 금지 — 단색 배경만 허용 |
| C-FE-09 | 한국어 전용 (국제화 미지원) |

---

## 3. 기능 요구사항

### 3.1 기능 목록 총괄

| 기능 ID | 기능명 | API | 백엔드 (FR) | 프론트엔드 (FR-FE) | 페이지 |
|---------|--------|-----|:-----------:|:------------------:|--------|
| F-01 | 회원가입 | `POST /api/auth/signup` | FR-01 | FR-FE-01 | `/signup` |
| F-02 | 로그인 | `POST /api/auth/login` | FR-02 | FR-FE-02 | `/login` |
| F-03 | 연구자 검색 | `GET /api/researchers` | FR-03 | FR-FE-03 | `/researchers` |
| F-03-2 | 연구자 상세 조회 | `GET /api/researchers/{id}` | FR-03-2 | FR-FE-03-2 | `/researchers/{id}` |
| F-04 | 타 사용자 삭제 | `DELETE /api/researchers/{id}` | FR-04 | FR-FE-04 | `/researchers` (인라인) |
| F-05 | 본인 계정 삭제 | `DELETE /api/researchers/me` | FR-05 | FR-FE-05 | `/mypage` |
| F-06 | 권한 변경 | `PATCH /api/researchers/{id}/permission` | FR-06 | FR-FE-06 | `/researchers` (인라인) |
| F-07 | 인증 상태 관리 | - | - | FR-FE-07 | 전역 |
| F-08 | 권한 기반 라우팅 | - | - | FR-FE-08 | 전역 |
| F-09 | 마이페이지 | - | - | FR-FE-09 | `/mypage` |
| F-10 | 공통 네비게이션 | - | - | FR-FE-10 | 전역 |

### 3.2 기능별 접근 권한 매트릭스

| 기능 | ADMIN | DM | CRA | CRC | NOT_APPROVAL | 비로그인 |
|------|:-----:|:--:|:---:|:---:|:------------:|:-------:|
| 회원가입 | - | - | - | - | - | O |
| 로그인 | O | O | O | O | O | O |
| 연구자 검색 | 전체 | ADMIN 제외 | ADMIN,DM 제외 | X (403) | X (403) | X |
| 연구자 상세 조회 | O | O | O | O | O | X |
| 타 사용자 삭제 | O | X (403) | X (403) | X (403) | X (403) | X |
| 본인 삭제 | X (403) | O | O | O | O | X |
| 권한 변경 | O | X (403) | X (403) | X (403) | X (403) | X |

---

### 3.3 F-01: 회원가입

| 항목 | 백엔드 (FR-01) | 프론트엔드 (FR-FE-01) |
|------|---------------|----------------------|
| API | `POST /api/auth/signup` | 동일 API 호출 |
| 접근 권한 | 비로그인 사용자 | 비로그인 사용자 (`/signup`) |
| 입력 | email, password, name | 동일 (폼 입력) |

**백엔드 처리:**
1. 이메일 중복 확인 → 중복 시 `409 Conflict`
2. 비밀번호를 BCrypt로 암호화
3. permission을 `NOT_APPROVAL`로 설정하여 저장
4. 성공: `201 Created`

**프론트엔드 처리:**
1. 프론트엔드 유효성 검증 (이메일 형식, 빈 값)
2. API 호출 → 성공(201) → `/login` 이동
3. 실패(409) → 이메일 필드에 "이미 사용 중인 이메일입니다"
4. 실패(400) → 서버 검증 실패 메시지 표시
5. 제출 중 버튼 비활성화, 로그인 상태 시 리다이렉트

---

### 3.4 F-02: 로그인

| 항목 | 백엔드 (FR-02) | 프론트엔드 (FR-FE-02) |
|------|---------------|----------------------|
| API | `POST /api/auth/login` | 동일 API 호출 |
| 접근 권한 | 비로그인 사용자 | 비로그인 사용자 (`/login`) |

**백엔드 처리:**
1. 이메일로 연구자 조회 → 미존재 시 `401`
2. BCrypt 비밀번호 비교 → 불일치 시 `401`
3. JWT 토큰 생성 (payload: sub, email, name, permission)
4. 성공: `200 OK` + `{ accessToken: "..." }`

**프론트엔드 처리:**
1. 프론트엔드 유효성 검증 (빈 값)
2. API 호출 → 성공(200) → `loginAction(token)` → JWT 디코딩 → 권한별 리다이렉트
   - ADMIN / DM / CRA → `/researchers`
   - CRC / NOT_APPROVAL → `/mypage`
3. 실패(401) → "이메일 또는 비밀번호가 올바르지 않습니다" (미존재/불일치 동일 메시지)
4. 토큰 저장: localStorage + cookie 이중 저장 (proxy.ts에서 cookie 읽기)

---

### 3.5 F-03: 연구자 검색

| 항목 | 백엔드 (FR-03) | 프론트엔드 (FR-FE-03) |
|------|---------------|----------------------|
| API | `GET /api/researchers` | 동일 API 호출 |
| 접근 권한 | ADMIN, DM, CRA | 동일 (CRC/NOT_APPROVAL은 클라이언트에서도 차단) |

**백엔드 처리 — 가시성 필터링:**

| 요청자 | 반환 대상 | 제외 대상 |
|--------|-----------|-----------|
| ADMIN | 모든 연구자 | 없음 |
| DM | ADMIN 제외 | ADMIN |
| CRA | ADMIN, DM 제외 | ADMIN, DM |
| CRC / NOT_APPROVAL | 403 Forbidden | - |

**응답 데이터**: 요약 정보만 반환 (`id`, `name`, `permission`). email 미포함.

**프론트엔드 처리:**
1. 페이지 진입 → 인증/권한 확인 (CRC/NOT_APPROVAL 클라이언트 차단)
2. API 호출 → 테이블 렌더링 (ID, 이름, 권한 뱃지, [관리])
3. 이름 클릭 → 상세 페이지 이동 (`/researchers/{id}`)
4. ADMIN에게만 관리 컬럼 (권한 변경 드롭다운 + 삭제 버튼)
5. DM/CRA는 읽기 전용 테이블
6. 서버가 필터링 수행 → 프론트엔드 추가 필터링 불필요

---

### 3.6 F-03-2: 연구자 상세 조회

| 항목 | 백엔드 (FR-03-2) | 프론트엔드 (FR-FE-03-2) |
|------|-----------------|------------------------|
| API | `GET /api/researchers/{id}` | 동일 API 호출 |
| 접근 권한 | 인증된 모든 사용자 | 동일 |

**응답 데이터**: 상세 정보 (`id`, `email`, `name`, `permission`, `createdAt`, `updatedAt`)

**프론트엔드 처리:**
1. 상세 정보 카드 렌더링 (이메일, 이름, 권한 뱃지, 가입일, 수정일)
2. 실패(404) → "연구자를 찾을 수 없습니다" → 목록 이동
3. "목록으로 돌아가기" 링크

---

### 3.7 F-04: 타 사용자 삭제

| 항목 | 백엔드 (FR-04) | 프론트엔드 (FR-FE-04) |
|------|---------------|----------------------|
| API | `DELETE /api/researchers/{id}` | 동일 API 호출 |
| 접근 권한 | ADMIN 전용 | ADMIN에게만 UI 렌더링 |

**백엔드 처리:**
1. ADMIN 권한 확인 → 아닌 경우 `403`
2. 자기 자신 삭제 시도 → `400 BAD_REQUEST`
3. 대상 존재 확인 → 미존재 시 `404`
4. 물리 삭제 (Hard Delete)

**프론트엔드 처리:**
1. 삭제 버튼 → ADMIN에게만, 자기 행 숨김
2. 확인 다이얼로그 ("복구할 수 없습니다")
3. 성공(200) → 목록 새로고침
4. 실패(404) → 목록 새로고침

---

### 3.8 F-05: 본인 계정 삭제

| 항목 | 백엔드 (FR-05) | 프론트엔드 (FR-FE-05) |
|------|---------------|----------------------|
| API | `DELETE /api/researchers/me` | 동일 API 호출 |
| 접근 권한 | DM, CRA, CRC, NOT_APPROVAL | ADMIN에게 버튼 숨김 |

**백엔드 처리:**
1. JWT에서 사용자 ID 추출
2. ADMIN은 본인 삭제 불가 → `403`
3. 물리 삭제

**프론트엔드 처리:**
1. ADMIN에게 삭제 버튼 미렌더링
2. 확인 다이얼로그 ("복구할 수 없습니다")
3. 성공(200) → 토큰 제거 → `/login` 이동
4. 실패(403) → "관리자 계정은 삭제할 수 없습니다"

---

### 3.9 F-06: 권한 변경

| 항목 | 백엔드 (FR-06) | 프론트엔드 (FR-FE-06) |
|------|---------------|----------------------|
| API | `PATCH /api/researchers/{id}/permission` | 동일 API 호출 |
| 접근 권한 | ADMIN 전용 | ADMIN에게만 드롭다운 렌더링 |

**백엔드 처리:**
1. ADMIN 권한 확인 → `403`
2. 대상 존재 확인 → `404`
3. permission 값 검증 (5개 Enum) → `400`
4. 권한 변경 적용

**프론트엔드 처리:**
1. 인라인 드롭다운 (5개 옵션), 기본값 = 현재 권한
2. 변경 시 API 호출 → 성공 → 목록 새로고침
3. 실패 시 드롭다운 이전 값 복원 (낙관적 업데이트 미사용)
4. 요청 중 드롭다운 비활성화

---

### 3.10 F-07~10: 프론트엔드 전용 기능

#### F-07: 인증 상태 관리 (FR-FE-07)

- JWT 토큰 저장/조회/제거 (localStorage + cookie)
- JWT payload 디코딩 → 사용자 정보 (id, email, name, permission)
- AuthProvider (React Context) — 전역 인증 상태 제공
- 401 INVALID_TOKEN 수신 시 글로벌 처리: 토큰 제거 → `/login` 리다이렉트
- 페이지 새로고침 시 localStorage에서 토큰 복원

#### F-08: 권한 기반 라우팅 (FR-FE-08)

| 페이지 | 미인증 | ADMIN/DM/CRA | CRC/NOT_APPROVAL |
|--------|:------:|:------------:|:----------------:|
| `/signup`, `/login` | O | → 메인 리다이렉트 | → 메인 리다이렉트 |
| `/researchers` | → `/login` | O | → `/mypage` |
| `/researchers/{id}` | → `/login` | O | O |
| `/mypage` | → `/login` | O | O |

구현: `proxy.ts` (서버 측, cookie 기반) + 클라이언트 측 `useEffect` 리다이렉트

#### F-09: 마이페이지 (FR-FE-09)

- JWT payload에서 사용자 정보 표시 (별도 API 불필요)
- 계정 삭제 버튼 (ADMIN 숨김) + 로그아웃 버튼

#### F-10: 공통 네비게이션 (FR-FE-10)

- 미인증: "로그인", "회원가입" 링크
- 인증됨: "연구자 관리" (ADMIN/DM/CRA만), "마이페이지", "로그아웃"
- 사용자 이름 + 권한 뱃지 표시

---

## 4. 비기능 요구사항

### 4.1 보안

| ID | 요구사항 | 백엔드 | 프론트엔드 |
|----|----------|:------:|:----------:|
| NFR-SEC-01 | 비밀번호는 BCrypt로 해싱 저장 (평문 저장 금지) | O | - |
| NFR-SEC-02 | JWT 토큰은 서명 키로 검증, 만료 시간 설정 | O | - |
| NFR-SEC-03 | 인증 API는 `Authorization: Bearer {token}` 헤더 요구 | O | O |
| NFR-SEC-04 | 공개 API (`/api/auth/**`) 외 모든 엔드포인트 인증 필수 | O | - |
| NFR-SEC-05 | API 응답에 비밀번호 미포함 | O | - |
| NFR-SEC-06 | JWT 토큰을 클라이언트에 안전하게 저장 | - | O |
| NFR-SEC-07 | 401 수신 시 토큰 제거 + `/login` 리다이렉트 | - | O |
| NFR-SEC-08 | 로그인 실패 시 미존재/불일치 동일 메시지 | O | O |
| NFR-SEC-09 | cookie에 `SameSite=Lax` 설정 | - | O |

### 4.2 데이터 무결성 (백엔드)

| ID | 요구사항 |
|----|----------|
| NFR-DATA-01 | 이메일은 DB UNIQUE 제약 |
| NFR-DATA-02 | 모든 필수 필드 NOT NULL |
| NFR-DATA-03 | permission은 5개 Enum 값만 허용 |
| NFR-DATA-04 | created_at, updated_at JPA Auditing 자동 관리 |

### 4.3 응답 일관성

| ID | 요구사항 | 백엔드 | 프론트엔드 |
|----|----------|:------:|:----------:|
| NFR-RESP-01 | 모든 API 응답 `ApiResponse<T>` 형식 | O | O (파싱) |
| NFR-RESP-02 | 에러 응답도 동일 구조 (`data: null`) | O | O (처리) |

### 4.4 접근 제어 (프론트엔드)

| ID | 요구사항 |
|----|----------|
| NFR-ACL-01 | 미인증 사용자 보호 페이지 접근 → `/login` 리다이렉트 |
| NFR-ACL-02 | 인증된 사용자 `/signup`, `/login` 접근 → 메인 리다이렉트 |
| NFR-ACL-03 | CRC/NOT_APPROVAL → `/researchers` 접근 차단 |
| NFR-ACL-04 | ADMIN 전용 UI (삭제 버튼, 권한 드롭다운) 비ADMIN에게 미렌더링 |
| NFR-ACL-05 | ADMIN에게 본인 삭제 버튼 미렌더링 |

### 4.5 사용성 (프론트엔드)

| ID | 요구사항 |
|----|----------|
| NFR-UX-01 | 폼 제출 시 API 응답 대기 중 버튼 비활성화 (중복 요청 방지) |
| NFR-UX-02 | 삭제 전 확인 다이얼로그 + "복구 불가" 안내 |
| NFR-UX-03 | API 호출 중 로딩 상태 시각 표시 |
| NFR-UX-04 | 에러 시 사용자 이해 가능 메시지 (서버 코드 미노출) |
| NFR-UX-05 | 유효성 검증 실패 시 필드별 인라인 에러 |
| NFR-UX-06 | 권한 변경 실패 시 드롭다운 이전 값 복원 |

### 4.6 디자인 일관성 (프론트엔드)

| ID | 요구사항 |
|----|----------|
| NFR-DESIGN-01 | 지정된 10색 컬러 팔레트만 사용 |
| NFR-DESIGN-02 | 그라데이션 사용 금지 — 단색 배경 |
| NFR-DESIGN-03 | 다크 모드 미지원 — 라이트 모드 전용 |
| NFR-DESIGN-04 | Tailwind CSS 유틸리티 클래스 우선, 인라인 스타일 지양 |
| NFR-DESIGN-05 | 디자인 토큰은 CSS 변수로 관리 (`globals.css`) |

### 4.7 유지보수성

| ID | 요구사항 | 백엔드 | 프론트엔드 |
|----|----------|:------:|:----------:|
| NFR-MAINT-01 | 계층 구조 준수 (Controller→Service→Repository) | O | - |
| NFR-MAINT-02 | Entity Setter 미사용, 의미 있는 메서드 사용 | O | - |
| NFR-MAINT-03 | 비즈니스 예외 ErrorCode enum 중앙 관리 | O | - |
| NFR-MAINT-04 | API 호출 로직 `lib/api.ts`에 집중 | - | O |
| NFR-MAINT-05 | 인증 상태 `lib/auth.tsx`에 집중 | - | O |
| NFR-MAINT-06 | 공통 타입 `types/index.ts`에 정의 | - | O |
| NFR-MAINT-07 | 재사용 UI `components/`에 분리 | - | O |

### 4.8 테스트

| ID | 요구사항 | 백엔드 | 프론트엔드 |
|----|----------|:------:|:----------:|
| NFR-TEST-01 | 단위 테스트 (Service/Repository) | O (JUnit+Mockito) | O (Jest+RTL) |
| NFR-TEST-02 | 통합 테스트 (DB 실제 연동) | O (H2 인메모리) | - |
| NFR-TEST-03 | API 테스트 (전체 스택) | O (MockMvc) | - |
| NFR-TEST-04 | E2E 테스트 (브라우저 기반) | - | O (Playwright) |
| NFR-TEST-05 | 백엔드 42/42 테스트 통과 | O | - |
| NFR-TEST-06 | 프론트엔드 49/49 단위 테스트 통과 | - | O |

---

## 5. 데이터 요구사항

### 5.1 researcher 테이블

| 컬럼 | 타입 | 제약 조건 | 설명 | API 응답 포함 |
|------|------|-----------|------|:------------:|
| id | BIGINT | PK, AUTO_INCREMENT | 고유 식별자 | O |
| email | VARCHAR(255) | UNIQUE, NOT NULL | 로그인 이메일 | O (상세만) |
| password | VARCHAR(255) | NOT NULL | BCrypt 해싱 비밀번호 | **X (미포함)** |
| name | VARCHAR(100) | NOT NULL | 연구자 이름 | O |
| permission | VARCHAR(20) | NOT NULL, DEFAULT 'NOT_APPROVAL' | 권한 | O |
| created_at | DATETIME | NOT NULL | 생성 일시 | O (상세만) |
| updated_at | DATETIME | NOT NULL | 수정 일시 | O (상세만) |

### 5.2 Permission Enum

| 값 | 설명 | UI 표시 |
|----|------|---------|
| `ADMIN` | 시스템 관리자 | 관리자 |
| `DM` | Data Manager | DM |
| `CRA` | Clinical Research Associate | CRA |
| `CRC` | Clinical Research Coordinator | CRC |
| `NOT_APPROVAL` | 승인 대기 (기본값) | 승인대기 |

### 5.3 API 응답별 데이터 범위

| API | 반환 필드 |
|-----|-----------|
| GET /api/researchers | `id`, `name`, `permission` (요약) |
| GET /api/researchers/{id} | `id`, `email`, `name`, `permission`, `createdAt`, `updatedAt` (상세) |

---

## 6. 인터페이스 요구사항

### 6.1 API 엔드포인트 목록

| ID | Method | Endpoint | 설명 | 인증 | 권한 |
|----|--------|----------|------|:----:|------|
| API-01 | POST | `/api/auth/signup` | 회원가입 | X | 비로그인 |
| API-02 | POST | `/api/auth/login` | 로그인 | X | 비로그인 |
| API-03 | GET | `/api/researchers` | 연구자 검색 | O | ADMIN, DM, CRA |
| API-03-2 | GET | `/api/researchers/{id}` | 연구자 상세 조회 | O | 인증된 모든 사용자 |
| API-04 | DELETE | `/api/researchers/{id}` | 타 사용자 삭제 | O | ADMIN |
| API-05 | DELETE | `/api/researchers/me` | 본인 삭제 | O | DM, CRA, CRC, NOT_APPROVAL |
| API-06 | PATCH | `/api/researchers/{id}/permission` | 권한 변경 | O | ADMIN |

### 6.2 공통 요청/응답

**요청 헤더:**

| 헤더 | 값 | 적용 대상 |
|------|------|-----------|
| Content-Type | `application/json` | 모든 요청 |
| Authorization | `Bearer {JWT 토큰}` | API-03 ~ API-06, API-03-2 |

**응답 형식:**

```json
{
  "status": 200,
  "message": "요청 성공",
  "data": {}
}
```

### 6.3 에러 코드 통합 (백엔드 정의 + 프론트엔드 처리)

| 에러 코드 | HTTP | 서버 메시지 | 프론트엔드 처리 | 발생 API |
|-----------|:----:|------------|----------------|----------|
| VALIDATION_FAILED | 400 | 입력값이 올바르지 않습니다 | 폼 필드별 에러 표시 | 회원가입 |
| BAD_REQUEST | 400 | 잘못된 요청입니다 | 인라인 오류 메시지 | 타 삭제 (본인 ID 지정) |
| INVALID_PERMISSION | 400 | 유효하지 않은 권한입니다 | 드롭다운 이전 값 복원 | 권한 변경 |
| INVALID_CREDENTIALS | 401 | 이메일 또는 비밀번호가 올바르지 않습니다 | 로그인 폼 에러 메시지 | 로그인 |
| INVALID_TOKEN | 401 | 유효하지 않은 토큰입니다 | 토큰 제거 → `/login` 리다이렉트 | 인증 API 공통 |
| ACCESS_DENIED | 403 | 접근 권한이 없습니다 | 접근 제한 안내 | 검색, 삭제, 권한 변경 |
| RESEARCHER_NOT_FOUND | 404 | 연구자를 찾을 수 없습니다 | 오류 메시지 + 목록 새로고침 | 상세, 삭제, 권한 변경 |
| DUPLICATE_EMAIL | 409 | 이미 사용 중인 이메일입니다 | 이메일 필드 중복 안내 | 회원가입 |
| (서버 에러) | 500 | 서버 내부 오류가 발생했습니다 | 일반 에러 안내 | 공통 |

---

## 7. 테스트 요구사항

### 7.1 백엔드 테스트 (42건 — 전체 통과)

| Phase | 프레임워크 | 테스트 수 | 범위 |
|-------|-----------|:---------:|------|
| 단위 (Unit) | JUnit 5 + Mockito | 14 | AuthService (6), ResearcherService (8) |
| 통합 (Integration) | DataJpaTest + H2 | 6 | ResearcherRepository |
| API (MockMvc) | SpringBootTest + MockMvc | 21 | 전체 API 엔드포인트 |
| 기본 | SpringBootTest | 1 | 컨텍스트 로드 |

### 7.2 프론트엔드 테스트

#### 단위 테스트 (Jest + RTL — 49건 전체 통과)

| 파일 | 테스트 수 | 대상 |
|------|:---------:|------|
| apiClient.test.ts | 10 | API 클라이언트, 토큰 첨부, 401 핸들러 |
| auth.test.tsx | 5 | JWT 디코딩, 토큰 저장/제거, AuthProvider |
| SignupForm.test.tsx | 7 | 회원가입 폼 유효성, API 연동 |
| LoginForm.test.tsx | 7 | 로그인 폼, 토큰 저장, 권한별 이동 |
| ResearcherList.test.tsx | 6 | 목록 렌더링, 권한별 UI |
| ResearcherDetail.test.tsx | 3 | 상세 정보, 404 |
| MyPage.test.tsx | 5 | 사용자 정보, 삭제, 로그아웃 |
| Navigation.test.tsx | 3 | 권한별 메뉴 표시 |

#### E2E 테스트 (Playwright — 17건 작성)

| 파일 | 테스트 수 | 시나리오 |
|------|:---------:|----------|
| auth.spec.ts | 5 | 가입, 중복 이메일, 로그인 성공/실패 |
| researchers.spec.ts | 5 | 권한별 검색, 상세 조회, 권한 변경 |
| mypage.spec.ts | 3 | 정보, 본인 삭제, 로그아웃 |
| routing.spec.ts | 4 | 라우트 가드, 네비게이션 |

---

## 8. 요구사항 추적 매트릭스

### 8.1 백엔드

| 요구사항 | 구현 파일 | 테스트 |
|----------|-----------|--------|
| FR-01 (회원가입) | AuthController, AuthService | U-01~U-03, T-01~T-03 |
| FR-02 (로그인) | AuthController, AuthService | U-04~U-06, T-04~T-06 |
| FR-03 (연구자 검색) | ResearcherController, ResearcherService | U-07~U-10, T-07~T-11 |
| FR-04 (타 삭제) | ResearcherController, ResearcherService | U-11~U-12, T-12~T-14 |
| FR-05 (본인 삭제) | ResearcherController, ResearcherService | U-13, T-15~T-16 |
| FR-06 (권한 변경) | ResearcherController, ResearcherService | U-14, T-17~T-19 |

### 8.2 프론트엔드

| 요구사항 | 구현 파일 | 단위 테스트 | E2E |
|----------|-----------|:-----------:|:---:|
| FR-FE-01 (회원가입) | `app/signup/page.tsx` | SignupForm (7) | auth.spec (2) |
| FR-FE-02 (로그인) | `app/login/page.tsx` | LoginForm (7) | auth.spec (3) |
| FR-FE-03 (연구자 조회) | `app/researchers/page.tsx` | ResearcherList (6) | researchers.spec (3) |
| FR-FE-03-2 (상세 조회) | `app/researchers/[id]/page.tsx` | ResearcherDetail (3) | researchers.spec (1) |
| FR-FE-04 (타 삭제) | `app/researchers/page.tsx` | ResearcherList | researchers.spec (1) |
| FR-FE-05 (본인 삭제) | `app/mypage/page.tsx` | MyPage (5) | mypage.spec (1) |
| FR-FE-06 (권한 변경) | `app/researchers/page.tsx` | ResearcherList | researchers.spec (1) |
| FR-FE-07 (인증 관리) | `lib/auth.tsx` | auth (5) | - |
| FR-FE-08 (라우트 가드) | `proxy.ts` | - | routing.spec (2) |
| FR-FE-09 (마이페이지) | `app/mypage/page.tsx` | MyPage (5) | mypage.spec (2) |
| FR-FE-10 (네비게이션) | `components/Navigation.tsx` | Navigation (3) | routing.spec (1) |
