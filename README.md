# ZOJ Core Services

ZOJ Contest, Editor, Problems의 공통 계정과 로그인 세션을 별도 VM의 데이터베이스에 저장합니다. 공통 메일 발송과 Judge 작업 배정을 함께 제공합니다. 통합 관리자 API는 별도 Compose에서 Core의 내부 API로 연결합니다. 각 서비스는 문제, 참가자 권한, 편집 프로젝트를 관리합니다.

## Docker Compose로 실행

`.env.example`은 Contest·Editor·Admin의 기본 운영 주소와 환경 변수 형식을 담고 있습니다. `SSO_SIGNING_KEY`, `SSO_ADMIN_CLIENT_SECRET`, `SSO_CLIENT_SECRETS`의 서비스 키는 각각 다른 32자 이상의 난수로 발급합니다. 각 서비스에는 해당 서비스의 키만 설정합니다. 운영에서 처음 전환할 때는 [Core VM 전환 절차](docs/core-vm-cutover.md)를 따라 계정 이관과 각 연결을 확인합니다.

Problems를 운영에 연결하면 환경 파일의 `CORE_ACTIVE_SERVICES`도
`contest,editor,problems`로 지정합니다. 배포 전 검사는 활성 서비스와 실제 SSO·Judge 등록을
정확히 대조하며, 이 값을 지정하지 않은 기존 환경은 `contest,editor`를 유지합니다.

```sh
cp .env.example .env
chmod 600 .env
# 사이트 주소, 서비스 키, SMTP 또는 Resend 설정을 .env에 입력합니다.
docker compose config --quiet
docker compose build sso judge
docker compose run --rm --no-deps -T sso python -m tools.check_cutover
docker compose up -d --no-build --wait
docker compose ps
```

`sso`는 로그인·계정·세션·메일 접수 API를 제공합니다. `mail-worker`는 메일 큐에서 메시지를 꺼내 발송합니다. 두 컨테이너는 VM의 `identity-data` 영속 볼륨에 있는 `/data/identity.sqlite3`을 공유합니다. 이 볼륨과 데이터베이스 백업에는 계정 정보, 전처리한 프로필 사진과 아직 발송하지 않은 메일이 들어갑니다.

운영 HTTPS 주소와 `SSO_COOKIE_DOMAIN=.zoj.kr`을 설정합니다. 기본 호스트 공개 주소는 `127.0.0.1:8180`이므로 VM의 HTTPS 프록시를 이 포트에 연결합니다. 개발 VM의 VPN 미리보기에서는 `SSO_BIND_ADDRESS=0.0.0.0`을 설정하고 브라우저에서 접속할 주소를 `SSO_PUBLIC_ORIGIN`과 각 서비스 주소에 등록합니다. 기존 계정을 가져올 때는 첫 Compose 기동 전에 [이전 절차](docs/migration.md)를 진행합니다.

`SSO_MAIL_PROVIDER=smtp`는 기존 SMTP 발송을 사용합니다. STARTTLS 포트 587이 기본입니다. `SSO_MAIL_PROVIDER=resend`는 기존 Resend 키와 발신 주소를 사용합니다. 워커는 기본 4개 동시 발송을 처리합니다. `SSO_RESEND_RATE_PER_SECOND`는 기본 초당 10건이며 실제 팀 한도에 맞춰 조정할 수 있습니다. 로그인 코드를 우선 처리하고 유효 시간이 지난 코드는 발송하지 않습니다. 메일 큐의 `sent`는 발송 제공자가 접수한 상태입니다. SMTP는 제공자 접수 직후 워커가 중단되면 재시도 과정에서 중복 전달될 수 있습니다.

대회장처럼 여러 참가자가 같은 IP를 공유할 수 있어 인증 종류별 IP 제한을 10분당 120건으로 설정했습니다. `SSO_AUTH_REQUESTS_PER_ADDRESS`로 조정할 수 있으며 계정별 제한도 함께 적용합니다. 프록시 뒤에서 실행할 때는 신뢰하는 프록시 주소에서 전달한 클라이언트 IP만 사용하도록 Uvicorn을 설정합니다.

개발 환경에서는 동일한 호스트의 다른 포트에서 로컬 서비스를 실행하면 호스트 전용 쿠키로 로그인할 수 있습니다. SMTP 없이 로그인만 확인하는 경우 개발 환경에서만 `SSO_ALLOW_DEMO_OTP=true`를 사용합니다. 이 경우 `docker compose up -d --build sso`로 SSO만 실행할 수 있습니다.

## 브라우저 연결

- `/login?client=contest&next=/contests`에서 이메일 또는 공통 아이디로 로그인합니다. `/signup`에서 이메일을 인증하면 대회 초대 여부와 관계없이 공통 계정을 만들 수 있습니다. 대회 참가 권한은 해당 대회에서 부여합니다.
- 아이디가 없는 계정은 이메일, 비밀번호 또는 패스키 인증 후 `/register-id`에서 아이디를 등록합니다. 새 아이디는 영문 소문자, 숫자, 밑줄(`_`), 마침표(`.`)로 4~16자를 입력합니다. 기존 아이디로도 계속 로그인할 수 있습니다. 등록이 끝나면 처음 요청한 서비스의 페이지로 돌아갑니다.
- `/account?client=editor&next=/projects`에서 공통 아이디와 이메일을 확인하고 프로필 이모지, 비밀번호, 패스키를 관리합니다. 등록한 아이디는 첫 변경 후 30일이 지나면 다시 변경할 수 있습니다. 프로필 이모지를 기본 이미지로 되돌리면 아이디의 첫 글자를 표시합니다.
- `client=home`을 사용하면 Main으로 돌아갑니다. 기본 주소는 `https://zoj.kr`이며 미리보기에서는 `SSO_HOME_ORIGIN`으로 바꿀 수 있습니다.
- `GET /api/header-session`은 브라우저 세션 쿠키를 확인합니다. 아이디를 등록했거나 기존 서비스에 연결된 세션에는 아이디, 이메일, 프로필 이모지를 반환하며 응답을 캐시하지 않습니다. 아이디 등록이 필요한 유효한 세션에는 `handle_required: true`를 반환합니다. 설정된 Home·Contest·Editor·Problems·Admin 주소에서 브라우저의 다른 오리진 요청을 허용합니다. `POST /api/header-session/logout`은 같은 서비스 주소와 SSO 주소에서 공용 세션을 폐기합니다.
- 서비스에서 `/register-id?client=editor&next=/projects&embed=1`을 열면 지정한 서비스 주소에서만 아이디 등록 화면을 임베드할 수 있습니다. 중복 확인과 등록 확인을 거친 뒤 등록 완료를 해당 서비스에 전달합니다.
- 새 계정을 만든 이메일 인증 세션은 인증 후 10분 동안 최초 비밀번호를 한 번 설정할 수 있습니다. 이후 계정 설정에서 이메일을 인증해 비밀번호를 설정하거나 변경할 수 있습니다. 기존 ZOJ의 PBKDF2 비밀번호 해시를 읽습니다.
- `SSO_PASSKEY_RP_ID=zoj.kr`과 HTTPS를 설정하면 마이그레이션한 ZOJ 패스키로 로그인할 수 있습니다. 브라우저가 확인한 오리진은 `SSO_PUBLIC_ORIGIN`과 일치해야 합니다.

## 서비스 API

클라이언트 서버는 `Authorization: Bearer …`로 자기 서비스 키를 보내고 JSON 응답의 `data`에서 값을 읽습니다. 브라우저 경로에 서비스 키를 제공하지 않습니다.

| POST `/api/services/{client}` 이후 경로 | 요청 필드 | 결과 |
| --- | --- | --- |
| `/session` | `session_token`, 선택 `issue_access_token` | 공통 계정과 세션, 요청 시 서비스 전용 액세스 토큰 |
| `/sessions/{session_id}/introspect` | 없음 | 해당 서비스에 이미 연결한 세션 |
| `/access-token/introspect` | `access_token` | 발급 대상 서비스의 활성 계정과 세션 |
| `/logout` | `session_token` | 공용 세션 폐기 결과 |
| `/profile` | `session_token`, 선택 `handle`, `display_name` | 수정한 공통 프로필 |
| `/accounts/by-email` | `email` | 등록 계정 |
| `/accounts/by-handle` | `handle` | 등록 계정 |
| `/accounts/{account_id}` | 없음 | 등록 계정 |
| `/mail` | `delivery_id`, `recipient`, `subject`, `body_text`, 선택 `body_html`, `expires_at` | 메일 접수 및 발송 상태 |
| `/mail/{delivery_id}` | 없음 | 해당 서비스의 발송 상태 |
| `/mail/{delivery_id}/cancel` | 없음 | 대기 중인 발송 취소 및 현재 상태 |

`session_token`으로는 브라우저의 `zoj_identity` HttpOnly 쿠키를 전달합니다. 계정 응답에는 `account_id`, `email`, `display_name`, `handle`, `avatar_emoji`, `avatar_url`, `is_service_master`가 포함됩니다. 세션과 토큰의 만료 시간은 UTC 유닉스 초입니다. 로그아웃이나 비밀번호 변경으로 원래 세션이 폐기되면 연결된 토큰도 폐기됩니다.

프로필 사진 업로드·이모지 전환과 공통 표시 규칙은 [프로필 사진](docs/profile-photos.md)을 따릅니다.

메일 발송 요청을 재시도할 때는 같은 서비스 키와 `delivery_id`, 같은 요청 본문을 사용합니다. 상태는 `queued`, `sending`, `sent`, `failed`, `canceled`이며 `sent_at`과 선택 만료 값 `expires_at`은 유닉스 초입니다. 완료한 항목의 본문은 큐에서 지웁니다. 발송 상태, 요청 플랫폼, 수신 주소와 인증 정보가 제거된 제목은 기본 30일간 보관합니다. 수신 주소와 제목은 `mail.logs.view` 권한으로만 조회합니다.

통합 관리자의 접속 기록은 `access_log.view` 권한이 필요합니다. 로그인 단계와 결과, 로그아웃, 인증된 플랫폼 접속을 90일간 보관합니다. 같은 세션과 플랫폼의 반복 접속 확인은 10분에 한 번으로 묶습니다. 서비스 서버가 세션을 확인할 때는 서버 주소를 사용자 IP로 기록하지 않습니다. 운영자 필터는 현재 권한에 따릅니다.

[동시 로그인·세션 확인·공통 메일 부하 테스트 결과 및 재현 절차](docs/load-test.md)

[공용 Judge와 admin.zoj.kr 연결 안내](docs/judge-and-admin.md)

[서비스 운영자 권한·계정 관리와 내부 API](docs/judge-and-admin.md#서비스-운영자-권한)
