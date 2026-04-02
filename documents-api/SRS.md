
# 소프트웨어 요구사항 정의서 (SRS)

## Researcher Module API

| 항목 | 내용 |
|------|------|
| 문서 버전 | 1.1 |
| 작성일 | 2026-04-01 |
| 프로젝트명 | Researcher Module API |
| 그룹 | com.dhsoft.test |

---

## 1. 소개

### 1.1 목적

본 문서는 Researcher Module API의 소프트웨어 요구사항을 정의한다. 개발자가 시스템을 구현하고 검증하기 위한 기준 문서로 사용된다.

### 1.2 시스템 개요

임상시험 연구 환경에서 연구자(Researcher)의 가입, 인증, 권한 관리, 조회, 삭제를 처리하는 REST API 서버이다. 역할 기반 접근 제어(RBAC)를 통해 각 연구자의 권한에 따라 기능 접근을 제한한다.

### 1.3 용어 정의

| 용어 | 설명 |
|------|------|
| Researcher | 시스템에 등록된 연구자 사용자 |
| Permission | 연구자에게 부여된 역할/권한 (ADMIN, DM, CRA, CRC, NOT_APPROVAL) |
| JWT | JSON Web Token — 인증 토큰 방식 |
| RBAC | Role-Based Access Control — 역할 기반 접근 제어 |
| BCrypt | 단방향 비밀번호 해시 알고리즘 |

### 1.4 참조 문서

| 문서 | 설명 |
|------|------|
| `Project_INFO.md` | 프로젝트 기본 정보 및 권한 매트릭스 |
| `CLAUDE.md` | 기술 스택 및 코드 스타일 가이드 |
| `plan.md` | 구현 단계별 계획 |
| `Proposal.md` | 프로젝트 기획서 |

---

## 2. 전체 시스템 설명

### 2.1 시스템 컨텍스트

```
┌─────────┐         HTTPS / JSON          ┌──────────────────────┐
│  Client  │  ──────────────────────────▶  │  Researcher Module   │
│ (Postman │  ◀──────────────────────────  │      API Server      │
│  / Web)  │     ApiResponse<T> JSON       │  (Spring Boot 3.5)   │
└─────────┘                                └──────────┬───────────┘
                                                      │ JPA
                                                      ▼
                                               ┌─────────────┐
                                               │    PostgreSQL     │
                                               │  (researcher │
                                               │    table)    │
                                               └─────────────┘
```

### 2.2 사용자 분류

| ID | 사용자 유형 | 설명 |
|----|------------|------|
| U-01 | 비로그인 사용자 | 인증되지 않은 사용자. 회원가입만 가능 |
| U-02 | ADMIN | 시스템 관리자. 전체 권한 보유 |
| U-03 | DM (Data Manager) | 데이터 관리 담당. ADMIN 제외 조회 가능 |
| U-04 | CRA (Clinical Research Associate) | 임상시험 모니터링 담당. ADMIN·DM 제외 조회 가능 |
| U-05 | CRC (Clinical Research Coordinator) | 임상시험 현장 조정 담당. 본인 삭제만 가능 |
| U-06 | NOT_APPROVAL | 승인 대기 사용자. 본인 삭제만 가능 |

### 2.3 시스템 제약 조건

| ID | 제약 조건 |
|----|-----------|
| C-01 | Java 17 (JDK 17.0.12) 환경에서 실행 |
| C-02 | Spring Boot 3.5.13 프레임워크 사용 |
| C-03 | PostgreSQL 데이터베이스 사용 |
| C-04 | REST API 방식 (JSON 요청/응답) |
| C-05 | 인증은 JWT 토큰 기반 (세션 미사용) |
| C-06 | 비밀번호는 BCrypt로 암호화 저장 |

---

## 3. 기능 요구사항

### FR-01: 회원가입

| 항목 | 내용 |
|------|------|
| ID | FR-01 |
| 이름 | 회원가입 |
| 우선순위 | 필수 |
| 접근 권한 | 비로그인 사용자 (U-01) |
| API | `POST /api/auth/signup` |

**설명**: 비로그인 사용자가 이메일, 비밀번호, 이름을 입력하여 연구자로 가입한다.

**입력**:

| 필드 | 타입 | 필수 | 검증 규칙 |
|------|------|:----:|-----------|
| email | String | O | 이메일 형식, 중복 불가 |
| password | String | O | 공백 불가 |
| name | String | O | 공백 불가 |

**처리 규칙**:
1. 이메일 중복 확인 → 중복 시 `409 Conflict`
2. 비밀번호를 BCrypt로 암호화
3. permission을 `NOT_APPROVAL`로 설정하여 저장

**출력**:
- 성공: `201 Created`
- 실패: `409 Conflict` (이메일 중복), `400 Bad Request` (유효성 검증 실패)

---

### FR-02: 로그인

| 항목 | 내용 |
|------|------|
| ID | FR-02 |
| 이름 | 로그인 |
| 우선순위 | 필수 |
| 접근 권한 | 비로그인 사용자 (U-01) |
| API | `POST /api/auth/login` |

**설명**: 이메일과 비밀번호로 인증 후 JWT 토큰을 발급받는다.

**입력**:

| 필드 | 타입 | 필수 | 검증 규칙 |
|------|------|:----:|-----------|
| email | String | O | 공백 불가 |
| password | String | O | 공백 불가 |

**처리 규칙**:
1. 이메일로 연구자 조회 → 미존재 시 `401 Unauthorized`
2. 입력 비밀번호와 저장된 BCrypt 해시 비교 → 불일치 시 `401 Unauthorized`
3. 인증 성공 시 JWT 토큰 생성 (payload: 연구자 ID, email, name, permission)

**출력**:
- 성공: `200 OK` + `{ "accessToken": "eyJ..." }`
- 실패: `401 Unauthorized`

---

### FR-03: 연구자 검색

| 항목 | 내용 |
|------|------|
| ID | FR-03 |
| 이름 | 연구자 검색 |
| 우선순위 | 필수 |
| 접근 권한 | ADMIN (U-02), DM (U-03), CRA (U-04) |
| API | `GET /api/researchers` |

**설명**: 인증된 사용자가 자신의 권한에 따라 다른 연구자 목록을 조회한다.

**처리 규칙 — 가시성 필터링**:

| 요청자 권한 | 조회 결과 | 제외 대상 |
|------------|-----------|-----------|
| ADMIN | 모든 연구자 | 없음 |
| DM | ADMIN을 제외한 연구자 | ADMIN |
| CRA | ADMIN, DM을 제외한 연구자 | ADMIN, DM |
| CRC | 조회 불가 | - |
| NOT_APPROVAL | 조회 불가 | - |

**출력**:
- 성공: `200 OK` + 연구자 목록 `[{ id, email, name, permission }]`
- 실패: `403 Forbidden` (CRC, NOT_APPROVAL)

---

### FR-04: 타 사용자 삭제

| 항목 | 내용 |
|------|------|
| ID | FR-04 |
| 이름 | 타 사용자 삭제 |
| 우선순위 | 필수 |
| 접근 권한 | ADMIN (U-02) |
| API | `DELETE /api/researchers/{id}` |

**설명**: ADMIN이 다른 연구자의 계정을 삭제한다.

**입력**:

| 필드 | 위치 | 타입 | 설명 |
|------|------|------|------|
| id | Path Variable | Long | 삭제 대상 연구자 ID |

**처리 규칙**:
1. ADMIN 권한 확인 → 아닐 경우 `403 Forbidden`
2. 대상 연구자 존재 확인 → 미존재 시 `404 Not Found`
3. 대상 연구자 삭제

**출력**:
- 성공: `200 OK`
- 실패: `403 Forbidden`, `404 Not Found`

---

### FR-05: 본인 계정 삭제

| 항목 | 내용 |
|------|------|
| ID | FR-05 |
| 이름 | 본인 계정 삭제 |
| 우선순위 | 필수 |
| 접근 권한 | DM (U-03), CRA (U-04), CRC (U-05), NOT_APPROVAL (U-06) |
| API | `DELETE /api/researchers/me` |

**설명**: 로그인한 사용자가 자신의 계정을 삭제한다.

**처리 규칙**:
1. JWT 토큰에서 현재 사용자 ID 추출
2. ADMIN은 본인 삭제 불가 → `403 Forbidden`
3. 해당 연구자 레코드 삭제

**출력**:
- 성공: `200 OK`
- 실패: `403 Forbidden` (ADMIN)

---

### FR-06: 권한 변경

| 항목 | 내용 |
|------|------|
| ID | FR-06 |
| 이름 | 권한 변경 |
| 우선순위 | 필수 |
| 접근 권한 | ADMIN (U-02) |
| API | `PATCH /api/researchers/{id}/permission` |

**설명**: ADMIN이 다른 연구자의 권한을 변경한다.

**입력**:

| 필드 | 위치 | 타입 | 필수 | 검증 규칙 |
|------|------|------|:----:|-----------|
| id | Path Variable | Long | O | 대상 연구자 ID |
| permission | Request Body | String | O | ADMIN, DM, CRA, CRC, NOT_APPROVAL 중 하나 |

**처리 규칙**:
1. ADMIN 권한 확인 → 아닐 경우 `403 Forbidden`
2. 대상 연구자 존재 확인 → 미존재 시 `404 Not Found`
3. 대상 연구자의 permission 값 변경

**출력**:
- 성공: `200 OK`
- 실패: `403 Forbidden`, `404 Not Found`, `400 Bad Request` (유효하지 않은 권한 값)

---

## 4. 비기능 요구사항

### NFR-01: 보안

| ID | 요구사항 |
|----|----------|
| NFR-01-1 | 비밀번호는 반드시 BCrypt로 해싱하여 저장한다 (평문 저장 금지) |
| NFR-01-2 | JWT 토큰은 서명 키(secret key)로 검증하며, 만료 시간을 설정한다 |
| NFR-01-3 | 인증이 필요한 API는 `Authorization: Bearer {token}` 헤더를 요구한다 |
| NFR-01-4 | 공개 API (`/api/auth/**`)를 제외한 모든 엔드포인트는 인증 필수이다 |
| NFR-01-5 | API 응답에 비밀번호 등 민감 정보를 포함하지 않는다 |

### NFR-02: 데이터 무결성

| ID | 요구사항 |
|----|----------|
| NFR-02-1 | 이메일은 DB 레벨에서 UNIQUE 제약 조건을 가진다 |
| NFR-02-2 | 모든 필수 필드는 NOT NULL 제약 조건을 가진다 |
| NFR-02-3 | permission 값은 정의된 5개 Enum 값만 허용한다 |
| NFR-02-4 | created_at, updated_at은 JPA Auditing으로 자동 관리한다 |

### NFR-03: 응답 일관성

| ID | 요구사항 |
|----|----------|
| NFR-03-1 | 모든 API 응답은 `ApiResponse<T>` 형식을 따른다: `{ status, message, data }` |
| NFR-03-2 | 에러 응답도 동일한 구조를 유지한다: `{ status, message, data: null }` |
| NFR-03-3 | 유효성 검증 실패 시 어떤 필드에서 실패했는지 메시지에 포함한다 |

### NFR-04: 유지보수성

| ID | 요구사항 |
|----|----------|
| NFR-04-1 | 계층 구조를 준수한다: Controller → Service → Repository |
| NFR-04-2 | Entity에 Setter를 사용하지 않고, 의미 있는 메서드로 상태를 변경한다 |
| NFR-04-3 | 비즈니스 예외는 ErrorCode enum으로 중앙 관리한다 |

---

## 5. 데이터 요구사항

### 5.1 researcher 테이블

| 컬럼 | 타입 | 제약 조건 | 설명 |
|------|------|-----------|------|
| id | BIGINT | PK, AUTO_INCREMENT | 고유 식별자 |
| email | VARCHAR(255) | UNIQUE, NOT NULL | 로그인 이메일 |
| password | VARCHAR(255) | NOT NULL | BCrypt 해싱된 비밀번호 |
| name | VARCHAR(100) | NOT NULL | 연구자 이름 |
| permission | VARCHAR(20) | NOT NULL, DEFAULT 'NOT_APPROVAL' | 권한 (Enum 문자열) |
| created_at | DATETIME | NOT NULL | 레코드 생성 일시 |
| updated_at | DATETIME | NOT NULL | 레코드 수정 일시 |

### 5.2 Permission Enum 값

| 값 | 설명 |
|----|------|
| ADMIN | 시스템 관리자 |
| DM | Data Manager |
| CRA | Clinical Research Associate |
| CRC | Clinical Research Coordinator |
| NOT_APPROVAL | 승인 대기 (기본값) |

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

### 6.4 에러 코드 정의

| 에러 코드 | HTTP 상태 | 메시지 | 발생 조건 |
|-----------|-----------|--------|-----------|
| DUPLICATE_EMAIL | 409 | 이미 사용 중인 이메일입니다 | 회원가입 시 이메일 중복 |
| INVALID_CREDENTIALS | 401 | 이메일 또는 비밀번호가 올바르지 않습니다 | 로그인 실패 |
| INVALID_TOKEN | 401 | 유효하지 않은 토큰입니다 | JWT 검증 실패 또는 만료 |
| ACCESS_DENIED | 403 | 접근 권한이 없습니다 | 권한 부족 |
| RESEARCHER_NOT_FOUND | 404 | 연구자를 찾을 수 없습니다 | 존재하지 않는 연구자 ID |
| INVALID_PERMISSION | 400 | 유효하지 않은 권한입니다 | 잘못된 permission 값 |
| VALIDATION_FAILED | 400 | 입력값이 올바르지 않습니다 | 필드 유효성 검증 실패 |

---

## 7. 요구사항 추적 매트릭스

| 요구사항 ID | 구현 파일 | Plan Phase |
|------------|-----------|------------|
| FR-01 (회원가입) | AuthController, AuthService, SignupRequest | Phase 3 |
| FR-02 (로그인) | AuthController, AuthService, LoginRequest, LoginResponse | Phase 3 |
| FR-03 (연구자 검색) | ResearcherController, ResearcherService, ResearcherSummaryResponse | Phase 4 |
| FR-03-2 (연구자 상세 조회) | ResearcherController, ResearcherService, ResearcherResponse | Phase 4 |
| FR-04 (타 사용자 삭제) | ResearcherController, ResearcherService | Phase 4 |
| FR-05 (본인 삭제) | ResearcherController, ResearcherService | Phase 4 |
| FR-06 (권한 변경) | ResearcherController, ResearcherService, PermissionUpdateRequest | Phase 4 |
| NFR-01 (보안) | SecurityConfig, JwtTokenProvider, JwtAuthenticationFilter | Phase 3 |
| NFR-02 (데이터 무결성) | Researcher Entity, BaseEntity | Phase 1~2 |
| NFR-03 (응답 일관성) | ApiResponse, GlobalExceptionHandler | Phase 1, 5 |
| NFR-04 (유지보수성) | 전체 패키지 구조 | Phase 1~5 |