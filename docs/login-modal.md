# ZOJ 공통 로그인 모달

서비스 페이지에 모듈을 한 번 불러온다. 기존 SSO 로그인 링크를 일반 클릭하면 모달이 열린다. 새 탭에서 열거나 모듈을 불러오지 못하면 기존 로그인 페이지를 사용한다.

```html
<script type="module" src="https://sso.zoj.kr/static/zoj-shared/v14/zoj-login-modal.js"></script>
<a href="https://sso.zoj.kr/login?client=problems&amp;next=%2Fproblems%2F938">로그인하기</a>
```

직접 호출할 때는 버튼 클릭 시 다음 한 줄을 실행한다. 기본 복귀 주소는 현재 경로와 쿼리, 해시다.

```js
window.ZOJLogin.open({ client: 'problems' })
```

ES 모듈에서는 같은 파일에서 `openLogin`을 가져올 수 있다. `client`는 등록된 서비스 키인 `home`, `contest`, `editor`, `problems`, `admin` 중 하나다. `next`를 지정할 때는 서비스 내부 경로를 사용한다. 서비스 자체의 로그인 링크를 유지할 때는 해당 링크나 감싸는 요소의 `data-zoj-login-url` 속성에 서비스가 만든 SSO 로그인 주소를 지정한다. 대회의 참가·운영자 전환처럼 별도 콜백이 필요한 경우 기존 복귀 경로를 사용한다.

SSO는 등록된 서비스 한 곳만 모달을 삽입할 수 있도록 응답마다 상위 출처를 지정한다. 일반 로그인 페이지와 모달은 동일한 로그인 폼과 서버 인증 절차를 사용한다. 로그인 성공 후 SSO가 검증한 복귀 주소로 이동해 해당 서비스의 세션을 다시 확인한다. 아이디 등록과 비밀번호 재설정이 필요하면 기존 계정 화면에서 이어진다.

서비스는 창 크기와 닫기, 이동 요청만 받는다. 인증 정보는 SSO에서만 다룬다. 패스키는 SSO의 최상위 창에서 기기 인증을 수행한다. 팝업이 차단되거나 모달을 열 수 없으면 기존 SSO 로그인 페이지로 이동한다.
