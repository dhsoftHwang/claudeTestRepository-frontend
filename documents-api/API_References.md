# API References

## Researcher Module API

| 항목 | 내용 |
|------|------|
| 문서 버전 | 1.0 |
| 작성일 | 2026-04-02 |
| Base URL | `http://localhost:8080` |
| 인증 방식 | Bearer Token (JWT) |
| 응답 형식 | `application/json` |

---

## 1. API 목록 총괄

| No | API | Method | 설명 | 인증 | 접근 권한 |
|----|-----|--------|------|:----:|-----------|
| 1 | `/api/auth/signup` | POST | 회원가입 | X | 비로그인 사용자 |
| 2 | `/api/auth/login` | POST | 로그인 | X | 비로그인 사용자 |
| 3 | `/api/researchers` | GET | 연구자 검색 | O | ADMIN, DM, CRA |
| 4 | `/api/researchers/{id}` | GET | 연구자 상세 조회 | O | 인증된 모든 사용자 |
| 5 | `/api/researchers/{id}` | DELETE | 타 사용자 삭제 | O | ADMIN |
| 6 | `/api/researchers/me` | DELETE | 본인 계정 삭제 | O | DM, CRA, CRC, NOT_APPROVAL |
| 7 | `/api/researchers/{id}/permission` | PATCH | 권한 변경 | O | ADMIN |

---

## 2. 공통 사항

### 2.1 공통 응답 형식

모든 API는 `ApiResponse<T>` 형식으로 응답한다.

```json
{
  "status": 200,
  "message": "결과 메시지",
  "data": {}
}
```

### 2.2 인증 헤더

인증이 필요한 API는 요청 헤더에 JWT 토큰을 포함해야 한다.

```
Authorization: Bearer {accessToken}
```

### 2.3 Permission Enum

| 값 | 설명 |
|----|------|
| `ADMIN` | 시스템 관리자 |
| `DM` | Data Manager |
| `CRA` | Clinical Research Associate |
| `CRC` | Clinical Research Coordinator |
| `NOT_APPROVAL` | 미승인 (가입 직후 기본값) |

### 2.4 공통 에러 응답

| HTTP 상태 | 에러 코드 | 메시지 | 발생 조건 |
|-----------|-----------|--------|-----------|
| 400 | VALIDATION_FAILED | 입력값이 올바르지 않습니다 | 필드 유효성 검증 실패 |
| 401 | INVALID_TOKEN | 유효하지 않은 토큰입니다 | JWT 누락, 만료, 위조 |
| 403 | ACCESS_DENIED | 접근 권한이 없습니다 | 권한 부족 |
| 500 | - | 서버 내부 오류가 발생했습니다 | 서버 에러 |

---

## 3. API 상세

---

### 3.1 회원가입

```
POST /api/auth/signup
```

| 항목 | 내용 |
|------|------|
| 인증 | 불필요 |
| Content-Type | application/json |

#### Request Body

| 필드 | 타입 | 필수 | 검증 | 설명 |
|------|------|:----:|------|------|
| email | String | O | `@Email`, `@NotBlank` | 이메일 (로그인 ID) |
| password | String | O | `@NotBlank` | 비밀번호 (BCrypt 해싱 저장) |
| name | String | O | `@NotBlank` | 연구자 이름 |

#### Request 예시

```json
{
  "email": "researcher@example.com",
  "password": "mypassword",
  "name": "홍길동"
}
```

#### Response

**성공 (201 Created)**
```json
{
  "status": 201,
  "message": "회원가입이 완료되었습니다",
  "data": null
}
```

**실패**

| HTTP 상태 | 에러 코드 | 조건 |
|-----------|-----------|------|
| 400 | VALIDATION_FAILED | 필수 필드 누락, 이메일 형식 오류 |
| 409 | DUPLICATE_EMAIL | 이미 사용 중인 이메일 |

---

### 3.2 로그인

```
POST /api/auth/login
```

| 항목 | 내용 |
|------|------|
| 인증 | 불필요 |
| Content-Type | application/json |

#### Request Body

| 필드 | 타입 | 필수 | 검증 | 설명 |
|------|------|:----:|------|------|
| email | String | O | `@NotBlank` | 이메일 |
| password | String | O | `@NotBlank` | 비밀번호 |

#### Request 예시

```json
{
  "email": "researcher@example.com",
  "password": "mypassword"
}
```

#### Response

**성공 (200 OK)**
```json
{
  "status": 200,
  "message": "로그인 성공",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiJ9..."
  }
}
```

**실패**

| HTTP 상태 | 에러 코드 | 조건 |
|-----------|-----------|------|
| 400 | VALIDATION_FAILED | 필수 필드 누락 |
| 401 | INVALID_CREDENTIALS | 이메일 미존재 또는 비밀번호 불일치 |

> 보안 규칙: 이메일 미존재와 비밀번호 불일치는 동일한 에러 메시지로 응답한다.

---

### 3.3 연구자 검색

```
GET /api/researchers
```

| 항목 | 내용 |
|------|------|
| 인증 | 필요 (Bearer Token) |
| 접근 권한 | ADMIN, DM, CRA |

#### Request

파라미터 없음. JWT 토큰에서 요청자 정보를 추출한다.

#### 가시성 매트릭스

| 요청자 | ADMIN 조회 | DM 조회 | CRA 조회 | CRC 조회 | NOT_APPROVAL 조회 |
|--------|:----------:|:-------:|:--------:|:--------:|:-----------------:|
| ADMIN | O | O | O | O | O |
| DM | X | O | O | O | O |
| CRA | X | X | O | O | O |

#### Response

**성공 (200 OK)**
```json
{
  "status": 200,
  "message": "조회 성공",
  "data": [
    {
      "id": 1,
      "name": "홍길동",
      "permission": "CRA"
    },
    {
      "id": 2,
      "name": "김철수",
      "permission": "DM"
    }
  ]
}
```

> 목록 응답은 요약 정보(id, name, permission)만 반환. email, 비밀번호 미포함.

**실패**

| HTTP 상태 | 에러 코드 | 조건 |
|-----------|-----------|------|
| 401 | INVALID_TOKEN | 토큰 미제공 또는 유효하지 않음 |
| 403 | ACCESS_DENIED | CRC 또는 NOT_APPROVAL 권한 |

---

### 3.4 연구자 상세 조회

```
GET /api/researchers/{id}
```

| 항목 | 내용 |
|------|------|
| 인증 | 필요 (Bearer Token) |
| 접근 권한 | 인증된 모든 사용자 |

#### Path Parameter

| 필드 | 타입 | 필수 | 설명 |
|------|------|:----:|------|
| id | Long | O | 조회할 연구자의 ID |

#### Response

**성공 (200 OK)**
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

> 상세 조회는 email, createdAt, updatedAt을 포함한다. 비밀번호는 미포함.

**실패**

| HTTP 상태 | 에러 코드 | 조건 |
|-----------|-----------|------|
| 401 | INVALID_TOKEN | 토큰 미제공 또는 유효하지 않음 |
| 404 | RESEARCHER_NOT_FOUND | 대상 연구자 미존재 |

---

### 3.5 타 사용자 삭제

```
DELETE /api/researchers/{id}
```

| 항목 | 내용 |
|------|------|
| 인증 | 필요 (Bearer Token) |
| 접근 권한 | ADMIN |

#### Path Parameter

| 필드 | 타입 | 필수 | 설명 |
|------|------|:----:|------|
| id | Long | O | 삭제할 연구자의 ID |

#### Response

**성공 (200 OK)**
```json
{
  "status": 200,
  "message": "연구자가 삭제되었습니다",
  "data": null
}
```

**실패**

| HTTP 상태 | 에러 코드 | 조건 |
|-----------|-----------|------|
| 400 | BAD_REQUEST | 본인 ID를 대상으로 지정 (본인 삭제는 `/me` 사용) |
| 401 | INVALID_TOKEN | 토큰 미제공 또는 유효하지 않음 |
| 403 | ACCESS_DENIED | ADMIN이 아닌 사용자 |
| 404 | RESEARCHER_NOT_FOUND | 대상 연구자 미존재 |

---

### 3.6 본인 계정 삭제

```
DELETE /api/researchers/me
```

| 항목 | 내용 |
|------|------|
| 인증 | 필요 (Bearer Token) |
| 접근 권한 | DM, CRA, CRC, NOT_APPROVAL |

#### Request

파라미터 없음. JWT 토큰에서 사용자 ID를 추출한다.

#### Response

**성공 (200 OK)**
```json
{
  "status": 200,
  "message": "계정이 삭제되었습니다",
  "data": null
}
```

**실패**

| HTTP 상태 | 에러 코드 | 조건 |
|-----------|-----------|------|
| 401 | INVALID_TOKEN | 토큰 미제공 또는 유효하지 않음 |
| 403 | ACCESS_DENIED | ADMIN 권한 (시스템 관리자 보호) |
| 404 | RESEARCHER_NOT_FOUND | 연구자 레코드 미존재 |

---

### 3.7 권한 변경

```
PATCH /api/researchers/{id}/permission
```

| 항목 | 내용 |
|------|------|
| 인증 | 필요 (Bearer Token) |
| 접근 권한 | ADMIN |
| Content-Type | application/json |

#### Path Parameter

| 필드 | 타입 | 필수 | 설명 |
|------|------|:----:|------|
| id | Long | O | 대상 연구자의 ID |

#### Request Body

| 필드 | 타입 | 필수 | 검증 | 설명 |
|------|------|:----:|------|------|
| permission | String | O | `@NotNull` | 변경할 권한 (ADMIN, DM, CRA, CRC, NOT_APPROVAL) |

#### Request 예시

```json
{
  "permission": "DM"
}
```

#### Response

**성공 (200 OK)**
```json
{
  "status": 200,
  "message": "권한이 변경되었습니다",
  "data": null
}
```

**실패**

| HTTP 상태 | 에러 코드 | 조건 |
|-----------|-----------|------|
| 400 | INVALID_PERMISSION | 유효하지 않은 permission 값 |
| 401 | INVALID_TOKEN | 토큰 미제공 또는 유효하지 않음 |
| 403 | ACCESS_DENIED | ADMIN이 아닌 사용자 |
| 404 | RESEARCHER_NOT_FOUND | 대상 연구자 미존재 |

---

## 4. 에러 코드 총괄

| 에러 코드 | HTTP 상태 | 메시지 | 발생 API |
|-----------|:---------:|--------|----------|
| VALIDATION_FAILED | 400 | 입력값이 올바르지 않습니다 | 회원가입, 로그인 |
| BAD_REQUEST | 400 | 잘못된 요청입니다 | 타 사용자 삭제 (본인 ID 지정 시) |
| INVALID_PERMISSION | 400 | 유효하지 않은 권한입니다 | 권한 변경 |
| INVALID_CREDENTIALS | 401 | 이메일 또는 비밀번호가 올바르지 않습니다 | 로그인 |
| INVALID_TOKEN | 401 | 유효하지 않은 토큰입니다 | 인증 필요 API 공통 |
| ACCESS_DENIED | 403 | 접근 권한이 없습니다 | 검색, 삭제, 권한 변경 |
| RESEARCHER_NOT_FOUND | 404 | 연구자를 찾을 수 없습니다 | 상세 조회, 삭제, 권한 변경 |
| DUPLICATE_EMAIL | 409 | 이미 사용 중인 이메일입니다 | 회원가입 |

---

## 5. 권한별 API 접근 매트릭스

| API | ADMIN | DM | CRA | CRC | NOT_APPROVAL | 비로그인 |
|-----|:-----:|:--:|:---:|:---:|:------------:|:--------:|
| POST /api/auth/signup | - | - | - | - | - | O |
| POST /api/auth/login | - | - | - | - | - | O |
| GET /api/researchers | O | O | O | X | X | X |
| GET /api/researchers/{id} | O | O | O | O | O | X |
| DELETE /api/researchers/{id} | O | X | X | X | X | X |
| DELETE /api/researchers/me | X | O | O | O | O | X |
| PATCH /api/researchers/{id}/permission | O | X | X | X | X | X |