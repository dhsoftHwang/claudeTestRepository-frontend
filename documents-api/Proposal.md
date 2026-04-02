# Project Proposal — Researcher Module API

## 1. 프로젝트 배경 및 목적

임상시험 연구 환경에서 연구자(Researcher)의 등록, 권한 관리, 조회를 체계적으로 처리하기 위한 REST API 서버를 구축한다.

연구자는 역할(ADMIN, DM, CRA, CRC)에 따라 접근 가능한 기능이 다르며, 신규 가입자는 승인 대기(NOT_APPROVAL) 상태로 시작하여 관리자(ADMIN)의 권한 부여를 통해 활성화된다.

## 2. 시스템 범위

### 포함 (In Scope)

| 기능 | 설명 |
|------|------|
| 회원가입 | 비로그인 사용자가 연구자로 가입 (기본 권한: NOT_APPROVAL) |
| 로그인 | 이메일/비밀번호 인증 후 JWT 토큰 발급 |
| 연구자 검색 | 권한별 가시성 규칙에 따른 연구자 목록 조회 |
| 권한 변경 | ADMIN이 다른 연구자의 권한을 변경 |
| 타 사용자 삭제 | ADMIN이 다른 연구자 계정을 삭제 |
| 본인 계정 삭제 | DM, CRA, CRC, NOT_APPROVAL이 자신의 계정을 삭제 |

### 미포함 (Out of Scope)

- 프론트엔드 UI
- 이메일 인증 / 비밀번호 재설정
- OAuth2 소셜 로그인
- 파일 업로드 / 다운로드
- 연구자 프로필 수정 (이름, 비밀번호 변경 등)

## 3. 사용자 역할 정의

| 역할 | 설명 | 비고 |
|------|------|------|
| ADMIN | 시스템 관리자 | 전체 권한 보유 |
| DM | Data Manager | 데이터 관리 담당 |
| CRA | Clinical Research Associate | 임상시험 모니터링 담당 |
| CRC | Clinical Research Coordinator | 임상시험 현장 조정 담당 |
| NOT_APPROVAL | 승인 대기 | 가입 직후 기본 상태 |
| 비로그인 사용자 | 미인증 사용자 | 회원가입만 가능 |

## 4. 권한별 기능 매트릭스

| 기능 | ADMIN | DM | CRA | CRC | NOT_APPROVAL | 비로그인 |
|------|:-----:|:--:|:---:|:---:|:------------:|:-------:|
| 회원가입 | | | | | | O |
| 로그인 | O | O | O | O | O | |
| 연구자 검색 | 전체 | ADMIN 제외 | ADMIN,DM 제외 | | | |
| 권한 변경 | O | | | | | |
| 타 사용자 삭제 | O | | | | | |
| 본인 삭제 | | O | O | O | O | |

## 5. 기술 아키텍처

### 기술 스택

| 구분 | 기술 |
|------|------|
| Language | Java 17 |
| Framework | Spring Boot 3.5.13 |
| Build | Gradle |
| Database | PostgreSQL |
| ORM | Spring Data JPA (Hibernate) |
| 인증/인가 | Spring Security + JWT (jjwt 0.12.6) |
| 검증 | Spring Boot Starter Validation |
| 유틸리티 | Lombok |

### 시스템 구조

```
Client (Postman / Frontend)
    │
    ▼
┌──────────────────────────────────┐
│         AuthController           │  POST /api/auth/signup
│         ResearcherController     │  POST /api/auth/login
│                                  │  GET  /api/researchers
│                                  │  GET  /api/researchers/{id}
│                                  │  DELETE /api/researchers/{id}
│                                  │  DELETE /api/researchers/me
│                                  │  PATCH  /api/researchers/{id}/permission
├──────────────────────────────────┤
│  JwtAuthenticationFilter         │  요청마다 JWT 검증
├──────────────────────────────────┤
│  AuthService                     │  회원가입, 로그인
│  ResearcherService               │  검색, 상세조회, 삭제, 권한 변경
├──────────────────────────────────┤
│  ResearcherRepository            │  JPA 데이터 접근
├──────────────────────────────────┤
│  PostgreSQL (researcher 테이블)        │  영속 저장소
└──────────────────────────────────┘
```

## 6. API 설계

### 인증

| Method | Endpoint | 설명 | 접근 권한 |
|--------|----------|------|-----------|
| POST | `/api/auth/signup` | 회원가입 (NOT_APPROVAL 부여) | 비로그인 |
| POST | `/api/auth/login` | 로그인 (JWT 반환) | 비로그인 |

### 연구자 관리

| Method | Endpoint | 설명 | 접근 권한 |
|--------|----------|------|-----------|
| GET | `/api/researchers` | 연구자 목록 조회 (요약) | ADMIN, DM, CRA |
| GET | `/api/researchers/{id}` | 연구자 상세 조회 | 인증된 모든 사용자 |
| DELETE | `/api/researchers/{id}` | 타 연구자 삭제 | ADMIN |
| DELETE | `/api/researchers/me` | 본인 계정 삭제 | DM, CRA, CRC, NOT_APPROVAL |
| PATCH | `/api/researchers/{id}/permission` | 권한 변경 | ADMIN |

### 응답 형식

```
성공: { "status": 200, "message": "...", "data": { ... } }
실패: { "status": 4xx, "message": "...", "data": null }
```

## 7. 데이터 모델

### researcher 테이블

| 컬럼 | 타입 | 제약 조건 | 설명 |
|------|------|-----------|------|
| id | BIGINT | PK, AUTO_INCREMENT | 고유 식별자 |
| email | VARCHAR(255) | UNIQUE, NOT NULL | 로그인 이메일 |
| password | VARCHAR(255) | NOT NULL | BCrypt 암호화 비밀번호 |
| name | VARCHAR(100) | NOT NULL | 연구자 이름 |
| permission | VARCHAR(20) | NOT NULL, DEFAULT 'NOT_APPROVAL' | 권한 유형 |
| created_at | DATETIME | NOT NULL | 생성 일시 |
| updated_at | DATETIME | NOT NULL | 수정 일시 |

## 8. 인증 흐름

```
1. 회원가입
   Client → POST /api/auth/signup (email, password, name)
         ← 201 Created (가입 완료, permission = NOT_APPROVAL)

2. 로그인
   Client → POST /api/auth/login (email, password)
         ← 200 OK (accessToken)

3. 인증된 API 호출
   Client → GET /api/researchers (Authorization: Bearer {token})
         ← JwtAuthenticationFilter가 토큰 검증
         ← SecurityContext에 인증 정보 설정
         ← Controller → Service (권한 확인) → Repository → 응답
```

## 9. 에러 처리 전략

| HTTP 상태 | 상황 | 예시 |
|-----------|------|------|
| 400 | 잘못된 요청 | 필수 필드 누락, 유효성 검증 실패 |
| 401 | 인증 실패 | 잘못된 비밀번호, 만료된 토큰 |
| 403 | 권한 없음 | CRC가 연구자 검색 시도 |
| 404 | 리소스 없음 | 존재하지 않는 연구자 ID |
| 409 | 충돌 | 이미 가입된 이메일 |

## 10. 검색 가시성 규칙

연구자 검색 시 요청자의 권한에 따라 조회 가능한 대상이 제한된다.

| 요청자 권한 | 조회 가능 대상 | 제외 대상 |
|------------|---------------|-----------|
| ADMIN | 모든 연구자 | 없음 |
| DM | ADMIN 이외의 연구자 | ADMIN |
| CRA | CRA, CRC, NOT_APPROVAL | ADMIN, DM |
| CRC | 조회 불가 (403) | - |
| NOT_APPROVAL | 조회 불가 (403) | - |

## 11. 프로젝트 구조

```
src/main/java/com/dhsoft/test/testapp/
├── config/              SecurityConfig, JpaAuditingConfig
├── controller/          AuthController, ResearcherController
├── service/             AuthService, ResearcherService
├── repository/          ResearcherRepository
├── entity/              BaseEntity, Researcher
├── dto/                 ApiResponse, Request/Response DTOs
├── enums/               Permission
├── security/            JwtTokenProvider, JwtAuthenticationFilter,
│                        CustomUserDetails, CustomUserDetailsService
└── exception/           ErrorCode, CustomException, GlobalExceptionHandler
```

## 12. 향후 확장 가능성

본 프로젝트는 1차 범위로 핵심 기능만 구현하며, 추후 다음 기능을 확장할 수 있다.

- 연구자 프로필 수정 (이름, 비밀번호 변경)
- Refresh Token 도입 (토큰 갱신)
- 이메일 인증 / 비밀번호 재설정
- 페이징 및 검색 조건 (이름, 이메일 키워드 검색)
- 감사 로그 (누가 언제 어떤 권한을 변경했는지 기록)
- API 문서화 (Swagger / SpringDoc OpenAPI)
