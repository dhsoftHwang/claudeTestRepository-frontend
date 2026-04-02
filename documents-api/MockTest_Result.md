# MockMvc 테스트 실행 결과

## Researcher Module API

| 항목 | 내용 |
|------|------|
| 실행일시 | 2026-04-02 10:31 (KST) |
| 실행환경 | Windows 10, JDK 17, Gradle 8.14.4 |
| DB | H2 인메모리 (test 프로파일) |
| 총 테스트 | **42건** |
| 성공 | **42건** |
| 실패 | **0건** |
| 스킵 | **0건** |
| 총 소요시간 | ~10초 |

---

## 1. 전체 결과 요약

```
BUILD SUCCESSFUL

Phase 1: 단위 테스트 (Unit)      — 14/14 PASSED
Phase 2: 통합 테스트 (Integration) —  6/6  PASSED
Phase 3: API 테스트 (MockMvc)     — 21/21 PASSED
기본 (contextLoads)               —  1/1  PASSED
──────────────────────────────────────────────
합계                               42/42 ALL PASSED
```

---

## 2. Phase 1: 단위 테스트 결과 (14건)

### 2.1 AuthServiceTest (6건) — 0.363s

| ID | 테스트명 | 소요시간 | 결과 |
|----|----------|:--------:|:----:|
| U-01 | 회원가입 정상 - permission이 NOT_APPROVAL로 저장 | 0.003s | PASS |
| U-02 | 중복 이메일 회원가입 - DUPLICATE_EMAIL 예외 | 0.329s | PASS |
| U-03 | 회원가입 시 비밀번호 BCrypt 암호화 확인 | 0.011s | PASS |
| U-04 | 로그인 정상 - accessToken 반환 | 0.005s | PASS |
| U-05 | 미존재 이메일 로그인 - INVALID_CREDENTIALS 예외 | 0.005s | PASS |
| U-06 | 잘못된 비밀번호 로그인 - INVALID_CREDENTIALS 예외 | 0.004s | PASS |

### 2.2 ResearcherServiceTest (8건) — 0.015s

| ID | 테스트명 | 소요시간 | 결과 |
|----|----------|:--------:|:----:|
| U-07 | ADMIN 검색 - findAll 호출 | 0.001s | PASS |
| U-08 | DM 검색 - ADMIN 제외 조회 | 0.001s | PASS |
| U-09 | CRA 검색 - ADMIN, DM 제외 조회 | 0.002s | PASS |
| U-10 | CRC 검색 - ACCESS_DENIED 예외 | 0.002s | PASS |
| U-11 | ADMIN 타 사용자 삭제 - 정상 | 0.002s | PASS |
| U-12 | ADMIN 자기 자신 삭제 - BAD_REQUEST 예외 | 0.001s | PASS |
| U-13 | DM 본인 삭제 - 정상 | 0.002s | PASS |
| U-14 | ADMIN 권한 변경 - 정상 | 0.001s | PASS |

---

## 3. Phase 2: 통합 테스트 결과 (6건)

### 3.1 ResearcherRepositoryTest (6건) — 0.072s

| ID | 테스트명 | 소요시간 | 결과 |
|----|----------|:--------:|:----:|
| I-01 | 연구자 저장 - ID 자동 생성, 필드 일치 | 0.012s | PASS |
| I-02 | 이메일 조회 - 존재하는 이메일 | 0.010s | PASS |
| I-03 | 이메일 조회 - 존재하지 않는 이메일 | 0.009s | PASS |
| I-04 | 이메일 존재 여부 확인 | 0.009s | PASS |
| I-05 | ADMIN 제외 조회 | 0.019s | PASS |
| I-06 | ADMIN + DM 제외 조회 | 0.011s | PASS |

---

## 4. Phase 3: API 테스트 결과 (21건)

### 4.1 AuthControllerTest — T-01 ~ T-06 (6건) — 0.710s

| ID | 테스트명 | API | 기대 | 실제 | 소요시간 | 결과 |
|----|----------|-----|:----:|:----:|:--------:|:----:|
| T-01 | 회원가입 정상 | POST /api/auth/signup | 201 | 201 | 0.088s | PASS |
| T-02 | 중복 이메일 | POST /api/auth/signup | 409 | 409 | 0.300s | PASS |
| T-03 | 필수 필드 누락 | POST /api/auth/signup | 400 | 400 | 0.051s | PASS |
| T-04 | 로그인 정상 | POST /api/auth/login | 200 | 200 | 0.126s | PASS |
| T-05 | 잘못된 비밀번호 | POST /api/auth/login | 401 | 401 | 0.086s | PASS |
| T-06 | 미존재 이메일 | POST /api/auth/login | 401 | 401 | 0.055s | PASS |

### 4.2 ResearcherSearchTest — T-07 ~ T-11 (5건) — 1.286s

| ID | 테스트명 | API | 기대 | 실제 | 소요시간 | 결과 |
|----|----------|-----|:----:|:----:|:--------:|:----:|
| T-07 | ADMIN 검색 (전체) | GET /api/researchers | 200 | 200 | 0.259s | PASS |
| T-08 | DM 검색 (ADMIN 제외) | GET /api/researchers | 200 | 200 | 0.248s | PASS |
| T-09 | CRA 검색 (ADMIN,DM 제외) | GET /api/researchers | 200 | 200 | 0.277s | PASS |
| T-10 | CRC 검색 거부 | GET /api/researchers | 403 | 403 | 0.251s | PASS |
| T-11 | NOT_APPROVAL 검색 거부 | GET /api/researchers | 403 | 403 | 0.247s | PASS |

### 4.3 ResearcherDeleteTest — T-12 ~ T-16 (5건) — 0.891s

| ID | 테스트명 | API | 기대 | 실제 | 소요시간 | 결과 |
|----|----------|-----|:----:|:----:|:--------:|:----:|
| T-12 | ADMIN 타삭제 | DELETE /api/researchers/{id} | 200 | 200 | 0.169s | PASS |
| T-13 | ADMIN 자기삭제 | DELETE /api/researchers/{id} | 400 | 400 | 0.168s | PASS |
| T-14 | DM 타삭제 거부 | DELETE /api/researchers/{id} | 403 | 403 | 0.171s | PASS |
| T-15 | DM 본인삭제 | DELETE /api/researchers/me | 200 | 200 | 0.198s | PASS |
| T-16 | ADMIN /me 삭제 거부 | DELETE /api/researchers/me | 403 | 403 | 0.184s | PASS |

### 4.4 ResearcherPermissionTest — T-17 ~ T-19 (3건) — 0.513s

| ID | 테스트명 | API | 기대 | 실제 | 소요시간 | 결과 |
|----|----------|-----|:----:|:----:|:--------:|:----:|
| T-17 | ADMIN 권한변경 | PATCH /api/researchers/{id}/permission | 200 | 200 | 0.169s | PASS |
| T-18 | DM 권한변경 거부 | PATCH /api/researchers/{id}/permission | 403 | 403 | 0.174s | PASS |
| T-19 | 잘못된 권한값 | PATCH /api/researchers/{id}/permission | 400 | 400 | 0.169s | PASS |

### 4.5 TokenValidationTest — T-20 ~ T-21 (2건) — 0.004s

| ID | 테스트명 | API | 기대 | 실제 | 소요시간 | 결과 |
|----|----------|-----|:----:|:----:|:--------:|:----:|
| T-20 | 토큰 없이 접근 | GET /api/researchers | 401 | 401 | 0.002s | PASS |
| T-21 | 위조 토큰 | GET /api/researchers | 401 | 401 | 0.002s | PASS |

---

## 5. 기본 테스트 (1건)

### 5.1 TestappApplicationTests — 0.323s

| 테스트명 | 소요시간 | 결과 |
|----------|:--------:|:----:|
| contextLoads() | 0.323s | PASS |

---

## 6. Phase별 소요시간 분석

| Phase | 테스트 수 | 소요시간 | 비고 |
|-------|:--------:|:--------:|------|
| Phase 1: 단위 (Mockito) | 14 | 0.378s | Repository Mock, DB 미사용 |
| Phase 2: 통합 (DataJpaTest) | 6 | 0.072s | H2 인메모리 DB |
| Phase 3: API (MockMvc) | 21 | 3.404s | Spring 전체 컨텍스트 + Security |
| 기본 | 1 | 0.323s | 컨텍스트 로드 확인 |
| **합계** | **42** | **~4.2s** | |

> Phase 3(API)이 전체의 약 81%를 차지한다. Spring Security + JWT 토큰 생성/검증 + DB I/O가 포함되기 때문이다.

---

## 7. 검증 커버리지 매핑

| 기능 ID | 기능명 | 단위 테스트 | 통합 테스트 | API 테스트 |
|---------|--------|:-----------:|:-----------:|:----------:|
| FS-01 | 회원가입 | U-01, U-02, U-03 | I-01, I-04 | T-01, T-02, T-03 |
| FS-02 | 로그인 | U-04, U-05, U-06 | I-02, I-03 | T-04, T-05, T-06 |
| FS-03 | 연구자 검색 | U-07, U-08, U-09, U-10 | I-05, I-06 | T-07, T-08, T-09, T-10, T-11 |
| FS-04 | 타 사용자 삭제 | U-11, U-12 | - | T-12, T-13, T-14 |
| FS-05 | 본인 계정 삭제 | U-13 | - | T-15, T-16 |
| FS-06 | 권한 변경 | U-14 | - | T-17, T-18, T-19 |
| 공통 | 토큰 검증 | - | - | T-20, T-21 |

---

## 8. 실행 명령어

```bash
# 전체 테스트 (Java 17 필요)
JAVA_HOME="/c/Program Files/Java/jdk-17" ./gradlew clean test

# Windows
set JAVA_HOME=C:\Program Files\Java\jdk-17
gradlew.bat clean test

# HTML 리포트 확인
build/reports/tests/test/index.html
```