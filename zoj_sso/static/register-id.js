import {
  accountRoute, api, configuration, credentialJson, notice, passkeysAvailable, requestOptions,
} from './shared.js?v=20261201-account-suspension';
import { watchHandleInput } from './handle-input.js';

const enrollment = document.querySelector('#enrollment');
const confirmation = document.querySelector('#confirmation');
const confirmationForm = document.querySelector('#confirmation-form');
const security = document.querySelector('#security');
const handleForm = document.querySelector('#handle-form');
const securityForm = document.querySelector('#security-form');
const handle = document.querySelector('#handle');
const handleInput = watchHandleInput(handle, document.querySelector('#handle-status'));
const password = document.querySelector('#new-password');
const passwordField = document.querySelector('#signup-password-field');
const passkey = document.querySelector('#register-passkey');
const passkeyHint = document.querySelector('#passkey-hint');
const sessionEnded = document.querySelector('#session-ended');
const retry = document.querySelector('#registration-retry');
const embedded = window.parent !== window && new URLSearchParams(location.search).get('embed') === '1';
document.documentElement.classList.toggle('registration-embedded', embedded);
document.querySelector('.site-header').hidden = embedded;
let browserConfig;
let parentOrigin;
let confirmedHandle;
let passkeyCreated = false;
let busy = false;

function showRegisteredPasskey() {
  passkeyCreated = true;
  passkey.hidden = true;
  passkeyHint.textContent = '패스키를 등록했습니다.';
}

async function showNext(account) {
  if (embedded) {
    enrollment.hidden = true;
    confirmation.hidden = true;
    document.querySelector('#registration-complete').hidden = false;
    window.parent.postMessage({ type: 'zoj:handle-enrolled' }, parentOrigin);
    return;
  }
  const onboarding = await api('/api/account/onboarding');
  if (!onboarding.new_account) {
    location.replace(browserConfig.next);
    return;
  }
  handle.readOnly = true;
  enrollment.hidden = true;
  confirmation.hidden = true;
  security.hidden = false;
  document.title = 'ZOJ SSO | 로그인 수단 설정';
  document.querySelector('#title').textContent = '로그인 수단 설정';
  document.querySelector('#description').textContent = '지금 등록하거나 나중에 내 계정에서 설정할 수 있습니다.';
  document.querySelector('#registered-handle').textContent = account.handle;
  passwordField.hidden = !onboarding.password_available;

  if (!browserConfig.passkeys || !passkeysAvailable()) {
    passkeyHint.textContent = '패스키를 지원하는 환경에서 내 계정으로 등록할 수 있습니다.';
    return;
  }
  if (!passkeyCreated) {
    try {
      const { items } = await api('/api/account/passkeys');
      if (items.length) showRegisteredPasskey();
      else passkey.hidden = false;
    } catch (error) {
      notice(error.message, true);
    }
  }
}

function endSession() {
  const login = accountRoute('/login');
  if (!embedded) {
    location.replace(login);
    return;
  }
  enrollment.hidden = true;
  confirmation.hidden = true;
  security.hidden = true;
  document.querySelector('#sign-in-again').href = login;
  sessionEnded.hidden = false;
  if (parentOrigin) window.parent.postMessage({ type: 'zoj:handle-session-ended' }, parentOrigin);
}

async function run(action, onError) {
  if (busy) return;
  busy = true;
  const buttons = document.querySelectorAll('form button');
  buttons.forEach((button) => { button.disabled = true; });
  notice('');
  try {
    await action();
  } catch (error) {
    if (error.status === 401) {
      endSession();
      return;
    }
    notice(error.name === 'NotAllowedError' ? '패스키 등록을 완료하지 못했습니다.' : error.message, true);
    onError?.();
  } finally {
    busy = false;
    buttons.forEach((button) => { button.disabled = false; });
  }
}

handleForm.addEventListener('submit', (event) => {
  event.preventDefault();
  void run(async () => {
    handle.readOnly = true;
    const candidate = handle.value;
    try {
      if (!await handleInput.verify(candidate)) return;
      confirmedHandle = candidate;
      document.querySelector('#confirmation-handle').textContent = candidate;
      enrollment.hidden = true;
      confirmation.hidden = false;
      document.querySelector('#confirmation-title').focus();
    } finally {
      if (!enrollment.hidden) {
        handle.readOnly = false;
        handle.focus();
      }
    }
  });
});

function editHandle() {
  confirmedHandle = undefined;
  confirmation.hidden = true;
  enrollment.hidden = false;
  handle.readOnly = false;
  notice('');
  handle.focus();
}

document.querySelector('#edit-handle').addEventListener('click', editHandle);
confirmationForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!confirmedHandle) return;
  void run(async () => {
    try {
      const account = await api('/api/account/profile', {
        method: 'PUT',
        body: { handle: confirmedHandle },
      });
      await showNext(account);
    } catch (error) {
      if (error.code === 'handle_taken') {
        editHandle();
        handleInput.markTaken();
        return;
      }
      if (error.code === 'handle_already_set') {
        await showNext(await api('/api/account'));
        return;
      }
      throw error;
    }
  });
});

passkey.addEventListener('click', () => {
  void run(async () => {
    const options = await api('/api/account/passkeys/options', { method: 'POST' });
    const credential = await navigator.credentials.create({ publicKey: requestOptions(options.options, true) });
    if (!credential) throw new DOMException('', 'NotAllowedError');
    await api('/api/account/passkeys', {
      method: 'POST',
      body: { challenge_id: options.challenge_id, credential: credentialJson(credential) },
    });
    showRegisteredPasskey();
    securityForm.querySelector('[type="submit"]').focus();
  });
});

securityForm.addEventListener('submit', (event) => {
  event.preventDefault();
  void run(async () => {
    if (!passwordField.hidden && password.value) {
      await api('/api/account/onboarding/password', {
        method: 'PUT',
        body: { password: password.value },
      });
    }
    location.replace(browserConfig.next);
  });
});

async function initialize() {
  retry.hidden = true;
  const loading = document.querySelector('#loading');
  loading.hidden = false;
  await run(async () => {
    browserConfig = await configuration();
    document.querySelector('#return').href = browserConfig.return_to;
    if (embedded) parentOrigin = new URL(browserConfig.return_to).origin;
    const account = await api('/api/account');
    if (account.handle) await showNext(account);
    else enrollment.hidden = false;
  }, () => { retry.hidden = false; });
  loading.hidden = true;
}

retry.addEventListener('click', initialize);
await initialize();
