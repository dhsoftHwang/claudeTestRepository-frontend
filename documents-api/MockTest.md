# MockMvc 통합 테스트 문서

## Researcher Module API

| 항목 | 내용 |
|------|------|
| 문서 버전 | 2.0 |
| 작성일 | 2026-04-02 |
| 테스트 프레임워크 | SpringBootTest + MockMvc + Mockito |
| 총 테스트 수 | 41건 (단위 14건 + 통합 6건 + API 21건) |

---

## 1. 테스트 전략 개요

테스트를 **3단계**로 나누어 순차적으로 진행한다. 하위 계층의 테스트가 통과해야 상위 계층 테스트의 신뢰성이 보장된다.

```
Phase 1: 단위 테스트 (Unit Test)
  └─ Service Layer — Mockito로 Repository Mock
       ├─ AuthServiceTest (6건)
       └─ ResearcherServiceTest (8건)
            │
Phase 2: 통합 테스트 (Integration Test)
  └─ Repository + JPA — H2 인메모리 DB 실제 연동
       └─ ResearcherRepositoryTest (6건)
            │
Phase 3: API 테스트 (API Test)
  └─ Controller + Security + MockMvc — 전체 스택
       ├─ AuthControllerTest (T-01 ~ T-06, 6건)
       ├─ ResearcherSearchTest (T-07 ~ T-11, 5건)
       ├─ ResearcherDeleteTest (T-12 ~ T-16, 5건)
       ├─ ResearcherPermissionTest (T-17 ~ T-19, 3건)
       └─ TokenValidationTest (T-20 ~ T-21, 2건)
```

---

## 2. 테스트 환경 구성

### 2.1 의존성

```groovy
// build.gradle
testImplementation 'org.springframework.boot:spring-boot-starter-test'  // 기존
testImplementation 'org.springframework.security:spring-security-test'  // 기존
testRuntimeOnly 'org.junit.platform:junit-platform-launcher'            // 기존
testRuntimeOnly 'com.h2database:h2'                                     // 추가
```

### 2.2 테스트 프로파일 (application-test.yaml)

```yaml
spring:
  datasource:
    url: jdbc:h2:mem:testdb;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=false
    driver-class-name: org.h2.Driver
    username: sa
    password:
  jpa:
    hibernate:
      ddl-auto: create-drop
    show-sql: true
    properties:
      hibernate:
        format_sql: true
    database-platform: org.hibernate.dialect.H2Dialect

jwt:
  secret: ZGhzb2Z0LXRlc3RhcHAtand0LXNlY3JldC1rZXktMjAyNi0wNC0wMS1yZXNlYXJjaGVyLW1vZHVsZQ==
  expiration: 3600000
```

### 2.3 테스트 데이터 셋업

인증 필요 테스트에서 사용하는 공통 데이터:

| 사용자 | email | permission | 용도 |
|--------|-------|------------|------|
| Admin | admin@test.com | ADMIN | 관리자 권한 테스트 |
| DM | dm@test.com | DM | DM 권한 테스트 |
| CRA | cra@test.com | CRA | CRA 권한 테스트 |
| CRC | crc@test.com | CRC | CRC 권한 테스트 |
| New | new@test.com | NOT_APPROVAL | 미승인 사용자 테스트 |
| Del | del@test.com | NOT_APPROVAL | 삭제 대상 테스트 |

> 비밀번호는 모두 `pw123`, `PasswordEncoder`로 BCrypt 해싱 저장.
> JWT 토큰은 `JwtTokenProvider.createToken()`으로 직접 생성.

---

## 3. Phase 1: 단위 테스트 (Unit Test)

### 3.1 개요

| 항목 | 내용 |
|------|------|
| 목적 | Service 비즈니스 로직의 정확성을 격리 검증 |
| 어노테이션 | `@ExtendWith(MockitoExtension.class)` |
| Mock 대상 | `ResearcherRepository`, `PasswordEncoder`, `JwtTokenProvider` |
| DB 사용 | 없음 (Mock) |
| 테스트 수 | 14건 |

### 3.2 AuthServiceTest (6건)

**클래스**: `src/test/java/.../service/AuthServiceTest.java`

| ID | 테스트 메서드 | 설명 | 검증 항목 |
|----|-------------|------|-----------|
| U-01 | `signup_정상_회원가입` | 유효한 요청으로 회원가입 | `researcherRepository.save()` 호출, permission=NOT_APPROVAL |
| U-02 | `signup_중복이메일_예외` | 이미 존재하는 이메일 | `CustomException(DUPLICATE_EMAIL)` 발생 |
| U-03 | `signup_비밀번호_암호화_확인` | 비밀번호가 BCrypt로 해싱되는지 | `passwordEncoder.encode()` 호출 확인 |
| U-04 | `login_정상_토큰반환` | 올바른 인증 정보 | `LoginResponse.accessToken` 반환 |
| U-05 | `login_미존재이메일_예외` | DB에 없는 이메일 | `CustomException(INVALID_CREDENTIALS)` 발생 |
| U-06 | `login_잘못된비밀번호_예외` | 비밀번호 불일치 | `CustomException(INVALID_CREDENTIALS)` 발생 |

**테스트 코드 구조**:
```java
@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @InjectMocks private AuthService authService;
    @Mock private ResearcherRepository researcherRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private JwtTokenProvider jwtTokenProvider;

    @Test
    void signup_정상_회원가입() {
        // given
        SignupRequest request = createSignupRequest("test@test.com", "pw123", "Test");
        when(researcherRepository.existsByEmail(anyString())).thenReturn(false);
        when(passwordEncoder.encode(anyString())).thenReturn("encodedPw");

        // when
        authService.signup(request);

        // then
        verify(researcherRepository).save(argThat(r ->
            r.getPermission() == Permission.NOT_APPROVAL
        ));
    }
}
```

### 3.3 ResearcherServiceTest (8건)

**클래스**: `src/test/java/.../service/ResearcherServiceTest.java`

| ID | 테스트 메서드 | 설명 | 검증 항목 |
|----|-------------|------|-----------|
| U-07 | `search_ADMIN_전체조회` | ADMIN이 검색 | `findAll()` 호출 |
| U-08 | `search_DM_ADMIN제외` | DM이 검색 | `findByPermissionNotIn([ADMIN])` 호출 |
| U-09 | `search_CRA_ADMIN_DM제외` | CRA가 검색 | `findByPermissionNotIn([ADMIN, DM])` 호출 |
| U-10 | `search_CRC_접근거부` | CRC가 검색 시도 | `CustomException(ACCESS_DENIED)` 발생 |
| U-11 | `deleteResearcher_ADMIN_타삭제_정상` | ADMIN이 타 사용자 삭제 | `delete()` 호출 확인 |
| U-12 | `deleteResearcher_ADMIN_자기삭제_예외` | ADMIN이 자기 ID로 삭제 | `CustomException(BAD_REQUEST)` 발생 |
| U-13 | `deleteMyAccount_DM_정상` | DM이 본인 삭제 | `delete()` 호출 확인 |
| U-14 | `changePermission_ADMIN_정상` | ADMIN이 권한 변경 | `target.changePermission()` 실행 확인 |

**테스트 코드 구조**:
```java
@ExtendWith(MockitoExtension.class)
class ResearcherServiceTest {

    @InjectMocks private ResearcherService researcherService;
    @Mock private ResearcherRepository researcherRepository;

    @Test
    void search_CRC_접근거부() {
        // when & then
        assertThrows(CustomException.class, () ->
            researcherService.searchResearchers(Permission.CRC)
        );
    }
}
```

---

## 4. Phase 2: 통합 테스트 (Integration Test)

### 4.1 개요

| 항목 | 내용 |
|------|------|
| 목적 | Repository + JPA + H2 DB 실제 연동 검증 |
| 어노테이션 | `@DataJpaTest` + `@ActiveProfiles("test")` |
| DB | H2 인메모리 (create-drop) |
| 테스트 수 | 6건 |

### 4.2 ResearcherRepositoryTest (6건)

**클래스**: `src/test/java/.../repository/ResearcherRepositoryTest.java`

| ID | 테스트 메서드 | 설명 | 검증 항목 |
|----|-------------|------|-----------|
| I-01 | `save_연구자_저장` | Researcher 엔티티 저장 | ID 자동 생성, 필드 일치 |
| I-02 | `findByEmail_존재하는_이메일` | 이메일로 조회 | Optional에 값 존재 |
| I-03 | `findByEmail_존재하지않는_이메일` | 없는 이메일로 조회 | Optional.empty() |
| I-04 | `existsByEmail_존재여부_확인` | 이메일 존재 여부 | true/false 반환 |
| I-05 | `findByPermissionNotIn_권한_필터링` | ADMIN 제외 조회 | ADMIN 미포함 확인 |
| I-06 | `findByPermissionNotIn_ADMIN_DM_제외` | ADMIN+DM 제외 조회 | ADMIN, DM 미포함 확인 |

**테스트 코드 구조**:
```java
@DataJpaTest
@ActiveProfiles("test")
class ResearcherRepositoryTest {

    @Autowired private ResearcherRepository researcherRepository;

    @BeforeEach
    void setUp() {
        researcherRepository.save(Researcher.builder()
            .email("admin@test.com").password("enc").name("Admin")
            .permission(Permission.ADMIN).build());
        researcherRepository.save(Researcher.builder()
            .email("dm@test.com").password("enc").name("DM")
            .permission(Permission.DM).build());
        // ... CRA, CRC, NOT_APPROVAL
    }

    @Test
    void findByPermissionNotIn_권한_필터링() {
        List<Researcher> result = researcherRepository
            .findByPermissionNotIn(List.of(Permission.ADMIN));
        assertThat(result).noneMatch(r -> r.getPermission() == Permission.ADMIN);
    }
}
```

---

## 5. Phase 3: API 테스트 (MockMvc)

### 5.1 개요

| 항목 | 내용 |
|------|------|
| 목적 | HTTP 요청 → Controller → Service → Repository 전체 스택 검증 |
| 어노테이션 | `@SpringBootTest` + `@AutoConfigureMockMvc` + `@ActiveProfiles("test")` |
| 격리 | `@Transactional` (자동 롤백) |
| DB | H2 인메모리 |
| 테스트 수 | 21건 (T-01 ~ T-21) |

### 5.2 인증 흐름 (T-01 ~ T-06)

**테스트 클래스**: `AuthControllerTest`

---

#### T-01: 회원가입 정상

| 항목 | 내용 |
|------|------|
| API | `POST /api/auth/signup` |
| 기대 코드 | 201 Created |

```java
mockMvc.perform(post("/api/auth/signup")
        .contentType(MediaType.APPLICATION_JSON)
        .content("""
            {"email":"t01@test.com","password":"pw123","name":"T01"}
            """))
    .andExpect(status().isCreated())
    .andExpect(jsonPath("$.status").value(201))
    .andExpect(jsonPath("$.message").value("회원가입이 완료되었습니다"));
```

---

#### T-02: 중복 이메일 회원가입

| 항목 | 내용 |
|------|------|
| API | `POST /api/auth/signup` |
| 전제 | admin@test.com 이미 존재 |
| 기대 코드 | 409 Conflict |

```java
mockMvc.perform(post("/api/auth/signup")
        .contentType(MediaType.APPLICATION_JSON)
        .content("""
            {"email":"admin@test.com","password":"pw123","name":"Dup"}
            """))
    .andExpect(status().isConflict())
    .andExpect(jsonPath("$.status").value(409));
```

---

#### T-03: 필수 필드 누락 회원가입

| 항목 | 내용 |
|------|------|
| API | `POST /api/auth/signup` |
| 기대 코드 | 400 Bad Request |

```java
mockMvc.perform(post("/api/auth/signup")
        .contentType(MediaType.APPLICATION_JSON)
        .content("""
            {"email":"","password":"","name":""}
            """))
    .andExpect(status().isBadRequest())
    .andExpect(jsonPath("$.status").value(400));
```

---

#### T-04: 로그인 정상

| 항목 | 내용 |
|------|------|
| API | `POST /api/auth/login` |
| 전제 | admin@test.com (pw123) 존재 |
| 기대 코드 | 200 OK |

```java
mockMvc.perform(post("/api/auth/login")
        .contentType(MediaType.APPLICATION_JSON)
        .content("""
            {"email":"admin@test.com","password":"pw123"}
            """))
    .andExpect(status().isOk())
    .andExpect(jsonPath("$.data.accessToken").isNotEmpty());
```

---

#### T-05: 잘못된 비밀번호 로그인

| 항목 | 내용 |
|------|------|
| API | `POST /api/auth/login` |
| 기대 코드 | 401 Unauthorized |

```java
mockMvc.perform(post("/api/auth/login")
        .contentType(MediaType.APPLICATION_JSON)
        .content("""
            {"email":"admin@test.com","password":"wrong"}
            """))
    .andExpect(status().isUnauthorized())
    .andExpect(jsonPath("$.status").value(401));
```

---

#### T-06: 미존재 이메일 로그인

| 항목 | 내용 |
|------|------|
| API | `POST /api/auth/login` |
| 기대 코드 | 401 Unauthorized |

```java
mockMvc.perform(post("/api/auth/login")
        .contentType(MediaType.APPLICATION_JSON)
        .content("""
            {"email":"noone@test.com","password":"pw123"}
            """))
    .andExpect(status().isUnauthorized())
    .andExpect(jsonPath("$.status").value(401));
```

---

### 5.3 검색 권한 (T-07 ~ T-11)

**테스트 클래스**: `ResearcherSearchTest`

> 인증 API: `header("Authorization", "Bearer " + token)`

---

#### T-07: ADMIN 검색 (전체)

| 항목 | 내용 |
|------|------|
| API | `GET /api/researchers` |
| 토큰 | ADMIN |
| 기대 코드 | 200 OK |

```java
mockMvc.perform(get("/api/researchers")
        .header("Authorization", "Bearer " + adminToken))
    .andExpect(status().isOk())
    .andExpect(jsonPath("$.data").isArray())
    .andExpect(jsonPath("$.data.length()").value(6));
```

---

#### T-08: DM 검색 (ADMIN 제외)

| 항목 | 내용 |
|------|------|
| API | `GET /api/researchers` |
| 토큰 | DM |
| 기대 코드 | 200 OK |

```java
MvcResult result = mockMvc.perform(get("/api/researchers")
        .header("Authorization", "Bearer " + dmToken))
    .andExpect(status().isOk())
    .andReturn();
assertThat(result.getResponse().getContentAsString()).doesNotContain("\"ADMIN\"");
```

---

#### T-09: CRA 검색 (ADMIN, DM 제외)

| 항목 | 내용 |
|------|------|
| API | `GET /api/researchers` |
| 토큰 | CRA |
| 기대 코드 | 200 OK |

```java
MvcResult result = mockMvc.perform(get("/api/researchers")
        .header("Authorization", "Bearer " + craToken))
    .andExpect(status().isOk())
    .andReturn();
String body = result.getResponse().getContentAsString();
assertThat(body).doesNotContain("\"ADMIN\"");
assertThat(body).doesNotContain("\"DM\"");
```

---

#### T-10: CRC 검색 (403)

| 항목 | 내용 |
|------|------|
| API | `GET /api/researchers` |
| 토큰 | CRC |
| 기대 코드 | 403 Forbidden |

```java
mockMvc.perform(get("/api/researchers")
        .header("Authorization", "Bearer " + crcToken))
    .andExpect(status().isForbidden())
    .andExpect(jsonPath("$.status").value(403));
```

---

#### T-11: NOT_APPROVAL 검색 (403)

| 항목 | 내용 |
|------|------|
| API | `GET /api/researchers` |
| 토큰 | NOT_APPROVAL |
| 기대 코드 | 403 Forbidden |

```java
mockMvc.perform(get("/api/researchers")
        .header("Authorization", "Bearer " + newToken))
    .andExpect(status().isForbidden())
    .andExpect(jsonPath("$.status").value(403));
```

---

### 5.4 삭제 권한 (T-12 ~ T-16)

**테스트 클래스**: `ResearcherDeleteTest`

---

#### T-12: ADMIN 타 사용자 삭제

| 항목 | 내용 |
|------|------|
| API | `DELETE /api/researchers/{delId}` |
| 토큰 | ADMIN |
| 기대 코드 | 200 OK |

```java
mockMvc.perform(delete("/api/researchers/" + delUserId)
        .header("Authorization", "Bearer " + adminToken))
    .andExpect(status().isOk())
    .andExpect(jsonPath("$.message").value("연구자가 삭제되었습니다"));
```

---

#### T-13: ADMIN 자기 자신 삭제 (/{id}) → 400

| 항목 | 내용 |
|------|------|
| API | `DELETE /api/researchers/{adminId}` |
| 토큰 | ADMIN |
| 기대 코드 | 400 Bad Request |

```java
mockMvc.perform(delete("/api/researchers/" + adminId)
        .header("Authorization", "Bearer " + adminToken))
    .andExpect(status().isBadRequest())
    .andExpect(jsonPath("$.status").value(400));
```

---

#### T-14: DM 타 사용자 삭제 시도 → 403

| 항목 | 내용 |
|------|------|
| API | `DELETE /api/researchers/{craId}` |
| 토큰 | DM |
| 기대 코드 | 403 Forbidden |

```java
mockMvc.perform(delete("/api/researchers/" + craId)
        .header("Authorization", "Bearer " + dmToken))
    .andExpect(status().isForbidden())
    .andExpect(jsonPath("$.status").value(403));
```

---

#### T-15: DM 본인 삭제 (/me)

| 항목 | 내용 |
|------|------|
| API | `DELETE /api/researchers/me` |
| 토큰 | DM |
| 기대 코드 | 200 OK |

```java
mockMvc.perform(delete("/api/researchers/me")
        .header("Authorization", "Bearer " + dmToken))
    .andExpect(status().isOk())
    .andExpect(jsonPath("$.message").value("계정이 삭제되었습니다"));
```

---

#### T-16: ADMIN 본인 삭제 (/me) → 403

| 항목 | 내용 |
|------|------|
| API | `DELETE /api/researchers/me` |
| 토큰 | ADMIN |
| 기대 코드 | 403 Forbidden |

```java
mockMvc.perform(delete("/api/researchers/me")
        .header("Authorization", "Bearer " + adminToken))
    .andExpect(status().isForbidden())
    .andExpect(jsonPath("$.status").value(403));
```

---

### 5.5 권한 변경 (T-17 ~ T-19)

**테스트 클래스**: `ResearcherPermissionTest`

---

#### T-17: ADMIN 권한 변경

| 항목 | 내용 |
|------|------|
| API | `PATCH /api/researchers/{craId}/permission` |
| 토큰 | ADMIN |
| 기대 코드 | 200 OK |

```java
mockMvc.perform(patch("/api/researchers/" + craId + "/permission")
        .header("Authorization", "Bearer " + adminToken)
        .contentType(MediaType.APPLICATION_JSON)
        .content("""
            {"permission":"DM"}
            """))
    .andExpect(status().isOk())
    .andExpect(jsonPath("$.message").value("권한이 변경되었습니다"));
```

---

#### T-18: DM 권한 변경 시도 → 403

| 항목 | 내용 |
|------|------|
| API | `PATCH /api/researchers/{crcId}/permission` |
| 토큰 | DM |
| 기대 코드 | 403 Forbidden |

```java
mockMvc.perform(patch("/api/researchers/" + crcId + "/permission")
        .header("Authorization", "Bearer " + dmToken)
        .contentType(MediaType.APPLICATION_JSON)
        .content("""
            {"permission":"CRA"}
            """))
    .andExpect(status().isForbidden())
    .andExpect(jsonPath("$.status").value(403));
```

---

#### T-19: 잘못된 permission 값

| 항목 | 내용 |
|------|------|
| API | `PATCH /api/researchers/{crcId}/permission` |
| 토큰 | ADMIN |
| 기대 코드 | 400 Bad Request |

```java
mockMvc.perform(patch("/api/researchers/" + crcId + "/permission")
        .header("Authorization", "Bearer " + adminToken)
        .contentType(MediaType.APPLICATION_JSON)
        .content("""
            {"permission":"INVALID"}
            """))
    .andExpect(status().isBadRequest())
    .andExpect(jsonPath("$.status").value(400));
```

---

### 5.6 토큰 검증 (T-20 ~ T-21)

**테스트 클래스**: `TokenValidationTest`

---

#### T-20: 토큰 없이 인증 API 접근

| 항목 | 내용 |
|------|------|
| API | `GET /api/researchers` |
| 토큰 | 없음 |
| 기대 코드 | 401 Unauthorized |

```java
mockMvc.perform(get("/api/researchers"))
    .andExpect(status().isUnauthorized())
    .andExpect(jsonPath("$.status").value(401));
```

---

#### T-21: 위조 토큰

| 항목 | 내용 |
|------|------|
| API | `GET /api/researchers` |
| 토큰 | `invalid.fake.token` |
| 기대 코드 | 401 Unauthorized |

```java
mockMvc.perform(get("/api/researchers")
        .header("Authorization", "Bearer invalid.fake.token"))
    .andExpect(status().isUnauthorized())
    .andExpect(jsonPath("$.status").value(401));
```

---

## 6. 테스트 실행 절차

### 6.1 순차 실행 순서

```
Step 1. Phase 1 — 단위 테스트 실행
   gradlew test --tests "*ServiceTest"

Step 2. Phase 2 — 통합 테스트 실행
   gradlew test --tests "*RepositoryTest"

Step 3. Phase 3 — API 테스트 실행
   gradlew test --tests "*ControllerTest" --tests "*SearchTest" --tests "*DeleteTest" --tests "*PermissionTest" --tests "*ValidationTest"

Step 4. 전체 실행
   gradlew test
```

### 6.2 실행 명령어

```bash
# 전체 테스트 실행
./gradlew test                    # Linux/Mac
gradlew.bat test                  # Windows

# Phase별 실행
./gradlew test --tests "com.dhsoft.test.testapp.service.*"
./gradlew test --tests "com.dhsoft.test.testapp.repository.*"
./gradlew test --tests "com.dhsoft.test.testapp.controller.*"

# 단일 테스트 클래스
./gradlew test --tests "com.dhsoft.test.testapp.service.AuthServiceTest"

# 단일 테스트 메서드
./gradlew test --tests "com.dhsoft.test.testapp.controller.AuthControllerTest.T01_회원가입_정상"
```

---

## 7. 테스트 파일 구조

```
src/test/java/com/dhsoft/test/testapp/
├── TestappApplicationTests.java              # 컨텍스트 로드 테스트
├── service/
│   ├── AuthServiceTest.java                  # U-01 ~ U-06 (단위)
│   └── ResearcherServiceTest.java            # U-07 ~ U-14 (단위)
├── repository/
│   └── ResearcherRepositoryTest.java         # I-01 ~ I-06 (통합)
└── controller/
    ├── AuthControllerTest.java               # T-01 ~ T-06 (API)
    ├── ResearcherSearchTest.java             # T-07 ~ T-11 (API)
    ├── ResearcherDeleteTest.java             # T-12 ~ T-16 (API)
    ├── ResearcherPermissionTest.java         # T-17 ~ T-19 (API)
    └── TokenValidationTest.java              # T-20 ~ T-21 (API)
```

---

## 8. 전체 테스트 케이스 총괄

### Phase 1: 단위 테스트 (14건)

| ID | 테스트 | 대상 메서드 | 검증 |
|----|--------|------------|------|
| U-01 | 회원가입 정상 | `AuthService.signup()` | save 호출, NOT_APPROVAL |
| U-02 | 중복 이메일 예외 | `AuthService.signup()` | DUPLICATE_EMAIL |
| U-03 | 비밀번호 암호화 | `AuthService.signup()` | encode() 호출 |
| U-04 | 로그인 정상 | `AuthService.login()` | accessToken 반환 |
| U-05 | 미존재 이메일 예외 | `AuthService.login()` | INVALID_CREDENTIALS |
| U-06 | 잘못된 비밀번호 예외 | `AuthService.login()` | INVALID_CREDENTIALS |
| U-07 | ADMIN 전체 검색 | `ResearcherService.searchResearchers()` | findAll() |
| U-08 | DM ADMIN 제외 검색 | `ResearcherService.searchResearchers()` | findByPermissionNotIn |
| U-09 | CRA ADMIN+DM 제외 검색 | `ResearcherService.searchResearchers()` | findByPermissionNotIn |
| U-10 | CRC 검색 거부 | `ResearcherService.searchResearchers()` | ACCESS_DENIED |
| U-11 | ADMIN 타삭제 정상 | `ResearcherService.deleteResearcher()` | delete() 호출 |
| U-12 | ADMIN 자기삭제 예외 | `ResearcherService.deleteResearcher()` | BAD_REQUEST |
| U-13 | DM 본인삭제 정상 | `ResearcherService.deleteMyAccount()` | delete() 호출 |
| U-14 | ADMIN 권한변경 정상 | `ResearcherService.changePermission()` | changePermission() |

### Phase 2: 통합 테스트 (6건)

| ID | 테스트 | 대상 | 검증 |
|----|--------|------|------|
| I-01 | 연구자 저장 | `save()` | ID 생성, 필드 일치 |
| I-02 | 이메일 조회 (존재) | `findByEmail()` | Optional 값 존재 |
| I-03 | 이메일 조회 (미존재) | `findByEmail()` | Optional.empty() |
| I-04 | 이메일 존재 여부 | `existsByEmail()` | true/false |
| I-05 | ADMIN 제외 조회 | `findByPermissionNotIn()` | ADMIN 미포함 |
| I-06 | ADMIN+DM 제외 조회 | `findByPermissionNotIn()` | ADMIN, DM 미포함 |

### Phase 3: API 테스트 (21건)

| ID | 테스트명 | API | Method | 기대 코드 |
|----|----------|-----|--------|:---------:|
| T-01 | 회원가입 정상 | `/api/auth/signup` | POST | 201 |
| T-02 | 중복 이메일 | `/api/auth/signup` | POST | 409 |
| T-03 | 필드 누락 | `/api/auth/signup` | POST | 400 |
| T-04 | 로그인 정상 | `/api/auth/login` | POST | 200 |
| T-05 | 잘못된 비밀번호 | `/api/auth/login` | POST | 401 |
| T-06 | 미존재 이메일 | `/api/auth/login` | POST | 401 |
| T-07 | ADMIN 검색 | `/api/researchers` | GET | 200 |
| T-08 | DM 검색 | `/api/researchers` | GET | 200 |
| T-09 | CRA 검색 | `/api/researchers` | GET | 200 |
| T-10 | CRC 검색 거부 | `/api/researchers` | GET | 403 |
| T-11 | NOT_APPROVAL 검색 거부 | `/api/researchers` | GET | 403 |
| T-12 | ADMIN 타삭제 | `/api/researchers/{id}` | DELETE | 200 |
| T-13 | ADMIN 자기삭제 | `/api/researchers/{id}` | DELETE | 400 |
| T-14 | DM 타삭제 거부 | `/api/researchers/{id}` | DELETE | 403 |
| T-15 | DM 본인삭제 | `/api/researchers/me` | DELETE | 200 |
| T-16 | ADMIN /me 삭제 거부 | `/api/researchers/me` | DELETE | 403 |
| T-17 | ADMIN 권한변경 | `/api/researchers/{id}/permission` | PATCH | 200 |
| T-18 | DM 권한변경 거부 | `/api/researchers/{id}/permission` | PATCH | 403 |
| T-19 | 잘못된 권한값 | `/api/researchers/{id}/permission` | PATCH | 400 |
| T-20 | 토큰 없이 접근 | `/api/researchers` | GET | 401 |
| T-21 | 위조 토큰 | `/api/researchers` | GET | 401 |

---

## 9. 주의 사항

| 항목 | 내용 |
|------|------|
| 데이터 격리 | 단위 테스트는 Mock, 통합/API 테스트는 `@Transactional` 자동 롤백 |
| Phase 의존성 | Phase 1 → 2 → 3 순서로 진행. 하위 계층 실패 시 상위 계층 테스트 의미 없음 |
| 토큰 생성 | API 테스트에서 `JwtTokenProvider.createToken()`으로 직접 생성 |
| H2 호환성 | PostgreSQL 전용 문법 미사용. `@ActiveProfiles("test")`로 프로파일 분리 |
| JPA Auditing | `@EnableJpaAuditing`이 테스트에서도 동작 (`@DataJpaTest`는 `@Import(JpaAuditingConfig.class)` 필요) |
