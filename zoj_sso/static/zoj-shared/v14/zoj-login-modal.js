// ZOJ SSO owns the form, authentication state and return URL. Hosts only
// control the dialog and receive size, dismissal and navigation events.
const sso = new URL(import.meta.url).origin;
let active;

function loginURL(value) {
  if (URL.canParse && !URL.canParse(value, location.href)) return;
  const url = new URL(value, location.href);
  if (url.origin !== sso || url.pathname !== '/login' || !url.searchParams.get('client')) return;
  if (url.username || url.password || url.hash || [...url.searchParams.keys()].some(k => !['client', 'next'].includes(k))) return;
  const next = url.searchParams.get('next') || '/';
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\') || new URL(next, location.origin).origin !== location.origin) return;
  return url;
}

function show(url) {
  if (active) return;
  if (!window.HTMLDialogElement?.prototype.showModal || window.top !== window) {
    location.assign(url);
    return;
  }
  const host = document.createElement('div');
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `
    <style>
      :host { all: initial; }
      dialog {
        position: fixed; margin: auto; width: min(464px, 100vw - 24px);
        border: 0; padding: 0; max-width: none; max-height: none;
        border-radius: 26px; color: #18213a; background: white;
        overflow: hidden; box-shadow: 0 18px 72px #10182833;
      }
      dialog::backdrop { background: rgb(16 24 40 / 42%); }
      iframe { display: block; border: none; width: 100%; height: 458px;
        max-height: calc(100vh - 24px); max-height: calc(100dvh - 24px); }
      button { display: grid; place-items: center; position: absolute; z-index: 1;
        top: 12px; right: 12px; width: 40px; height: 40px; cursor: pointer;
        border: none; border-radius: 50%; background: white; color: #52617b; }
      button:hover { background: #f1f3f9; }
      button:focus-visible { outline: 2px solid #4f46e5; }
      p { position: absolute; inset: 0; margin: 0; display: grid; place-items: center;
          background: white; font: 15px system-ui, sans-serif; }
      button[hidden], p[hidden] { display: none; }
      @media(max-width: 440px) { dialog { border-radius: 20px; } button { top: 8px; right: 8px; } }
    </style>
    <dialog aria-label="ZOJ 통합 로그인">
      <button type="button" aria-label="닫기">
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6l12 12M6 18L18 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </svg>
      </button>
      <iframe title="ZOJ 로그인 및 회원가입" referrerpolicy="no-referrer"></iframe>
      <p role="status">로그인 화면을 불러오고 있습니다.</p>
    </dialog>`;
  const dialog = shadow.querySelector('dialog');
  const frame = shadow.querySelector('iframe');
  const loading = shadow.querySelector('p');
  const opener = document.activeElement;
  const root = document.documentElement;
  const previous = root.style.overflow;
  const timeout = setTimeout(standalone, 10000);
  function dismiss() {
    clearTimeout(timeout);
    window.removeEventListener('message', receive);
    window.removeEventListener('pagehide', dismiss);
    root.style.overflow = previous;
    dialog.close();
    host.remove();
    active = undefined;
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  }
  function standalone() {
    dismiss();
    location.assign(url.href);
  }
  function receive(event) {
    if (event.origin !== sso || event.source !== frame.contentWindow) return;
    const message = event.data;
    switch (message?.type) {
      case 'zoj-login:ready':
        if (!Number.isFinite(message.height)) return;
        clearTimeout(timeout);
        loading.hidden = true;
        shadow.querySelector('button').hidden = Boolean(message.replacing);
        frame.style.height = Math.max(260, Math.min(message.height, 4096)) + 'px';
        break;
      case 'zoj-login:close':
        dismiss();
        break;
      case 'zoj-login:standalone':
        standalone();
        break;
      case 'zoj-login:complete': {
        if (typeof message.url !== 'string') return;
        const target = new URL(message.url);
        const account = target.origin === sso && ['/account', '/register-id'].includes(target.pathname);
        if (!account && target.origin !== location.origin) return;
        dismiss();
        if (target.href === location.href) location.reload();
        else location.assign(target.href);
        break;
      }
    }
  }
  shadow.querySelector('button').addEventListener('click', dismiss);
  dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
  dialog.addEventListener('click', event => { if (event.target === dialog) dismiss(); });
  window.addEventListener('message', receive);
  window.addEventListener('pagehide', dismiss);
  const modal = new URL(url);
  modal.pathname = '/login/modal';
  frame.src = modal.href;
  active = host;
  root.style.overflow = 'hidden';
  document.body.append(host);
  dialog.showModal();
}

export function openLogin({ client, next = location.pathname + location.search + location.hash }) {
  const url = new URL('/login', sso);
  if (client) url.searchParams.set('client', client);
  url.searchParams.set('next', next);
  if (!loginURL(url)) throw new TypeError('서비스 이름과 서비스 내부 경로가 필요합니다.');
  show(url);
}

window.ZOJLogin = Object.freeze({ open: openLogin });
document.addEventListener('click', event => {
  if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  const path = event.composedPath();
  const anchor = path.find(node => node instanceof HTMLAnchorElement);
  if (!anchor || anchor.hasAttribute('download') || (anchor.target && anchor.target !== '_self')) return;
  const trigger = path.find(node => node instanceof HTMLElement && node.hasAttribute('data-zoj-login-url'));
  const value = trigger?.dataset.zojLoginUrl || anchor.href;
  if (!value.startsWith(sso + '/login?')) return;
  const url = loginURL(value);
  if (!url) return;
  event.preventDefault();
  show(url);
}, true);
