





# 데이터 테이블 정의서

## Researcher Module API

| 항목 | 내용 |
|------|------|
| 문서 버전 | 1.0 |
| 작성일 | 2026-04-01 |
| 프로젝트명 | Researcher Module API |
| 데이터베이스 | PostgreSQL 16.13 |

---

## 1. 테이블 목록

| No | 테이블명 | 설명 | 관련 Entity |
|----|----------|------|-------------|
| 1 | researcher | 연구자 정보 | `Researcher` |

---

## 2. researcher 테이블

### 2.1 테이블 정보

| 항목 | 내용 |
|------|------|
| 테이블명 | researcher |
| 설명 | 연구자(사용자) 정보를 저장하는 메인 테이블 |
| Entity 클래스 | `com.dhsoft.test.testapp.entity.Researcher` |
| 상속 | `BaseEntity` (createdAt, updatedAt 공통 관리) |

### 2.2 컬럼 정의

| No | 컬럼명 | 논리명 | 데이터 타입 | 필수 | 기본값 | 제약 조건 | 비고 |
|----|--------|--------|-------------|:----:|--------|-----------|------|
| 1 | id | 고유 식별자 | BIGINT | O | AUTO_INCREMENT | PK | `@GeneratedValue(strategy = IDENTITY)` |
| 2 | email | 이메일 | VARCHAR(255) | O | - | UNIQUE, NOT NULL | 로그인 ID로 사용 |
| 3 | password | 비밀번호 | VARCHAR(255) | O | - | NOT NULL | BCrypt 해싱 저장, API 응답에 미포함 |
| 4 | name | 이름 | VARCHAR(100) | O | - | NOT NULL | 연구자 표시명 |
| 5 | permission | 권한 | VARCHAR(20) | O | 'NOT_APPROVAL' | NOT NULL | `@Enumerated(EnumType.STRING)` |
| 6 | created_at | 생성 일시 | DATETIME | O | 현재 시각 | NOT NULL | `@CreatedDate` (JPA Auditing) |
| 7 | updated_at | 수정 일시 | DATETIME | O | 현재 시각 | NOT NULL | `@LastModifiedDate` (JPA Auditing) |

### 2.3 인덱스

| No | 인덱스명 | 컬럼 | 유형 | 비고 |
|----|----------|------|------|------|
| 1 | PK (id) | id | PRIMARY KEY | 자동 생성 |
| 2 | UK (email) | email | UNIQUE | 이메일 중복 방지 |

### 2.4 DDL (참고용)

```sql
CREATE TABLE researcher (
    id          BIGSERIAL       PRIMARY KEY,
    email       VARCHAR(255)    NOT NULL UNIQUE,
    password    VARCHAR(255)    NOT NULL,
    name        VARCHAR(100)    NOT NULL,
    permission  VARCHAR(20)     NOT NULL DEFAULT 'NOT_APPROVAL',
    created_at  TIMESTAMP       NOT NULL,
    updated_at  TIMESTAMP       NOT NULL
);
```

> 실제 테이블은 JPA `ddl-auto: update` 설정에 의해 Entity 기반으로 자동 생성된다.

---

## 3. Permission Enum 정의

| No | 값 | 설명 | 가입 시 기본값 |
|----|-----|------|:--------------:|
| 1 | ADMIN | 시스템 관리자 — 전체 권한 보유 | |
| 2 | DM | Data Manager — 데이터 관리 담당 | |
| 3 | CRA | Clinical Research Associate — 임상시험 모니터링 담당 | |
| 4 | CRC | Clinical Research Coordinator — 임상시험 현장 조정 담당 | |
| 5 | NOT_APPROVAL | 승인 대기 — 가입 직후 기본 상태 | O |

### 3.1 권한별 기능 접근

| 기능 | ADMIN | DM | CRA | CRC | NOT_APPROVAL | 비로그인 |
|------|:-----:|:--:|:---:|:---:|:------------:|:-------:|
| 회원가입 | | | | | | O |
| 로그인 | O | O | O | O | O | |
| 연구자 검색 | 전체 | ADMIN 제외 | ADMIN,DM 제외 | X | X | |
| 권한 변경 | O | | | | | |
| 타 사용자 삭제 | O | | | | | |
| 본인 삭제 | X | O | O | O | O | |

### 3.2 검색 가시성 매트릭스

| 요청자 권한 | 조회 대상 | 제외 대상 | Repository 메서드 |
|------------|-----------|-----------|-------------------|
| ADMIN | 모든 연구자 | 없음 | `findAll()` |
| DM | ADMIN 이외 | ADMIN | `findByPermissionNotIn([ADMIN])` |
| CRA | CRA, CRC, NOT_APPROVAL | ADMIN, DM | `findByPermissionNotIn([ADMIN, DM])` |
| CRC | 조회 불가 (403) | - | - |
| NOT_APPROVAL | 조회 불가 (403) | - | - |

---

## 4. Entity 클래스 매핑

### 4.1 BaseEntity (공통 Auditing)

| 필드 | 컬럼 | 타입 (Java) | 어노테이션 |
|------|------|-------------|-----------|
| createdAt | created_at | LocalDateTime | `@CreatedDate` |
| updatedAt | updated_at | LocalDateTime | `@LastModifiedDate` |

- `@MappedSuperclass` 기반
- `@EntityListeners(AuditingEntityListener.class)` 적용

### 4.2 Researcher Entity

| 필드 | 컬럼 | 타입 (Java) | 어노테이션 | 비고 |
|------|------|-------------|-----------|------|
| id | id | Long | `@Id`, `@GeneratedValue(IDENTITY)` | PK |
| email | email | String | `@Column(unique=true, nullable=false)` | |
| password | password | String | `@Column(nullable=false)` | BCrypt 해싱 |
| name | name | String | `@Column(nullable=false, length=100)` | |
| permission | permission | Permission (Enum) | `@Enumerated(EnumType.STRING)`, `@Column(nullable=false)` | 기본값 NOT_APPROVAL |

- Lombok: `@Getter`, `@NoArgsConstructor(access = PROTECTED)`, `@Builder`
- Setter 미사용 — 권한 변경은 `changePermission(Permission)` 메서드로 처리

---

## 5. DTO — 데이터 전송 객체

### 5.1 요청 DTO

| DTO | 용도 | 필드 | 검증 |
|-----|------|------|------|
| SignupRequest | 회원가입 | email, password, name | `@Email`, `@NotBlank`, `@NotBlank` |
| LoginRequest | 로그인 | email, password | `@NotBlank`, `@NotBlank` |
| PermissionUpdateRequest | 권한 변경 | permission | `@NotNull` |

### 5.2 응답 DTO

| DTO | 용도 | 필드 | 비고 |
|-----|------|------|------|
| LoginResponse | 로그인 응답 | accessToken | JWT 토큰 |
| ResearcherSummaryResponse | 연구자 목록 조회 응답 | id, name, permission | password, email 미포함 |
| ResearcherResponse | 연구자 상세 조회 응답 | id, email, name, permission, createdAt, updatedAt | password 미포함 |
| ApiResponse\<T\> | 공통 응답 wrapper | status, message, data | 모든 API 공통 |