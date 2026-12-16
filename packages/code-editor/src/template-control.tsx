import { useEffect, useId, useRef, useState, type ElementType, type SelectHTMLAttributes, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { submissionTemplate, TEMPLATE_KINDS, type SubmissionTemplateKind } from './templates';

type Props = {
  profileId: string;
  value: string;
  onChange: (value: string) => void;
  contextKey?: string;
  identityKey?: string;
  preference?: { kind: SubmissionTemplateKind; onChange: (kind: SubmissionTemplateKind) => void };
  disabled?: boolean;
  allowedKinds?: readonly SubmissionTemplateKind[];
  SelectComponent: ElementType<SelectHTMLAttributes<HTMLSelectElement>, 'select'>;
  ModalComponent: ElementType<{ title: string; onClose: () => void; footer: ReactNode; children: ReactNode }>;
  ButtonComponent: ElementType<ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'primary' | 'secondary' }>;
};
type Snapshot = { source: string; target: string; context: string; profile: string; kind: SubmissionTemplateKind };
const button = { border: '1px solid #d9deeb', borderRadius: 9, padding: '7px 12px', background: '#fff', color: '#4338ca', font: 'inherit', cursor: 'pointer' };

export function SubmissionTemplateControl({ profileId, value, onChange, contextKey = '', identityKey = '', preference, disabled = false, allowedKinds, SelectComponent, ModalComponent, ButtonComponent }: Props) {
  const id = useId();
  const context = JSON.stringify([identityKey, contextKey]);
  const key = 'zoj:submission-template:v1:' + encodeURIComponent(identityKey) + ':' + profileId;
  const options = TEMPLATE_KINDS.filter(item => !allowedKinds || allowedKinds.includes(item.value));
  const policy = options.map(item => item.value).join(',');
  const [preferredKind, setKind] = useState<SubmissionTemplateKind>('basic');
  const kind = options.find(item => item.value === (preference?.kind ?? preferredKind))?.value ?? options[0]?.value;
  const [pending, setPending] = useState<Snapshot>();
  const current = useRef({ value, profileId, context, disabled, policy, kind });
  current.current = { value, profileId, context, disabled, policy, kind };
  const controlled = Boolean(preference);
  useEffect(() => {
    setPending(undefined);
    if (controlled) return;
    let saved: string | null = null;
    try { saved = localStorage.getItem(key); } catch { /* Storage is optional. */ }
    setKind(saved === 'fast' ? 'fast' : 'basic');
  }, [key, context, controlled]);
  useEffect(() => { setPending(undefined); }, [policy]);
  useEffect(() => {
    setPending(old => old && !disabled && old.source === value && old.profile === profileId && old.context === context && old.kind === kind ? old : undefined);
  }, [value, profileId, context, kind, disabled]);
  const template = kind ? submissionTemplate(profileId, kind) : undefined;
  if (!template || !kind) return null;
  function apply(snapshot: Snapshot) {
    const now = current.current;
    if (now.disabled || now.value !== snapshot.source || now.profileId !== snapshot.profile || now.context !== snapshot.context || now.kind !== snapshot.kind || !now.policy.split(',').includes(snapshot.kind)) return;
    setPending(undefined); onChange(snapshot.target);
  }
  const livePending = pending && pending.source === value && pending.context === context && pending.profile === profileId && pending.kind === kind && !disabled ? pending : undefined;
  return <div style={{ display: 'grid', gap: 8, marginTop: 12, fontSize: 13 }}>
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
      <label htmlFor={id} style={{ color: '#64748b', fontWeight: 600 }}>코드 템플릿</label>
      <SelectComponent id={id} aria-label="코드 템플릿" value={kind} disabled={disabled}
        style={{ minWidth: 132, border: '1px solid #d9deeb', borderRadius: 9, padding: '7px 30px 7px 10px', background: '#fff' }}
        onChange={event => {
          const next = options.find(item => item.value === event.target.value)?.value;
          if (!next) return;
          setPending(undefined);
          if (preference) return preference.onChange(next);
          setKind(next);
          try { localStorage.setItem(key, next); } catch { /* Editing does not depend on storage. */ }
        }}>
        {options.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
      </SelectComponent>
      <button type="button" style={button} disabled={disabled || value === template} onClick={() => {
        const snapshot = { source: value, target: template, context, profile: profileId, kind };
        if (value.trim()) setPending(snapshot); else apply(snapshot);
      }}>적용</button>
    </div>
    {livePending && <ModalComponent title="코드 템플릿 적용" onClose={() => setPending(undefined)} footer={<>
      <ButtonComponent onClick={() => setPending(undefined)}>유지</ButtonComponent>
      <ButtonComponent tone="primary" onClick={() => apply(livePending)}>교체</ButtonComponent>
    </>}>
      <p className="zoj-modal-copy">작성 중인 코드를 선택한 템플릿으로 교체할까요?</p>
    </ModalComponent>}
  </div>;
}
