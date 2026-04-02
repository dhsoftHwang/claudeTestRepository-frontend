# Frontend_INFO — Researcher Module Frontend

| 항목 | 내용 |
|------|------|
| 문서 버전 | 1.1 |
| 작성일 | 2026-04-01 |
| 프로젝트명 | Researcher Module Frontend |
| 패키지명 | test-app-frontend |

---

## 1. 프로젝트 개요

본 레포지토리는 **Researcher Module** 프로젝트의 **프론트엔드 파트**이다.

임상시험 연구 환경에서 연구자(Researcher)의 가입, 인증, 권한 관리, 조회, 삭제를 수행하는 웹 클라이언트로, 별도의 백엔드 API 서버(Spring Boot)와 통신하여 동작한다.

### 전체 시스템 구조

```
┌─────────────────────────────┐         HTTPS / JSON         ┌──────────────────────────┐
│   Researcher Module         │  ─────────────────────────▶  │  Researcher Module       │
│   Frontend (이 레포지토리)    │  ◀─────────────────────────  │  API Server (Backend)    │
│   Next.js 16 / React 19     │     ApiResponse<T> JSON      │  Spring Boot 3.5         │
└─────────────────────────────┘                               └────────────┬─────────────┘
                                                                           │ JPA
                                                                           ▼
                                                                    ┌─────────────┐
                                                                    │    PostgreSQL     │
                                                                    └─────────────┘
```

---

## 2. 기술 스택

| 구분 | 기술 | 버전 |
|------|------|------|
| Framework | Next.js | 16.2.1 |
| UI Library | React | 19.2.4 |
| Language | TypeScript | 5.x |
| Styling | Tailwind CSS | 4.x |
| Linter | ESLint | 9.x |
| Package Manager | npm | - |

---

## 3. 프론트엔드 담당 범위

이 프론트엔드가 구현해야 할 기능은 백엔드 API 서버의 7개 엔드포인트에 대응한다.

### 3.1 페이지/기능 매핑

| 기능 | API Endpoint | Method | 프론트엔드 역할 |
|------|-------------|--------|-----------------|
| 회원가입 | `POST /api/auth/signup` | POST | 가입 폼 UI, 유효성 검증, 요청 전송 |
| 로그인 | `POST /api/auth/login` | POST | 로그인 폼 UI, JWT 토큰 저장/관리 |
| 연구자 검색 | `GET /api/researchers` | GET | 연구자 목록 테이블 (요약: id, name, permission), 권한별 가시성 반영 |
| 연구자 상세 조회 | `GET /api/researchers/{id}` | GET | 상세 정보 표시 (email, name, permission, createdAt, updatedAt) |
| 타 사용자 삭제 | `DELETE /api/researchers/{id}` | DELETE | 삭제 버튼, 확인 다이얼로그 (ADMIN 전용) |
| 본인 계정 삭제 | `DELETE /api/researchers/me` | DELETE | 계정 삭제 UI (ADMIN 제외) |
| 권한 변경 | `PATCH /api/researchers/{id}/permission` | PATCH | 권한 선택 드롭다운, 변경 요청 (ADMIN 전용) |

### 3.2 인증 처리

- 로그인 성공 시 서버로부터 JWT `accessToken`을 수신하여 클라이언트에 저장한다.
- 인증이 필요한 API 요청 시 `Authorization: Bearer {token}` 헤더를 포함한다.
- 토큰 만료 또는 인증 실패(401) 시 로그인 페이지로 리다이렉트한다.

### 3.3 권한별 UI 분기

| 권한 | 연구자 검색 | 연구자 상세 조회 | 타 사용자 삭제 | 본인 삭제 | 권한 변경 |
|------|:----------:|:-------------:|:------------:|:--------:|:--------:|
| ADMIN | O (전체) | O | O | X | O |
| DM | O (ADMIN 제외) | O | X | O | X |
| CRA | O (ADMIN, DM 제외) | O | X | O | X |
| CRC | X | O | X | O | X |
| NOT_APPROVAL | X | O | X | O | X |

---

## 4. 백엔드 API 연동 정보

### 4.1 API 서버

| 항목 | 내용 |
|------|------|
| 프레임워크 | Spring Boot 3.5.13 (Java 17) |
| 그룹 | com.dhsoft.test |
| 데이터베이스 | PostgreSQL |
| 인증 방식 | JWT (Bearer Token) |
| 응답 형식 | `ApiResponse<T>` — `{ status, message, data }` |

### 4.2 API 엔드포인트 목록

| Method | Endpoint | 설명 | 인증 |
|--------|----------|------|:----:|
| POST | `/api/auth/signup` | 회원가입 | X |
| POST | `/api/auth/login` | 로그인 (JWT 발급) | X |
| GET | `/api/researchers` | 연구자 목록 조회 (요약) | O |
| GET | `/api/researchers/{id}` | 연구자 상세 조회 | O |
| DELETE | `/api/researchers/{id}` | 타 사용자 삭제 (ADMIN) | O |
| DELETE | `/api/researchers/me` | 본인 계정 삭제 | O |
| PATCH | `/api/researchers/{id}/permission` | 권한 변경 (ADMIN) | O |

### 4.3 공통 응답 형식

```json
{
  "status": 200,
  "message": "요청 성공",
  "data": {}
}
```

### 4.4 에러 코드

| 에러 코드 | HTTP 상태 | 메시지 | 프론트엔드 처리 |
|-----------|-----------|--------|----------------|
| VALIDATION_FAILED | 400 | 입력값이 올바르지 않습니다 | 폼 유효성 오류 표시 |
| BAD_REQUEST | 400 | 잘못된 요청입니다 | 오류 메시지 표시 (예: ADMIN 자기 삭제 시도) |
| INVALID_PERMISSION | 400 | 유효하지 않은 권한입니다 | 오류 메시지 표시 |
| INVALID_CREDENTIALS | 401 | 이메일 또는 비밀번호가 올바르지 않습니다 | 로그인 실패 안내 |
| INVALID_TOKEN | 401 | 유효하지 않은 토큰입니다 | 로그인 페이지 리다이렉트 |
| ACCESS_DENIED | 403 | 접근 권한이 없습니다 | 접근 제한 안내 |
| RESEARCHER_NOT_FOUND | 404 | 연구자를 찾을 수 없습니다 | 오류 메시지 표시 |
| DUPLICATE_EMAIL | 409 | 이미 사용 중인 이메일입니다 | 가입 폼 이메일 중복 안내 |

---

## 5. 사용자 역할 정의

| 역할 | 설명 |
|------|------|
| ADMIN | 시스템 관리자 — 전체 권한 보유 |
| DM | Data Manager — 데이터 관리 담당 |
| CRA | Clinical Research Associate — 임상시험 모니터링 담당 |
| CRC | Clinical Research Coordinator — 임상시험 현장 조정 담당 |
| NOT_APPROVAL | 승인 대기 — 가입 직후 기본 상태, ADMIN 승인 필요 |

---

## 6. 관련 문서

### 6.1 프론트엔드 설계 문서

| 문서 | 설명 | 위치 |
|------|------|------|
| Proposal.md | 프론트엔드 프로젝트 기획서 | `documents-frontend/` |
| SRS.md | 프론트엔드 요구사항 정의서 | `documents-frontend/` |
| FS.md | 프론트엔드 기능명세서 | `documents-frontend/` |
| SOW.md | 프론트엔드 작업 기술서 | `documents-frontend/` |
| WBS.md | 프론트엔드 작업 분류 체계 | `documents-frontend/` |
| plan.md | 프론트엔드 구현 계획서 | `documents-frontend/` |

### 6.2 백엔드 API 설계 문서

| 문서 | 설명 | 위치 |
|------|------|------|
| Proposal.md | 백엔드 프로젝트 기획서 | `documents-api/` |
| SRS.md | 백엔드 요구사항 정의서 | `documents-api/` |
| FS.md | 백엔드 기능명세서 | `documents-api/` |
| SOW.md | 백엔드 작업 기술서 | `documents-api/` |
| WBS.md | 백엔드 작업 분류 체계 | `documents-api/` |
| plan.md | 백엔드 구현 계획서 | `documents-api/` |

> `documents-api/` 폴더의 문서들은 백엔드 API 서버의 설계 문서이며, 프론트엔드 개발 시 API 연동 규격의 참고 자료로 활용한다.