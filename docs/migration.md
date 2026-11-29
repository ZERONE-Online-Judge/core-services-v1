# ZOJ SSO 전환

SSO는 별도 VM에서 자체 데이터베이스를 사용합니다. 이메일, 공통 아이디, 표시 이름, 로그인 수단과 세션을 SSO에 저장합니다. Contest는 대회 참가와 운영 권한, Editor는 문제 프로젝트와 공유 권한, Problems는 공개 문제·문제집·커뮤니티를 관리합니다. 채점 기록과 Editor 프로젝트에는 기존 소유자 ID를 연결하는 참조가 남습니다.

## 기존 계정 복사

셋업에 포함되지 않은 마이그레이션 의존성을 설치한 뒤, 읽기 전용 원본 연결을 사용합니다. 이전이 완료된 후에는 SSO를 실행하는 VM에 이 접속 정보 또는 원본 DB를 둘 필요가 없습니다.

```sh
python -m pip install -r requirements-migration.txt
python -m tools.migrate_legacy --destination ./data/identity.sqlite3
python -m tools.migrate_legacy --destination ./data/identity.sqlite3 --apply
```

- `ZOJ_LEGACY_DATABASE_URL`은 기존 Contest DB의 읽기 전용 연결입니다. `EDITOR_LEGACY_DATABASE_URL`도 설정하면 Editor 계정을 같은 이메일 또는 기존 공통 계정 ID로 연결합니다.
- 기존 계정 ID, Problems 아이디, 표시 이름, 비밀번호 해시, 패스키 공개 키와 서명 카운터를 복사합니다. 기존 Problems 아이디와 충돌하거나 형식이 다른 Editor 아이디는 비워 두고 사용자가 로그인 후 새 공통 아이디를 선택할 수 있습니다.
- 기존 서비스 관리자는 첫 로그인 전이라도 보존합니다. 계정이 없는 비밀번호 해시는 남겨 두고 개수를 보고합니다. 이메일·ID 연결이 충돌하면 적용을 중단합니다.
- 먼저 쓰기 없는 명령으로 개수와 충돌을 확인합니다. 적용은 SSO DB에만 기록하며 기존 SSO 계정을 덮어쓰지 않습니다. 새 SSO 세션을 생성하므로 전환 이후 한 번 로그인해야 합니다.
- 기존 패스키를 사용하려면 SSO의 HTTPS 오리진이 기존 RP ID에 속하고 `SSO_PASSKEY_RP_ID`가 기존 RP ID와 일치해야 합니다. 기본 운영 조합은 `https://sso.zoj.kr`와 `zoj.kr`입니다.

Compose 최초 실행 전, 가져온 DB를 빈 볼륨으로 복사합니다. 대상 DB가 있으면 이 명령은 중단합니다. 기존 VM에서 백업할 때는 SQLite의 백업 기능으로 일관된 단일 파일을 만듭니다.

```sh
docker compose build
docker compose run --rm --no-deps -T sso python -c '
import os, shutil, sys
os.umask(0o077)
with open("/data/identity.sqlite3", "xb") as database:
    shutil.copyfileobj(sys.stdin.buffer, database)
' < ./data/identity.sqlite3
docker compose up -d
```

## 서비스 연결

SSO에서 각 서비스의 정확한 공개 오리진과 서로 다른 API 비밀을 등록합니다. 아래 환경 변수의 API 주소는 SSO의 서버 간 `/api` 주소입니다. 로컬 예시에서는 각 포트가 동일한 VPN 호스트에 있어 호스트 전용 쿠키를 공유합니다.

| 구성 | SSO 모드 설정 |
| --- | --- |
| Contest API | `SSO_API_URL`, `SSO_CLIENT_SECRET` |
| Contest 웹 | `VITE_ZOJ_SSO_ORIGIN` |
| Editor API | `EDITOR_AUTH_MODE=sso`, `EDITOR_SSO_API_URL`, `EDITOR_SSO_CLIENT_SECRET`, `EDITOR_SSO_PUBLIC_ORIGIN` |
| Problems API | `PROBLEMS_SSO_API_URL`, `PROBLEMS_SSO_CLIENT_SECRET`, `PROBLEMS_SITE_ORIGIN` |
| Problems 웹 | `VITE_ZOJ_SSO_ORIGIN` |

- 운영 HTTPS에서 SSO의 `SSO_COOKIE_DOMAIN`과 서비스가 로그아웃할 때 사용하는 쿠키 도메인을 `.zoj.kr`로 맞춥니다. Problems에서는 `PROBLEMS_SSO_COOKIE_DOMAIN`과 `PROBLEMS_SSO_COOKIE_SECURE=true`를 사용합니다.
- Problems 웹의 인증 프록시 `/api/auth/general/problems-{sso,id,logout}`는 독립 Problems API로 연결하고 브라우저 `Origin`과 쿠키를 전달합니다. 일반 리소스 프록시 `/problems-api/*`는 서비스용 Bearer만 전달하고 쿠키를 제거합니다.
- Contest API에 SSO 세션 참조 마이그레이션을 적용하고, 기존 참가자·운영자 권한이 이메일과 계정 ID를 통해 정확히 이어지는지 확인합니다. SSO API 비밀은 서버 설정에만 둡니다.

## 공통 메일 전환

SSO Compose `.env`에 기존 SMTP 또는 Resend 발송 설정을 옮깁니다. SSO 모드의 Contest 메일 워커는 기존 예약·공지·초대 큐를 공통 메일 API에 넘기고 기존 작업 기록에 발송 상태를 저장합니다. Editor도 SSO 모드에서 권한·초대 메일을 동일한 공통 API로 보냅니다. 기존 Editor가 Contest에 이미 접수한 발송은 Contest 큐에서 이어서 처리합니다. Problems는 같은 서비스별 메일 API를 사용할 수 있습니다.

전환 시 이전 발송 워커를 중지하기 전에 발송 중인 건을 확인합니다. 아직 접수하지 않은 Contest 대기 건은 전환 후 기존 큐에서 이어집니다. Contest API와 워커에 SSO 설정 및 메일 연결 마이그레이션 `0074`를 함께 적용합니다. SMTP·Resend 발송 자격 증명은 Compose에 설정합니다. Contest의 별도 Resend 사용량 화면을 운영한다면 해당 조회 설정을 함께 확인합니다.

일회성 인증 코드와 서비스별 세션 발급, 공통 아이디 등록, 기존 프로젝트 접근, 로그인 후 원래 경로로 복귀, 공용 로그아웃 후 각 서비스의 접근 차단을 스테이징에서 확인한 다음 설정을 전환합니다.
