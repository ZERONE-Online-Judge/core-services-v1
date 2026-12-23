import { Component, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useLanguageServicePreference } from './lsp-preference';
import { attachLanguageService } from './providers';
import type { CodeEditorInstance, LanguageServiceBinding, LanguageServiceStatusValue, MonacoApi } from './types';

export function languageServiceIdentity(binding?: LanguageServiceBinding) {
  return binding ? JSON.stringify([binding.identity, binding.contextKey, binding.profileId, binding.languageId, binding.sourceName]) : '';
}

/** Initially hidden statement-only panes must not allocate Monaco or a server. */
export function useEditorActivation() {
  const ref = useRef<HTMLDivElement>(null);
  const setElement = useCallback((element: HTMLDivElement | null) => { ref.current = element; }, []);
  const [active, setActive] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (active || !element) return;
    let live = true;
    if (typeof window.IntersectionObserver === 'function') {
      const observer = new window.IntersectionObserver((entries) => {
        if (live && entries.some((entry) => entry.isIntersecting)) setActive(true);
      });
      observer.observe(element);
      return () => { live = false; observer.disconnect(); };
    }
    const check = () => { if (live && !element.closest('[hidden]')) setActive(true); };
    queueMicrotask(check);
    const observer = typeof window.MutationObserver === 'function' ? new window.MutationObserver(check) : undefined;
    observer?.observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['hidden'] });
    return () => { live = false; observer?.disconnect(); };
  }, [active]);
  return { setElement, active };
}

/** Keep suggestions and signature help outside clipped/resizable editor panes. */
export function useEditorOverflowWidgets() {
  const [node, setNode] = useState<HTMLDivElement>();
  useLayoutEffect(() => {
    const element = document.createElement('div');
    element.className = 'zoj-editor-overlays monaco-editor vs-dark';
    element.dataset.zojEditorOverlays = '';
    Object.assign(element.style, { position: 'absolute', left: '0', top: '0', width: '0', height: '0', overflow: 'visible', zIndex: '1000' });
    document.body.appendChild(element);
    setNode(element);
    return () => element.remove();
  }, []);
  return node;
}

/** App authentication is injected. This hook never reads or stores credentials. */
export function useLanguageService(available?: LanguageServiceBinding) {
  const binding = useLanguageServicePreference() ? available : undefined;
  const [mounted, setMounted] = useState<{ editor: CodeEditorInstance; monaco: MonacoApi }>();
  const [status, setStatus] = useState<LanguageServiceStatusValue>();
  const [modelGeneration, setModelGeneration] = useState(0);
  const bindingRef = useRef(binding);
  bindingRef.current = binding;
  const identity = languageServiceIdentity(binding);
  const controller = useRef<ReturnType<typeof attachLanguageService> | undefined>(undefined);
  const onMount = useCallback((editor: CodeEditorInstance, monaco: MonacoApi) => {
    editor.updateOptions({
      lineDecorationsWidth: 4,
      // Reserve Enter for newlines and auto-indentation. Tab still accepts a suggestion.
      acceptSuggestionOnEnter: 'off',
      snippetSuggestions: 'none', suggest: { showSnippets: false }, wordBasedSuggestions: 'currentDocument',
    });
    setMounted({ editor, monaco });
  }, []);
  const onUnavailable = useCallback(() => setMounted(undefined), []);
  useLayoutEffect(() => {
    if (!mounted) return;
    const { editor } = mounted;
    // Monaco right-aligns the widest number flush against the left edge.
    // Reserve one extra digit and relayout only at digit boundaries.
    let width = 0;
    const resizeGutter = () => {
      const lines = editor.getModel()?.getLineCount() ?? 1;
      const next = Math.max(3, String(lines).length + 1);
      if (next === width) return;
      width = next;
      editor.updateOptions({ lineNumbersMinChars: width });
    };
    resizeGutter();
    const model = editor.onDidChangeModel(resizeGutter);
    const content = editor.onDidChangeModelContent(resizeGutter);
    return () => { model.dispose(); content.dispose(); };
  }, [mounted]);
  useLayoutEffect(() => {
    if (!mounted || !bindingRef.current || !identity) { setStatus(undefined); return; }
    const current = bindingRef.current;
    const options = { ...current, createSession: (request: Parameters<LanguageServiceBinding['createSession']>[0]) => {
      if (languageServiceIdentity(bindingRef.current) !== identity) return Promise.reject(new DOMException('Editor scope changed', 'AbortError'));
      return bindingRef.current!.createSession(request);
    } };
    const { editor, monaco } = mounted;
    const model = editor.getModel();
    let live = true;
    let releaseTimer: ReturnType<typeof setTimeout> | undefined;
    const release = () => {
      controller.current?.dispose();
      controller.current = undefined;
      setStatus(undefined);
    };
    const activate = () => {
      if (!live || !model || model.isDisposed() || editor.getModel() !== model ||
          document.visibilityState === 'hidden' || !editor.hasTextFocus()) return;
      clearTimeout(releaseTimer);
      controller.current ??= attachLanguageService(monaco, editor, options, setStatus);
    };
    const visibility = () => {
      clearTimeout(releaseTimer);
      if (document.visibilityState === 'hidden') {
        // Brief tab switches should not force another analyzer startup.
        if (controller.current) releaseTimer = setTimeout(release, 20_000);
      } else activate();
    };
    const focus = editor.onDidFocusEditorText(activate);
    const listener = editor.onDidChangeModel(() => {
      live = false;
      clearTimeout(releaseTimer);
      release();
      setModelGeneration((value) => value + 1);
    });
    document.addEventListener('visibilitychange', visibility);
    setStatus(undefined);
    activate();
    return () => {
      live = false;
      clearTimeout(releaseTimer);
      document.removeEventListener('visibilitychange', visibility);
      listener.dispose();
      focus.dispose();
      controller.current?.dispose();
      controller.current = undefined;
    };
  }, [identity, modelGeneration, mounted]);
  useEffect(() => {
    const recover = () => { if (document.visibilityState !== 'hidden') controller.current?.retry(); };
    // Visibility alone must not reopen idle sessions. An explicit online event
    // recovers an interrupted network connection; editing also wakes idle sessions.
    window.addEventListener('online', recover);
    return () => window.removeEventListener('online', recover);
  }, []);
  return { onMount, onUnavailable, status, retry: () => controller.current?.retry() };
}

const labels: Record<LanguageServiceStatusValue['state'], string> = {
  connecting: '자동완성 연결 중', ready: '자동완성 연결됨', reconnecting: '자동완성 다시 연결 중',
  unavailable: '자동완성에 연결할 수 없습니다. 편집과 제출은 계속할 수 있습니다.',
  unsupported: '이 실행 환경의 자동완성은 아직 준비되지 않았습니다.',
  denied: '자동완성 이용 권한을 확인할 수 없습니다. 편집 내용은 유지됩니다.',
  oversized: '분석 한도를 넘어 자동완성을 잠시 껐습니다. 원본 코드는 유지됩니다.',
  queued: '자동완성 연결 대기',
  reclaimed: '다른 사용자의 연결을 위해 유휴 세션을 해제했습니다. 입력하면 다시 연결합니다.',
  expired: '세션 시간이 만료됐습니다. 입력하면 다시 연결합니다.',
  queueTimeout: '자동완성 연결 대기 시간이 지났습니다.',
  accountCapacity: '계정의 연결 한도에 도달했습니다. 다른 편집기를 닫고 다시 연결하세요.',
  idle: '입력이 없어 연결을 해제했습니다. 입력하면 다시 연결합니다.',
  offline: '오프라인입니다. 작성 중인 코드는 유지됩니다.',
};

export function LanguageServiceStatus({ status, onRetry }: { status?: LanguageServiceStatusValue; onRetry?: () => void }) {
  if (!status) return null;
  return <div role="status" aria-live="polite" data-language-service-state={status.state}
    style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', padding: '8px 12px', color: '#a5b4cf', fontSize: 12, lineHeight: 1.5 }}>
    <span>{labels[status.state]}{status.state === 'queued' && (
      <> {status.position}번째 · {status.estimateSeconds == null ? '예상 시간 계산 중'
        : '예상 약 ' + (status.estimateSeconds >= 60 ? Math.floor(status.estimateSeconds / 60) + '분 ' : '')
          + (status.estimateSeconds % 60 ? (status.estimateSeconds % 60) + '초' : '')}</>
    )}</span>
    {status.retryable && onRetry && <button type="button" onClick={onRetry}
      style={{ color: '#c4b5fd', background: '#312e54', border: '1px solid #655f91', borderRadius: 6, padding: '6px 12px', font: 'inherit', cursor: 'pointer' }}>다시 연결</button>}
  </div>;
}

export class EditorFallbackBoundary extends Component<{ children: ReactNode; fallback: ReactNode; onUnavailable?: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onUnavailable?.(); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}
