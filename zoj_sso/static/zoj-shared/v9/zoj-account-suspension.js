const stylesheet = new URL('./zoj-account-suspension.css', import.meta.url).href;
const refreshMs = 15_000;
let dialog;
let lastReason;
let stopObservation;

const revokedSessionKeys = [
  'zoj.generalSession', 'zoj.participantSession', 'zoj.participantPreviewSession',
  'zoj.participantPreviewMode', 'zoj.sessionExpired',
];

function clearLocalSession() {
  for (const kind of ['localStorage', 'sessionStorage']) {
    try {
      for (const key of revokedSessionKeys) window[kind].removeItem(key);
    } catch {
      // Storage is optional and the server revokes authentication independently.
    }
  }
  window.dispatchEvent(new Event('zoj:session-sync'));
  window.dispatchEvent(new Event('zoj:handle-session-ended'));
  window.dispatchEvent(new Event('zoj-account-logged-out'));
}

function createDialog() {
  if (!document.querySelector('link[data-zoj-account-suspension]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = stylesheet;
    link.dataset.zojAccountSuspension = '';
    document.head.append(link);
  }
  const element = document.createElement('dialog');
  element.className = 'zoj-account-suspension';
  element.setAttribute('aria-labelledby', 'zoj-account-suspension-title');
  element.setAttribute('aria-describedby', 'zoj-account-suspension-reason');
  element.innerHTML = `
    <form method="dialog" class="zoj-account-suspension__body">
      <p class="zoj-account-suspension__eyebrow">ZOJ 계정</p>
      <h2 id="zoj-account-suspension-title">계정이 정지되었습니다</h2>
      <p class="zoj-account-suspension__caption">정지 사유</p>
      <p id="zoj-account-suspension-reason" class="zoj-account-suspension__reason"></p>
      <div class="zoj-account-suspension__actions"><button type="submit" autofocus>확인</button></div>
    </form>`;
  document.body.append(element);
  return element;
}

export function showAccountSuspension(reason, { announce = true } = {}) {
  if (typeof reason !== 'string' || !reason.trim()) return;
  dialog ||= createDialog();
  dialog.querySelector('#zoj-account-suspension-reason').textContent = reason;
  if (!dialog.open) {
    lastReason = reason;
    dialog.showModal();
    clearLocalSession();
    if (announce) window.dispatchEvent(new CustomEvent('zoj:account-suspended', { detail: { reason } }));
  }
}

export function observeAccountSuspension({ sessionUrl }) {
  if (stopObservation) return stopObservation;
  const controller = new AbortController();
  const options = { signal: controller.signal };
  let busy = false;
  let timer;
  let signedIn = false;

  document.addEventListener('visibilitychange', refresh, options);
  window.addEventListener('focus', refresh, options);
  window.addEventListener('pageshow', refresh, options);
  for (const event of ['zoj:session-expired', 'zoj:handle-session-ended', 'zoj:account-suspended']) {
    window.addEventListener(event, (signal) => {
      if (typeof signal.detail?.reason === 'string') {
        showAccountSuspension(signal.detail.reason, { announce: event !== 'zoj:account-suspended' });
      } else void refresh();
    }, options);
  }

  async function refresh() {
    if (document.hidden || busy || controller.signal.aborted) return;
    clearTimeout(timer);
    busy = true;
    try {
      const response = await fetch(sessionUrl, { ...options, credentials: 'include', cache: 'no-store' });
      if (!response.ok) return;
      const { data } = await response.json();
      signedIn = data?.signed_in === true || data?.handle_required === true;
      const reason = data?.account_suspended ? data.suspension_reason : null;
      if (reason && reason !== lastReason) showAccountSuspension(reason);
      lastReason = reason;
    } catch {
      // An unavailable account service is not evidence of suspension.
    } finally {
      busy = false;
      if (signedIn && !controller.signal.aborted) timer = window.setTimeout(refresh, refreshMs);
    }
  }

  void refresh();
  stopObservation = () => {
    clearTimeout(timer);
    controller.abort();
    stopObservation = undefined;
  };
  return stopObservation;
}

observeAccountSuspension({ sessionUrl: new URL('/api/header-session', import.meta.url).href });
