import { api, client, configuration, credentialJson, next, notice, passkeysAvailable, requestOptions } from './shared.js';

const form = document.querySelector('#sign-in');
const identifier = document.querySelector('#identifier');
const password = document.querySelector('#password');
const code = document.querySelector('#code');
const submit = document.querySelector('#submit');
const reset = document.querySelector('#reset');
const tabs = Array.from(document.querySelectorAll('[data-method]'));
const clientNames = { contest: 'ZOJ', editor: 'ZOJ Editor', problems: 'ZOJ Problems' };
let method = 'otp';
let challengeId;

function updateForm() {
  const awaiting = Boolean(challengeId);
  identifier.readOnly = awaiting;
  reset.hidden = !awaiting;
  document.querySelector('#code-field').hidden = !awaiting;
  document.querySelector('#password-field').hidden = method !== 'password';
  password.required = method === 'password';
  code.required = awaiting;
  submit.textContent = method === 'passkey' ? '패스키로 로그인'
    : method === 'password' || awaiting ? '로그인' : '인증 코드 받기';
  tabs.forEach((tab) => tab.setAttribute('aria-pressed', String(tab.dataset.method === method)));
}

function choose(value) {
  method = value;
  challengeId = null;
  password.value = '';
  code.value = '';
  notice('');
  updateForm();
}

for (const tab of tabs) {
  tab.addEventListener('click', () => {
    if (submit.disabled) return;
    choose(tab.dataset.method);
    if (method !== 'passkey') return;
    if (!identifier.value.trim()) {
      identifier.focus();
      return;
    }
    form.requestSubmit();
  });
}
reset.addEventListener('click', () => { choose('otp'); identifier.focus(); });

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (submit.disabled) return;
  submit.disabled = true;
  notice('');
  const request = { identifier: identifier.value, client, next };
  try {
    let result;
    if (method === 'password') {
      result = await api('/api/auth/password', { method: 'POST', body: { ...request, password: password.value } });
    } else if (method === 'passkey') {
      const options = await api('/api/auth/passkey/options', { method: 'POST', body: request });
      const credential = await navigator.credentials.get({ publicKey: requestOptions(options.options) });
      result = await api('/api/auth/passkey/verify', {
        method: 'POST', body: { challenge_id: options.challenge_id, credential: credentialJson(credential) },
      });
    } else if (challengeId) {
      result = await api('/api/auth/otp/verify', {
        method: 'POST', body: { challenge_id: challengeId, code: code.value.trim() },
      });
    } else {
      const response = await api('/api/auth/otp/request', { method: 'POST', body: request });
      challengeId = response.challenge_id;
      updateForm();
      notice(response.demo_code
        ? '로컬 테스트 인증 코드 ' + response.demo_code
        : '이메일로 받은 인증 코드를 입력하세요.');
      code.focus();
      return;
    }
    location.assign(result.next);
  } catch (error) {
    notice(error.name === 'NotAllowedError' ? '패스키 인증을 완료하지 못했습니다.' : error.message, true);
  } finally {
    submit.disabled = false;
  }
});

try {
  const config = await configuration();
  if (config.client && clientNames[config.client]) {
    document.querySelector('#login-hint').textContent =
      clientNames[config.client] + '에서 사용할 계정으로 로그인하세요.';
  }
  document.querySelector('[data-method="passkey"]').hidden = !(config.passkeys && passkeysAvailable());
} catch (error) {
  notice(error.message, true);
}
