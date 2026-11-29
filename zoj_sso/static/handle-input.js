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
    invalidate('이미 사용 중인 아이디입니다.');
  }

  input.addEventListener('input', () => {
    reset();
    const request = revision;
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
    timer = window.setTimeout(async () => {
      try {
        const { available } = await api('/api/account/handle-availability', {
          method: 'POST', body: { handle: value },
        });
        if (request !== revision) return;
        if (available) describe('사용 가능한 아이디입니다.', 'available');
        else markTaken();
      } catch {
        if (request === revision) describe('저장할 때 중복을 확인합니다.');
      }
    }, 350);
  });

  return { reset, markTaken, invalidate };
}
