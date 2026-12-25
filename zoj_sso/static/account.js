import { accountRoute, api, configuration, credentialJson, passkeysAvailable, requestOptions } from './shared.js?v=20261202-profile-photo';
import { renderAvatar } from './zoj-shared/v11/zoj-avatar.js';
import { prepareAvatarPhoto } from './avatar-photo.js?v=20261202-profile-photo';
import { watchHandleInput } from './handle-input.js';
import './zoj-shared/v8/zoj-service-master-badge.js';

const pageStatus = document.querySelector('#status');
const email = document.querySelector('#email');
const handle = document.querySelector('#handle');
const profileStatus = document.querySelector('#profile-status');

const openAvatar = document.querySelector('#open-avatar');
const closeAvatar = document.querySelector('#close-avatar');
const cancelAvatar = document.querySelector('#cancel-avatar');
const avatarDialog = document.querySelector('#avatar-picker');
const avatarForm = document.querySelector('#avatar-form');
const avatarGroup = avatarForm.querySelector('fieldset');
const avatarChoices = document.querySelector('#avatar-choices');
const avatarSearch = document.querySelector('#avatar-search');
const avatarNoResults = document.querySelector('#avatar-no-results');
const avatarPreview = document.querySelector('#profile-avatar-preview');
const avatarSample = document.querySelector('#avatar-sample');
const avatarDialogStatus = document.querySelector('#avatar-dialog-status');
const saveAvatar = document.querySelector('#save-avatar');
const avatarSourceTabs = Array.from(document.querySelectorAll('.avatar-source-tabs [role="tab"]'));
const avatarEmojiPanel = document.querySelector('#avatar-emoji-panel');
const avatarPhotoPanel = document.querySelector('#avatar-photo-panel');
const avatarPhotoPreview = document.querySelector('#avatar-photo-preview');
const avatarPhotoFile = document.querySelector('#avatar-photo-file');
const avatarPhotoDrop = document.querySelector('#avatar-photo-drop');
const chooseAvatarPhoto = document.querySelector('#choose-avatar-photo');
const resetAvatarPhoto = document.querySelector('#reset-avatar-photo');
let savedAvatar = null;
let savedAvatarUrl = null;
let avatarChoiceLoad;
let avatarMode = 'emoji';
let selectedPhoto = null;
let selectedPhotoUrl = null;
let photoSequence = 0;
let processingPhoto = false;
let savingAvatar = false;

const openHandle = document.querySelector('#open-handle');
const handleDialog = document.querySelector('#handle-dialog');
const handleDialogTitle = document.querySelector('#handle-dialog-title');
const handleForm = document.querySelector('#handle-change-form');
const newHandle = document.querySelector('#new-handle');
const newHandleInput = watchHandleInput(newHandle, document.querySelector('#new-handle-status'), () => handle.textContent);
const handleEntry = document.querySelector('#handle-entry');
const handleConfirmation = document.querySelector('#handle-confirmation');
const handleCooldown = document.querySelector('#handle-cooldown');
const handleDialogStatus = document.querySelector('#handle-dialog-status');
const cancelHandle = document.querySelector('#cancel-handle');
const saveHandle = document.querySelector('#save-handle');
const handleDateFormat = new Intl.DateTimeFormat('ko', { dateStyle: 'long', timeStyle: 'short' });
let handleAvailableAt = null;
let handleStep;

const sectionButtons = Array.from(document.querySelectorAll('[data-section]'));
const closePassword = document.querySelector('#password .dialog-close');
const passwordForm = document.querySelector('#password-form');
const passwordFields = document.querySelector('#password-fields');
const passwordCode = document.querySelector('#password-code');
const newPassword = document.querySelector('#new-password');
const showPassword = document.querySelector('#show-password');
const requestPasswordCode = document.querySelector('#request-password-code');
const savePassword = document.querySelector('#save-password');
const passwordStatus = document.querySelector('#password-status');
let passwordChallenge;

const keyList = document.querySelector('#key-list');
const addPasskey = document.querySelector('#add-passkey');
const passkeyStatus = document.querySelector('#passkey-status');
const passkeyUnavailable = document.querySelector('#passkey-unavailable');
const reauthPasskeys = document.querySelector('#reauth-passkeys');
const passkeyDialog = document.querySelector('#passkey-dialog');
const passkeyForm = document.querySelector('#passkey-form');
const passkeyName = document.querySelector('#passkey-name');
const passkeyDialogStatus = document.querySelector('#passkey-dialog-status');
const cancelPasskey = document.querySelector('#cancel-passkey');
const savePasskey = document.querySelector('#save-passkey');
const passkeyDate = new Intl.DateTimeFormat('ko', { dateStyle: 'medium', timeStyle: 'short' });
const passkeyRelativeTime = new Intl.RelativeTimeFormat('ko', { numeric: 'auto' });
let passkeyOperation;
let loadingPasskeys = false;

function status(node, message = '', error = false) {
  node.textContent = message;
  node.dataset.error = String(error);
  node.hidden = !message;
}

async function withPending(buttons, targetStatus, action) {
  if (buttons.some((button) => button.disabled)) return;
  buttons.forEach((button) => { button.disabled = true; });
  status(targetStatus);
  try {
    await action();
  } catch (error) {
    status(targetStatus, error.message, true);
  } finally {
    buttons.forEach((button) => { button.disabled = false; });
  }
}

function displayPortrait(portrait, emoji, photoUrl = null) {
  // Saved portraits use the same renderer as every service header.
  renderAvatar(portrait, { avatar_url: photoUrl, avatar_emoji: emoji, handle: handle.textContent, email: email.textContent });
  portrait.dataset.emoji = String(Boolean(emoji && !photoUrl));
}

function displayPhotoPreview(portrait, url) {
  if (!url || !url.startsWith('blob:')) {
    displayPortrait(portrait, savedAvatar, savedAvatarUrl);
    return;
  }
  const image = document.createElement('img');
  image.src = url;
  image.alt = '';
  image.width = image.height = 256;
  image.className = 'avatar-local-photo';
  portrait.replaceChildren(image);
  portrait.dataset.emoji = 'false';
  portrait.dataset.photo = 'true';
}

function displayProfile(profile) {
  email.textContent = profile.email;
  handle.textContent = profile.handle ?? '';
  document.querySelector('#practice-details').hidden = !profile.handle;
  document.querySelector('zoj-service-master-badge').hidden = profile.can_access_admin !== true && profile.is_service_master !== true;
  document.querySelector('#verification-email').textContent = profile.email;
  savedAvatar = profile.avatar_emoji ?? null;
  savedAvatarUrl = profile.avatar_url ?? null;
  handleAvailableAt = profile.handle_change_available_at ?? null;
  displayPortrait(avatarPreview, savedAvatar, savedAvatarUrl);
}

function searchKey(text) {
  return text.normalize('NFC').replace(/[\s\uFE0F]/gu, '');
}

function filterAvatarChoices() {
  const query = searchKey(avatarSearch.value);
  let anyMatch = false;
  for (const grid of avatarChoices.querySelectorAll('.avatar-grid')) {
    let match = false;
    for (const option of grid.children) {
      option.hidden = !option.dataset.search.includes(query);
      if (!option.hidden) match = true;
    }
    grid.hidden = grid.previousElementSibling.hidden = !match;
    if (match) anyMatch = true;
  }
  avatarNoResults.hidden = !query || anyMatch;
  avatarGroup.scrollTop = 0;
}

avatarSearch.addEventListener('input', filterAvatarChoices);
avatarSearch.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' || event.isComposing) return;
  event.preventDefault();
  avatarChoices.querySelector('label:not([hidden]) input')?.focus();
});

function buildAvatarChoices(categories) {
  const fragment = document.createDocumentFragment();
  for (const category of categories) {
    const heading = document.createElement('h3');
    heading.textContent = category.label;
    const options = document.createElement('div');
    options.className = 'avatar-grid';
    for (const [emoji, name] of category.choices) {
      const option = document.createElement('label');
      option.className = 'avatar-option';
      option.title = name;
      option.dataset.search = searchKey([category.label, name, emoji].join('|'));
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
  filterAvatarChoices();
}

function updateAvatarControls() {
  const locked = savingAvatar || processingPhoto;
  avatarGroup.disabled = savingAvatar || Boolean(avatarChoiceLoad);
  for (const tab of avatarSourceTabs) tab.disabled = savingAvatar;
  chooseAvatarPhoto.disabled = savingAvatar;
  resetAvatarPhoto.disabled = savingAvatar;
  closeAvatar.disabled = cancelAvatar.disabled = savingAvatar;
  saveAvatar.disabled = locked || (avatarMode === 'photo'
    ? !selectedPhoto
    : Boolean(avatarChoiceLoad) || (!savedAvatarUrl && avatarForm.elements.avatar_emoji.value === (savedAvatar ?? '')));
  avatarForm.setAttribute('aria-busy', String(locked));
  resetAvatarPhoto.hidden = !selectedPhoto;
}

function updateAvatarSample() {
  if (avatarMode === 'photo') {
    displayPhotoPreview(avatarSample, selectedPhotoUrl);
    displayPhotoPreview(avatarPhotoPreview, selectedPhotoUrl);
  } else {
    displayPortrait(avatarSample, avatarForm.elements.avatar_emoji.value || null);
  }
  updateAvatarControls();
}

function setAvatarMode(mode, focus = false) {
  avatarMode = mode;
  for (const tab of avatarSourceTabs) {
    const selected = tab.id === `avatar-${mode}-tab`;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    if (selected && focus) tab.focus();
  }
  avatarEmojiPanel.hidden = mode !== 'emoji';
  avatarPhotoPanel.hidden = mode !== 'photo';
  updateAvatarSample();
}

function releaseSelectedPhoto() {
  photoSequence += 1;
  processingPhoto = false;
  selectedPhoto = null;
  if (selectedPhotoUrl) URL.revokeObjectURL(selectedPhotoUrl);
  selectedPhotoUrl = null;
  avatarPhotoFile.value = '';
}

async function loadAvatarChoices() {
  if (avatarChoices.childElementCount) return;
  avatarChoiceLoad ??= fetch('/static/avatar-emoji.json', { cache: 'no-cache' }).then((response) => {
    if (!response.ok) throw new Error();
    return response.json();
  }).then(buildAvatarChoices);
  updateAvatarControls();
  try {
    await avatarChoiceLoad;
    for (const choice of avatarGroup.querySelectorAll('input[type="radio"]')) choice.checked = choice.value === (savedAvatar ?? '');
  } catch {
    if (avatarDialog.open) status(avatarDialogStatus, '이모지 목록을 불러오지 못했습니다. 다시 열어 주세요.', true);
  } finally {
    avatarChoiceLoad = null;
    updateAvatarControls();
  }
}

openAvatar.addEventListener('click', () => {
  status(profileStatus);
  status(avatarDialogStatus);
  releaseSelectedPhoto();
  for (const choice of avatarGroup.querySelectorAll('input[type="radio"]')) choice.checked = choice.value === (savedAvatar ?? '');
  setAvatarMode(savedAvatarUrl ? 'photo' : 'emoji');
  avatarDialog.showModal();
  avatarSearch.value = '';
  filterAvatarChoices();
  void loadAvatarChoices();
});

for (const tab of avatarSourceTabs) {
  tab.addEventListener('click', () => setAvatarMode(tab.id === 'avatar-photo-tab' ? 'photo' : 'emoji'));
  tab.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const photo = event.key === 'End' || (event.key !== 'Home' && avatarMode !== 'photo');
    setAvatarMode(photo ? 'photo' : 'emoji', true);
  });
}

for (const button of [closeAvatar, cancelAvatar]) button.addEventListener('click', () => avatarDialog.close());
avatarDialog.addEventListener('cancel', (event) => {
  if (savingAvatar) event.preventDefault();
});
avatarDialog.addEventListener('close', () => {
  releaseSelectedPhoto();
  avatarPhotoDrop.classList.remove('is-dragging');
});
avatarGroup.addEventListener('change', () => {
  status(avatarDialogStatus);
  updateAvatarSample();
});

chooseAvatarPhoto.addEventListener('click', () => avatarPhotoFile.click());
resetAvatarPhoto.addEventListener('click', () => {
  releaseSelectedPhoto();
  status(avatarDialogStatus);
  updateAvatarSample();
});
async function selectAvatarPhoto(file) {
  if (savingAvatar || !file) return;
  const sequence = ++photoSequence;
  processingPhoto = true;
  status(avatarDialogStatus, '사진을 조정하고 있습니다.');
  updateAvatarControls();
  try {
    const blob = await prepareAvatarPhoto(file);
    if (sequence !== photoSequence || !avatarDialog.open) return;
    if (selectedPhotoUrl) URL.revokeObjectURL(selectedPhotoUrl);
    selectedPhoto = blob;
    selectedPhotoUrl = URL.createObjectURL(blob);
    status(avatarDialogStatus);
  } catch (error) {
    if (sequence === photoSequence && avatarDialog.open) status(avatarDialogStatus, error.message, true);
  } finally {
    if (sequence === photoSequence) {
      processingPhoto = false;
      updateAvatarSample();
    }
  }
}
avatarPhotoFile.addEventListener('change', () => {
  const file = avatarPhotoFile.files[0];
  avatarPhotoFile.value = '';
  void selectAvatarPhoto(file);
});
for (const kind of ['dragenter', 'dragover']) avatarPhotoDrop.addEventListener(kind, (event) => {
  event.preventDefault();
  if (!savingAvatar) avatarPhotoDrop.classList.add('is-dragging');
});
avatarPhotoDrop.addEventListener('dragleave', (event) => {
  if (!avatarPhotoDrop.contains(event.relatedTarget)) avatarPhotoDrop.classList.remove('is-dragging');
});
avatarPhotoDrop.addEventListener('drop', (event) => {
  event.preventDefault();
  avatarPhotoDrop.classList.remove('is-dragging');
  if (event.dataTransfer.files.length !== 1) {
    status(avatarDialogStatus, '사진을 한 장씩 선택해 주세요.', true);
    return;
  }
  void selectAvatarPhoto(event.dataTransfer.files[0]);
});
window.addEventListener('pagehide', releaseSelectedPhoto);

avatarForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (saveAvatar.disabled || savingAvatar) return;
  savingAvatar = true;
  status(avatarDialogStatus);
  updateAvatarControls();
  try {
    const profile = avatarMode === 'photo'
      ? await api('/api/account/avatar', { method: 'PUT', body: selectedPhoto })
      : await api('/api/account/profile', { method: 'PUT', body: { avatar_emoji: avatarForm.elements.avatar_emoji.value || null } });
    displayProfile(profile);
    avatarDialog.close();
    status(profileStatus, '프로필 이미지를 저장했습니다.');
  } catch (error) {
    status(avatarDialogStatus, error.message, true);
  } finally {
    savingAvatar = false;
    updateAvatarControls();
  }
});

function showHandleStep(step) {
  handleStep = step;
  handleEntry.hidden = step !== 'entry';
  handleConfirmation.hidden = step !== 'confirm';
  handleCooldown.hidden = step !== 'cooldown';
  newHandle.disabled = step !== 'entry';
  saveHandle.hidden = step === 'cooldown';
  saveHandle.textContent = step === 'confirm' ? '아이디 변경' : '다음';
  cancelHandle.textContent = step === 'cooldown' ? '닫기' : '취소';
  handleDialogTitle.textContent = step === 'confirm' ? '이 아이디로 변경하시겠습니까?' : '아이디 변경';
  status(handleDialogStatus);
  if (step === 'confirm') {
    document.querySelector('#handle-before').textContent = handle.textContent;
    document.querySelector('#handle-after').textContent = newHandle.value;
  } else if (step === 'cooldown') {
    const date = new Date(handleAvailableAt * 1000);
    const time = document.querySelector('#handle-available-at');
    time.dateTime = date.toISOString();
    time.textContent = handleDateFormat.format(date);
  }
  if (handleDialog.open) {
    if (step === 'entry') newHandle.focus();
    else handleDialogTitle.focus();
  }
}

openHandle.addEventListener('click', () => {
  status(profileStatus);
  handleForm.reset();
  newHandleInput.reset();
  showHandleStep(handleAvailableAt > Date.now() / 1000 ? 'cooldown' : 'entry');
  handleDialog.showModal();
  if (handleStep === 'entry') newHandle.focus();
});

cancelHandle.addEventListener('click', () => handleDialog.close());
handleDialog.addEventListener('cancel', (event) => {
  if (cancelHandle.disabled) event.preventDefault();
});
handleDialog.addEventListener('close', newHandleInput.reset);

handleForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (handleStep === 'entry') {
    void withPending([saveHandle, cancelHandle], handleDialogStatus, async () => {
      newHandle.readOnly = true;
      try {
        if (await newHandleInput.verify()) showHandleStep('confirm');
      } finally {
        newHandle.readOnly = false;
      }
    });
    return;
  }
  if (handleStep !== 'confirm') return;
  void withPending([saveHandle, cancelHandle], handleDialogStatus, async () => {
    try {
      displayProfile(await api('/api/account/handle', { method: 'PUT', body: { handle: newHandle.value } }));
      handleDialog.close();
      status(profileStatus, '아이디를 변경했습니다.');
    } catch (error) {
      if (error.code === 'handle_taken' || error.code === 'handle_unchanged') {
        showHandleStep('entry');
        if (error.code === 'handle_taken') newHandleInput.markTaken();
        else newHandleInput.invalidate('현재 사용 중인 아이디입니다.');
      } else if (error.code === 'handle_change_cooldown') {
        displayProfile(await api('/api/account'));
        showHandleStep('cooldown');
      } else {
        throw error;
      }
    }
  });
});

function updateSectionAddress(section) {
  const url = new URL(location.href);
  if (section) url.searchParams.set('section', section);
  else url.searchParams.delete('section');
  if (['#profile', '#password', '#passkeys'].includes(url.hash)) url.hash = '';
  history.replaceState(history.state, '', url);
}

function setupSecurityDialogs() {
  const dialogs = new Map();
  for (const button of sectionButtons) {
    const section = button.dataset.section;
    const dialog = document.getElementById(section);
    const close = dialog.querySelector('.dialog-close');
    const open = () => {
      dialog.showModal();
      if (section === 'passkeys' && config.passkeys) void loadPasskeys();
    };
    button.addEventListener('click', () => {
      updateSectionAddress(section);
      open();
    });
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('cancel', (event) => {
      if (close.disabled) event.preventDefault();
    });
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog || close.disabled) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => {
      if (dialog.open) return;
      if (section === 'password') {
        resetPassword();
        status(passwordStatus);
      } else {
        status(passkeyStatus);
        keyList.replaceChildren();
      }
      updateSectionAddress(null);
      button.focus({ preventScroll: true });
    });
    dialogs.set(section, open);
  }
  const openRequested = () => {
    const requested = location.hash.slice(1) || new URLSearchParams(location.search).get('section');
    const entry = dialogs.get(requested);
    if (entry && !document.querySelector('dialog[open]')) entry();
  };
  openRequested();
  window.addEventListener('hashchange', openRequested);
}

function resetPassword() {
  passwordChallenge = null;
  passwordForm.reset();
  showPasswordText(false);
  showPasswordFields(false);
  requestPasswordCode.textContent = '인증 코드 받기';
}

function showPasswordFields(show) {
  passwordFields.hidden = !show;
  savePassword.hidden = !show;
  passwordCode.required = show;
  newPassword.required = show;
}

function showPasswordText(show) {
  newPassword.type = show ? 'text' : 'password';
  showPassword.textContent = show ? '숨기기' : '보기';
  showPassword.setAttribute('aria-pressed', String(show));
}

showPassword.addEventListener('click', () => showPasswordText(newPassword.type === 'password'));
requestPasswordCode.addEventListener('click', () => {
  void withPending([requestPasswordCode, savePassword, closePassword], passwordStatus, async () => {
    const result = await api('/api/account/password/request', { method: 'POST' });
    passwordChallenge = result.challenge_id;
    passwordCode.value = '';
    showPasswordFields(true);
    requestPasswordCode.textContent = '코드 다시 받기';
    status(passwordStatus, result.demo_code ? '로컬 테스트 인증 코드 ' + result.demo_code : '계정 이메일로 인증 코드를 보냈습니다.');
    passwordCode.focus();
  });
});

passwordForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!passwordChallenge) return;
  void withPending([requestPasswordCode, savePassword, closePassword], passwordStatus, async () => {
    await api('/api/account/password/verify', {
      method: 'POST',
      body: { challenge_id: passwordChallenge, code: passwordCode.value.trim(), password: newPassword.value },
    });
    resetPassword();
    status(passwordStatus, '비밀번호를 변경했습니다.');
  }).then(() => {
    if (!passwordChallenge) requestPasswordCode.focus();
  });
});

function lastUsedTime(timestamp) {
  if (!timestamp) return '아직 사용 기록이 없습니다.';
  const date = new Date(timestamp * 1000);
  const minutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60_000));
  let relative = '방금';
  if (minutes >= 1440) relative = passkeyRelativeTime.format(-Math.floor(minutes / 1440), 'day');
  else if (minutes >= 60) relative = passkeyRelativeTime.format(-Math.floor(minutes / 60), 'hour');
  else if (minutes > 0) relative = passkeyRelativeTime.format(-minutes, 'minute');
  return '최근 사용 ' + passkeyDate.format(date) + ' (' + relative + ')';
}

function keyAction(label, item, operation) {
  const button = document.createElement('button');
  button.className = 'quiet';
  if (operation === 'remove') button.classList.add('key-remove');
  button.type = 'button';
  button.textContent = label;
  button.setAttribute('aria-label', item.name + ' ' + label);
  button.addEventListener('click', () => openPasskeyDialog(operation, item));
  return button;
}

function showPasskeys(items) {
  keyList.replaceChildren();
  if (!items.length) {
    const empty = document.createElement('li');
    empty.className = 'key-empty';
    empty.textContent = '등록한 패스키가 없습니다.';
    keyList.append(empty);
    return;
  }
  for (const item of items) {
    const row = document.createElement('li');
    const meta = document.createElement('div');
    meta.className = 'key-meta';
    const label = document.createElement('strong');
    label.textContent = item.name;
    const activity = document.createElement('span');
    activity.textContent = lastUsedTime(item.last_used_at);
    meta.append(label, activity);
    const actions = document.createElement('div');
    actions.className = 'key-actions';
    actions.append(keyAction('이름 변경', item, 'rename'), keyAction('삭제', item, 'remove'));
    row.append(meta, actions);
    keyList.append(row);
  }
}

async function loadPasskeys() {
  if (loadingPasskeys) return;
  loadingPasskeys = true;
  addPasskey.disabled = true;
  keyList.setAttribute('aria-busy', 'true');
  try {
    showPasskeys((await api('/api/account/passkeys')).items);
  } catch (error) {
    status(passkeyStatus, error.message, true);
  } finally {
    loadingPasskeys = false;
    addPasskey.disabled = false;
    keyList.removeAttribute('aria-busy');
  }
}

const passkeyDialogContent = {
  add: { title: '패스키 등록', hint: '이 기기나 패스키를 구분하기 쉬운 이름을 정해 주세요.', action: '등록', done: '패스키를 등록했습니다.' },
  rename: { title: '패스키 이름 변경', hint: '패스키 목록에 표시되는 이름을 바꿉니다.', action: '저장', done: '패스키 이름을 변경했습니다.' },
  remove: { title: '패스키 삭제', action: '삭제', done: '패스키를 삭제했습니다.' },
};

function openPasskeyDialog(mode, item) {
  passkeyOperation = { mode, item };
  const content = passkeyDialogContent[mode];
  const removing = mode === 'remove';
  document.querySelector('#passkey-dialog-title').textContent = content.title;
  document.querySelector('#passkey-dialog-hint').textContent = removing
    ? '‘' + item.name + '’ 패스키로는 더 이상 ZOJ에 로그인할 수 없습니다.'
    : content.hint;
  document.querySelector('#passkey-name-field').hidden = removing;
  passkeyName.required = !removing;
  passkeyName.value = item?.name ?? '내 패스키';
  savePasskey.textContent = content.action;
  savePasskey.classList.toggle('dialog-delete', removing);
  status(passkeyDialogStatus);
  passkeyDialog.showModal();
  if (!removing) {
    passkeyName.focus();
    passkeyName.select();
  }
}

function editExistingPasskey(operation, id, name) {
  const path = '/api/account/passkeys/' + encodeURIComponent(id);
  if (operation === 'remove') return api(path, { method: 'DELETE' });
  return api(path, { method: 'PATCH', body: { name } });
}

async function registerPasskey(name) {
  const result = await api('/api/account/passkeys/options', { method: 'POST' });
  const credential = await navigator.credentials.create({
    publicKey: requestOptions(result.options, true),
  });
  if (!credential) throw new DOMException('', 'NotAllowedError');
  return api('/api/account/passkeys', {
    method: 'POST',
    body: { challenge_id: result.challenge_id, credential: credentialJson(credential), name },
  });
}

addPasskey.addEventListener('click', () => openPasskeyDialog('add'));
cancelPasskey.addEventListener('click', () => passkeyDialog.close());
passkeyDialog.addEventListener('cancel', (event) => {
  if (cancelPasskey.disabled) event.preventDefault();
});
passkeyForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const { mode, item } = passkeyOperation;
  const name = passkeyName.value.trim();
  if (mode !== 'remove' && !name) {
    status(passkeyDialogStatus, '패스키 이름을 입력해 주세요.', true);
    passkeyName.focus();
    return;
  }
  void withPending([savePasskey, cancelPasskey], passkeyDialogStatus, async () => {
    passkeyName.readOnly = true;
    try {
      const result = mode === 'add' ? await registerPasskey(name) : await editExistingPasskey(mode, item.id, name);
      passkeyDialog.close();
      showPasskeys(result.items);
      reauthPasskeys.hidden = true;
      status(passkeyStatus, passkeyDialogContent[mode].done);
      const focus = addPasskey.hidden ? document.querySelector('#passkeys .dialog-close') : addPasskey;
      focus.focus();
    } catch (error) {
      if (error.code === 'recent_login_required') {
        passkeyDialog.close();
        status(passkeyStatus, '보안을 위해 다시 로그인한 뒤 패스키를 관리해 주세요.', true);
        reauthPasskeys.hidden = false;
        reauthPasskeys.focus();
      } else if (error.name === 'NotAllowedError') {
        status(passkeyDialogStatus, '패스키 등록을 완료하지 못했습니다. 다시 시도해 주세요.', true);
      } else {
        throw error;
      }
    } finally {
      passkeyName.readOnly = false;
    }
  });
});

function loginToCurrentAccount() {
  return '/login?' + new URLSearchParams({ next: location.pathname + location.search + location.hash });
}

function signOut(button, target, targetStatus) {
  void withPending([button], targetStatus, async () => {
    await api('/api/account/logout', { method: 'POST' });
    location.assign(target);
  });
}

reauthPasskeys.addEventListener('click', () => signOut(reauthPasskeys, loginToCurrentAccount(), passkeyStatus));
document.querySelector('#logout').addEventListener('click', (event) => signOut(event.currentTarget, accountRoute('/login'), pageStatus));

async function loadPractice(accountId) {
  const state = document.querySelector('#practice-status');
  const retry = document.querySelector('#practice-retry');
  const message = state.querySelector('span');
  const number = (value) => value.toLocaleString('ko-KR');
  const show = (id, text) => { document.getElementById('practice-' + id).textContent = text; };
  retry.hidden = true;
  message.textContent = '전적을 불러오는 중입니다.';
  try {
    const stats = await api('/api/account/practice');
    if (stats.account_id !== accountId) throw new Error('Account changed');
    const { rating, streak } = stats;
    show('tier', rating.tier);
    show('score', number(rating.score));
    show('next', rating.next_score == null ? '최고 티어입니다' :
      rating.next_tier + '까지 ' + number(rating.next_score - rating.score) + '점');
    const progress = document.querySelector('#practice-progress');
    progress.max = rating.next_score == null ? 1 : rating.next_score - rating.floor;
    progress.value = rating.next_score == null ? 1 : rating.score - rating.floor;
    show('solved', number(stats.solved_count));
    show('unsolved', number(stats.unsolved_count));
    show('rank', stats.rank ? number(stats.rank) + '위' : '—');
    show('attempts', number(stats.verdict_counts.accepted ?? 0) + ' / ' + number(stats.submission_count));
    show('current', number(streak.current) + '일');
    show('longest', number(streak.longest) + '일');
    state.hidden = true;
    document.querySelector('#practice-data').hidden = false;
  } catch {
    message.textContent = '문제집 전적을 불러오지 못했습니다.';
    retry.hidden = false;
    retry.onclick = () => loadPractice(accountId);
  }
}

let config;
try {
  config = await configuration();
  const fromService = document.querySelector('#return');
  fromService.href = config.return_to ?? (config.client ? config.next : fromService.href);
  const profile = await api('/api/account');
  displayProfile(profile);
  document.querySelector('zoj-inbox').setAttribute('account-email', profile.email);
  void loadPractice(profile.account_id);
  document.querySelector('#account-content').hidden = false;
  if (location.hash === '#practice-title') document.querySelector('#practice-title').scrollIntoView();
  const canRegisterPasskeys = config.passkeys && passkeysAvailable();
  addPasskey.hidden = !canRegisterPasskeys;
  if (!canRegisterPasskeys) {
    const message = config.passkeys
      ? '이 브라우저에서는 패스키를 등록할 수 없습니다.'
      : '이 환경에서는 패스키를 사용할 수 없습니다.';
    passkeyUnavailable.textContent = message;
    passkeyUnavailable.hidden = false;
  }
  setupSecurityDialogs();
} catch (error) {
  if (error.status === 401 && config) location.replace(loginToCurrentAccount());
  else status(pageStatus, error.message, true);
} finally {
  document.querySelector('#account-loading').hidden = true;
}
