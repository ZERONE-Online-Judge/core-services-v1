import { useEffect, useId, useRef, useState, type ElementType, type SelectHTMLAttributes } from 'react';
import { submissionTemplate, TEMPLATE_KINDS, type SubmissionTemplateKind } from './templates';

type Props = {
  profileId: string;
  value: string;
  onChange: (value: string) => void;
  contextKey?: string;
  identityKey?: string;
  disabled?: boolean;
  SelectComponent: ElementType<SelectHTMLAttributes<HTMLSelectElement>, 'select'>;
};
type Snapshot = { source: string; target: string; context: string; profile: string };
const button = { border: '1px solid #d9deeb', borderRadius: 9, padding: '7px 12px', background: '#fff', color: '#4338ca', font: 'inherit', cursor: 'pointer' };

export function SubmissionTemplateControl({ profileId, value, onChange, contextKey = '', identityKey = '', disabled = false, SelectComponent }: Props) {
  const id = useId();
  const context = JSON.stringify([identityKey, contextKey]);
  const key = 'zoj:submission-template:v1:' + encodeURIComponent(identityKey) + ':' + profileId;
  const [kind, setKind] = useState<SubmissionTemplateKind>('basic');
  const [pending, setPending] = useState<Snapshot>();
  const [undo, setUndo] = useState<Snapshot>();
  const current = useRef({ value, profileId, context, disabled });
  current.current = { value, profileId, context, disabled };
  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(key); } catch { /* Storage is optional. */ }
    setKind(saved === 'fast' ? 'fast' : 'basic');
    setPending(undefined); setUndo(undefined);
  }, [key, context]);
  useEffect(() => {
    setPending((old) => old && old.source === value && old.profile === profileId && old.context === context ? old : undefined);
    setUndo((old) => old && old.target === value && old.profile === profileId && old.context === context ? old : undefined);
  }, [value, profileId, context]);
  const template = submissionTemplate(profileId, kind);
  if (!template) return null;
  function apply(snapshot: Snapshot) {
    const now = current.current;
    if (now.disabled || now.value !== snapshot.source || now.profileId !== snapshot.profile || now.context !== snapshot.context) return;
    setPending(undefined); setUndo(snapshot); onChange(snapshot.target);
  }
  const livePending = pending && pending.source === value && pending.context === context && pending.profile === profileId ? pending : undefined;
  return <div style={{ display: 'grid', gap: 8, marginTop: 12, fontSize: 13 }}>
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
      <label htmlFor={id} style={{ color: '#64748b', fontWeight: 600 }}>코드 템플릿</label>
      <SelectComponent id={id} aria-label="코드 템플릿" value={kind} disabled={disabled}
        style={{ minWidth: 132, border: '1px solid #d9deeb', borderRadius: 9, padding: '7px 30px 7px 10px', background: '#fff' }}
        onChange={(event) => {
          const next = event.target.value === 'fast' ? 'fast' : 'basic'; setKind(next); setPending(undefined);
          try { localStorage.setItem(key, next); } catch { /* Editing does not depend on storage. */ }
        }}>
        {TEMPLATE_KINDS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
      </SelectComponent>
      <button type="button" style={button} disabled={disabled || value === template} onClick={() => {
        const snapshot = { source: value, target: template, context, profile: profileId };
        if (value.trim()) setPending(snapshot); else apply(snapshot);
      }}>적용</button>
      {undo && undo.target === value && undo.context === context && undo.profile === profileId && <button type="button" style={button} disabled={disabled}
        onClick={() => { if (!current.current.disabled && current.current.value === undo.target) { onChange(undo.source); setUndo(undefined); setPending(undefined); } }}>적용 취소</button>}
    </div>
    {livePending && <div role="alert" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, padding: '10px 12px', background: '#f4f2ff', border: '1px solid #ded9ff', borderRadius: 10, color: '#43356c' }}>
      <span style={{ flex: '1 1 220px' }}>작성 중인 코드를 선택한 템플릿으로 교체할까요?</span>
      <button type="button" style={button} onClick={() => setPending(undefined)}>유지</button>
      <button type="button" style={button} disabled={disabled} onClick={() => apply(livePending)}>교체</button>
    </div>}
  </div>;
}
