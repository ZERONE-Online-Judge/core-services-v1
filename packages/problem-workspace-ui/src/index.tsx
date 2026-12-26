import {
  useEffect,
  useLayoutEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import {
  clamp,
  defaultEditorHeight,
  editorHeightLimit,
  finite,
  layoutPreference,
  readPreference,
  statementHeightLimit,
  WORKSPACE_EDITOR_HEIGHT_KEY,
  WORKSPACE_LAYOUT_KEY,
  writePreference,
  useWorkspacePreferences,
} from './preferences.js';
import { usePointerResize } from './usePointerResize.js';

export type WorkspaceMode = 'combined' | 'problem' | 'submit';
export { readSubmissionLanguage, rememberSubmissionLanguage, resolveDraftLanguage, WorkspacePreferenceProvider, type WorkspacePreferences, WORKSPACE_EDITOR_HEIGHT_KEY, WORKSPACE_LAYOUT_KEY } from './preferences.js';
export {
  StatementFontSizeProvider,
  StatementFontScope,
  WorkspaceFontSizeControl,
  useWorkspaceFontSize,
  WORKSPACE_EDITOR_FONT_SIZE_KEY,
  WORKSPACE_STATEMENT_FONT_SIZE_KEY,
  type WorkspaceFontTarget,
} from './typography.js';

function keyValue(
  event: KeyboardEvent<HTMLElement>,
  value: number,
  min: number,
  max: number,
  axis: 'x' | 'y',
  step: number,
) {
  const minus = axis === 'x' ? 'ArrowLeft' : 'ArrowUp';
  const plus = axis === 'x' ? 'ArrowRight' : 'ArrowDown';
  let next: number;
  if (event.key === minus) next = value - step * (event.shiftKey ? 5 : 1);
  else if (event.key === plus) next = value + step * (event.shiftKey ? 5 : 1);
  else if (event.key === 'Home') next = min;
  else if (event.key === 'End') next = max;
  else return null;
  event.preventDefault();
  return clamp(next, min, max);
}

/** Keep both panes mounted while switching views so an unsaved editor is preserved. */
export function ResizableProblemWorkspace({
  statement,
  editor,
  mode = 'combined',
  className = '',
  storageKey = WORKSPACE_LAYOUT_KEY,
}: {
  statement: ReactNode;
  editor: ReactNode;
  mode?: WorkspaceMode;
  className?: string;
  storageKey?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const paneId = useId();
  const preferences = useWorkspacePreferences();
  const savedPreference = preferences?.read(storageKey);
  const [layout, setLayout] = useState(() => layoutPreference(preferences ? savedPreference : readPreference(storageKey)));
  const [width, setWidth] = useState(() =>
    typeof window === 'undefined' ? 1200 : window.innerWidth,
  );
  const [maxHeight, setMaxHeight] = useState(statementHeightLimit);
  const stacked = width < 800;
  const minRatio = Math.min(45, Math.max(20, (240 / Math.max(1, width - 16)) * 100));
  const maxRatio = 100 - minRatio;
  const ratio = clamp(layout.ratio, minRatio, maxRatio);
  const statementHeight = clamp(layout.statementHeight, 160, maxHeight);
  const effectiveMode = !editor && mode !== 'problem' ? 'problem' : mode;
  const combined = effectiveMode === 'combined';

  useLayoutEffect(() => {
    const node = root.current;
    if (!node) return;
    const update = () => {
      setWidth(node.getBoundingClientRect().width || window.innerWidth);
      setMaxHeight(statementHeightLimit());
    };
    update();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    observer?.observe(node);
    window.addEventListener('resize', update);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);
  useEffect(() => {
    setLayout(layoutPreference(preferences ? savedPreference : readPreference(storageKey)));
  }, [storageKey, preferences, savedPreference]);

  const value = stacked ? statementHeight : ratio;
  const min = stacked ? 160 : minRatio;
  const max = stacked ? maxHeight : maxRatio;
  const change = (next: number) =>
    setLayout((current) => ({ ...current, [stacked ? 'statementHeight' : 'ratio']: next }));
  const commit = (next: number) => {
    const saved = { ...layout, [stacked ? 'statementHeight' : 'ratio']: next };
    setLayout(saved);
    if (preferences) preferences.write(storageKey, saved);
    else writePreference(storageKey, saved);
  };
  const resize = usePointerResize({
    value,
    min,
    max,
    axis: stacked ? 'y' : 'x',
    scale: stacked ? 1 : 100 / Math.max(1, width - 16),
    disabled: !combined,
    onChange: change,
    onCommit: commit,
  });
  const style: CSSProperties = {
    gridTemplateColumns: !combined || stacked
      ? 'minmax(0, 1fr)'
      : `minmax(0, ${ratio}fr) 16px minmax(0, ${100 - ratio}fr)`,
    gridTemplateRows: combined && stacked ? `${statementHeight}px 24px auto` : undefined,
  };

  return (
    <div
      ref={root}
      className={`zoj-resizable-workspace ${className}`}
      data-mode={effectiveMode}
      data-stacked={stacked}
      data-resizing={resize.dragging}
      style={style}
    >
      <div id={paneId} className="zoj-workspace-pane zoj-workspace-statement" hidden={effectiveMode === 'submit'}>
        {statement}
      </div>
      <div
        className="zoj-workspace-separator"
        hidden={!combined}
        role="separator"
        aria-label="문제와 코드 영역 크기 조절"
        aria-controls={paneId}
        aria-orientation={stacked ? 'horizontal' : 'vertical'}
        aria-valuemin={Math.round(min)}
        aria-valuemax={Math.round(max)}
        aria-valuenow={Math.round(value)}
        aria-valuetext={stacked
          ? `문제 영역 높이 ${Math.round(statementHeight)}픽셀`
          : `문제 ${Math.round(ratio)}%, 코드 ${Math.round(100 - ratio)}%`}
        tabIndex={combined ? 0 : -1}
        title={stacked ? '위아래로 드래그하여 영역 크기 조절' : '좌우로 드래그하여 영역 크기 조절'}
        onPointerDown={resize.onPointerDown}
        onKeyDown={(event) => {
          const next = keyValue(event, value, min, max, stacked ? 'y' : 'x', stacked ? 20 : 2);
          if (next !== null) commit(next);
        }}
      >
        <span aria-hidden="true" />
      </div>
      <div className="zoj-workspace-pane zoj-workspace-code" hidden={effectiveMode === 'problem'}>
        {editor}
      </div>
    </div>
  );
}

/** Browser-local so a narrow screen never changes the desktop preference. */
export function SubmitPinSwitch({ storageKey }: { storageKey: string }) {
  const [pinned, setPinned] = useState(() => {
    try {
      return window.localStorage.getItem(storageKey) !== 'off';
    } catch {
      return true;
    }
  });

  function toggle() {
    setPinned(!pinned);
    try {
      window.localStorage.setItem(storageKey, pinned ? 'off' : 'on');
    } catch {
      // Keep the switch usable when browser storage is blocked.
    }
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={pinned}
      className="zoj-submit-pin"
      onClick={toggle}
    >
      상단 고정
      <span aria-hidden="true" />
    </button>
  );
}

export function ResizableEditor({
  children,
  initialHeight,
  disabled = false,
  className = '',
  storageKey = WORKSPACE_EDITOR_HEIGHT_KEY,
}: {
  children: (height: number) => ReactNode;
  initialHeight?: number | string;
  disabled?: boolean;
  className?: string;
  storageKey?: string;
}) {
  const preferences = useWorkspacePreferences();
  const savedPreference = preferences?.read(storageKey);
  const [height, setHeight] = useState(() =>
    clamp(finite(preferences ? savedPreference : readPreference(storageKey), defaultEditorHeight(initialHeight)), 220, editorHeightLimit()),
  );
  const [maximum, setMaximum] = useState(editorHeightLimit);
  const shownHeight = clamp(height, 220, maximum);
  useEffect(() => {
    const resize = () => setMaximum(editorHeightLimit());
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
  useEffect(() => {
    setHeight(clamp(finite(preferences ? savedPreference : readPreference(storageKey), defaultEditorHeight(initialHeight)), 220, editorHeightLimit()));
  }, [storageKey, initialHeight, preferences, savedPreference]);
  const commit = (next: number) => {
    setHeight(next);
    if (preferences) preferences.write(storageKey, next);
    else writePreference(storageKey, next);
  };
  const resize = usePointerResize({
    value: shownHeight,
    min: 220,
    max: maximum,
    axis: 'y',
    disabled,
    onChange: setHeight,
    onCommit: commit,
  });
  return (
    <div className={`zoj-resizable-editor ${className}`} data-resizing={resize.dragging}>
      {children(shownHeight)}
      <div
        className="zoj-editor-resize-handle"
        role="separator"
        aria-label="편집기 높이 조절"
        aria-orientation="horizontal"
        aria-valuemin={220}
        aria-valuemax={Math.round(maximum)}
        aria-valuenow={Math.round(shownHeight)}
        aria-valuetext={`${Math.round(shownHeight)}픽셀`}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : 0}
        title="위아래로 드래그하여 편집기 높이 조절"
        onPointerDown={resize.onPointerDown}
        onKeyDown={(event) => {
          if (disabled) return;
          const next = keyValue(event, shownHeight, 220, maximum, 'y', 20);
          if (next !== null) commit(next);
        }}
      >
        <span aria-hidden="true" />
      </div>
    </div>
  );
}

export function WorkspaceViewControls({
  value,
  onChange,
  canUseEditor = true,
  disabledReason = '로그인 후 사용할 수 있습니다.',
}: {
  value: WorkspaceMode;
  onChange: (value: WorkspaceMode) => void;
  canUseEditor?: boolean;
  disabledReason?: string;
}) {
  return (
    <div className="zoj-workspace-views" role="group" aria-label="문제 표시 방식">
      {([
        ['combined', '전체'],
        ['problem', '문제만'],
        ['submit', '코드만'],
      ] as const).map(([mode, label]) => (
        <button
          key={mode}
          type="button"
          aria-pressed={value === mode}
          disabled={!canUseEditor && mode !== 'problem'}
          title={!canUseEditor && mode !== 'problem' ? disabledReason : undefined}
          onClick={() => onChange(mode)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
export { scoreResult } from './score';
export { formatScoringTables } from './scoringTable';
export { formatStatementIO } from './ioFormat';
export { SampleRunButton, type SampleRunner, type SampleProgress, type SampleReceipt } from './SampleRun.js';
export { ProblemResultBadge } from './ProblemResultBadge.js';
export { StatementExamples } from './StatementExamples.js';
export { RuntimeErrorButton } from './RuntimeErrorButton.js';
