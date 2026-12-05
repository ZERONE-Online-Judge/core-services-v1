# 공용 채점과 통합 관리자

Core Compose에는 `sso`, `mail-worker`, `judge`가 있습니다. `judge`는 에이전트 배정·진행·결과와 실행 자료를 `judge-data` 볼륨에 저장합니다. Admin 백엔드는 별도 Compose에서 서비스별 API를 동시에 조회하고 연결할 수 없는 서비스 상태를 개별적으로 표시합니다. Contest와 Editor부터 연결하는 운영 배치는 [Core VM 전환 절차](core-vm-cutover.md)를 따릅니다.

| 구성 | 역할 |
| --- | --- |
| Core Judge | 대기열, 에이전트 등록과 작업 임대, 실행 자료, 진행률, 결과 재전달 |
| Contest | 참가자 제출, 스코어보드, 재채점 결과 적용 |
| Editor | 제작 작업·권한·리비전, 검증 이력, 패키지 저장 |
| Problems | 공개 심사, 문제집, 제출·부분 점수 이력 |
| ZOJ Admin 웹 | 세 서비스 통계와 관리 메뉴, 공용 큐·채점기 관리 |

[ZOJ Admin 웹 저장소](https://github.com/ZERONE-Online-Judge/admin-frontend-v1), [ZOJ Admin API 저장소](https://github.com/ZERONE-Online-Judge/admin-backend-v1)

## 공용 Judge 연결

작업 취소는 생성 요청보다 먼저 도착할 수 있습니다. 인증된 서비스의
`DELETE /api/judge/v1/{service}/jobs/{id}`는 아직 없는 작업에도 `cancelled`를
반환하고 서비스·작업 ID만 별도 취소 기록에 보관합니다. 이후 같은 ID의 생성이나
스냅샷 요청은 실행 대기열에 들어가지 않습니다. 이 기록은 완료 작업의 보관 기간이
지나도 유지하며, 이미 완료한 작업의 결과는 취소 요청으로 바뀌지 않습니다.

Contest의 검증 보조 도구도 자기 서비스 키로 공용 `editor-execute-v1` 실행을
요청할 수 있습니다. 기존 catalog·profile·실행 이미지 capability·자료 무결성
검사를 그대로 적용하며, 보조 작업은 `bulk` 큐를 사용합니다. 서비스 키를
공유하거나 API 호스트에서 제출 코드를 실행하지 않습니다.

- 제품과 에이전트는 Core의 사설 HTTPS 게이트웨이로 연결합니다. 제품 VM별로 해당 제품의 `/api/judge/v1/{service}/*`를 허용하고, 에이전트 VM에는 `/api/internal/judge/*`를 허용합니다. 상태 확인 경로는 각 연결 주체에게 함께 엽니다. Admin의 Judge API는 Core 호스트의 루프백을 사용합니다.
- Core의 `JUDGE_CLIENT_SECRETS`에는 사용 중인 서비스별로 다른 키를 등록합니다. `JUDGE_NODE_SECRETS`에는 노드 이름별 키를 등록하며, 각 에이전트의 `JUDGE_NODE_NAME`과 `JUDGE_NODE_SECRET`을 그 등록값과 맞춥니다. 에이전트의 `INTERNAL_API_BASE_URL`은 사설 HTTPS 주소에 `/api`를 붙인 값입니다. Core의 `JUDGE_PUBLIC_ORIGIN`에는 에이전트가 자료를 받을 때 사용하는 같은 HTTPS 오리진을 지정합니다.
- Contest는 `CORE_JUDGE_API_URL`, `CORE_JUDGE_TOKEN`, 로컬 전달 워커 전용 `CORE_JUDGE_WORKER_SECRET`을 설정합니다. 사설 CA 인증서를 읽기 전용으로 마운트하고 `CORE_JUDGE_CA_FILE`을 해당 파일로 지정합니다. 마이그레이션 `0075_core_judge_dispatch`를 적용한 뒤 `core-judge` 프로필로 전달 워커 한 개를 실행합니다. 워커는 Contest DB에서 제출 작업을 받아 고정된 테스트 자료를 Core에 복사하고, 진행률과 결과를 Contest에 반영합니다. 직접 배정을 끝낸 뒤에도 Contest DB의 제출·배정 기록과 전달 워커가 필요합니다. 공개 채점기 상태는 대회 작업을 처리할 수 있는 Core 물리 노드 수를 표시합니다.
- Editor는 `EDITOR_CORE_JUDGE_API_URL`, `EDITOR_CORE_JUDGE_TOKEN`, `EDITOR_CORE_JUDGE_CA_FILE`로 새 실행·검증·정답 생성에 연결합니다. `EDITOR_ZOJ_API_URL`과 해당 브리지 설정은 대회로 문제를 가져오고 기존 실행 결과를 조회하는 데 계속 사용합니다.
- Problems를 연결할 때는 `PROBLEMS_CORE_JUDGE_API_URL`, `PROBLEMS_CORE_JUDGE_TOKEN`으로 채점과 새 문제 패키지 검증을 연결합니다. 로그인과 출제자 계정 확인에는 Core SSO 설정을 사용합니다. 기존 채점 서버를 쓰는 실행과 결과 반영은 전환 전에 마무리합니다.

## 채점 에이전트 배정

통합 관리자 채점 화면의 **채점 에이전트**에서 노드별로 **대회**, **에디터**, **문제집**을 선택해 새로 배정받을 작업을 정합니다. 세 항목을 모두 해제하면 해당 노드는 새 작업을 받지 않습니다. 이미 배정된 작업은 기존 임대로 완료할 수 있습니다. 저장한 선택은 Core의 Judge DB에 보관되어 에이전트 재등록과 Core 재시작 후에도 적용됩니다.

관리자에서 설정한 적 없는 노드는 `JUDGE_NODE_POOLS`에 지정된 기본값을 사용합니다. 해당 노드의 환경 설정도 없으면 세 서비스가 기본으로 선택됩니다. 노드 자체의 배정을 일시 중지하거나 서비스 큐 전체에서 새 배정을 멈출 수 있습니다. `JUDGE_CONCURRENT_LIMITS`는 서비스별 동시 실행 한도이며 `JUDGE_CONTEST_RESERVED_SLOTS`는 대회 작업을 받는 노드의 대회 예약 슬롯을 정합니다.

`GET /api/judge/v1/{service}/queue-status`는 해당 서비스 키로 대기·실행 수, 배정 가능한 슬롯, 최근 30분의 완료 작업 실행 시간 중앙값을 확인하는 내부 경로입니다. 새 작업의 시작 시각은 근사치이며, 완료 시간 표본이 5건 이상일 때 혼잡한 대기열에서도 근사치를 계산할 수 있습니다.

## admin.zoj.kr 연결

- `SSO_CLIENT_ORIGINS`에 `admin`의 공개 오리진을 추가합니다. Admin 웹에서 `VITE_ZOJ_SSO_ORIGIN`을 Core SSO로 설정하고 `/api/admin/*`를 별도 Admin API로 같은 오리진에서 프록시합니다. 프록시는 세션 쿠키와 브라우저 `Origin`을 전달합니다.
- Admin API는 `SSO_ADMIN_CLIENT_SECRET`과 대응하는 `ADMIN_SSO_CLIENT_SECRET`으로 Core에 활성 세션과 부여된 서비스 운영 권한을 매 요청 확인합니다. 변경 요청에는 등록된 Admin 오리진이 필요합니다. Admin API는 Core 계정 DB에 직접 연결하지 않습니다.
- Admin API의 `ADMIN_SERVICE_APIS`는 연결할 서비스의 `/api` 기본 주소입니다. `ADMIN_SERVICE_TOKENS`를 Contest의 `CORE_ADMIN_TOKEN`, Editor의 `EDITOR_CORE_ADMIN_TOKEN`, Problems의 `PROBLEMS_CORE_ADMIN_TOKEN`과 각각 맞춥니다. `ADMIN_JUDGE_SECRET`은 Core의 `JUDGE_ADMIN_SECRET`과 일치시킵니다.
- Contest·Editor·Problems 웹의 `VITE_ZOJ_ADMIN_ORIGIN` 기본값은 `https://admin.zoj.kr`입니다. 기존 서비스 관리자 화면 주소를 통합 관리자 경로로 연결합니다. 대회별 운영자 도구는 Contest 권한으로 접근합니다.
- Contest의 관리 동작은 Core 계정의 현재 권한을 확인한 후 Contest의 감사 기록을 남깁니다. Editor 작업·문제 내역은 Editor API, Problems 문제 공개 심사는 Problems API에서 처리합니다.

### 서비스 운영자 권한

`SSO_SERVICE_MASTER_EMAIL`은 기본 `zoj.service@gmail.com`입니다. 해당 이메일과 기존 마스터 표시를 모두 가진 계정만 서비스 마스터이며, 이전에 다른 계정에 저장한 마스터 표시만으로는 관리자 권한을 얻지 않습니다. 이 계정은 운영자 관리 화면에서 수정하거나 정지할 수 없습니다.

마스터는 통합 관리자 **서비스 운영자** 메뉴에서 기존 ZOJ 계정을 검색해 운영자로 추가하고 권한을 설정하거나 회수합니다. 권한은 Core 계정 ID에 연결하며, 대회 총괄·마스터 같은 대회별 역할과 별개입니다. `POST /api/internal/admin/permissions`의 카탈로그가 권한 코드와 화면 이름의 기준입니다.

- 조회·생성·수정·삭제는 각각 부여합니다. 조회 없이 작업 권한만 받은 경우에는 작업 대상의 번호·제목·상태 등 필요한 최소 정보만 선택 화면에 제공합니다.
- 대회 생성과 총괄 배정은 독립 권한입니다. 대회 관련 권한은 모든 대회에 적용합니다. 총괄로 지정한 계정이 해당 대회 운영진에 없으면 운영진에도 추가합니다. 운영 화면 조회만으로 설정이나 자료를 수정할 수 없습니다.
- 사용자 조회·계정 수정·정지·해제는 독립 권한입니다. 아이디 변경은 중복 확인과 기존 30일 제한을 따릅니다. 이메일 변경은 세션을 폐기하며 기존 대회 소속은 유지합니다. 운영자 계정의 로그인 이메일 변경은 마스터만 할 수 있습니다.
- 운영 로그·접속 로그·이메일 로그·이메일 전송 현황·발송 관리도 독립 권한입니다. 채점 현황 조회·채점기 조회·관리·대기열 정책 수정·작업 취소를 나눕니다. 공지 작성 권한으로 저장한 공지는 즉시 공개됩니다.
- 정지에는 사유와 변경 확인이 필요합니다. 기존 세션과 서비스 토큰은 즉시 폐기하며, 정지 해제 후에도 새로 로그인해야 합니다. 각 웹은 Core의 공통 정지 안내를 불러와 로그인 또는 세션 종료 시 같은 모달에 사유를 표시합니다.

Core Judge 관리자 요청은 기존 `JUDGE_ADMIN_SECRET`과 함께 `X-Core-Admin-Session`에 활성 브라우저 세션 토큰을 전달해야 합니다. Judge는 `JUDGE_ADMIN_IDENTITY_ORIGIN`의 Core SSO에 권한을 확인하며 기본 Compose 주소는 `http://sso:8180`입니다. 이 토큰과 서비스 키는 내부 Admin API 사이에서만 전달합니다.

권한 모델을 처음 적용할 때는 Core SSO의 새 API와 공통 정지 안내 파일을 먼저 준비합니다. 이어서 Contest API와 Admin API를 갱신하고, 새 세션 헤더를 전달하는 Admin API가 준비된 뒤 Core Judge를 갱신합니다. 웹은 각 API와 공통 파일이 준비된 뒤 갱신합니다. SSO와 Judge 이미지를 따로 지정한 운영 환경에서는 두 이미지 태그를 각각 확인합니다.

스테이징에서는 Contest, Editor, Problems를 각각 한 번씩 중지해 나머지 서비스가 로그인하고 Core Judge에 작업을 제출할 수 있는지 확인합니다. 내린 서비스의 관리자 카드와 데이터만 연결 실패로 표시되어야 합니다. 노드를 일시 중단한 뒤 이미 잡은 작업의 결과와 다른 노드의 신규 배정도 확인합니다.

### Core의 Admin 전용 SSO API

같은 VM의 Admin API는 Core 호스트의 `http://127.0.0.1:8180/api`에 연결하고 `SSO_ADMIN_CLIENT_SECRET`과 일치하는 Bearer 키를 사용합니다. 모든 뷰는 JSON 필드 `session_token`으로 활성 운영자 세션과 해당 작업의 권한을 확인합니다.

| POST 경로 | 결과 |
| --- | --- |
| `/api/internal/admin/session` | 현재 계정과 `permissions`, `can_access_admin`, `can_manage_operators` |
| `/api/internal/admin/logout` | 공용 로그인 세션을 폐기하고 `data.revoked=true` |
| `/api/internal/admin/permissions` | 권한 코드·이름·분류 카탈로그 |
| `/api/internal/admin/operators` | 마스터 전용 운영자 목록 |
| `/api/internal/admin/operators/{account_id}/set` | 마스터 전용 권한 교체, `permissions` 배열 |
| `/api/internal/admin/operators/{account_id}/remove` | 마스터 전용 운영자 권한 회수 |
| `/api/internal/admin/users` | 계정 검색과 페이지 조회, 비밀번호 설정 여부와 패스키 수 |
| `/api/internal/admin/users/{account_id}` | 계정 상세, 활성 SSO 세션과 최근 공통 인증 활동 |
| `/api/internal/admin/users/lookup` | 작업 권한으로 계정을 선택하는 최소 검색 정보 |
| `/api/internal/admin/users/{account_id}/handle-availability` | 아이디 중복과 다음 변경 가능 시각 확인 |
| `/api/internal/admin/users/{account_id}/update` | 확인 후 아이디·프로필·이메일 변경 |
| `/api/internal/admin/users/{account_id}/suspend` | 확인과 사유 입력 후 계정 정지 |
| `/api/internal/admin/users/{account_id}/unsuspend` | 확인 후 계정 정지 해제 |
| `/api/internal/admin/identity-audit` | 계정 변경과 운영자 권한 변경 기록 |
| `/api/internal/admin/mail/usage` | 공통 메일 전송 상태별 건수, 발송 서비스별 집계와 공급자 사용량 |
| `/api/internal/admin/mail/deliveries` | 발송 서비스·상태별 전달 이력과 시도 횟수 |
| `/api/internal/admin/inquiries` | 공통 문의 목록과 서비스별 필터 |
| `/api/internal/admin/inquiries/{id}/answer` | 문의자에게 보낼 답변을 저장하고 공통 메일 큐에 추가 |

전용 키가 맞지 않으면 `401 admin_client_unauthorized`, 세션이 없거나 만료됐으면 `401 authentication_required`, 필요한 권한이 없으면 `403 service_permission_required`를 반환합니다. 운영 권한이 전혀 없거나 마스터 전용 기능을 요청하면 `403 service_master_required`입니다. 정지로 폐기된 세션에는 `401 account_suspended`와 `reason`을 반환합니다. 공개 SSO 프록시는 이 경로를 차단합니다.

공통 인증 활동에는 성공한 로그인, 새 서비스 세션 연결, 로그아웃과 인증 수단 변경을 90일 동안 보관합니다. 활동에는 계정, 시각, 이벤트 종류, 서비스 종류만 기록합니다. 이전에 수집하지 않은 활동은 추가로 생성되지 않으며, 기존 활성 세션은 계정 상세에서 확인할 수 있습니다.

공통 메일 사용량은 설정된 공급자가 Resend인 경우 계정 단위 발송량을 조회합니다. 사용량 읽기를 허용한 키가 있어야 공급자 한도와 최근 7일 집계를 확인할 수 있습니다. 전달 이력에는 발송 서비스, 메일 전달 ID, 상태, 시도 횟수와 시각만 표시합니다.

공개 `POST /api/public/contact-inquiries`는 서비스 분류, 이름, 회신 이메일, 제목과 본문을 받습니다. 브라우저 출처는 공통 SSO와 구성에 등록한 서비스 오리진으로 제한합니다. 메일 설정이 활성화되어 있으면 등록된 서비스 마스터에게 문의 접수 알림을 전달합니다. 답변을 저장하는 트랜잭션에서 접수 이메일을 수신자로 사용해 메일을 큐에 넣으며, 동일한 답변을 다시 요청해도 중복 발송되지 않습니다.
