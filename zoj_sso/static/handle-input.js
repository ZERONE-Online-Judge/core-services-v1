import { api } from './shared.js';

export function watchHandleInput(input, feedback, currentHandle = () => null) {
  let timer;
  let revision = 0;

  function describe(message = '', state = '') {
    feedback.textContent = message;
    feedback.dataset.state = state;
    input.setAttribute('aria-invalid', String(state === 'error'));
  }

  function reset() {
    window.clearTimeout(timer);
    revision += 1;
    input.setCustomValidity('');
    describe();
  }

  function invalidate(message) {
    input.setCustomValidity(message);
    describe(message, 'error');
  }

  function markTaken() {
    describe('이미 사용 중인 아이디입니다.', 'error');
  }

  async function verify(value = input.value) {
    window.clearTimeout(timer);
    const request = ++revision;
    describe('중복 확인 중…');
    try {
      const { available } = await api('/api/account/handle-availability', {
        method: 'POST', body: { handle: value },
      });
      if (request !== revision || value !== input.value) return false;
      if (available) describe('사용 가능한 아이디입니다.', 'available');
      else markTaken();
      return available;
    } catch (error) {
      if (request !== revision || value !== input.value) return false;
      describe('중복을 확인하지 못했습니다. 다시 시도해 주세요.');
      throw error;
    }
  }

  input.addEventListener('input', () => {
    reset();
    const value = input.value;
    if (!value) return;
    if (!input.validity.valid) {
      describe('영문 소문자, 숫자, 밑줄(_), 마침표(.)로 4~16자를 입력해 주세요.', 'error');
      return;
    }
    if (value === currentHandle()) {
      invalidate('현재 사용 중인 아이디입니다.');
      return;
    }
    describe('중복 확인 중…');
    timer = window.setTimeout(() => { void verify(value).catch(() => {}); }, 350);
  });

  return { reset, verify, markTaken, invalidate };
}
