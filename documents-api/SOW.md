# 작업 기술서 (Statement of Work)

## Researcher Module API

| 항목 | 내용 |
|------|------|
| 문서 버전 | 1.1 |
| 작성일 | 2026-04-01 |
| 프로젝트명 | Researcher Module API |
| 그룹 | com.dhsoft.test |

---

## 1. 프로젝트 개요

### 1.1 목적

임상시험 연구 환경에서 연구자(Researcher)의 가입, 인증, 권한 관리, 조회, 삭제를 처리하는 REST API 서버를 개발한다.

### 1.2 배경

연구자는 역할(ADMIN, DM, CRA, CRC)에 따라 접근 가능한 기능이 다르며, 역할 기반 접근 제어(RBAC)를 통해 체계적으로 관리할 필요가 있다. 신규 가입자는 승인 대기(NOT_APPROVAL) 상태에서 시작하여 관리자(ADMIN)의 승인을 통해 활성화된다.

### 1.3 범위 요약

| 구분 | 내용 |
|------|------|
| 포함 | 회원가입, 로그인(JWT), 연구자 검색, 권한 변경, 타 사용자 삭제, 본인 삭제 |
| 미포함 | 프론트엔드 UI, 이메일 인증, OAuth2, 파일 업로드, 프로필 수정 |

### 1.4 관련 문서

| 문서 | 설명 | 위치 |
|------|------|------|
| Project_INFO.md | 프로젝트 기본 정보 및 권한 매트릭스 | 프로젝트 루트 |
| CLAUDE.md | 기술 스택 및 코드 스타일 가이드 | 프로젝트 루트 |
| Proposal.md | 프로젝트 기획서 | documents/ |
| plan.md | 구현 단계별 계획 | documents/ |
| SRS.md | 소프트웨어 요구사항 정의서 | documents/ |
| FS.md | 기능명세서 | documents/ |

---

## 2. 작업 범위 (Scope of Work)

### 2.1 작업 항목 총괄

| WBS ID | 작업 항목 | 카테고리 | 산출물 |
|--------|-----------|----------|--------|
| WBS-1 | 프로젝트 기반 설정 | 인프라 | application.yml, 공통 클래스 |
| WBS-2 | Entity & Repository 구현 | 백엔드 | Researcher 엔티티, JPA Repository |
| WBS-3 | 인증 시스템 구현 | 백엔드/보안 | JWT, Security, 회원가입/로그인 API |
| WBS-4 | 연구자 관리 API 구현 | 백엔드 | 검색, 삭제, 권한 변경 API |
| WBS-5 | 예외 처리 체계 구현 | 백엔드 | 커스텀 예외, 글로벌 핸들러 |
| WBS-6 | 통합 테스트 및 검증 | QA | API 테스트, 권한 검증 |

---

## 3. 작업 상세 (Work Breakdown Structure)

---

### WBS-1: 프로젝트 기반 설정

| 항목 | 내용 |
|------|------|
| 목표 | 애플리케이션이 PostgreSQL에 연결되어 정상 기동 |
| 선행 작업 | 없음 |
| 관련 요구사항 | NFR-02 (데이터 무결성), NFR-03 (응답 일관성) |

#### 작업 목록

| No | 작업 | 산출물 | 상세 |
|----|------|--------|------|
| 1-1 | application.yml 작성 | `src/main/resources/application.yml` | PostgreSQL 연결, JPA 설정, JWT secret/만료시간 |
| 1-2 | Permission Enum 생성 | `enums/Permission.java` | ADMIN, DM, CRA, CRC, NOT_APPROVAL |
| 1-3 | 공통 응답 클래스 생성 | `dto/ApiResponse.java` | status, message, data 필드 |
| 1-4 | BaseEntity 생성 | `entity/BaseEntity.java` | createdAt, updatedAt (JPA Auditing) |
| 1-5 | JPA Auditing 설정 | `config/JpaAuditingConfig.java` | @EnableJpaAuditing |

#### 완료 기준

- [ ] `gradlew build` 성공
- [ ] 애플리케이션 기동 시 PostgreSQL 연결 확인
- [ ] Permission Enum 5개 값 정의 완료

---

### WBS-2: Entity & Repository 구현

| 항목 | 내용 |
|------|------|
| 목표 | Researcher 테이블 생성 및 데이터 접근 계층 완성 |
| 선행 작업 | WBS-1 |
| 관련 요구사항 | NFR-02 (데이터 무결성), NFR-04 (유지보수성) |

#### 작업 목록

| No | 작업 | 산출물 | 상세 |
|----|------|--------|------|
| 2-1 | Researcher Entity 생성 | `entity/Researcher.java` | id, email, password, name, permission + BaseEntity 상속 |
| 2-2 | changePermission 메서드 구현 | `entity/Researcher.java` | Setter 대신 도메인 메서드 사용 |
| 2-3 | ResearcherRepository 생성 | `repository/ResearcherRepository.java` | findByEmail, existsByEmail, findByPermissionNotIn |

#### 완료 기준

- [ ] 기동 시 `researcher` 테이블 자동 생성 확인
- [ ] 컬럼: id(PK), email(UNIQUE), password, name, permission, created_at, updated_at

---

### WBS-3: 인증 시스템 구현

| 항목 | 내용 |
|------|------|
| 목표 | 회원가입, 로그인, JWT 발급이 동작하는 상태 |
| 선행 작업 | WBS-2 |
| 관련 요구사항 | FR-01, FR-02, NFR-01 (보안) |
| 관련 기능명세 | FS-01 (회원가입), FS-02 (로그인) |

#### 작업 목록

| No | 작업 | 산출물 | 상세 |
|----|------|--------|------|
| 3-1 | JwtTokenProvider 구현 | `security/JwtTokenProvider.java` | 토큰 생성 (ID, email, name, permission), 검증, 클레임 추출 |
| 3-2 | JwtAuthenticationFilter 구현 | `security/JwtAuthenticationFilter.java` | OncePerRequestFilter, Bearer 토큰 파싱, SecurityContext 설정 |
| 3-3 | CustomUserDetails 구현 | `security/CustomUserDetails.java` | UserDetails 구현, Researcher 정보 래핑 |
| 3-4 | CustomUserDetailsService 구현 | `security/CustomUserDetailsService.java` | UserDetailsService 구현, email 기반 조회 |
| 3-5 | SecurityConfig 구성 | `config/SecurityConfig.java` | SecurityFilterChain, BCryptPasswordEncoder, `/api/auth/**` permitAll |
| 3-6 | SignupRequest DTO | `dto/SignupRequest.java` | email(@Email), password(@NotBlank), name(@NotBlank) |
| 3-7 | LoginRequest DTO | `dto/LoginRequest.java` | email(@NotBlank), password(@NotBlank) |
| 3-8 | LoginResponse DTO | `dto/LoginResponse.java` | accessToken |
| 3-9 | AuthService 구현 | `service/AuthService.java` | signup (중복확인→BCrypt→저장), login (검증→JWT발급) |
| 3-10 | AuthController 구현 | `controller/AuthController.java` | POST /api/auth/signup, POST /api/auth/login |

#### 완료 기준

- [ ] 회원가입 → 201 Created, permission = NOT_APPROVAL
- [ ] 중복 이메일 → 409 Conflict
- [ ] 로그인 → 200 OK + accessToken 반환
- [ ] 잘못된 비밀번호 → 401 Unauthorized
- [ ] 인증 필요 API에 토큰 없이 접근 → 401

---

### WBS-4: 연구자 관리 API 구현

| 항목 | 내용 |
|------|------|
| 목표 | 권한별 검색, 삭제, 권한 변경 API 완성 |
| 선행 작업 | WBS-3 |
| 관련 요구사항 | FR-03, FR-04, FR-05, FR-06 |
| 관련 기능명세 | FS-03, FS-04, FS-05, FS-06 |

#### 작업 목록

| No | 작업 | 산출물 | 상세 |
|----|------|--------|------|
| 4-1 | ResearcherResponse DTO | `dto/ResearcherResponse.java` | id, email, name, permission (password 미포함) |
| 4-2 | PermissionUpdateRequest DTO | `dto/PermissionUpdateRequest.java` | permission (@NotNull) |
| 4-3 | searchResearchers 구현 | `service/ResearcherService.java` | ADMIN→전체, DM→ADMIN제외, CRA→ADMIN·DM제외, 나머지→403 |
| 4-4 | deleteResearcher 구현 | `service/ResearcherService.java` | ADMIN 전용, 본인 삭제 방지, 대상 존재 확인 |
| 4-5 | deleteMyAccount 구현 | `service/ResearcherService.java` | ADMIN 제외, 본인 레코드 삭제 |
| 4-6 | changePermission 구현 | `service/ResearcherService.java` | ADMIN 전용, Enum 검증, 대상 존재 확인 |
| 4-7 | ResearcherController 구현 | `controller/ResearcherController.java` | 4개 엔드포인트 매핑 |

#### 완료 기준

- [ ] ADMIN으로 GET /api/researchers → 전체 목록 반환
- [ ] DM으로 GET /api/researchers → ADMIN 제외 목록 반환
- [ ] CRA로 GET /api/researchers → ADMIN, DM 제외 목록 반환
- [ ] CRC로 GET /api/researchers → 403 Forbidden
- [ ] ADMIN으로 DELETE /api/researchers/{id} → 대상 삭제 성공
- [ ] DM으로 DELETE /api/researchers/me → 본인 삭제 성공
- [ ] ADMIN으로 DELETE /api/researchers/me → 403 Forbidden
- [ ] ADMIN으로 PATCH /api/researchers/{id}/permission → 권한 변경 성공
- [ ] DM으로 PATCH /api/researchers/{id}/permission → 403 Forbidden

---

### WBS-5: 예외 처리 체계 구현

| 항목 | 내용 |
|------|------|
| 목표 | 일관된 에러 응답 구조 구축 |
| 선행 작업 | WBS-1 (ApiResponse), WBS-3, WBS-4와 병행 가능 |
| 관련 요구사항 | NFR-03 (응답 일관성), NFR-04 (유지보수성) |

#### 작업 목록

| No | 작업 | 산출물 | 상세 |
|----|------|--------|------|
| 5-1 | ErrorCode Enum 생성 | `exception/ErrorCode.java` | 에러코드, HTTP 상태, 메시지 정의 |
| 5-2 | CustomException 생성 | `exception/CustomException.java` | ErrorCode 기반 런타임 예외 |
| 5-3 | GlobalExceptionHandler 구현 | `exception/GlobalExceptionHandler.java` | CustomException, MethodArgumentNotValidException, AccessDeniedException 처리 |

#### ErrorCode 목록

| 에러 코드 | HTTP 상태 | 메시지 |
|-----------|-----------|--------|
| VALIDATION_FAILED | 400 | 입력값이 올바르지 않습니다 |
| BAD_REQUEST | 400 | 잘못된 요청입니다 |
| INVALID_PERMISSION | 400 | 유효하지 않은 권한입니다 |
| INVALID_CREDENTIALS | 401 | 이메일 또는 비밀번호가 올바르지 않습니다 |
| INVALID_TOKEN | 401 | 유효하지 않은 토큰입니다 |
| ACCESS_DENIED | 403 | 접근 권한이 없습니다 |
| RESEARCHER_NOT_FOUND | 404 | 연구자를 찾을 수 없습니다 |
| DUPLICATE_EMAIL | 409 | 이미 사용 중인 이메일입니다 |

#### 완료 기준

- [ ] 모든 에러 응답이 `ApiResponse` 형식 (`{ status, message, data: null }`)
- [ ] 유효성 검증 실패 시 실패 필드 정보 포함
- [ ] 정의되지 않은 예외도 글로벌 핸들러에서 500으로 처리

---

### WBS-6: 통합 테스트 및 검증

| 항목 | 내용 |
|------|------|
| 목표 | 전체 기능의 정상 동작 및 권한 제어 검증 |
| 선행 작업 | WBS-1 ~ WBS-5 |

#### 테스트 시나리오

| No | 시나리오 | 검증 항목 |
|----|----------|-----------|
| T-01 | 회원가입 정상 흐름 | 201 반환, DB 저장, permission = NOT_APPROVAL |
| T-02 | 중복 이메일 가입 | 409 반환 |
| T-03 | 필수 필드 누락 가입 | 400 반환, 에러 필드 명시 |
| T-04 | 로그인 정상 흐름 | 200 반환, accessToken 포함 |
| T-05 | 잘못된 비밀번호 로그인 | 401 반환 |
| T-06 | 미존재 이메일 로그인 | 401 반환 (T-05와 동일 메시지) |
| T-07 | ADMIN 연구자 검색 | 200 반환, 전체 목록 |
| T-08 | DM 연구자 검색 | 200 반환, ADMIN 제외 목록 |
| T-09 | CRA 연구자 검색 | 200 반환, ADMIN·DM 제외 목록 |
| T-10 | CRC 연구자 검색 | 403 반환 |
| T-11 | NOT_APPROVAL 연구자 검색 | 403 반환 |
| T-12 | ADMIN 타 사용자 삭제 | 200 반환, DB에서 삭제 확인 |
| T-13 | ADMIN 본인 삭제 시도 (/{id}) | 400 반환 |
| T-14 | DM 타 사용자 삭제 시도 | 403 반환 |
| T-15 | DM 본인 삭제 | 200 반환, DB에서 삭제 확인 |
| T-16 | ADMIN 본인 삭제 시도 (/me) | 403 반환 |
| T-17 | ADMIN 권한 변경 | 200 반환, DB에서 permission 변경 확인 |
| T-18 | DM 권한 변경 시도 | 403 반환 |
| T-19 | 잘못된 permission 값 | 400 반환 |
| T-20 | 토큰 없이 인증 API 접근 | 401 반환 |
| T-21 | 만료된 토큰으로 접근 | 401 반환 |

#### 완료 기준

- [ ] T-01 ~ T-21 전체 시나리오 통과
- [ ] 모든 응답이 ApiResponse 형식 준수
- [ ] 비밀번호가 응답에 노출되지 않음

---

## 4. 산출물 총괄

### 4.1 문서 산출물

| 산출물 | 파일명 | 상태 |
|--------|--------|------|
| 프로젝트 정보 | Project_INFO.md | 완료 |
| 코드 스타일 가이드 | CLAUDE.md | 완료 |
| 프로젝트 기획서 | Proposal.md | 완료 |
| 구현 계획서 | plan.md | 완료 |
| 요구사항 정의서 | SRS.md | 완료 |
| 기능명세서 | FS.md | 완료 |
| 작업 기술서 | SOW.md | 완료 |

### 4.2 소프트웨어 산출물

| Phase | 파일 | 설명 |
|-------|------|------|
| WBS-1 | `src/main/resources/application.yml` | 애플리케이션 설정 |
| WBS-1 | `enums/Permission.java` | 권한 Enum |
| WBS-1 | `dto/ApiResponse.java` | 공통 응답 wrapper |
| WBS-1 | `entity/BaseEntity.java` | Auditing 공통 엔티티 |
| WBS-1 | `config/JpaAuditingConfig.java` | JPA Auditing 설정 |
| WBS-2 | `entity/Researcher.java` | 연구자 엔티티 |
| WBS-2 | `repository/ResearcherRepository.java` | JPA Repository |
| WBS-3 | `security/JwtTokenProvider.java` | JWT 토큰 관리 |
| WBS-3 | `security/JwtAuthenticationFilter.java` | JWT 인증 필터 |
| WBS-3 | `security/CustomUserDetails.java` | UserDetails 구현 |
| WBS-3 | `security/CustomUserDetailsService.java` | UserDetailsService 구현 |
| WBS-3 | `config/SecurityConfig.java` | Spring Security 설정 |
| WBS-3 | `dto/SignupRequest.java` | 회원가입 요청 DTO |
| WBS-3 | `dto/LoginRequest.java` | 로그인 요청 DTO |
| WBS-3 | `dto/LoginResponse.java` | 로그인 응답 DTO |
| WBS-3 | `service/AuthService.java` | 인증 서비스 |
| WBS-3 | `controller/AuthController.java` | 인증 컨트롤러 |
| WBS-4 | `dto/ResearcherSummaryResponse.java` | 연구자 목록 응답 DTO (id, name, permission) |
| WBS-4 | `dto/ResearcherResponse.java` | 연구자 상세 응답 DTO (id, email, name, permission, createdAt, updatedAt) |
| WBS-4 | `dto/PermissionUpdateRequest.java` | 권한 변경 요청 DTO |
| WBS-4 | `service/ResearcherService.java` | 연구자 관리 서비스 |
| WBS-4 | `controller/ResearcherController.java` | 연구자 관리 컨트롤러 |
| WBS-5 | `exception/ErrorCode.java` | 에러 코드 Enum |
| WBS-5 | `exception/CustomException.java` | 커스텀 예외 |
| WBS-5 | `exception/GlobalExceptionHandler.java` | 글로벌 예외 핸들러 |

---

## 5. 기술 환경

| 구분 | 상세 |
|------|------|
| Language | Java 17 (JDK 17.0.12) |
| Framework | Spring Boot 3.5.13 |
| Build Tool | Gradle |
| Database | PostgreSQL |
| ORM | Spring Data JPA (Hibernate) |
| 인증 | Spring Security + JWT (jjwt 0.12.6) |
| 검증 | Spring Boot Starter Validation |
| 유틸리티 | Lombok |
| 테스트 | Spring Boot Test, Spring Security Test |

---

## 6. 작업 의존 관계

```
WBS-1  프로젝트 기반 설정
  │
  ▼
WBS-2  Entity & Repository
  │
  ▼
WBS-3  인증 시스템 ◄──────┐
  │                       │
  ▼                       │
WBS-4  연구자 관리 API     │
  │                       │
  ▼                       │
WBS-5  예외 처리 ──────────┘ (WBS-3, 4와 병행 가능)
  │
  ▼
WBS-6  통합 테스트 및 검증
```

---

## 7. 인수 기준 (Acceptance Criteria)

### 7.1 기능 인수 기준

| ID | 기준 | 검증 방법 |
|----|------|-----------|
| AC-01 | 비로그인 사용자가 회원가입 후 NOT_APPROVAL 권한으로 저장된다 | T-01 |
| AC-02 | 로그인 시 유효한 JWT 토큰이 발급된다 | T-04 |
| AC-03 | ADMIN은 모든 연구자를 조회할 수 있다 | T-07 |
| AC-04 | DM은 ADMIN을 제외한 연구자를 조회할 수 있다 | T-08 |
| AC-05 | CRA는 ADMIN, DM을 제외한 연구자를 조회할 수 있다 | T-09 |
| AC-06 | CRC, NOT_APPROVAL은 연구자 검색이 불가하다 | T-10, T-11 |
| AC-07 | ADMIN만 타 사용자를 삭제할 수 있다 | T-12, T-14 |
| AC-08 | DM, CRA, CRC, NOT_APPROVAL은 본인 계정을 삭제할 수 있다 | T-15 |
| AC-09 | ADMIN은 본인 계정 삭제가 불가하다 | T-13, T-16 |
| AC-10 | ADMIN만 타 사용자의 권한을 변경할 수 있다 | T-17, T-18 |

### 7.2 비기능 인수 기준

| ID | 기준 | 검증 방법 |
|----|------|-----------|
| AC-11 | 비밀번호가 BCrypt로 암호화되어 DB에 저장된다 | DB 직접 확인 |
| AC-12 | API 응답에 비밀번호가 포함되지 않는다 | T-07~T-09 응답 확인 |
| AC-13 | 모든 응답이 ApiResponse 형식을 따른다 | 전체 테스트 응답 확인 |
| AC-14 | 토큰 없이 인증 API 접근 시 401 반환 | T-20 |
| AC-15 | 만료된 토큰으로 접근 시 401 반환 | T-21 |