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

- Core에서 `JUDGE_CLIENT_SECRETS`에 `contest`, `editor`, `problems`마다 다른 키를 지정합니다. `JUDGE_NODE_SECRETS`는 에이전트 노드 이름별 키입니다. 키는 종류별로 분리합니다.
- 채점 에이전트의 `INTERNAL_API_BASE_URL`을 Core Judge의 `/api`로 설정합니다. 에이전트의 `JUDGE_NODE_NAME`과 `JUDGE_NODE_SECRET`은 Core의 노드 키 등록 내용과 일치해야 합니다. `JUDGE_PUBLIC_ORIGIN`은 에이전트가 채점 자료를 내려받을 수 있는 HTTPS 공개 오리진입니다. 에이전트는 기존 내부 Judge 프로토콜을 사용합니다.
- Contest는 `CORE_JUDGE_API_URL`, `CORE_JUDGE_TOKEN`, `CORE_JUDGE_WORKER_SECRET`을 설정하고 마이그레이션 `0075`를 적용합니다. `core-judge` 프로필로 전달 워커를 실행합니다. 전달 워커가 제출에 고정된 테스트 자료를 Core에 복사하므로 에이전트가 Core를 통해 내려받을 수 있습니다.
- Editor는 `EDITOR_CORE_JUDGE_API_URL`, `EDITOR_CORE_JUDGE_TOKEN`으로 실행·검증·정답 생성에 연결합니다. 대회로 문제를 가져오는 동작은 대상 Contest API를 통과합니다.
- Problems는 `PROBLEMS_CORE_JUDGE_API_URL`, `PROBLEMS_CORE_JUDGE_TOKEN`으로 채점과 새 문제 패키지 검증에 연결합니다. 로그인과 출제자 계정 확인에는 Core SSO 설정을 사용합니다.
- 전환에 앞서 기존 노드의 채점과 Problems의 구형 실행 참조를 마무리합니다. 기존 참조는 이전 채점 서버로 조회되므로 새 Core 큐로 가져오지 않은 실행이 종료됐는지 확인합니다.

`JUDGE_CONCURRENT_LIMITS`와 `JUDGE_CONTEST_RESERVED_SLOTS`로 서비스별 실행 한도를 정합니다. `JUDGE_NODE_POOLS`에서 필요하면 대회 전용 노드를 구성합니다. 실행 중인 작업의 완료를 허용하면서 에이전트 배정을 중단하거나, 세 서비스 중 하나의 신규 배정을 일시 정지할 수 있습니다.

## admin.zoj.kr 연결

- `SSO_CLIENT_ORIGINS`에 `admin`의 공개 오리진을 추가합니다. Admin 웹에서 `VITE_ZOJ_SSO_ORIGIN`을 Core SSO로 설정하고 `/api/admin/*`를 별도 Admin API로 같은 오리진에서 프록시합니다. 프록시는 세션 쿠키와 브라우저 `Origin`을 전달합니다.
- Admin API는 `SSO_ADMIN_CLIENT_SECRET`과 대응하는 `ADMIN_SSO_CLIENT_SECRET`으로 Core에 활성 세션과 서비스 마스터 권한을 확인합니다. 변경 요청에는 등록된 Admin 오리진이 필요합니다. Admin API는 Core 계정 DB에 직접 연결하지 않습니다.
- Admin API의 `ADMIN_SERVICE_APIS`는 연결할 서비스의 `/api` 기본 주소입니다. `ADMIN_SERVICE_TOKENS`를 Contest의 `CORE_ADMIN_TOKEN`, Editor의 `EDITOR_CORE_ADMIN_TOKEN`, Problems의 `PROBLEMS_CORE_ADMIN_TOKEN`과 각각 맞춥니다. `ADMIN_JUDGE_SECRET`은 Core의 `JUDGE_ADMIN_SECRET`과 일치시킵니다.
- Contest·Editor·Problems 웹의 `VITE_ZOJ_ADMIN_ORIGIN` 기본값은 `https://admin.zoj.kr`입니다. 기존 서비스 관리자 화면 주소를 통합 관리자 경로로 연결합니다. 대회별 운영자 도구는 Contest 권한으로 접근합니다.
- Contest의 기존 관리 동작은 Core를 경유해 Contest의 서비스 마스터 권한·감사 기록을 사용합니다. Editor 작업·문제 내역은 Editor API, Problems 문제 공개 심사는 Problems API에서 처리합니다.

스테이징에서는 Contest, Editor, Problems를 각각 한 번씩 중지해 나머지 서비스가 로그인하고 Core Judge에 작업을 제출할 수 있는지 확인합니다. 내린 서비스의 관리자 카드와 데이터만 연결 실패로 표시되어야 합니다. 노드를 일시 중단한 뒤 이미 잡은 작업의 결과와 다른 노드의 신규 배정도 확인합니다.

### Core의 Admin 전용 SSO API

같은 VM의 Admin API는 Core 호스트의 `http://127.0.0.1:8180/api`에 연결하고 `SSO_ADMIN_CLIENT_SECRET`과 일치하는 Bearer 키를 사용합니다. 세션 검사와 폐기 모두 JSON 필드 `session_token`을 받습니다.

| POST 경로 | 결과 |
| --- | --- |
| `/api/internal/admin/session` | `data`에 현재 서비스 마스터 계정 |
| `/api/internal/admin/logout` | 공용 로그인 세션을 폐기하고 `data.revoked=true` |

전용 키가 맞지 않으면 `401 admin_client_unauthorized`, 세션이 없거나 만료됐으면 `401 authentication_required`, 서비스 마스터가 아니면 `403 service_master_required`를 반환합니다. 공개 SSO 프록시는 두 경로를 차단합니다.
