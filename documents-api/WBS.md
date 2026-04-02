# 작업 분류 체계 (Work Breakdown Structure)

## Researcher Module API

| 항목 | 내용 |
|------|------|
| 문서 버전 | 1.0 |
| 작성일 | 2026-03-31 |
| 프로젝트명 | Researcher Module API |
| 총 작업 기간 | 1.5일 (12h) |
| 시작일 | 2026-03-31 |
| 마감일 (Due Date) | 2026-04-01 (오후) |

---

## 1. 일정 총괄

| WBS ID | 작업 항목 | 소요 시간 | 시작 | 종료 | 선행 작업 |
|--------|-----------|:---------:|------|------|-----------|
| WBS-1 | 프로젝트 기반 설정 | 1.0h | Day1 09:00 | Day1 10:00 | - |
| WBS-2 | Entity & Repository | 0.5h | Day1 10:00 | Day1 10:30 | WBS-1 |
| WBS-3 | 인증 시스템 구현 | 3.5h | Day1 10:30 | Day1 14:00 | WBS-2 |
| WBS-4 | 연구자 관리 API 구현 | 3.0h | Day1 14:00 | Day1 17:00 | WBS-3 |
| WBS-5 | 예외 처리 체계 구현 | 1.5h | Day2 09:00 | Day2 10:30 | WBS-1 |
| WBS-6 | 통합 테스트 및 검증 | 2.5h | Day2 10:30 | Day2 13:00 | WBS-1~5 |
| | **합계** | **12.0h** | | | |

> WBS-5(예외 처리)는 WBS-3, WBS-4 개발 시 임시 구현 후, Day2에 정리/보완하는 방식으로 진행한다.

---

## 2. 간트 차트

```
           Day 1 (03/31)                      Day 2 (04/01)
     09   10   11   12   13   14   15   16   17    09   10   11   12   13
      |    |    |    |    |    |    |    |    |      |    |    |    |    |
WBS-1 ████                                         
WBS-2      ██                                      
WBS-3      ░░░████████████████                     
WBS-4                              ██████████████  
WBS-5                                               ██████████
WBS-6                                                    ░░░░░████████████
      |    |    |    |    |    |    |    |    |      |    |    |    |    |
                                                                   ▲
                                                              Due Date
████ = 작업 구간    ░░░ = 선행 작업 대기/병행
```

---

## 3. 작업 분류 상세

---

### WBS-1: 프로젝트 기반 설정

| 항목 | 내용 |
|------|------|
| 소요 시간 | 1.0h |
| 일정 | Day1 09:00 ~ 10:00 |
| 선행 작업 | 없음 |

| Task ID | 작업 | 소요 | 산출물 | 담당 |
|---------|------|:----:|--------|------|
| 1-1 | application.yml 작성 | 15m | `src/main/resources/application.yml` | 개발 |
| 1-2 | Permission Enum 생성 | 10m | `enums/Permission.java` | 개발 |
| 1-3 | ApiResponse 클래스 생성 | 10m | `dto/ApiResponse.java` | 개발 |
| 1-4 | BaseEntity 생성 | 10m | `entity/BaseEntity.java` | 개발 |
| 1-5 | JPA Auditing 설정 | 5m | `config/JpaAuditingConfig.java` | 개발 |
| 1-6 | 빌드 및 DB 연결 확인 | 10m | - | 검증 |

**마일스톤**: 애플리케이션 기동, PostgreSQL 연결 성공

---

### WBS-2: Entity & Repository 구현

| 항목 | 내용 |
|------|------|
| 소요 시간 | 0.5h |
| 일정 | Day1 10:00 ~ 10:30 |
| 선행 작업 | WBS-1 |

| Task ID | 작업 | 소요 | 산출물 | 담당 |
|---------|------|:----:|--------|------|
| 2-1 | Researcher Entity 생성 | 15m | `entity/Researcher.java` | 개발 |
| 2-2 | ResearcherRepository 생성 | 10m | `repository/ResearcherRepository.java` | 개발 |
| 2-3 | 기동 후 테이블 생성 확인 | 5m | - | 검증 |

**마일스톤**: `researcher` 테이블 자동 생성 확인

---

### WBS-3: 인증 시스템 구현

| 항목 | 내용 |
|------|------|
| 소요 시간 | 3.5h |
| 일정 | Day1 10:30 ~ 14:00 |
| 선행 작업 | WBS-2 |

| Task ID | 작업 | 소요 | 산출물 | 담당 |
|---------|------|:----:|--------|------|
| 3-1 | JwtTokenProvider 구현 | 30m | `security/JwtTokenProvider.java` | 개발 |
| 3-2 | CustomUserDetails 구현 | 15m | `security/CustomUserDetails.java` | 개발 |
| 3-3 | CustomUserDetailsService 구현 | 15m | `security/CustomUserDetailsService.java` | 개발 |
| 3-4 | JwtAuthenticationFilter 구현 | 25m | `security/JwtAuthenticationFilter.java` | 개발 |
| 3-5 | SecurityConfig 구성 | 20m | `config/SecurityConfig.java` | 개발 |
| 3-6 | SignupRequest DTO 생성 | 10m | `dto/SignupRequest.java` | 개발 |
| 3-7 | LoginRequest DTO 생성 | 5m | `dto/LoginRequest.java` | 개발 |
| 3-8 | LoginResponse DTO 생성 | 5m | `dto/LoginResponse.java` | 개발 |
| 3-9 | AuthService 구현 | 25m | `service/AuthService.java` | 개발 |
| 3-10 | AuthController 구현 | 15m | `controller/AuthController.java` | 개발 |
| 3-11 | 회원가입/로그인 API 검증 | 15m | - | 검증 |

**마일스톤**: 회원가입 → 로그인 → JWT 토큰 수신 확인

---

### WBS-4: 연구자 관리 API 구현

| 항목 | 내용 |
|------|------|
| 소요 시간 | 3.0h |
| 일정 | Day1 14:00 ~ 17:00 |
| 선행 작업 | WBS-3 |

| Task ID | 작업 | 소요 | 산출물 | 담당 |
|---------|------|:----:|--------|------|
| 4-1 | ResearcherResponse DTO 생성 | 10m | `dto/ResearcherResponse.java` | 개발 |
| 4-2 | PermissionUpdateRequest DTO 생성 | 5m | `dto/PermissionUpdateRequest.java` | 개발 |
| 4-3 | searchResearchers 구현 | 30m | `service/ResearcherService.java` | 개발 |
| 4-4 | deleteResearcher 구현 | 20m | `service/ResearcherService.java` | 개발 |
| 4-5 | deleteMyAccount 구현 | 15m | `service/ResearcherService.java` | 개발 |
| 4-6 | changePermission 구현 | 15m | `service/ResearcherService.java` | 개발 |
| 4-7 | ResearcherController 구현 | 25m | `controller/ResearcherController.java` | 개발 |
| 4-8 | 권한별 API 검증 | 20m | - | 검증 |

**마일스톤**: 6개 API 전체 동작, 권한별 접근 제어 확인

---

### WBS-5: 예외 처리 체계 구현

| 항목 | 내용 |
|------|------|
| 소요 시간 | 1.5h |
| 일정 | Day2 09:00 ~ 10:30 |
| 선행 작업 | WBS-1 (WBS-3, 4와 병행 가능) |

| Task ID | 작업 | 소요 | 산출물 | 담당 |
|---------|------|:----:|--------|------|
| 5-1 | ErrorCode Enum 생성 | 15m | `exception/ErrorCode.java` | 개발 |
| 5-2 | CustomException 생성 | 10m | `exception/CustomException.java` | 개발 |
| 5-3 | GlobalExceptionHandler 구현 | 30m | `exception/GlobalExceptionHandler.java` | 개발 |
| 5-4 | 기존 Service에서 예외 적용 확인 | 20m | - | 리팩토링 |
| 5-5 | 에러 응답 형식 검증 | 15m | - | 검증 |

**마일스톤**: 모든 에러가 `ApiResponse` 형식으로 통일

---

### WBS-6: 통합 테스트 및 검증

| 항목 | 내용 |
|------|------|
| 소요 시간 | 2.5h |
| 일정 | Day2 10:30 ~ 13:00 |
| 선행 작업 | WBS-1 ~ WBS-5 |

| Task ID | 작업 | 소요 | 상세 | 담당 |
|---------|------|:----:|------|------|
| 6-1 | 인증 흐름 테스트 (T-01~T-06) | 30m | 가입, 중복, 로그인, 실패 케이스 | QA |
| 6-2 | 검색 권한 테스트 (T-07~T-11) | 30m | ADMIN/DM/CRA/CRC/NOT_APPROVAL 각각 | QA |
| 6-3 | 삭제 권한 테스트 (T-12~T-16) | 25m | 타 사용자 삭제, 본인 삭제, ADMIN 보호 | QA |
| 6-4 | 권한 변경 테스트 (T-17~T-19) | 20m | ADMIN 전용, 잘못된 값 | QA |
| 6-5 | 토큰 검증 테스트 (T-20~T-21) | 15m | 미인증, 만료 토큰 | QA |
| 6-6 | 버그 수정 및 최종 검증 | 30m | 발견된 이슈 수정, 재검증 | 개발/QA |

**마일스톤**: T-01 ~ T-21 전체 통과, 프로젝트 완료

---

## 4. 마일스톤 요약

| 마일스톤 | 완료 시점 | 검증 기준 |
|----------|-----------|-----------|
| M1: 환경 구축 완료 | Day1 10:00 | 빌드 성공, PostgreSQL 연결 |
| M2: 데이터 계층 완료 | Day1 10:30 | researcher 테이블 생성 |
| M3: 인증 완료 | Day1 14:00 | 가입 → 로그인 → JWT 발급 |
| M4: 전체 API 완료 | Day1 17:00 | 6개 API 정상 동작 |
| M5: 예외 처리 완료 | Day2 10:30 | 에러 응답 통일 |
| **M6: 프로젝트 완료** | **Day2 13:00** | **T-01~T-21 전체 통과** |

---

## 5. 리스크 및 대응 방안

| 리스크 | 영향도 | 발생 가능성 | 대응 방안 |
|--------|:------:|:----------:|-----------|
| Spring Security 설정 복잡도 | 높음 | 중간 | WBS-3에 가장 많은 시간 배분 (3.5h) |
| JWT 토큰 검증 오류 | 높음 | 중간 | WBS-3-11에서 즉시 검증, WBS-6에서 재확인 |
| PostgreSQL 연결 실패 | 높음 | 낮음 | WBS-1-6에서 초기 확인, application.yml 재점검 |
| 권한 필터링 로직 오류 | 중간 | 중간 | WBS-4-8에서 5개 권한 모두 개별 테스트 |
| 예외 처리 누락 | 중간 | 낮음 | WBS-5에서 Service 코드 전체 리뷰 |

---

## 6. 작업 의존 관계

```
Day 1 (8h)                                Day 2 (4h)
──────────────────────────────────         ──────────────────────

WBS-1 (1.0h)                              WBS-5 (1.5h)
  │                                         │
  ▼                                         ▼
WBS-2 (0.5h)                              WBS-6 (2.5h)
  │                                         │
  ▼                                         ▼
WBS-3 (3.5h)                              ★ 프로젝트 완료
  │                                        (Day2 13:00)
  ▼
WBS-4 (3.0h)

Critical Path: WBS-1 → WBS-2 → WBS-3 → WBS-4 → WBS-5 → WBS-6
```