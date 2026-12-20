import { createContext, useContext } from 'react';

export type WorkspacePreferences = {
  read: (key: string) => unknown;
  write: (key: string, value: unknown) => void;
};
const preferenceContext = createContext<WorkspacePreferences | null>(null);
export const WorkspacePreferenceProvider = preferenceContext.Provider;
export function useWorkspacePreferences() {
  return useContext(preferenceContext);
}

export const WORKSPACE_LAYOUT_KEY = 'zoj.problemWorkspace.layout.v1';
export const WORKSPACE_EDITOR_HEIGHT_KEY = 'zoj.problemWorkspace.editorHeight.v1';
const memory = new Map<string, unknown>();

export function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}
export function finite(value: unknown, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}
export function readPreference(key: string): unknown {
  try {
    const stored = window.localStorage.getItem(key);
    if (stored !== null) {
      const parsed: unknown = JSON.parse(stored);
      memory.set(key, parsed);
      return parsed;
    }
  } catch {
    // Browsing and resizing remain usable when storage is blocked or corrupt.
  }
  return memory.get(key);
}
export function writePreference(key: string, value: unknown) {
  memory.set(key, value);
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Keep the current preference for navigation in this browser tab.
  }
}
function submissionLanguageKey(owner: string) {
  return 'zoj.lastJudgeLanguage.' + encodeURIComponent(owner);
}
export function readSubmissionLanguage(owner: string) {
  const value = readPreference(submissionLanguageKey(owner));
  return typeof value === 'string' ? value : undefined;
}
export function rememberSubmissionLanguage(owner: string, language: string) {
  writePreference(submissionLanguageKey(owner), language);
}

// A saved language on its own does not mean the problem contains code.
export function resolveDraftLanguage<T extends string>(
  code: string,
  saved: T | null | undefined,
  lastChoice: string | undefined,
  allowed: readonly T[],
  fallback: T,
): T {
  if (code.length > 0 && saved) return saved;
  return allowed.find(language => language === lastChoice) ??
    (saved && allowed.includes(saved) ? saved : fallback);
}
export function viewportHeight() {
  return typeof window === 'undefined' ? 800 : window.innerHeight || 800;
}
export function editorHeightLimit() {
  return Math.max(1600, viewportHeight() * 3);
}
export function statementHeightLimit() {
  return Math.max(720, viewportHeight() * 2);
}
export function defaultEditorHeight(initial?: number | string) {
  return clamp(
    typeof initial === 'number' && Number.isFinite(initial)
      ? initial
      : Math.max(280, Math.min(560, viewportHeight() * 0.52)),
    220,
    editorHeightLimit(),
  );
}
export function layoutPreference(value: unknown) {
  const object =
    value && typeof value === 'object'
      ? (value as { ratio?: unknown; statementHeight?: unknown })
      : {};
  return {
    ratio: clamp(finite(object.ratio, 57), 20, 80),
    statementHeight: clamp(
      finite(object.statementHeight, Math.min(560, viewportHeight() * 0.55)),
      160,
      statementHeightLimit(),
    ),
  };
}
