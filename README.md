# ZOJ SSO

ZOJ, Editor, Problems의 공통 계정과 로그인 세션을 별도 데이터베이스에 저장합니다. 서비스별 문제, 참가자 권한, 편집 프로젝트 데이터는 각 서비스가 운영합니다. SSO는 로그인과 프로필, 공유 관리자 플래그를 관리합니다.

## 실행 설정

`.env.example`에 환경 변수의 형식을 정리했습니다. `SSO_SIGNING_KEY`와 `SSO_CLIENT_SECRETS`의 세 서비스 키는 각각 다른 32자 이상의 난수로 발급합니다. 각 서비스에는 해당 서비스의 키만 설정합니다.

```sh
python -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python -m uvicorn zoj_sso.main:app --host 0.0.0.0 --port 8180
```

운영에서는 HTTPS를 사용하는 주소를 등록합니다. ZOJ의 신뢰된 서비스들이 다른 서브도메인에서 동작하므로 `SSO_COOKIE_DOMAIN=.zoj.kr`을 설정합니다. SMTP는 STARTTLS 포트 587을 기본으로 사용합니다. 컨테이너의 `/data`에는 SSO 전용 영속 볼륨을 마운트합니다. 별도 VM에서는 데이터베이스 파일과 백업을 SSO 운영 계정만 읽도록 설정합니다.

대회장처럼 여러 참가자가 같은 IP를 공유할 수 있어 인증 종류별 IP 제한을 10분당 120건으로 설정했습니다. `SSO_AUTH_REQUESTS_PER_ADDRESS`로 조정할 수 있으며 계정별 제한도 함께 적용합니다. 프록시 뒤에서 실행할 때는 신뢰하는 프록시 주소에서 전달한 클라이언트 IP만 사용하도록 Uvicorn을 설정합니다.

개발 환경에서는 동일한 호스트의 다른 포트에서 로컬 서비스를 실행하면 호스트 전용 쿠키로 로그인할 수 있습니다. 브라우저가 실제로 접속하는 호스트와 포트를 `SSO_PUBLIC_ORIGIN` 및 `SSO_CLIENT_ORIGINS`에 지정합니다. SMTP 없이 검증하는 경우 개발 환경에서만 `SSO_ALLOW_DEMO_OTP=true`를 설정해 인증 코드를 화면에 표시할 수 있습니다.

## 브라우저 연결

- `/login?client=contest&next=/contests`에서 이메일 또는 공통 아이디로 로그인합니다. 로그인에 성공하면 등록한 클라이언트의 원래 경로로 돌아갑니다.
- `/account?client=editor&next=/projects`에서 공통 프로필을 수정합니다. 공통 아이디는 처음 저장할 때 소문자로 정규화되며 이메일과 함께 로그인에 쓸 수 있습니다.
- 계정 이메일을 인증하면 비밀번호를 설정하거나 변경할 수 있습니다. 기존 ZOJ의 PBKDF2 비밀번호 해시를 읽습니다.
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

`session_token`으로는 브라우저의 `zoj_identity` HttpOnly 쿠키를 전달합니다. 계정 응답에는 `account_id`, `email`, `display_name`, `handle`, `is_service_master`가 포함됩니다. 세션과 토큰의 만료 시간은 UTC 유닉스 초입니다. 로그아웃이나 비밀번호 변경으로 원래 세션이 폐기되면 연결된 토큰도 폐기됩니다.
