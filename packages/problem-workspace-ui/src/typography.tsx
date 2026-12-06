import {
  useCallback,
  useId,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from 'react';

export type WorkspaceFontTarget = 'statement' | 'editor';
export const WORKSPACE_STATEMENT_FONT_SIZE_KEY = 'zoj.problemWorkspace.statementFontSize.v1';
export const WORKSPACE_EDITOR_FONT_SIZE_KEY = 'zoj.problemWorkspace.editorFontSize.v1';

const configuration = {
  statement: { key: WORKSPACE_STATEMENT_FONT_SIZE_KEY, min: 12, max: 28, initial: null, label: '지문 글자' },
  editor: { key: WORKSPACE_EDITOR_FONT_SIZE_KEY, min: 10, max: 28, initial: 14, label: '코드 글자' },
} as const;
const memory = new Map<WorkspaceFontTarget, number | null>();
const unpersisted = new Set<WorkspaceFontTarget>();
const listeners = {
  statement: new Set<() => void>(),
  editor: new Set<() => void>(),
};

function normalize(target: WorkspaceFontTarget, value: unknown): number | null {
  const setting = configuration[target];
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(setting.min, Math.min(setting.max, Math.round(value)))
    : setting.initial;
}

function read(target: WorkspaceFontTarget): number | null {
  if (unpersisted.has(target)) return memory.get(target) ?? configuration[target].initial;
  try {
    const stored = window.localStorage.getItem(configuration[target].key);
    const value = normalize(target, stored === null ? null : JSON.parse(stored));
    memory.set(target, value);
    return value;
  } catch {
    return memory.has(target) ? memory.get(target)! : configuration[target].initial;
  }
}

function subscribe(target: WorkspaceFontTarget, listener: () => void) {
  listeners[target].add(listener);
  const externalChange = (event: StorageEvent) => {
    if (event.key === null || event.key === configuration[target].key) {
      unpersisted.delete(target);
      listener();
    }
  };
  window.addEventListener('storage', externalChange);
  return () => {
    listeners[target].delete(listener);
    window.removeEventListener('storage', externalChange);
  };
}

/** A missing statement preference keeps the platform's original responsive type. */
export function useWorkspaceFontSize(target: WorkspaceFontTarget) {
  const setting = configuration[target];
  const listen = useCallback((listener: () => void) => subscribe(target, listener), [target]);
  const snapshot = useCallback(() => read(target), [target]);
  const serverSnapshot = useCallback(() => configuration[target].initial, [target]);
  const fontSize = useSyncExternalStore(listen, snapshot, serverSnapshot);
  const setFontSize = useCallback((value: number | null) => {
    const next = normalize(target, value);
    memory.set(target, next);
    try {
      window.localStorage.setItem(configuration[target].key, JSON.stringify(next));
      unpersisted.delete(target);
    } catch {
      // The active tab still shares the preference when browser storage is blocked.
      unpersisted.add(target);
    }
    for (const listener of listeners[target]) listener();
  }, [target]);
  const reset = useCallback(() => setFontSize(configuration[target].initial), [target, setFontSize]);
  return { fontSize, setFontSize, reset, min: setting.min, max: setting.max };
}

export function WorkspaceFontSizeControl({
  target,
  label = configuration[target].label,
  className = '',
  disabled = false,
}: {
  target: WorkspaceFontTarget;
  label?: string;
  className?: string;
  disabled?: boolean;
}) {
  const { fontSize, setFontSize, reset, min, max } = useWorkspaceFontSize(target);
  const id = useId();
  return (
    <div className={`zoj-workspace-font-control ${className}`} role="group" aria-label={`${label} 크기`}>
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        aria-label={`${label} 크기`}
        disabled={disabled}
        value={fontSize ?? ''}
        onChange={(event) => setFontSize(event.currentTarget.value === '' ? null : Number(event.currentTarget.value))}
      >
        {target === 'statement' && <option value="">기본</option>}
        {Array.from({ length: max - min + 1 }, (_, index) => min + index).map((value) => (
          <option key={value} value={value}>{value}px</option>
        ))}
      </select>
      <button
        type="button"
        title="기본 글자 크기로 되돌리기"
        aria-label={`${label} 크기 기본값으로`}
        disabled={disabled || fontSize === configuration[target].initial}
        onClick={reset}
      >
        <svg width="14" height="14" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M4.5 6.5A6 6 0 1 1 4 12M4.5 6.5V2.8M4.5 6.5h3.7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  );
}

/** Only statement text is scaled; navigation, metadata and the editor stay independent. */
export function StatementFontScope({ children, className = '' }: { children: ReactNode; className?: string }) {
  const { fontSize } = useWorkspaceFontSize('statement');
  const style = fontSize === null ? undefined : { '--zoj-statement-font-size': `${fontSize}px` } as CSSProperties;
  return (
    <div
      className={`zoj-statement-typography ${className}`}
      data-custom-font={fontSize === null ? undefined : 'true'}
      style={style}
    >
      {children}
    </div>
  );
}
