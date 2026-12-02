# Core VM 전환

Contest와 Editor의 SSO·메일, Admin, 공용 Judge를 Core VM에서 관리합니다. SSO 전환과 공용 채점 전환은 각각 검증하고 배포할 수 있습니다. Problems를 추가할 때는 서비스의 주소와 키를 등록하고 공통 환경 파일에 `CORE_ACTIVE_SERVICES=contest,editor,problems`를 함께 설정합니다. 이후 SSO·Judge 범위별 배포 검사도 자동으로 세 서비스의 주소·키가 모두 등록됐는지 확인합니다.

이 값이 없으면 기존 운영 구성과 같이 `contest,editor`를 검사합니다. 쉼표로 구분한 값은
`contest`, `editor`, `problems` 중 하나 이상이어야 하며 빈 값이나 알 수 없는 서비스는 거절합니다.
명시적인 `--services contest editor problems` 옵션은 환경 파일과 프로세스 환경보다 우선합니다.
세 서비스를 활성화한 환경에서 일부 서비스의 주소·키가 누락되거나 불필요한 등록이 있으면
기존과 같이 검사가 실패합니다. 이 옵션은 서비스 등록 검증을 끄는 설정이 아닙니다.

## VM과 HTTPS 주소

| 공개 주소 | VM에서 연결할 서비스 | 경로 |
| --- | --- | --- |
| `https://zoj.kr` | Main 웹과 API | 서비스 소개와 공개 대회 미리보기 |
| `https://sso.zoj.kr` | `127.0.0.1:8180` | 로그인, 계정 화면, 정적 리소스 및 API |
| `https://admin.zoj.kr` | 별도 Admin 웹과 API | `/api/admin/*`를 같은 오리진으로 중계 |
| `https://contest.zoj.kr` | Contest 웹과 API | 대회, 제출, 운영 도구 |
| `https://editor.zoj.kr` | Editor 웹과 API | 문제 제작과 검증 |

Core 호스트의 서비스 포트는 기본적으로 루프백에 바인딩됩니다. 같은 VM에서 호스트 네트워크를 사용하는 Admin API는 SSO의 `http://127.0.0.1:8180/api`와 Judge의 `http://127.0.0.1:8182/api`로 연결합니다. Admin 웹 프록시는 쿠키와 브라우저 `Origin`을 전달합니다.

공개 SSO TLS 서버는 [Nginx 설정](../deploy/nginx/sso-locations.conf)을 적용하거나 사용 중인 프록시에 같은 경로 제한을 설정합니다. 공개 호스트의 `/api/internal/admin/*`는 `404`를 반환하며 Admin API는 루프백으로 직접 접근합니다. 클라이언트 IP 제한을 적용할 때는 컨테이너에서 확인한 프록시 주소만 Uvicorn `FORWARDED_ALLOW_IPS`에서 신뢰하도록 설정합니다.

Nginx Proxy Manager에서 여러 도메인이 한 점검 Proxy Host에 남아 있으면, 도메인 전용 설정을 `/data/nginx/custom/http_top.conf`에 포함해 먼저 읽도록 합니다. NPM이 생성한 Proxy Host 설정은 관리 화면 저장 시 바뀔 수 있습니다. 점검 페이지로 전환할 때는 해당 전용 설정의 포함을 먼저 철회하고 `nginx -t`로 확인한 뒤 리로드합니다.

이 구성에서 공개 SSO는 로그인 화면과 브라우저 API를 제공하고, `/api/services/*`는 제품 VM에서만 접근하는 TLS 경로로 전달합니다. 사설 IP로 연결할 때에도 TLS 서버 이름은 `sso.zoj.kr`로 검증합니다.

### 공용 Judge 사설 게이트웨이

Core VM의 사설 인터페이스에서 HTTPS를 받아 Core 호스트의 `127.0.0.1:8182`로 전달합니다. 연결 주소의 호스트 이름 또는 IP가 서버 인증서의 SAN에 있어야 합니다. CA 인증서만 제품 VM과 에이전트에 배포하고 서버 TLS 개인 키는 게이트웨이에 보관합니다.

| 호출 주체 | 사설 게이트웨이에서 허용하는 업무 경로 |
| --- | --- |
| Contest VM | `/api/judge/v1/contest/*` |
| Editor VM | `/api/judge/v1/editor/*` |
| 등록된 채점 에이전트 VM | `/api/internal/judge/*` |

각 경로의 IP 허용 목록을 따로 적용하고 위 VM의 상태 확인 요청에는 `/health` 및 `/api/health`를 엽니다. 신규 제품은 자체 경로와 소스 주소를 추가한 후 연결합니다. Admin의 `/api/judge/v1/admin/*`은 Core에서 루프백으로만 접근합니다. [Judge Nginx 예시](../deploy/nginx/judge-server.conf)의 스트리밍·크기·타임아웃 설정을 참고하고, 운영 게이트웨이에는 위 경로별 제한을 적용합니다. Core의 `JUDGE_PUBLIC_ORIGIN`은 에이전트가 서명된 실행 자료를 내려받는 사설 HTTPS 오리진입니다.

### 두 단계 NPM 경로

외부 NPM이 기존 인증서로 HTTPS 연결을 받고, 요청을 Tailgate NPM으로 HTTP 전달합니다. Tailgate는 원래 Host에 맞춰 각 서비스의 내부망 HTTP 포트에 연결합니다. 이 경로의 두 NPM 설정은 각각 `/data/nginx/custom/http_top.conf`에서 포함합니다.

외부 NPM이 클라이언트 정보를 새로 쓰고, Tailgate는 게이트웨이임을 확인한 요청에서만 그 정보를 사용합니다. 게이트웨이 확인용 헤더는 내부 서비스로 넘기지 않습니다. 브라우저의 공개 SSO 경로, 제품 전용 SSO API, 내부 Admin API의 접근 범위는 각각 다릅니다.

외부 경로를 바꾸기 전에 Tailgate에서 Host별로 HTTP 응답과 인접 VM의 상태를 확인합니다. 전환 직전 설정은 두 NPM의 사용자 설정 폴더에 백업합니다. 되돌릴 때는 외부 NPM 설정을 먼저 복원하고 `nginx -t` 확인 후 리로드합니다. 이전 외부 경로를 복원한 뒤 기존 Editor가 Tailgate에 의존하는 경로를 함께 확인합니다.

## 환경 변수 확인

`.env.example`을 운영 VM의 `.env`로 복사하고 파일 권한을 `600`으로 설정합니다. `CORE_SSO_IMAGE`와 `CORE_JUDGE_IMAGE`에 배포할 이미지의 고유 태그를 기록하고 이전 태그도 보관합니다. 이 값을 비워 두면 공통 `CORE_IMAGE`를 사용합니다. 계정·메일과 Judge의 볼륨은 각각 `identity-data`, `judge-data`입니다. 기존 VM에서 이전하는 경우 복구에 사용할 볼륨 이름을 유지하도록 Compose 프로젝트 이름 `zoj-sso`를 그대로 씁니다.

| 공유하는 값 | 대응 설정 |
| --- | --- |
| Core SSO `SSO_CLIENT_SECRETS.contest` | Contest API의 `SSO_CLIENT_SECRET` |
| Core SSO `SSO_CLIENT_SECRETS.editor` | Editor API의 `EDITOR_SSO_CLIENT_SECRET` |
| Core SSO `SSO_ADMIN_CLIENT_SECRET` | 별도 Admin API의 `ADMIN_SSO_CLIENT_SECRET` |
| Core Judge `JUDGE_CLIENT_SECRETS.contest` | Contest API·워커의 `CORE_JUDGE_TOKEN` |
| Core Judge `JUDGE_CLIENT_SECRETS.editor` | Editor API의 `EDITOR_CORE_JUDGE_TOKEN` |
| Core Judge `JUDGE_NODE_SECRETS`의 각 노드 값 | 해당 에이전트의 `JUDGE_NODE_NAME`과 `JUDGE_NODE_SECRET` |
| Core Judge `JUDGE_ADMIN_SECRET` | 별도 Admin API의 `ADMIN_JUDGE_SECRET` |

각 행에는 별도의 키를 발급합니다. `SSO_SIGNING_KEY`와 Contest의 `CORE_JUDGE_WORKER_SECRET`도 각각 독립된 키를 사용합니다. SMTP 또는 Resend의 발신 주소, 자격 증명, 발송 한도는 기존 운영 값을 옮겨 확인합니다. Compose가 해석하면 안 되는 문자가 있는 값은 `.env`에서 작은따옴표로 감쌉니다. Compose 설정 확인에는 값이 출력되지 않는 `config --quiet`를 사용합니다.

제품의 `CORE_JUDGE_API_URL`과 `EDITOR_CORE_JUDGE_API_URL`은 사설 HTTPS 주소의 `/api`까지 포함합니다. Contest 전달 워커의 `CORE_JUDGE_CA_FILE`과 Editor API·워커의 `EDITOR_CORE_JUDGE_CA_FILE`은 각 컨테이너에 읽기 전용으로 마운트한 CA 경로입니다. 에이전트는 같은 사설 주소를 `INTERNAL_API_BASE_URL`로 사용하고 기존 에이전트 배포 절차에 따라 CA를 신뢰 저장소에 설치합니다. 사설 게이트웨이 변경과 에이전트 이전에 앞서 각 실행 환경에서 TLS 검증과 상태 확인을 수행합니다.

기존 Core Compose에 통합 Admin 컨테이너를 실행한 경우, 새 Admin API를 시작하기 전에 이전 Compose 파일로 기존 `admin` 컨테이너를 중지해 포트 8181을 확보합니다. 계정과 Judge 영속 볼륨은 Core에서 계속 사용합니다.

```sh
docker compose config --quiet
docker compose build sso judge
docker compose run --rm --no-deps -T sso python -m tools.check_cutover
```

이 명령은 컨테이너에 적용될 설정의 형식과 등록된 서비스 범위를 확인합니다. 각 제품의 키 일치 여부, DNS·TLS·방화벽 및 메일 제공자는 실제 통합 확인 단계에서 검증합니다.

## 서비스별 배포

SSO와 메일만 갱신할 때는 `CORE_SSO_IMAGE`를 새 태그로 바꿉니다. 기존 `CORE_JUDGE_IMAGE` 태그는 그대로 사용합니다. SSO 설정 검사와 두 프로세스의 기동을 확인합니다.

```sh
docker compose config --quiet
docker compose build sso
docker compose run --rm --no-deps -T sso python -m tools.check_cutover --scope sso
docker compose up -d --no-build --no-deps --wait sso mail-worker
```

Judge만 갱신할 때는 `CORE_JUDGE_IMAGE`를 새 태그로 바꾸고 다음 명령을 실행합니다. Judge 오리진과 서비스 키, 관리 키, 에이전트 키를 모두 검사합니다.

```sh
docker compose config --quiet
docker compose build judge
docker compose run --rm --no-deps -T judge python -m tools.check_cutover --scope judge
docker compose up -d --no-build --no-deps --wait judge
```

처음 연결할 때는 전체 설정을 확인하기 위해 범위 옵션 없이 `tools.check_cutover`를 실행합니다. 서비스별 롤백에는 복구할 이미지 태그를 지정하고 해당 서비스만 재시작합니다.

## 기존 계정과 작업 전환

1. 운영 전환 전에 기존 Contest·Editor DB 백업을 확보하고 [계정 이전](migration.md#기존-계정-복사)의 미리보기 명령을 실행합니다. 충돌과 관리자 계정 수를 확인합니다. 실제 복사 시에는 계정·비밀번호·패스키·권한 변경을 잠시 멈추고 같은 원본으로 적용합니다. 가져온 DB는 서비스가 기동하기 전에 빈 Core 계정 볼륨에 넣습니다. 기존 공통 계정 DB가 있다면 그 볼륨 백업을 복구한 뒤 기동합니다.
2. `docker compose up -d --no-build --wait`와 `docker compose ps`로 Core를 기동합니다. SSO·Judge의 호스트 `/health`를 확인하고 제품과 에이전트의 실행 환경에서 각각 지정된 HTTPS 주소를 확인합니다. 별도 Admin 환경의 대상 서비스 URL과 키를 [Admin API 저장소](https://github.com/ZERONE-Online-Judge/admin-backend-v1)의 운영 설정에 맞춥니다. Admin의 `/api/admin/session`은 로그인 전 `401`을 반환해야 합니다. 백업에서 가져온 계정으로 로그인한 뒤 관리자 권한도 확인합니다.
3. Contest API의 SSO 세션·메일 마이그레이션을 적용하고, Editor API와 두 웹의 [공통 로그인 설정](migration.md#서비스-연결)을 맞춥니다. 기존 SMTP·Resend 워커의 발송 중인 항목을 마무리한 뒤 메일 전달 워커를 전환합니다. 기존 대기 메일은 원래 서비스 큐에서 새 Core 메일 API로 넘겨 이어서 처리합니다.
4. 사설 CA를 지원하는 Contest와 Editor API를 먼저 배포합니다. 기존 노드의 실행을 마친 뒤 테스트 노드부터 `INTERNAL_API_BASE_URL`을 Core Judge로 바꿉니다. 등록과 하트비트, 서명된 자료 다운로드, 진행률과 결과 제출을 확인합니다. Core 통계에서 노드의 서비스 선택과 신규 배정 여부도 확인합니다.
5. Contest에 `0075_core_judge_dispatch`를 적용하고 제품 전용 키와 CA를 설정한 뒤 `core-judge` 프로필의 `core-judge-worker`를 실행합니다. 재배포 시에도 프로필을 유지합니다. 테스트 제출의 진행률과 최종 판정이 Contest로 돌아오고 공개 채점기 상태에서 Core 물리 노드 수를 확인할 수 있어야 합니다. 채점 경로를 옮긴 뒤에도 Contest DB의 제출·배정 기록과 전달 워커를 유지합니다.
6. Editor의 배포 워크플로에서 `stage-judge`로 키와 사설 CA를 준비합니다. 기존 작업과 결과 반영이 끝난 뒤 Editor API·워커를 배포하고 `verify-judge`로 새 실행과 검증 결과를 확인합니다. 전환 전에 완료한 작업의 결과 조회와 대회로 문제 가져오기도 확인합니다.
7. 나머지 에이전트는 각각 기존 임대를 마친 뒤 차례대로 옮깁니다. 구형 Contest 쪽의 직접 배정 경로를 닫기 전에 기존 임대와 구형 Editor 작업의 상태를 확인합니다. 구형 게이트웨이에서는 Editor의 문제 전송과 기존 실행 결과 조회에 필요한 `/api/editor/*` 경로를 유지합니다.
8. 참가자·편집자·서비스 마스터가 SSO 로그인 후 원래 화면으로 돌아오는지 확인합니다. 기존 비밀번호·패스키, 테스트 수신자의 로그인 메일·서비스 발송 메일과 Admin의 Contest·Editor 연결을 확인합니다. Problems 전환 전에는 미설정으로 표시됩니다. 스테이징에서 각 제품 API를 하나씩 멈춰 다른 제품의 로그인과 채점, Admin 상태가 독립적으로 동작하는지 점검합니다.

### 이전한 에이전트 재부팅과 업데이트

이전한 노드의 실행 설정은 `~/zoj-maintenance/core-queue-pilot/core.compose.json`에 고정되어 있습니다. Docker 서비스가 부팅 시 시작되고 컨테이너가 `restart: unless-stopped`이면 VM 재부팅 후 기존 컨테이너의 Core 주소, CA 마운트, 채점 설정이 그대로 사용됩니다. 재부팅 뒤에는 관리자에서 같은 노드의 하트비트가 갱신되는지 확인합니다.

```sh
docker inspect --format '{{ index .Config.Labels "com.docker.compose.project.config_files" }} {{ .HostConfig.RestartPolicy.Name }}' deploy-judge-agent-1
docker compose -p deploy -f "$HOME/zoj-maintenance/core-queue-pilot/core.compose.json" config --quiet
```

일반 `~/judge-agent-v1/deploy/update.sh`는 예전 체크아웃의 `deploy/compose.yaml`로 컨테이너를 다시 생성합니다. 위 Core 설정을 사용하는 노드는 현재 파일을 바탕으로 검증한 새 이미지 digest만 바꿔 배포합니다. 재생성 전에 활성 임대를 마치고 이전 Core 설정과 digest를 보관합니다. 배포 직후 Core 등록과 하트비트, 테스트 작업 결과를 확인합니다. 문제가 있으면 보관한 Core 설정으로 해당 노드만 복구합니다. 같은 폴더의 `legacy.compose.json`은 전체 채점 경로를 구형 큐로 되돌릴 때 사용합니다.

## 백업과 되돌리기

신규 작업 접수와 계정 변경을 일시 중지하고 실행 중인 채점 및 발송을 마무리합니다. 작업이 비워진 뒤 Core를 멈추고 각 볼륨의 일관된 스냅샷을 만듭니다. Judge DB와 자료 디렉터리는 같은 볼륨에 있어 같이 복사합니다. 이전 이미지 태그와 해당 릴리스의 제한된 환경 파일도 별도로 보관합니다.

```sh
umask 077
backup_dir="$(mktemp -d "$HOME/zoj-core-backup.XXXXXXXX")"
docker compose stop mail-worker sso judge
docker compose run --rm --no-deps -T sso tar -C /data -czf - . > "$backup_dir/identity.tar.gz"
docker compose run --rm --no-deps -T judge tar -C /data -czf - . > "$backup_dir/judge.tar.gz"
gzip -t "$backup_dir/identity.tar.gz" "$backup_dir/judge.tar.gz"
docker compose up -d --no-build --wait
```

일관성을 확인할 때는 별도 복구 프로젝트의 빈 볼륨에 백업을 풀고 각 SQLite DB와 Judge 자료를 확인합니다. 운영 볼륨을 지우는 `docker compose down -v`는 사용하지 않습니다.

- 공개 전환 전에 문제가 생기면 유지보수 상태에서 이전 사이트·프록시 경로와 각 서비스의 이전 환경 파일로 돌아갑니다. 처음 열어 본 Core 볼륨과 백업은 보존합니다.
- 전환 후 프로세스의 회귀라면 Core·서비스의 호환성을 확인하고 복구할 이미지 태그를 지정해 기존 볼륨으로 재시작합니다. 새 계정이나 서비스 메일이 생긴 뒤에는 이전 저장본을 적용하기 전에 신규 데이터의 보존 방법을 확인합니다.
- Contest의 채점 경로를 되돌릴 때는 새 작업 접수를 먼저 멈추고 Core 작업과 전달 워커의 결과 반영을 마무리합니다. 기존 엔드포인트로 돌아갈 노드의 진행 중인 임대를 마친 뒤, 보관한 설정으로 직접 배정을 복구합니다. Editor는 `prepare-legacy-judge`를 실행한 후 이전 정상 슬롯으로 되돌리거나 이전 채점 설정으로 다시 배포합니다. 서비스별 키와 CA 설정, 작업 기록을 보관한 상태에서 변경한 서비스만 복구합니다.
- 메일을 되돌릴 때는 현재 접수·발송 상태를 확인하고 발송 주체를 하나씩 변경합니다.
