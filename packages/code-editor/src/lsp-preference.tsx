import { useId, useSyncExternalStore } from 'react';

const key = 'zoj:code-editor:lsp:v1';
const change = 'zoj:code-editor:lsp-change';
let unsaved: boolean | undefined;

function read() {
  if (unsaved !== undefined) return unsaved;
  try { return window.localStorage.getItem(key) !== 'off'; }
  catch { return true; }
}

function write(enabled: boolean) {
  try {
    window.localStorage.setItem(key, enabled ? 'on' : 'off');
    unsaved = undefined;
  } catch { unsaved = enabled; }
  window.dispatchEvent(new window.Event(change));
}

function subscribe(notify: () => void) {
  const sync = (event: StorageEvent) => {
    if (event.key === key || event.key === null) {
      unsaved = undefined;
      notify();
    }
  };
  window.addEventListener('storage', sync);
  window.addEventListener(change, notify);
  return () => {
    window.removeEventListener('storage', sync);
    window.removeEventListener(change, notify);
  };
}

export function useLanguageServicePreference() {
  return useSyncExternalStore(subscribe, read, () => true);
}

/** A contest restriction overrides the preference without writing to it. */
export function LanguageServiceSwitch({ blockedByContest = false }: { blockedByContest?: boolean }) {
  const preferred = useLanguageServicePreference();
  const on = !blockedByContest && preferred;
  const reason = useId();
  return <span style={{ display: 'inline-flex', alignItems: 'center', flexWrap: 'wrap', gap: 6, fontSize: 12, color: '#64748b' }}>
    <button type="button" role="switch" aria-label="자동완성" aria-checked={on}
      aria-describedby={blockedByContest ? reason : undefined}
      title={blockedByContest ? '대회 설정에서 사용을 제한했습니다.' : '자동완성'}
      disabled={blockedByContest} onClick={() => write(!preferred)}
      style={{ display: 'inline-flex', alignItems: 'center', minHeight: 38, whiteSpace: 'nowrap', gap: 7, padding: '0 2px',
        border: 0, background: 'transparent', font: 'inherit', fontWeight: 650, borderRadius: 7,
        color: blockedByContest ? '#64748b' : '#475569', cursor: blockedByContest ? 'not-allowed' : 'pointer' }}>
      자동완성
      <span aria-hidden="true" style={{ width: 34, height: 20, borderRadius: 20, display: 'inline-flex',
        alignItems: 'center', background: blockedByContest ? '#cbd5e1' : on ? '#5347e8' : '#78879e' }}>
        <span style={{ width: 14, height: 14, borderRadius: '50%', background: 'white', boxShadow: '0 1px 3px #22345540',
          transform: on ? 'translateX(17px)' : 'translateX(3px)' }} />
      </span>
    </button>
    {blockedByContest && <span id={reason}>대회에서 사용 불가</span>}
  </span>;
}
