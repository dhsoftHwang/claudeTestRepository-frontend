# Daily Progress — 2026-04-01

## Researcher Module API

| 항목 | 내용 |
|------|------|
| 작성일 | 2026-04-01 |
| 작업자 | Claude Code (AI Pair Programming) |
| 작업 범위 | WBS-1 ~ WBS-6 (전체) |
| 결과 | 전체 API 구현 및 통합 테스트 21건 통과 |

---

## 1. 완료된 작업

### WBS-1: 프로젝트 기반 설정

| 작업 | 산출물 | 상태 |
|------|--------|:----:|
| application.yaml 작성 | `src/main/resources/application.yaml` | 완료 |
| PostgreSQL 연결 확인 | localhost:5432/testapp (v16.13) | 완료 |
| Permission Enum 생성 | `enums/Permission.java` | 완료 |
| ApiResponse 클래스 생성 | `dto/ApiResponse.java` | 완료 |
| BaseEntity 생성 | `entity/BaseEntity.java` | 완료 |
| JPA Auditing 설정 | `config/JpaAuditingConfig.java` | 완료 |
| build.gradle 수정 | mysql-connector-j → postgresql 드라이버 변경 | 완료 |

### WBS-2: Entity & Repository

| 작업 | 산출물 | 상태 |
|------|--------|:----:|
| Researcher Entity | `entity/Researcher.java` | 완료 |
| ResearcherRepository | `repository/ResearcherRepository.java` | 완료 |
| researcher 테이블 생성 | PostgreSQL DDL + 샘플 데이터 | 완료 |

### WBS-3: 인증 시스템

| 작업 | 산출물 | 상태 |
|------|--------|:----:|
| JwtTokenProvider | `security/JwtTokenProvider.java` | 완료 |
| JwtAuthenticationFilter | `security/JwtAuthenticationFilter.java` | 완료 |
| CustomUserDetails | `security/CustomUserDetails.java` | 완료 |
| CustomUserDetailsService | `security/CustomUserDetailsService.java` | 완료 |
| SecurityConfig | `config/SecurityConfig.java` | 완료 |
| SignupRequest DTO | `dto/SignupRequest.java` | 완료 |
| LoginRequest DTO | `dto/LoginRequest.java` | 완료 |
| LoginResponse DTO | `dto/LoginResponse.java` | 완료 |
| AuthService | `service/AuthService.java` | 완료 |
| AuthController | `controller/AuthController.java` | 완료 |

### WBS-4: 연구자 관리 API

| 작업 | 산출물 | 상태 |
|------|--------|:----:|
| ResearcherSummaryResponse DTO | `dto/ResearcherSummaryResponse.java` | 완료 |
| ResearcherResponse DTO | `dto/ResearcherResponse.java` | 완료 |
| PermissionUpdateRequest DTO | `dto/PermissionUpdateRequest.java` | 완료 |
| ResearcherService | `service/ResearcherService.java` | 완료 |
| ResearcherController | `controller/ResearcherController.java` | 완료 |

### WBS-5: 예외 처리 체계

| 작업 | 산출물 | 상태 |
|------|--------|:----:|
| ErrorCode Enum | `exception/ErrorCode.java` | 완료 |
| CustomException | `exception/CustomException.java` | 완료 |
| GlobalExceptionHandler | `exception/GlobalExceptionHandler.java` | 완료 |
| Service 계층 CustomException 적용 | AuthService, ResearcherService | 완료 |

### WBS-6: 통합 테스트 및 검증

| 작업 | 상태 |
|------|:----:|
| T-01 ~ T-21 전체 시나리오 자동 테스트 | 21/21 통과 |
| API 간 모순/오류 점검 | 이슈 없음 |

---

## 2. 구현된 API 목록

| Method | Endpoint | 설명 | 접근 권한 |
|--------|----------|------|-----------|
| POST | `/api/auth/signup` | 회원가입 (NOT_APPROVAL 부여) | 비로그인 |
| POST | `/api/auth/login` | 로그인 (JWT 발급) | 비로그인 |
| GET | `/api/researchers` | 연구자 목록 조회 (요약: id, name, permission) | ADMIN, DM, CRA |
| GET | `/api/researchers/{id}` | 연구자 상세 조회 (전체 정보) | 인증된 모든 사용자 |
| DELETE | `/api/researchers/{id}` | 타 사용자 삭제 | ADMIN |
| DELETE | `/api/researchers/me` | 본인 계정 삭제 | DM, CRA, CRC, NOT_APPROVAL |
| PATCH | `/api/researchers/{id}/permission` | 권한 변경 | ADMIN |

---

## 3. 통합 테스트 결과 (T-01 ~ T-21)

### 인증 흐름 (T-01 ~ T-06)

| ID | 시나리오 | 기대값 | 결과 |
|----|----------|--------|:----:|
| T-01 | 회원가입 정상 | 201 | PASS |
| T-02 | 중복 이메일 가입 | 409 | PASS |
| T-03 | 필수 필드 누락 가입 | 400 | PASS |
| T-04 | 로그인 정상 (accessToken 포함) | 200 | PASS |
| T-05 | 잘못된 비밀번호 로그인 | 401 | PASS |
| T-06 | 미존재 이메일 로그인 (T-05와 동일 메시지) | 401 | PASS |

### 검색 권한 (T-07 ~ T-11)

| ID | 시나리오 | 기대값 | 결과 |
|----|----------|--------|:----:|
| T-07 | ADMIN 연구자 검색 → 전체 목록 | 200 | PASS |
| T-08 | DM 연구자 검색 → ADMIN 제외 | 200 | PASS |
| T-09 | CRA 연구자 검색 → ADMIN, DM 제외 | 200 | PASS |
| T-10 | CRC 연구자 검색 → 접근 거부 | 403 | PASS |
| T-11 | NOT_APPROVAL 연구자 검색 → 접근 거부 | 403 | PASS |

### 삭제 권한 (T-12 ~ T-16)

| ID | 시나리오 | 기대값 | 결과 |
|----|----------|--------|:----:|
| T-12 | ADMIN 타 사용자 삭제 | 200 | PASS |
| T-13 | ADMIN 본인 삭제 시도 (/{id}) | 400 | PASS |
| T-14 | DM 타 사용자 삭제 시도 | 403 | PASS |
| T-15 | DM 본인 삭제 (/me) | 200 | PASS |
| T-16 | ADMIN 본인 삭제 시도 (/me) | 403 | PASS |

### 권한 변경 (T-17 ~ T-19)

| ID | 시나리오 | 기대값 | 결과 |
|----|----------|--------|:----:|
| T-17 | ADMIN 권한 변경 | 200 | PASS |
| T-18 | DM 권한 변경 시도 | 403 | PASS |
| T-19 | 잘못된 permission 값 | 400 | PASS |

### 토큰 검증 (T-20 ~ T-21)

| ID | 시나리오 | 기대값 | 결과 |
|----|----------|--------|:----:|
| T-20 | 토큰 없이 인증 API 접근 | 401 | PASS |
| T-21 | 위조 토큰으로 접근 | 401 | PASS |

---

## 4. 생성된 파일 목록 (24개)

### 설정 (2개)
- `src/main/resources/application.yaml`
- `config/JpaAuditingConfig.java`

### 보안 (5개)
- `config/SecurityConfig.java`
- `security/JwtTokenProvider.java`
- `security/JwtAuthenticationFilter.java`
- `security/CustomUserDetails.java`
- `security/CustomUserDetailsService.java`

### Entity / Repository (3개)
- `entity/BaseEntity.java`
- `entity/Researcher.java`
- `repository/ResearcherRepository.java`

### DTO (7개)
- `dto/ApiResponse.java`
- `dto/SignupRequest.java`
- `dto/LoginRequest.java`
- `dto/LoginResponse.java`
- `dto/ResearcherSummaryResponse.java`
- `dto/ResearcherResponse.java`
- `dto/PermissionUpdateRequest.java`

### Service / Controller (4개)
- `service/AuthService.java`
- `service/ResearcherService.java`
- `controller/AuthController.java`
- `controller/ResearcherController.java`

### 예외 처리 (3개)
- `exception/ErrorCode.java`
- `exception/CustomException.java`
- `exception/GlobalExceptionHandler.java`

---

## 5. 문서 업데이트 내역

| 문서 | 변경 사항 |
|------|-----------|
| `CLAUDE.md` | DB를 PostgreSQL로 변경, table.md 추가, DTO 구분(Summary/Detail) 반영, "이제" 텍스트 제거 |
| `Project_INFO.md` | DB를 PostgreSQL로 변경, 상세 조회 API 추가, Permission Matrix에 Login/Detail 추가, Data Model/Project Structure 섹션 신규 |
| `documents/FS.md` | v1.1, FS-03-2(상세 조회) 전체 추가, FS-03 응답에서 email 제거, 비즈니스 규칙/에러 코드 총괄 업데이트 |
| `documents/SRS.md` | v1.1, API-03-2 추가, 요구사항 추적 매트릭스에 FR-03-2 추가 |
| `documents/plan.md` | ResearcherSummaryResponse 추가, 상세 조회 엔드포인트 추가, 생성 파일 목록 업데이트 |
| `documents/SOW.md` | v1.1, 소프트웨어 산출물에 ResearcherSummaryResponse 추가 |
| `documents/Proposal.md` | 시스템 구조 다이어그램에 상세 조회 추가, API 테이블 업데이트 |
| `documents/table.md` | 신규 작성 — 테이블 DDL, Enum, Entity 매핑, DTO 정의 |

---

## 6. 발견 및 수정한 버그

| 버그 | 원인 | 수정 내용 |
|------|------|-----------|
| 401 응답 body에 `"data": "null"` (문자열) | SecurityConfig의 authenticationEntryPoint에서 `Map.of("data", "null")` 사용 | `ApiResponse` 객체로 교체하여 `"data": null` 반환 |
| 샘플 데이터 BCrypt 해시 불일치 | 직접 SQL로 삽입한 해시가 `password123`과 매칭 안됨 | signup API를 통해 정상 해싱된 데이터로 재생성 |

---

## 7. 기술 환경 확인

| 항목 | 확인 결과 |
|------|-----------|
| Java | JDK 17.0.12 (`C:\Program Files\Java\jdk-17`) |
| Spring Boot | 3.5.13 |
| Gradle | 8.14.4 |
| PostgreSQL | 16.13 (localhost:5432, user: postgres) |
| Database | testapp |
| Build | `gradlew.bat build` 성공 |
| Boot Run | 정상 기동 (port 8080, ~1.8s) |