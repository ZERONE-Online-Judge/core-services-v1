import { accountRoute, api, configuration, credentialJson, notice, passkeysAvailable, requestOptions } from './shared.js';

const passwordForm = document.querySelector('#password-form');
const keyList = document.querySelector('#key-list');
const sections = Array.from(document.querySelectorAll('[data-section]'));
const email = document.querySelector('#email');
const handle = document.querySelector('#handle');
const avatarPreview = document.querySelector('#profile-avatar-preview');
const avatarPicker = document.querySelector('#avatar-picker');
const avatarForm = document.querySelector('#avatar-form');
const avatarChoices = document.querySelector('#avatar-choices');
const saveAvatar = document.querySelector('#save-avatar');
const avatarStatus = document.querySelector('#avatar-status');
let selectedAvatar = null;
let loadingAvatarChoices = false;
let passwordChallenge;

function displayProfile(profile) {
  email.value = profile.email;
  handle.value = profile.handle ?? '';
  selectedAvatar = profile.avatar_emoji;
  displayAvatar(selectedAvatar);
}

function displayAvatar(emoji) {
  avatarPreview.textContent = emoji || handle.value.charAt(0).toUpperCase();
}

function announceAvatar(message, error = false) {
  avatarStatus.textContent = message;
  avatarStatus.dataset.error = String(error);
  avatarStatus.hidden = !message;
}

function resetAvatarSelection() {
  avatarForm.elements.avatar_emoji.value = selectedAvatar ?? '';
  displayAvatar(selectedAvatar);
}

function buildAvatarChoices(categories) {
  const fragment = document.createDocumentFragment();
  for (const category of categories) {
    const heading = document.createElement('h4');
    heading.textContent = category.label;
    const options = document.createElement('div');
    options.className = 'avatar-grid';
    for (const [emoji, name] of category.choices) {
      const option = document.createElement('label');
      option.className = 'avatar-option';
      option.title = name;
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'avatar_emoji';
      input.value = emoji;
      input.setAttribute('aria-label', name);
      const symbol = document.createElement('span');
      symbol.setAttribute('aria-hidden', 'true');
      symbol.textContent = emoji;
      option.append(input, symbol);
      options.append(option);
    }
    fragment.append(heading, options);
  }
  avatarChoices.replaceChildren(fragment);
}

async function loadAvatarChoices() {
  if (loadingAvatarChoices) return;
  loadingAvatarChoices = true;
  announceAvatar('');
  try {
    const response = await fetch('/static/avatar-emoji.json');
    if (!response.ok) throw new Error();
    buildAvatarChoices(await response.json());
    resetAvatarSelection();
    saveAvatar.disabled = false;
  } catch {
    announceAvatar('이모지 목록을 불러오지 못했습니다. 다시 열어 주세요.', true);
  } finally {
    loadingAvatarChoices = false;
  }
}

avatarPicker.addEventListener('toggle', () => {
  if (avatarPicker.open && !avatarChoices.childElementCount) void loadAvatarChoices();
  else if (avatarChoices.childElementCount) resetAvatarSelection();
});

avatarForm.addEventListener('change', () => {
  displayAvatar(avatarForm.elements.avatar_emoji.value);
  announceAvatar('');
});

avatarForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (saveAvatar.disabled) return;
  const fieldset = avatarForm.querySelector('fieldset');
  const avatar_emoji = avatarForm.elements.avatar_emoji.value || null;
  saveAvatar.disabled = true;
  fieldset.disabled = true;
  announceAvatar('');
  try {
    displayProfile(await api('/api/account/profile', { method: 'PUT', body: { avatar_emoji } }));
    avatarPicker.open = false;
    avatarPicker.querySelector('summary').focus();
    announceAvatar('프로필 이미지를 저장했습니다.');
  } catch (error) {
    announceAvatar(error.message, true);
  } finally {
    fieldset.disabled = false;
    saveAvatar.disabled = false;
  }
});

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
