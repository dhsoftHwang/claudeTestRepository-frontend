# 기능명세서 (Functional Specification)

## Researcher Module API

| 항목 | 내용 |
|------|------|
| 문서 버전 | 1.1 |
| 작성일 | 2026-04-01 |
| 프로젝트명 | Researcher Module API |

---

## 1. 기능 목록 총괄

| 기능 ID | 기능명 | API | Method | 인증 |
|---------|--------|-----|--------|:----:|
| FS-01 | 회원가입 | `/api/auth/signup` | POST | X |
| FS-02 | 로그인 | `/api/auth/login` | POST | X |
| FS-03 | 연구자 검색 | `/api/researchers` | GET | O |
| FS-03-2 | 연구자 상세 조회 | `/api/researchers/{id}` | GET | O |
| FS-04 | 타 사용자 삭제 | `/api/researchers/{id}` | DELETE | O |
| FS-05 | 본인 계정 삭제 | `/api/researchers/me` | DELETE | O |
| FS-06 | 권한 변경 | `/api/researchers/{id}/permission` | PATCH | O |

---

## 2. 공통 사항

### 2.1 공통 응답 형식

모든 API는 `ApiResponse<T>` 형식으로 응답한다.

```
{
  "status": {HTTP 상태 코드},
  "message": "{결과 메시지}",
  "data": {응답 데이터 또는 null}
}
```

### 2.2 인증 헤더

인증이 필요한 API는 요청 헤더에 JWT 토큰을 포함해야 한다.

```
Authorization: Bearer {accessToken}
```

### 2.3 공통 에러 응답

| HTTP 상태 | 에러 코드 | 메시지 | 발생 조건 |
|-----------|-----------|--------|-----------|
| 400 | VALIDATION_FAILED | 입력값이 올바르지 않습니다 | 필드 유효성 검증 실패 |
| 401 | INVALID_TOKEN | 유효하지 않은 토큰입니다 | JWT 누락, 만료, 위조 |
| 403 | ACCESS_DENIED | 접근 권한이 없습니다 | 권한 부족 |

---

## 3. 기능 상세

---

### FS-01: 회원가입

#### 기본 정보

| 항목 | 내용 |
|------|------|
| 기능 ID | FS-01 |
| API | `POST /api/auth/signup` |
| 인증 | 불필요 |
| 접근 권한 | 비로그인 사용자 |
| 담당 클래스 | `AuthController` → `AuthService` → `ResearcherRepository` |

#### 화면/요청 필드

| No | 필드명 | 물리명 | 타입 | 필수 | 검증 규칙 | 비고 |
|----|--------|--------|------|:----:|-----------|------|
| 1 | 이메일 | email | String | O | 이메일 형식 (`@Email`) | 로그인 ID로 사용 |
| 2 | 비밀번호 | password | String | O | 공백 불가 (`@NotBlank`) | BCrypt로 암호화 저장 |
| 3 | 이름 | name | String | O | 공백 불가 (`@NotBlank`) | 연구자 표시명 |

#### 처리 흐름

```
1. 요청 수신 (SignupRequest)
2. 입력값 유효성 검증
   └─ 실패 → 400 VALIDATION_FAILED
3. 이메일 중복 확인 (existsByEmail)
   └─ 중복 → 409 DUPLICATE_EMAIL
4. 비밀번호 BCrypt 해싱
5. Researcher 엔티티 생성
   ├─ permission = NOT_APPROVAL
   ├─ created_at = 현재 시각
   └─ updated_at = 현재 시각
6. DB 저장
7. 201 Created 응답 반환
```

#### 응답

**성공 (201 Created)**:
```json
{
  "status": 201,
  "message": "회원가입이 완료되었습니다",
  "data": null
}
```

**실패**:

| HTTP 상태 | 에러 코드 | 조건 |
|-----------|-----------|------|
| 400 | VALIDATION_FAILED | 필수 필드 누락, 이메일 형식 오류 |
| 409 | DUPLICATE_EMAIL | 이미 가입된 이메일 |

#### 비즈니스 규칙

| No | 규칙 |
|----|------|
| BR-01-1 | 가입 시 permission은 항상 NOT_APPROVAL로 설정된다 |
| BR-01-2 | 이메일은 시스템 전체에서 고유해야 한다 |
| BR-01-3 | 비밀번호는 평문 저장하지 않으며 BCrypt로 해싱한다 |

---

### FS-02: 로그인

#### 기본 정보

| 항목 | 내용 |
|------|------|
| 기능 ID | FS-02 |
| API | `POST /api/auth/login` |
| 인증 | 불필요 |
| 접근 권한 | 비로그인 사용자 |
| 담당 클래스 | `AuthController` → `AuthService` → `ResearcherRepository`, `JwtTokenProvider` |

#### 화면/요청 필드

| No | 필드명 | 물리명 | 타입 | 필수 | 검증 규칙 |
|----|--------|--------|------|:----:|-----------|
| 1 | 이메일 | email | String | O | 공백 불가 (`@NotBlank`) |
| 2 | 비밀번호 | password | String | O | 공백 불가 (`@NotBlank`) |

#### 처리 흐름

```
1. 요청 수신 (LoginRequest)
2. 입력값 유효성 검증
   └─ 실패 → 400 VALIDATION_FAILED
3. 이메일로 연구자 조회 (findByEmail)
   └─ 미존재 → 401 INVALID_CREDENTIALS
4. 비밀번호 BCrypt 검증 (matches)
   └─ 불일치 → 401 INVALID_CREDENTIALS
5. JWT 토큰 생성
   ├─ payload: researcher ID, email, name, permission
   └─ 만료 시간 설정
6. 200 OK + accessToken 응답
```

#### 응답

**성공 (200 OK)**:
```json
{
  "status": 200,
  "message": "로그인 성공",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiJ9..."
  }
}
```

**실패**:

| HTTP 상태 | 에러 코드 | 조건 |
|-----------|-----------|------|
| 400 | VALIDATION_FAILED | 필수 필드 누락 |
| 401 | INVALID_CREDENTIALS | 이메일 미존재 또는 비밀번호 불일치 |

#### 비즈니스 규칙

| No | 규칙 |
|----|------|
| BR-02-1 | 이메일 미존재와 비밀번호 불일치는 동일한 에러 메시지로 응답한다 (보안) |
| BR-02-2 | JWT payload에는 연구자 ID, email, name, permission을 포함한다 |
| BR-02-3 | 토큰에는 만료 시간이 설정되며, 만료된 토큰은 인증에 사용할 수 없다 |

---

### FS-03: 연구자 검색

#### 기본 정보

| 항목 | 내용 |
|------|------|
| 기능 ID | FS-03 |
| API | `GET /api/researchers` |
| 인증 | 필요 (Bearer Token) |
| 접근 권한 | ADMIN, DM, CRA |
| 담당 클래스 | `ResearcherController` → `ResearcherService` → `ResearcherRepository` |

#### 요청 파라미터

없음 (JWT 토큰에서 요청자 정보를 추출한다)

#### 처리 흐름

```
1. JWT 토큰에서 요청자 정보 추출 (ID, permission)
2. 요청자 권한 확인
   ├─ CRC → 403 ACCESS_DENIED
   └─ NOT_APPROVAL → 403 ACCESS_DENIED
3. 권한별 가시성 필터링 적용
   ├─ ADMIN → findAll (전체)
   ├─ DM    → findByPermissionNotIn([ADMIN])
   └─ CRA   → findByPermissionNotIn([ADMIN, DM])
4. Entity → ResearcherResponse DTO 변환
5. 200 OK + 목록 응답
```

#### 가시성 매트릭스

| 요청자 | ADMIN | DM | CRA | CRC | NOT_APPROVAL |
|--------|:-----:|:--:|:---:|:---:|:------------:|
| ADMIN  | O | O | O | O | O |
| DM     | X | O | O | O | O |
| CRA    | X | X | O | O | O |

#### 응답

**성공 (200 OK)**:
```json
{
  "status": 200,
  "message": "조회 성공",
  "data": [
    {
      "id": 1,
      "name": "홍길동",
      "permission": "CRA"
    }
  ]
}
```

> 목록 조회는 요약 정보(id, name, permission)만 반환한다. 상세 정보는 FS-03-2 참조.

**실패**:

| HTTP 상태 | 에러 코드 | 조건 |
|-----------|-----------|------|
| 403 | ACCESS_DENIED | CRC 또는 NOT_APPROVAL 권한 |

#### 비즈니스 규칙

| No | 규칙 |
|----|------|
| BR-03-1 | 요청자 본인은 조회 결과에 포함될 수 있다 |
| BR-03-2 | CRC, NOT_APPROVAL은 검색 기능 자체에 접근할 수 없다 |
| BR-03-3 | 조회 결과에 비밀번호(password), 이메일(email)은 포함하지 않는다 |

---

### FS-03-2: 연구자 상세 조회

#### 기본 정보

| 항목 | 내용 |
|------|------|
| 기능 ID | FS-03-2 |
| API | `GET /api/researchers/{id}` |
| 인증 | 필요 (Bearer Token) |
| 접근 권한 | 인증된 모든 사용자 |
| 담당 클래스 | `ResearcherController` → `ResearcherService` → `ResearcherRepository` |

#### 요청 파라미터

| No | 필드명 | 물리명 | 위치 | 타입 | 필수 | 설명 |
|----|--------|--------|------|------|:----:|------|
| 1 | 대상 ID | id | Path Variable | Long | O | 조회할 연구자의 ID |

#### 처리 흐름

```
1. JWT 토큰에서 인증 확인
2. 대상 연구자 조회 (findById)
   └─ 미존재 → 404 RESEARCHER_NOT_FOUND
3. Entity → ResearcherResponse DTO 변환 (상세 정보)
4. 200 OK + 상세 정보 응답
```

#### 응답

**성공 (200 OK)**:
```json
{
  "status": 200,
  "message": "조회 성공",
  "data": {
    "id": 1,
    "email": "researcher@example.com",
    "name": "홍길동",
    "permission": "CRA",
    "createdAt": "2026-04-01T09:00:00",
    "updatedAt": "2026-04-01T09:00:00"
  }
}
```

**실패**:

| HTTP 상태 | 에러 코드 | 조건 |
|-----------|-----------|------|
| 404 | RESEARCHER_NOT_FOUND | 대상 연구자 미존재 |

#### 비즈니스 규칙

| No | 규칙 |
|----|------|
| BR-03-2-1 | 인증된 사용자라면 권한에 관계없이 상세 조회 가능 |
| BR-03-2-2 | 응답에 비밀번호(password)는 포함하지 않는다 |
| BR-03-2-3 | 상세 조회는 email, createdAt, updatedAt을 포함한다 |

---

### FS-04: 타 사용자 삭제

#### 기본 정보

| 항목 | 내용 |
|------|------|
| 기능 ID | FS-04 |
| API | `DELETE /api/researchers/{id}` |
| 인증 | 필요 (Bearer Token) |
| 접근 권한 | ADMIN |
| 담당 클래스 | `ResearcherController` → `ResearcherService` → `ResearcherRepository` |

#### 요청 파라미터

| No | 필드명 | 물리명 | 위치 | 타입 | 필수 | 설명 |
|----|--------|--------|------|------|:----:|------|
| 1 | 대상 ID | id | Path Variable | Long | O | 삭제할 연구자의 ID |

#### 처리 흐름

```
1. JWT 토큰에서 요청자 정보 추출
2. 요청자 권한 확인
   └─ ADMIN이 아닌 경우 → 403 ACCESS_DENIED
3. 대상 연구자 조회 (findById)
   └─ 미존재 → 404 RESEARCHER_NOT_FOUND
4. 자기 자신 삭제 시도 확인
   └─ 본인 ID와 동일 → 400 BAD_REQUEST (본인 삭제는 /me 사용)
5. 대상 연구자 삭제 (delete)
6. 200 OK 응답
```

#### 응답

**성공 (200 OK)**:
```json
{
  "status": 200,
  "message": "연구자가 삭제되었습니다",
  "data": null
}
```

**실패**:

| HTTP 상태 | 에러 코드 | 조건 |
|-----------|-----------|------|
| 400 | BAD_REQUEST | 본인 ID를 대상으로 지정 |
| 403 | ACCESS_DENIED | ADMIN이 아닌 사용자 |
| 404 | RESEARCHER_NOT_FOUND | 대상 연구자 미존재 |

#### 비즈니스 규칙

| No | 규칙 |
|----|------|
| BR-04-1 | ADMIN만 타 사용자를 삭제할 수 있다 |
| BR-04-2 | ADMIN이 자기 자신을 이 API로 삭제하는 것은 허용하지 않는다 |
| BR-04-3 | 삭제는 물리 삭제(Hard Delete)이며 DB에서 레코드가 제거된다 |

---

### FS-05: 본인 계정 삭제

#### 기본 정보

| 항목 | 내용 |
|------|------|
| 기능 ID | FS-05 |
| API | `DELETE /api/researchers/me` |
| 인증 | 필요 (Bearer Token) |
| 접근 권한 | DM, CRA, CRC, NOT_APPROVAL |
| 담당 클래스 | `ResearcherController` → `ResearcherService` → `ResearcherRepository` |

#### 요청 파라미터

없음 (JWT 토큰에서 사용자 ID를 추출한다)

#### 처리 흐름

```
1. JWT 토큰에서 요청자 정보 추출 (ID, permission)
2. 요청자 권한 확인
   └─ ADMIN인 경우 → 403 ACCESS_DENIED
3. 요청자의 연구자 레코드 조회 (findById)
   └─ 미존재 → 404 RESEARCHER_NOT_FOUND
4. 연구자 레코드 삭제 (delete)
5. 200 OK 응답
```

#### 응답

**성공 (200 OK)**:
```json
{
  "status": 200,
  "message": "계정이 삭제되었습니다",
  "data": null
}
```

**실패**:

| HTTP 상태 | 에러 코드 | 조건 |
|-----------|-----------|------|
| 403 | ACCESS_DENIED | ADMIN 권한의 사용자 |
| 404 | RESEARCHER_NOT_FOUND | 연구자 레코드 미존재 |

#### 비즈니스 규칙

| No | 규칙 |
|----|------|
| BR-05-1 | ADMIN은 본인 삭제를 할 수 없다 (시스템 관리자 보호) |
| BR-05-2 | DM, CRA, CRC, NOT_APPROVAL만 본인 삭제가 가능하다 |
| BR-05-3 | 삭제 후 해당 JWT 토큰은 더 이상 유효한 사용자를 참조하지 않게 된다 |

---

### FS-06: 권한 변경

#### 기본 정보

| 항목 | 내용 |
|------|------|
| 기능 ID | FS-06 |
| API | `PATCH /api/researchers/{id}/permission` |
| 인증 | 필요 (Bearer Token) |
| 접근 권한 | ADMIN |
| 담당 클래스 | `ResearcherController` → `ResearcherService` → `ResearcherRepository` |

#### 요청 파라미터

| No | 필드명 | 물리명 | 위치 | 타입 | 필수 | 검증 규칙 |
|----|--------|--------|------|------|:----:|-----------|
| 1 | 대상 ID | id | Path Variable | Long | O | - |
| 2 | 변경할 권한 | permission | Request Body | String | O | ADMIN, DM, CRA, CRC, NOT_APPROVAL 중 하나 |

#### 처리 흐름

```
1. JWT 토큰에서 요청자 정보 추출
2. 요청자 권한 확인
   └─ ADMIN이 아닌 경우 → 403 ACCESS_DENIED
3. 입력값 유효성 검증
   └─ 유효하지 않은 permission 값 → 400 INVALID_PERMISSION
4. 대상 연구자 조회 (findById)
   └─ 미존재 → 404 RESEARCHER_NOT_FOUND
5. 대상 연구자의 permission 변경 (changePermission)
6. DB 저장 (updated_at 자동 갱신)
7. 200 OK 응답
```

#### 응답

**성공 (200 OK)**:
```json
{
  "status": 200,
  "message": "권한이 변경되었습니다",
  "data": null
}
```

**실패**:

| HTTP 상태 | 에러 코드 | 조건 |
|-----------|-----------|------|
| 400 | INVALID_PERMISSION | 유효하지 않은 permission 값 |
| 403 | ACCESS_DENIED | ADMIN이 아닌 사용자 |
| 404 | RESEARCHER_NOT_FOUND | 대상 연구자 미존재 |

#### 비즈니스 규칙

| No | 규칙 |
|----|------|
| BR-06-1 | ADMIN만 다른 연구자의 권한을 변경할 수 있다 |
| BR-06-2 | permission 값은 정의된 5개 Enum 값만 허용한다 |
| BR-06-3 | 권한 변경 시 updated_at이 자동 갱신된다 |

---

## 4. 기능 간 의존 관계

```
FS-01 회원가입
  │
  ▼
FS-02 로그인 ──▶ JWT 토큰 발급
  │
  ├──▶ FS-03 연구자 검색 (ADMIN, DM, CRA)
  │
  ├──▶ FS-03-2 연구자 상세 조회 (인증된 사용자)
  │
  ├──▶ FS-04 타 사용자 삭제 (ADMIN)
  │
  ├──▶ FS-05 본인 계정 삭제 (DM, CRA, CRC, NOT_APPROVAL)
  │
  └──▶ FS-06 권한 변경 (ADMIN)
           │
           └──▶ NOT_APPROVAL → DM/CRA/CRC 등으로 승인
                (FS-03 검색 가능 권한으로 전환)
```

---

## 5. 비즈니스 규칙 총괄

| ID | 규칙 | 관련 기능 |
|----|------|-----------|
| BR-01-1 | 가입 시 permission은 항상 NOT_APPROVAL | FS-01 |
| BR-01-2 | 이메일은 시스템 전체에서 고유 | FS-01 |
| BR-01-3 | 비밀번호는 BCrypt로 해싱 저장 | FS-01 |
| BR-02-1 | 이메일 미존재/비밀번호 불일치는 동일 에러 메시지 | FS-02 |
| BR-02-2 | JWT payload에 ID, email, name, permission 포함 | FS-02 |
| BR-02-3 | 토큰 만료 시 인증 불가 | FS-02 |
| BR-03-1 | 요청자 본인도 조회 결과에 포함 가능 | FS-03 |
| BR-03-2 | CRC, NOT_APPROVAL은 검색 불가 | FS-03 |
| BR-03-3 | 목록 조회 응답에 비밀번호, 이메일 미포함 | FS-03 |
| BR-03-2-1 | 인증된 사용자라면 권한 무관 상세 조회 가능 | FS-03-2 |
| BR-03-2-2 | 상세 조회 응답에 비밀번호 미포함 | FS-03-2 |
| BR-03-2-3 | 상세 조회는 email, createdAt, updatedAt 포함 | FS-03-2 |
| BR-04-1 | ADMIN만 타 사용자 삭제 가능 | FS-04 |
| BR-04-2 | ADMIN의 자기 자신 삭제 불가 (이 API) | FS-04 |
| BR-04-3 | 물리 삭제 (Hard Delete) | FS-04 |
| BR-05-1 | ADMIN은 본인 삭제 불가 | FS-05 |
| BR-05-2 | DM, CRA, CRC, NOT_APPROVAL만 본인 삭제 가능 | FS-05 |
| BR-05-3 | 삭제 후 해당 토큰은 유효한 사용자 미참조 | FS-05 |
| BR-06-1 | ADMIN만 권한 변경 가능 | FS-06 |
| BR-06-2 | permission은 5개 Enum 값만 허용 | FS-06 |
| BR-06-3 | 권한 변경 시 updated_at 자동 갱신 | FS-06 |

---

## 6. 에러 코드 총괄

| 에러 코드 | HTTP 상태 | 메시지 | 발생 기능 |
|-----------|-----------|--------|-----------|
| VALIDATION_FAILED | 400 | 입력값이 올바르지 않습니다 | FS-01, FS-02 |
| INVALID_PERMISSION | 400 | 유효하지 않은 권한입니다 | FS-06 |
| BAD_REQUEST | 400 | 잘못된 요청입니다 | FS-04 |
| INVALID_CREDENTIALS | 401 | 이메일 또는 비밀번호가 올바르지 않습니다 | FS-02 |
| INVALID_TOKEN | 401 | 유효하지 않은 토큰입니다 | 공통 |
| ACCESS_DENIED | 403 | 접근 권한이 없습니다 | FS-03, FS-04, FS-05, FS-06 |
| RESEARCHER_NOT_FOUND | 404 | 연구자를 찾을 수 없습니다 | FS-03-2, FS-04, FS-05, FS-06 |
| DUPLICATE_EMAIL | 409 | 이미 사용 중인 이메일입니다 | FS-01 |