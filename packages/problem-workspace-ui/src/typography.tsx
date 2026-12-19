import {
  createContext,
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ElementType,
  type ReactNode,
  type SelectHTMLAttributes,
} from 'react';
import { useWorkspacePreferences } from './preferences.js';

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

const StatementFontSizeContext = createContext<{
  defaultFontSize: number | null;
  reportDefaultFontSize: (value: number) => void;
} | null>(null);

/** Connect one statement's measured responsive type to its nearby control. */
export function StatementFontSizeProvider({ children }: { children: ReactNode }) {
  const [defaultFontSize, reportDefaultFontSize] = useState<number | null>(null);
  const value = useMemo(() => ({ defaultFontSize, reportDefaultFontSize }), [defaultFontSize]);
  return <StatementFontSizeContext.Provider value={value}>{children}</StatementFontSizeContext.Provider>;
}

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
  const preferences = useWorkspacePreferences();
  const listen = useCallback((listener: () => void) =>
    preferences ? () => {} : subscribe(target, listener), [target, preferences]);
  const snapshot = useCallback(() =>
    preferences ? normalize(target, preferences.read(setting.key)) : read(target), [target, preferences, setting]);
  const serverSnapshot = useCallback(() => configuration[target].initial, [target]);
  const fontSize = useSyncExternalStore(listen, snapshot, serverSnapshot);
  const setFontSize = useCallback((value: number | null) => {
    const next = normalize(target, value);
    if (preferences) return preferences.write(setting.key, next);
    memory.set(target, next);
    try {
      window.localStorage.setItem(configuration[target].key, JSON.stringify(next));
      unpersisted.delete(target);
    } catch {
      // The active tab still shares the preference when browser storage is blocked.
      unpersisted.add(target);
    }
    for (const listener of listeners[target]) listener();
  }, [target, preferences, setting]);
  const reset = useCallback(() => setFontSize(configuration[target].initial), [target, setFontSize]);
  return { fontSize, setFontSize, reset, min: setting.min, max: setting.max };
}

export function WorkspaceFontSizeControl({
  target,
  label = configuration[target].label,
  className = '',
  disabled = false,
  showReset = target !== 'editor',
  SelectComponent = 'select',
}: {
  target: WorkspaceFontTarget;
  label?: string;
  className?: string;
  disabled?: boolean;
  showReset?: boolean;
  SelectComponent?: ElementType<SelectHTMLAttributes<HTMLSelectElement>, 'select'>;
}) {
  const { fontSize, setFontSize, reset, min, max } = useWorkspaceFontSize(target);
  const statementMetrics = useContext(StatementFontSizeContext);
  const measuredDefault = statementMetrics?.defaultFontSize;
  const listedDefault = !showReset && measuredDefault != null && Number.isInteger(measuredDefault)
    && measuredDefault >= min && measuredDefault <= max ? measuredDefault : null;
  const id = useId();
  return (
    <div className={`zoj-workspace-font-control ${className}`} data-font-target={target} role="group" aria-label={`${label} 크기`}>
      <label htmlFor={id}>{label}</label>
      <SelectComponent
        id={id}
        aria-label={`${label} 크기`}
        disabled={disabled}
        value={fontSize ?? listedDefault ?? ''}
        onChange={(event) => setFontSize(event.currentTarget.value === '' ? null : Number(event.currentTarget.value))}
      >
        {target === 'statement' && listedDefault === null && <option value="" hidden>{measuredDefault == null ? '—' : `${measuredDefault}px`}</option>}
        {Array.from({ length: max - min + 1 }, (_, index) => min + index).map((value) => (
          <option key={value} value={value}>{value}px</option>
        ))}
      </SelectComponent>
      {showReset && (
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
      )}
    </div>
  );
}

/** Only statement text is scaled; navigation, metadata and the editor stay independent. */
export function StatementFontScope({ children, className = '' }: { children: ReactNode; className?: string }) {
  const { fontSize } = useWorkspaceFontSize('statement');
  const root = useRef<HTMLDivElement>(null);
  const reportDefaultFontSize = useContext(StatementFontSizeContext)?.reportDefaultFontSize;
  useLayoutEffect(() => {
    const node = root.current;
    if (!node || !reportDefaultFontSize || fontSize !== null) return;
    let lastMeasured: number | null = null;
    const measure = () => {
      // Read the body inside this scope, never another preview or the wrapper's
      // inherited size. Measurement only reports a label; it does not style text.
      const statement = node.querySelector<HTMLElement>('.zoj-statement');
      if (!statement) return;
      const value = Number.parseFloat(window.getComputedStyle(statement).fontSize);
      if (!Number.isFinite(value) || value <= 0) return;
      const measured = Number(value.toFixed(3));
      if (lastMeasured === measured) return;
      lastMeasured = measured;
      reportDefaultFontSize(measured);
    };
    measure();
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    resize?.observe(node);
    const mutation = typeof MutationObserver === 'undefined' ? null : new MutationObserver(measure);
    mutation?.observe(node, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
    window.addEventListener('resize', measure);
    return () => {
      resize?.disconnect();
      mutation?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [fontSize, reportDefaultFontSize]);
  const style = fontSize === null ? undefined : { '--zoj-statement-font-size': `${fontSize}px` } as CSSProperties;
  return (
    <div
      ref={root}
      className={`zoj-statement-typography ${className}`}
      data-custom-font={fontSize === null ? undefined : 'true'}
      style={style}
    >
      {children}
    </div>
  );
}
