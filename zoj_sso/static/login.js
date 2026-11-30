import { accountRoute, api, client, configuration, credentialJson, next, notice, passkeysAvailable, requestOptions } from './shared.js';

const form = document.querySelector('#sign-in');
const signup = location.pathname === '/signup';
const returnLink = document.querySelector('#login-return');
const identifier = document.querySelector('#identifier');
const password = document.querySelector('#password');
const passwordField = document.querySelector('#password-field');
const passwordToggle = document.querySelector('#login-password-toggle');
const passwordRecovery = document.querySelector('#login-password-recovery');
const code = document.querySelector('#code');
const codeField = document.querySelector('#code-field');
const expiry = document.querySelector('#login-code-expiry');
const submit = document.querySelector('#submit');
const reset = document.querySelector('#reset');
const methods = document.querySelector('#login-methods');
const methodButtons = [...methods.querySelectorAll('[data-method]')];
const passkeyShortcut = document.querySelector('#login-passkey-shortcut');
const passkeyShortcutGroup = document.querySelector('#login-passkey-shortcut-group');
const resend = document.querySelector('#login-resend');
const resendGroup = document.querySelector('#login-resend-group');
const loginTitle = document.querySelector('#login-card-title');
const hint = document.querySelector('#login-hint');
const loginNote = document.querySelector('#login-note');
const identifierError = document.querySelector('#login-email-error');
const replacementDialog = document.querySelector('#login-session-dialog');
const replacementDetails = document.querySelector('#login-session-details');
const replacementError = document.querySelector('#login-session-error');
const keepSession = document.querySelector('#login-keep-session');
const replaceSession = document.querySelector('#login-replace-session');
const initialHint = signup ? '가입에 사용할 이메일을 입력해 주세요.' : hint.textContent;
const preference = document.querySelector('#remember-identifier');
const savedControl = document.querySelector('#remembered-identifier-control');
const savedToggle = document.querySelector('#remembered-identifier-toggle');
const savedPanel = document.querySelector('#remembered-identifier-panel');
const savedList = document.querySelector('#remembered-identifier-list');
const savedClear = document.querySelector('#remembered-identifier-clear');
const rememberedKey = 'zoj.sso.login-identifiers.v1';
const rememberedLimit = 5;
const resendDelaySeconds = 10;
const sessionDate = new Intl.DateTimeFormat('ko-KR', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Seoul',
});

const accountLink = document.querySelector('#login-account-link');
accountLink.href = accountRoute(signup ? '/login' : '/signup');
if (signup) {
  document.title = 'ZOJ SSO | 회원가입';
  document.querySelector('#login-account-prompt').textContent = '이미 계정이 있나요?';
  accountLink.textContent = '로그인';
  document.querySelector('#login-identifier-label').textContent = '이메일';
  document.querySelector('.remembered-email-preference').hidden = true;
  identifier.type = 'email';
  identifier.autocomplete = 'email';
  identifier.placeholder = '이메일';
  for (const attribute of ['role', 'aria-autocomplete', 'aria-expanded', 'aria-controls']) {
    identifier.removeAttribute(attribute);
  }
}

let method = 'identifier';
let busy = false;
let passkeyEnabled = false;
let recoveringPassword = false;
let verificationRequired = false;
let pendingTransfer;
let challenge;
let timer;
let remembered = readRemembered();
let savedOpen = false;
let browseAll = false;
let activeIndex = -1;
let visibleIdentifiers = [];
let browserConfig;

function normalizeIdentifier(value) {
  if (typeof value !== 'string') return '';
  const normalized = value.trim().toLowerCase();
  if (normalized.length > 254) return '';
  const handle = /^[a-z0-9_.]{4,16}$/.test(normalized) || /^[a-z0-9][a-z0-9_]{2,23}$/.test(normalized);
  if (handle || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return normalized;
  return '';
}

function normalizeRemembered(value) {
  const normalized = normalizeIdentifier(value);
  return normalized.endsWith('@score.zoj.kr') ? '' : normalized;
}

function readRemembered(fallback = { enabled: false, identifiers: [] }) {
  try {
    const value = localStorage.getItem(rememberedKey);
    const parsed = value && value.length <= 10000 ? JSON.parse(value) : null;
    if (parsed?.enabled !== true || !Array.isArray(parsed.identifiers)) return { enabled: false, identifiers: [] };
    const identifiers = [...new Set(parsed.identifiers.map(normalizeRemembered).filter(Boolean))];
    return { enabled: true, identifiers: identifiers.slice(0, rememberedLimit) };
  } catch {
    return fallback;
  }
}

function saveRemembered(value) {
  remembered = value;
  try {
    if (value.enabled) localStorage.setItem(rememberedKey, JSON.stringify(value));
    else localStorage.removeItem(rememberedKey);
  } catch {
    // Authentication also works when browser storage is unavailable.
  }
  preference.checked = value.enabled;
  renderSavedIdentifiers();
}

function remember(identifierValue) {
  const latest = readRemembered(remembered);
  const value = normalizeRemembered(identifierValue);
  if (!latest.enabled || !value) return;
  saveRemembered({
    enabled: true,
    identifiers: [value, ...latest.identifiers.filter((item) => item !== value)].slice(0, rememberedLimit),
  });
}

function updateSavedHighlight() {
  [...savedList.querySelectorAll('[role="option"]')].forEach((option, index) => {
    option.setAttribute('aria-selected', String(index === activeIndex));
  });
  if (activeIndex < 0) identifier.removeAttribute('aria-activedescendant');
  else identifier.setAttribute('aria-activedescendant', `saved-identifier-${activeIndex}`);
}

function showSaved(open, all = false) {
  savedOpen = open;
  browseAll = all;
  activeIndex = -1;
  renderSavedIdentifiers();
}

function selectSaved(value) {
  identifier.value = value;
  identifier.focus();
  showSaved(false);
  showIdentifierError('');
  updateForm();
}

function renderSavedIdentifiers() {
  if (signup) return;
  const editable = !busy && method === 'identifier';
  const values = remembered.identifiers;
  const query = identifier.value.trim().toLowerCase();
  visibleIdentifiers = browseAll || values.includes(query) ? values : values.filter((value) => value.includes(query));
  const expanded = editable && savedOpen && visibleIdentifiers.length > 0;
  savedToggle.hidden = !editable || values.length === 0;
  savedPanel.hidden = !expanded;
  savedToggle.setAttribute('aria-expanded', String(expanded));
  identifier.setAttribute('aria-expanded', String(expanded));
  savedList.replaceChildren();
  if (!expanded) {
    activeIndex = -1;
    updateSavedHighlight();
    return;
  }
  visibleIdentifiers.forEach((value, index) => {
    const row = document.createElement('div');
    row.className = 'remembered-email-option-row';
    row.setAttribute('role', 'presentation');
    const option = document.createElement('button');
    option.id = `saved-identifier-${index}`;
    option.className = 'remembered-email-option';
    option.type = 'button';
    option.tabIndex = -1;
    option.setAttribute('role', 'option');
    option.textContent = value;
    option.addEventListener('click', () => selectSaved(value));
    option.addEventListener('pointermove', () => {
      activeIndex = index;
      updateSavedHighlight();
    });

    const remove = document.createElement('button');
    remove.className = 'remembered-email-remove';
    remove.type = 'button';
    remove.setAttribute('aria-label', `${value} 저장 삭제`);
    remove.textContent = '×';
    remove.addEventListener('click', () => {
      identifier.focus();
      activeIndex = -1;
      const current = readRemembered(remembered);
      saveRemembered({ ...current, identifiers: current.identifiers.filter((item) => item !== value) });
    });
    row.append(option, remove);
    savedList.append(row);
  });
  updateSavedHighlight();
}

function showIdentifierError(message) {
  identifierError.textContent = message;
  identifierError.hidden = !message;
  identifier.setAttribute('aria-invalid', String(Boolean(message)));
  if (message) identifier.setAttribute('aria-describedby', identifierError.id);
  else identifier.removeAttribute('aria-describedby');
}

function secondsUntil(timestamp) {
  return Math.max(0, Math.ceil((timestamp - Date.now()) / 1000));
}

function updateClock() {
  const checkingCode = method === 'otp' && Boolean(challenge);
  const remaining = checkingCode ? secondsUntil(challenge.expiresAt) : 0;
  const resendSeconds = checkingCode ? secondsUntil(challenge.resendAt) : 0;
  submit.disabled = busy || !identifier.value.trim() || (checkingCode && remaining === 0);
  if (challenge && secondsUntil(challenge.expiresAt) === 0) clearInterval(timer);
  if (!checkingCode) return;

  const minutes = Math.floor(remaining / 60);
  const seconds = String(remaining % 60).padStart(2, '0');
  expiry.textContent = remaining ? `남은 시간 ${minutes}:${seconds}` : '인증번호가 만료되었습니다.';
  resend.textContent = resendSeconds ? `${resendSeconds}초 후 재전송` : '인증번호 다시 받기';
  resend.disabled = busy || resendSeconds > 0;
}

function updateForm() {
  const first = method === 'identifier';
  const checkingCode = method === 'otp' && Boolean(challenge);
  identifier.readOnly = busy || !first;
  reset.hidden = first;
  reset.disabled = busy;
  passwordField.hidden = method !== 'password';
  password.required = method === 'password';
  password.readOnly = busy;
  if (passwordToggle) passwordToggle.hidden = method !== 'password';
  if (passwordRecovery) {
    passwordRecovery.hidden = method !== 'password';
    passwordRecovery.disabled = busy;
  }
  codeField.hidden = !checkingCode;
  code.required = checkingCode;
  code.readOnly = busy;
  resendGroup.hidden = !checkingCode;
  form.dataset.method = method;
  if (passkeyShortcut) {
    passkeyShortcutGroup.hidden = signup || !first || !passkeyEnabled || !identifier.value.trim();
    passkeyShortcut.disabled = busy || !identifier.value.trim();
  }

  const headings = {
    identifier: initialHint,
    environment: passkeyEnabled
      ? '이메일 인증번호나 등록한 패스키로 본인을 확인해 주세요.'
      : '이메일 인증번호로 본인을 확인해 주세요.',
    otp: recoveringPassword ? '비밀번호를 다시 설정하려면 이메일 인증을 완료해 주세요.' : '이메일로 받은 인증번호를 입력해 주세요.',
    password: identifier.value.includes('@')
      ? '등록한 이메일과 비밀번호로 로그인하세요.'
      : '등록한 아이디와 비밀번호로 로그인하세요.',
    passkey: '이 계정에 등록한 패스키로 인증해 주세요.',
  };
  const labels = {
    identifier: signup ? '인증번호 받기' : '다음',
    environment: '이메일 인증번호 받기',
    otp: recoveringPassword || verificationRequired ? '본인 확인' : signup ? '이메일 확인' : '로그인',
    password: '비밀번호로 로그인',
    passkey: '패스키로 로그인',
  };
  const pendingLabels = {
    identifier: signup ? '전송 중…' : '확인 중…',
    environment: '전송 중…',
    otp: '확인 중…',
    password: '로그인 중…',
    passkey: '기기 인증을 확인해 주세요…',
  };
  loginTitle.textContent = signup ? '회원가입' : verificationRequired ? '새 로그인 환경 확인' : '로그인';
  hint.textContent = headings[method];
  submit.textContent = busy ? pendingLabels[method] : labels[method];
  loginNote.hidden = !checkingCode;
  loginNote.textContent = checkingCode ? '메일이 보이지 않으면 스팸 메일함을 확인해 주세요.' : '';

  for (const button of methodButtons) {
    const choice = button.dataset.method;
    button.hidden = choice === method ||
      (choice === 'passkey' && !passkeyEnabled) ||
      (choice === 'password' && verificationRequired) ||
      (choice === 'otp' && method === 'environment');
    button.disabled = busy;
    button.setAttribute('aria-pressed', String(choice === method));
  }
  methods.hidden = signup || first || methodButtons.every((button) => button.hidden);
  updateClock();
  renderSavedIdentifiers();
}

function changeMethod(value) {
  method = value;
  if (method !== 'otp') recoveringPassword = false;
  password.value = '';
  password.type = 'password';
  passwordToggle?.setAttribute('aria-label', '비밀번호 보기');
  passwordToggle?.setAttribute('aria-pressed', 'false');
  const toggleLabel = passwordToggle?.querySelector('span');
  if (toggleLabel) toggleLabel.textContent = '보기';
  notice('');
  updateForm();
}

function requestBody() {
  return { identifier: identifier.value.trim(), client, next };
}

function updateReplacementActions() {
  keepSession.disabled = busy;
  replaceSession.disabled = busy;
  replaceSession.textContent = busy ? '연결하는 중…' : '이 브라우저에서 사용';
}

function showReplacement(details) {
  if (typeof details?.transfer_id !== 'string' || !details.transfer_id ||
      !Number.isSafeInteger(details.expires_in) || details.expires_in <= 0) return false;
  pendingTransfer = {
    id: details.transfer_id,
    expiresAt: Date.now() + details.expires_in * 1000,
  };
  password.value = '';
  code.value = '';
  const sessions = Array.isArray(details.sessions) ? details.sessions : [];
  const latest = sessions.reduce((current, session) => {
    if (!Number.isSafeInteger(session?.auth_at)) return current;
    const date = new Date(session.auth_at * 1000);
    if (!Number.isFinite(date.getTime())) return current;
    return !current || session.auth_at > current.auth_at ? session : current;
  }, null);
  replacementDetails.textContent = '';
  if (latest) {
    const date = sessionDate.format(latest.auth_at * 1000);
    const environment = typeof latest.environment === 'string' ? latest.environment : '';
    replacementDetails.textContent = ['최근 로그인', environment, `${date} KST`].filter(Boolean).join(' · ');
  }
  replacementDetails.hidden = !replacementDetails.textContent;
  replacementError.hidden = true;
  replacementDialog.showModal();
  return true;
}

function resetLogin(message = '', error = false) {
  pendingTransfer = undefined;
  if (replacementDialog.open) replacementDialog.close();
  challenge = undefined;
  verificationRequired = false;
  code.value = '';
  clearInterval(timer);
  changeMethod('identifier');
  identifier.focus();
  notice(message, error);
}

async function confirmReplacement() {
  if (busy || !pendingTransfer) return;
  if (!secondsUntil(pendingTransfer.expiresAt)) {
    resetLogin('로그인 확인이 만료됐습니다. 다시 로그인해 주세요.', true);
    return;
  }
  busy = true;
  replacementError.hidden = true;
  updateReplacementActions();
  try {
    const result = await api('/api/auth/session/replace', {
      method: 'POST', body: { transfer_id: pendingTransfer.id },
    });
    pendingTransfer = undefined;
    replacementDialog.close();
    if (method === 'otp') finishOtp(result);
    else finish(result.next);
  } catch (error) {
    if (error.code === 'invalid_credentials') {
      resetLogin('로그인 확인이 만료됐습니다. 다시 로그인해 주세요.', true);
    } else {
      replacementError.textContent = error.message;
      replacementError.hidden = false;
    }
  } finally {
    busy = false;
    updateForm();
    updateReplacementActions();
    if (replacementDialog.open) replaceSession.focus();
    else if (method === 'identifier') identifier.focus();
  }
}

async function run(action) {
  if (busy || !identifier.value.trim()) return;
  busy = true;
  showSaved(false);
  showIdentifierError('');
  notice('');
  updateForm();
  try {
    await action();
  } catch (error) {
    const message = error.name === 'NotAllowedError' ? '패스키 인증을 완료하지 못했습니다.' : error.message;
    if (error.code === 'invalid_identifier') {
      changeMethod('identifier');
      showIdentifierError(message);
      identifier.focus();
    } else if (error.status === 403 && error.code === 'additional_verification_required' && method === 'password') {
      verificationRequired = true;
      changeMethod('environment');
    } else if (error.status !== 409 || error.code !== 'session_conflict' || !showReplacement(error.details)) {
      notice(message, true);
    }
  } finally {
    busy = false;
    updateForm();
    if (replacementDialog.open) {
      updateReplacementActions();
      keepSession.focus();
    } else if (method === 'passkey' || method === 'environment') {
      submit.focus();
    }
  }
}

function finish(destination) {
  if (!signup) remember(identifier.value);
  location.assign(destination);
}

function passwordSettings() {
  const accountPath = !client && browserConfig ? browserConfig.next : accountRoute('/account');
  const route = new URL(accountPath, location.origin);
  route.searchParams.set('section', 'password');
  route.hash = 'password';
  return route;
}

function finishOtp(result) {
  if (!recoveringPassword) {
    finish(result.next);
    return;
  }
  const target = passwordSettings();
  if (!result.handle_required) {
    finish(target);
    return;
  }
  const enrollment = new URL(result.next, location.origin);
  enrollment.searchParams.delete('client');
  enrollment.searchParams.set('next', target.pathname + target.search + target.hash);
  finish(enrollment);
}

function startPassword() {
  if (busy || !identifier.value.trim()) return;
  if (!normalizeIdentifier(identifier.value)) {
    const message = identifier.value.includes('@')
      ? '올바른 이메일 주소를 입력해 주세요.'
      : '올바른 이메일 또는 아이디를 입력해 주세요.';
    showIdentifierError(message);
    identifier.focus();
    return;
  }
  showIdentifierError('');
  changeMethod('password');
  password.focus();
}

function startOtp({ resending = false, recoverPassword = false } = {}) {
  if (!resending && challenge && secondsUntil(challenge.expiresAt)) {
    recoveringPassword = recoverPassword;
    changeMethod('otp');
    code.focus();
    return;
  }
  void run(async () => {
    const response = await api('/api/auth/otp/request', { method: 'POST', body: requestBody() });
    const now = Date.now();
    challenge = {
      id: response.challenge_id,
      expiresAt: now + response.expires_in * 1000,
      resendAt: now + resendDelaySeconds * 1000,
    };
    code.value = '';
    recoveringPassword = recoverPassword;
    changeMethod('otp');
    if (response.demo_code) notice('로컬 테스트 인증 코드 ' + response.demo_code);
    clearInterval(timer);
    timer = setInterval(updateClock, 1000);
    code.focus();
  });
}

function startPasskey() {
  if (!passkeyEnabled || busy || !identifier.value.trim()) return;
  changeMethod('passkey');
  void run(async () => {
    const options = await api('/api/auth/passkey/options', { method: 'POST', body: requestBody() });
    const credential = await navigator.credentials.get({ publicKey: requestOptions(options.options) });
    if (!credential) throw new DOMException('', 'NotAllowedError');
    const result = await api('/api/auth/passkey/verify', {
      method: 'POST', body: { challenge_id: options.challenge_id, credential: credentialJson(credential) },
    });
    finish(result.next);
  });
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (submit.disabled) return;
  if (method === 'identifier') {
    if (signup) startOtp();
    else startPassword();
  } else if (method === 'environment') {
    startOtp();
  } else if (method === 'passkey') {
    startPasskey();
  } else if (method === 'password') {
    void run(async () => {
      const result = await api('/api/auth/password', {
        method: 'POST', body: { ...requestBody(), password: password.value },
      });
      finish(result.next);
    });
  } else {
    void run(async () => {
      const result = await api('/api/auth/otp/verify', {
        method: 'POST', body: { challenge_id: challenge.id, code: code.value.trim() },
      });
      finishOtp(result);
    });
  }
});

for (const button of methodButtons) {
  button.addEventListener('click', () => {
    if (busy) return;
    const choice = button.dataset.method;
    if (choice === 'passkey') startPasskey();
    else if (choice === 'otp') startOtp();
    else startPassword();
  });
}
passkeyShortcut?.addEventListener('click', startPasskey);
passwordRecovery?.addEventListener('click', () => startOtp({ recoverPassword: true }));
resend.addEventListener('click', () => startOtp({ resending: true, recoverPassword: recoveringPassword }));
reset.addEventListener('click', () => resetLogin());
keepSession.addEventListener('click', () => resetLogin('기존 로그인을 유지했습니다.'));
replaceSession.addEventListener('click', confirmReplacement);
replacementDialog.addEventListener('cancel', (event) => {
  event.preventDefault();
  if (!busy) resetLogin('기존 로그인을 유지했습니다.');
});
passwordToggle?.addEventListener('click', () => {
  const visible = password.type === 'password';
  password.type = visible ? 'text' : 'password';
  passwordToggle.setAttribute('aria-label', visible ? '비밀번호 숨기기' : '비밀번호 보기');
  passwordToggle.setAttribute('aria-pressed', String(visible));
  const label = passwordToggle.querySelector('span');
  if (label) label.textContent = visible ? '숨기기' : '보기';
});

identifier.addEventListener('focus', () => {
  if (!identifier.readOnly) showSaved(true);
});
identifier.addEventListener('input', () => {
  showIdentifierError('');
  notice('');
  showSaved(true);
  updateForm();
});
identifier.addEventListener('keydown', (event) => {
  if (identifier.readOnly) return;
  if (event.key === 'Escape' && !savedPanel.hidden) {
    event.preventDefault();
    showSaved(false);
  } else if (event.key === 'Enter' && activeIndex >= 0) {
    event.preventDefault();
    selectSaved(visibleIdentifiers[activeIndex]);
  } else if (['ArrowDown', 'ArrowUp'].includes(event.key) && visibleIdentifiers.length) {
    event.preventDefault();
    if (savedPanel.hidden) showSaved(true);
    const direction = event.key === 'ArrowDown' ? 1 : -1;
    const count = visibleIdentifiers.length;
    activeIndex = activeIndex < 0 ? (direction === 1 ? 0 : count - 1) : (activeIndex + direction + count) % count;
    updateSavedHighlight();
  }
});
savedControl.addEventListener('focusout', (event) => {
  if (!savedControl.contains(event.relatedTarget)) showSaved(false);
});
savedToggle.addEventListener('click', () => {
  const open = savedPanel.hidden || !browseAll;
  identifier.focus();
  showSaved(open, open);
});
savedClear.addEventListener('click', () => {
  identifier.focus();
  showSaved(false);
  saveRemembered({ enabled: preference.checked, identifiers: [] });
});
preference.addEventListener('change', () => {
  if (!preference.checked) showSaved(false);
  saveRemembered({ enabled: preference.checked, identifiers: preference.checked ? remembered.identifiers : [] });
});
window.addEventListener('storage', (event) => {
  if (event.key !== rememberedKey && event.key !== null) return;
  remembered = readRemembered();
  preference.checked = remembered.enabled;
  showSaved(false);
});

preference.checked = remembered.enabled;
if (!signup) identifier.value ||= remembered.identifiers[0] || '';
updateForm();
try {
  browserConfig = await configuration();
  if (browserConfig.return_to || browserConfig.client) {
    returnLink.href = new URL('/', browserConfig.return_to ?? browserConfig.next).href;
  }
  passkeyEnabled = !signup && browserConfig.passkeys && passkeysAvailable();
  updateForm();
} catch (error) {
  notice(error.message, true);
}
