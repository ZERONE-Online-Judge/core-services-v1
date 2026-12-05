import { useEffect, useRef, useState, type PointerEvent } from 'react';

type ActiveResize = {
  pointerId: number;
  node: HTMLElement;
  start: number;
  initial: number;
  latest: number;
  axis: 'x' | 'y';
  scale: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  onCommit: (value: number) => void;
};

/** One pointer owner with capture and a window fallback, including touch cancellation. */
export function usePointerResize({
  value,
  min,
  max,
  axis,
  scale = 1,
  disabled = false,
  onChange,
  onCommit,
}: {
  value: number;
  min: number;
  max: number;
  axis: 'x' | 'y';
  scale?: number;
  disabled?: boolean;
  onChange: (value: number) => void;
  onCommit: (value: number) => void;
}) {
  const [dragging, setDragging] = useState(false);
  const active = useRef<ActiveResize | null>(null);
  const remove = useRef<(() => void) | null>(null);

  function finish(commit: boolean, updateState = true) {
    const current = active.current;
    if (!current) return;
    active.current = null;
    remove.current?.();
    remove.current = null;
    try {
      if (current.node.hasPointerCapture?.(current.pointerId))
        current.node.releasePointerCapture(current.pointerId);
    } catch {
      // The browser may already have released capture before pointercancel.
    }
    if (updateState) {
      setDragging(false);
      current.onChange(commit ? current.latest : current.initial);
      if (commit) current.onCommit(current.latest);
    }
  }
  const finishRef = useRef(finish);
  finishRef.current = finish;
  useEffect(() => () => finishRef.current(false, false), []);
  useEffect(() => {
    finishRef.current(false);
  }, [axis, disabled, min, max, scale]);

  function onPointerDown(event: PointerEvent<HTMLElement>) {
    if (disabled || event.button !== 0 || active.current) return;
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    const current: ActiveResize = {
      pointerId: event.pointerId,
      node: event.currentTarget,
      start: axis === 'x' ? event.clientX : event.clientY,
      initial: value,
      latest: value,
      axis,
      scale,
      min,
      max,
      onChange,
      onCommit,
    };
    active.current = current;
    setDragging(true);
    try {
      current.node.setPointerCapture?.(event.pointerId);
    } catch {
      // Window listeners also support browsers that cannot capture this pointer.
    }
    const move = (pointer: globalThis.PointerEvent) => {
      if (pointer.pointerId !== current.pointerId || active.current !== current)
        return;
      if (pointer.cancelable) pointer.preventDefault();
      const coordinate = current.axis === 'x' ? pointer.clientX : pointer.clientY;
      current.latest = Math.max(
        current.min,
        Math.min(current.max, current.initial + (coordinate - current.start) * current.scale),
      );
      current.onChange(current.latest);
    };
    const up = (pointer: globalThis.PointerEvent) => {
      if (pointer.pointerId === current.pointerId) finishRef.current(true);
    };
    const cancel = (pointer: globalThis.PointerEvent) => {
      if (pointer.pointerId === current.pointerId) finishRef.current(false);
    };
    const blur = () => finishRef.current(false);
    const escape = (keyboard: globalThis.KeyboardEvent) => {
      if (keyboard.key === 'Escape') {
        keyboard.preventDefault();
        finishRef.current(false);
      }
    };
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('blur', blur);
    window.addEventListener('keydown', escape);
    remove.current = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('blur', blur);
      window.removeEventListener('keydown', escape);
    };
  }
  return { dragging, onPointerDown };
}
