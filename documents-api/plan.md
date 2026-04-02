# 구현 계획 — Researcher Module API

## 현재 상태

- Spring Boot 프로젝트 초기 생성 완료 (`TestappApplication.java`만 존재)
- `build.gradle`에 의존성 추가 완료
- `application.properties` 미생성

---

## Phase 1: 프로젝트 기반 설정

> 목표: 애플리케이션이 PostgreSQL에 연결되어 정상 기동되는 상태

### 1-1. application.yml 작성
- PostgreSQL 연결 정보 (url, username, password)
- JPA 설정 (ddl-auto, show-sql, naming-strategy)
- JWT 설정 (secret key, expiration time)
- 파일: `src/main/resources/application.yml`

### 1-2. 공통 클래스 생성
- `enums/Permission.java` — ADMIN, DM, CRA, CRC, NOT_APPROVAL
- `dto/ApiResponse.java` — 공통 응답 wrapper
- `entity/BaseEntity.java` — createdAt, updatedAt Auditing
- `config/JpaAuditingConfig.java` — `@EnableJpaAuditing`

**완료 기준**: `./gradlew build` 성공, 애플리케이션 기동 시 DB 연결 확인

---

## Phase 2: Entity & Repository

> 목표: Researcher 테이블 생성 및 데이터 접근 계층 완성

### 2-1. Researcher Entity
- 파일: `entity/Researcher.java`
- 필드: `id`, `email`, `password`, `name`, `permission`, `createdAt`, `updatedAt`
- `BaseEntity` 상속
- `changePermission(Permission)` 메서드

### 2-2. ResearcherRepository
- 파일: `repository/ResearcherRepository.java`
- 메서드:
  - `findByEmail(String email)` — 로그인, 중복 확인
  - `existsByEmail(String email)` — 회원가입 중복 체크
  - `findByPermissionNotIn(List<Permission>)` — 권한별 검색 필터링

**완료 기준**: 기동 시 `researcher` 테이블 자동 생성 확인

---

## Phase 3: 인증 (Auth)

> 목표: 회원가입 / 로그인 / JWT 발급이 동작하는 상태

### 3-1. Security 기반
- `security/JwtTokenProvider.java` — 토큰 생성, 검증, 클레임 추출
- `security/JwtAuthenticationFilter.java` — OncePerRequestFilter, SecurityContext 설정
- `security/CustomUserDetails.java` — UserDetails 구현
- `security/CustomUserDetailsService.java` — UserDetailsService 구현
- `config/SecurityConfig.java` — SecurityFilterChain, BCryptPasswordEncoder, 공개 API 설정

### 3-2. Auth API
- `dto/SignupRequest.java` — email, password, name (검증 포함)
- `dto/LoginRequest.java` — email, password
- `dto/LoginResponse.java` — accessToken
- `service/AuthService.java` — signup, login 로직
- `controller/AuthController.java`
  - `POST /api/auth/signup` — 회원가입 (NOT_APPROVAL 부여)
  - `POST /api/auth/login` — 로그인 (JWT 반환)

**완료 기준**: Postman 등으로 회원가입 → 로그인 → JWT 토큰 수신 확인

---

## Phase 4: 연구자 관리 API

> 목표: 권한별 검색, 삭제, 권한 변경 API 완성

### 4-1. DTO
- `dto/ResearcherSummaryResponse.java` — id, name, permission (목록 조회용)
- `dto/ResearcherResponse.java` — id, email, name, permission, createdAt, updatedAt (상세 조회용)
- `dto/PermissionUpdateRequest.java` — permission

### 4-2. Service
- `service/ResearcherService.java`
  - `searchResearchers(Permission currentUserPermission)` — 권한별 필터링 조회
    - ADMIN: 전체 조회
    - DM: ADMIN 제외
    - CRA: ADMIN, DM 제외
    - CRC, NOT_APPROVAL: 조회 불가 (403)
  - `deleteResearcher(Long targetId)` — ADMIN 전용, 타 사용자 삭제
  - `deleteMyAccount(Long myId)` — 본인 계정 삭제 (DM, CRA, CRC, NOT_APPROVAL)
  - `changePermission(Long targetId, Permission newPermission)` — ADMIN 전용

### 4-3. Controller
- `controller/ResearcherController.java`
  - `GET /api/researchers` — 연구자 검색 (목록, 요약 정보)
  - `GET /api/researchers/{id}` — 연구자 상세 조회
  - `DELETE /api/researchers/{id}` — 타 사용자 삭제 (ADMIN)
  - `DELETE /api/researchers/me` — 본인 삭제
  - `PATCH /api/researchers/{id}/permission` — 권한 변경 (ADMIN)

**완료 기준**: 각 권한별 API 호출 시 정상 응답 및 권한 제한 동작 확인

---

## Phase 5: 예외 처리

> 목표: 일관된 에러 응답 구조

### 5-1. 커스텀 예외
- `exception/CustomException.java` — 공통 비즈니스 예외
- `exception/ErrorCode.java` — enum (코드, 메시지, HTTP 상태)
  - `DUPLICATE_EMAIL(409)`, `RESEARCHER_NOT_FOUND(404)`, `INVALID_CREDENTIALS(401)`, `ACCESS_DENIED(403)` 등

### 5-2. 글로벌 핸들러
- `exception/GlobalExceptionHandler.java` — `@RestControllerAdvice`
  - `CustomException` 처리
  - `MethodArgumentNotValidException` 처리 (Validation 에러)
  - `AccessDeniedException` 처리

**완료 기준**: 잘못된 요청, 권한 없는 접근 등에서 통일된 JSON 에러 응답 반환

---

## 구현 순서 요약

```
Phase 1  프로젝트 기반 설정        application.yml, 공통 클래스
  ↓
Phase 2  Entity & Repository     Researcher 엔티티, DB 테이블
  ↓
Phase 3  인증 (Auth)              JWT, Security, 회원가입/로그인
  ↓
Phase 4  연구자 관리 API           검색, 삭제, 권한 변경
  ↓
Phase 5  예외 처리                 커스텀 예외, 글로벌 핸들러
```

## 생성 파일 목록

| Phase | 파일 경로 |
|-------|----------|
| 1 | `src/main/resources/application.yml` |
| 1 | `enums/Permission.java` |
| 1 | `dto/ApiResponse.java` |
| 1 | `entity/BaseEntity.java` |
| 1 | `config/JpaAuditingConfig.java` |
| 2 | `entity/Researcher.java` |
| 2 | `repository/ResearcherRepository.java` |
| 3 | `security/JwtTokenProvider.java` |
| 3 | `security/JwtAuthenticationFilter.java` |
| 3 | `security/CustomUserDetails.java` |
| 3 | `security/CustomUserDetailsService.java` |
| 3 | `config/SecurityConfig.java` |
| 3 | `dto/SignupRequest.java` |
| 3 | `dto/LoginRequest.java` |
| 3 | `dto/LoginResponse.java` |
| 3 | `service/AuthService.java` |
| 3 | `controller/AuthController.java` |
| 4 | `dto/ResearcherSummaryResponse.java` |
| 4 | `dto/ResearcherResponse.java` |
| 4 | `dto/PermissionUpdateRequest.java` |
| 4 | `service/ResearcherService.java` |
| 4 | `controller/ResearcherController.java` |
| 5 | `exception/ErrorCode.java` |
| 5 | `exception/CustomException.java` |
| 5 | `exception/GlobalExceptionHandler.java` |