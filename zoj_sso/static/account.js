import { accountRoute, api, configuration, credentialJson, notice, passkeysAvailable, requestOptions } from './shared.js';

const profileForm = document.querySelector('#profile-form');
const passwordForm = document.querySelector('#password-form');
const keyList = document.querySelector('#key-list');
const sections = Array.from(document.querySelectorAll('[data-section]'));
const name = document.querySelector('#name');
const email = document.querySelector('#email');
const handle = document.querySelector('#handle');
let passwordChallenge;

function displayProfile(profile) {
  name.value = profile.display_name;
  email.value = profile.email;
  handle.value = profile.handle ?? '';
  handle.readOnly = Boolean(profile.handle);
  document.querySelector('#handle-hint').textContent = profile.handle
    ? '모든 ZOJ 서비스에서 사용하는 로그인 아이디입니다.'
    : '영문, 숫자, 밑줄로 3~24자를 입력하세요. 저장한 아이디는 로그인에도 사용하며 변경할 수 없습니다.';
}

async function showSection(section) {
  for (const tab of sections) {
    const active = tab.dataset.section === section;
    tab.setAttribute('aria-pressed', String(active));
    document.getElementById(tab.dataset.section).hidden = !active;
  }
  if (section === 'passkeys') {
    try {
      const result = await api('/api/account/passkeys');
      showPasskeys(result.items);
    } catch (error) {
      notice(error.message, true);
    }
  }
}

function selectSection(section) {
  const url = new URL(location.href);
  if (section === 'profile') url.searchParams.delete('section');
  else url.searchParams.set('section', section);
  if (['#profile', '#password', '#passkeys'].includes(url.hash)) url.hash = '';
  history.replaceState(history.state, '', url);
  notice('');
  void showSection(section);
}

function showPasskeys(items) {
  keyList.replaceChildren();
  if (!items.length) {
    const empty = document.createElement('li');
    empty.textContent = '등록한 패스키가 없습니다.';
    keyList.append(empty);
    return;
  }
  for (const item of items) {
    const row = document.createElement('li');
    const label = document.createElement('span');
    label.textContent = item.name;
    const remove = document.createElement('button');
    remove.textContent = '삭제';
    remove.className = 'quiet';
    remove.type = 'button';
    remove.addEventListener('click', async () => {
      remove.disabled = true;
      try {
        const result = await api('/api/account/passkeys/' + encodeURIComponent(item.id), { method: 'DELETE' });
        showPasskeys(result.items);
        notice('패스키를 삭제했습니다.');
      } catch (error) {
        notice(error.message, true);
      } finally {
        remove.disabled = false;
      }
    });
    row.append(label, remove);
    keyList.append(row);
  }
}

async function withButton(button, action) {
  button.disabled = true;
  notice('');
  try {
    await action();
  } catch (error) {
    notice(error.name === 'NotAllowedError' ? '패스키 등록을 완료하지 못했습니다.' : error.message, true);
  } finally {
    button.disabled = false;
  }
}

profileForm.addEventListener('submit', (event) => {
  event.preventDefault();
  void withButton(event.submitter, async () => {
    const body = { display_name: name.value };
    if (!handle.readOnly && handle.value.trim()) body.handle = handle.value;
    displayProfile(await api('/api/account/profile', { method: 'PUT', body }));
    notice('프로필을 저장했습니다.');
  });
});

document.querySelector('#request-password-code').addEventListener('click', (event) => {
  void withButton(event.currentTarget, async () => {
    const result = await api('/api/account/password/request', { method: 'POST' });
    passwordChallenge = result.challenge_id;
    document.querySelector('#password-fields').hidden = false;
    document.querySelector('#save-password').hidden = false;
    document.querySelector('#password-code').required = true;
    document.querySelector('#new-password').required = true;
    notice(result.demo_code ? '로컬 테스트 인증 코드 ' + result.demo_code : '이메일을 확인해 주세요.');
    document.querySelector('#password-code').focus();
  });
});

passwordForm.addEventListener('submit', (event) => {
  event.preventDefault();
  void withButton(event.submitter, async () => {
    await api('/api/account/password/verify', {
      method: 'POST',
      body: {
        challenge_id: passwordChallenge,
        code: document.querySelector('#password-code').value.trim(),
        password: document.querySelector('#new-password').value,
      },
    });
    passwordChallenge = null;
    passwordForm.reset();
    document.querySelector('#password-fields').hidden = true;
    document.querySelector('#save-password').hidden = true;
    document.querySelector('#password-code').required = false;
    document.querySelector('#new-password').required = false;
    notice('새 비밀번호를 저장했습니다.');
  });
});

document.querySelector('#add-passkey').addEventListener('click', (event) => {
  void withButton(event.currentTarget, async () => {
    const result = await api('/api/account/passkeys/options', { method: 'POST' });
    const credential = await navigator.credentials.create({
      publicKey: requestOptions(result.options, true),
    });
    const registered = await api('/api/account/passkeys', {
      method: 'POST',
      body: { challenge_id: result.challenge_id, credential: credentialJson(credential) },
    });
    showPasskeys(registered.items);
    notice('패스키를 등록했습니다.');
  });
});

document.querySelector('#logout').addEventListener('click', (event) => {
  void withButton(event.currentTarget, async () => {
    await api('/api/account/logout', { method: 'POST' });
    location.assign(accountRoute('/login'));
  });
});

let config;
try {
  config = await configuration();
  const fromService = document.querySelector('#return');
  fromService.href = config.return_to ?? (config.client ? config.next : fromService.href);
  displayProfile(await api('/api/account'));
  document.querySelector('#sections').hidden = false;
  document.querySelector('#logout-actions').hidden = false;
  document.querySelector('[data-section="passkeys"]').hidden = !config.passkeys;
  document.querySelector('#add-passkey').hidden = !passkeysAvailable();
  for (const tab of sections) tab.addEventListener('click', () => selectSection(tab.dataset.section));
  const requested = new URLSearchParams(location.search).get('section');
  const selected = sections.find((tab) => !tab.hidden && tab.dataset.section === requested);
  await showSection(selected?.dataset.section ?? 'profile');
} catch (error) {
  if (error.status === 401 && config) {
    location.replace('/login?' + new URLSearchParams({ next: location.pathname + location.search + location.hash }));
  } else {
    notice(error.message, true);
  }
} finally {
  document.querySelector('#account-loading').hidden = true;
}
