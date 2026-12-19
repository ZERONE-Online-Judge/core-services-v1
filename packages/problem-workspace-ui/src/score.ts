/** Presentation only. Never use the label to grant solved-only access. */
export function scoreResult(score?: number | null, maximum?: number | null, status?: string | null) {
  if (score == null || !Number.isFinite(score) || score < 0 || maximum == null ||
      !Number.isFinite(maximum) || maximum <= 0 || score > maximum) return null;
  if (status != null && !['accepted', 'wrong_answer', 'time_limit_exceeded', 'runtime_error',
    'memory_limit_exceeded', 'output_limit_exceeded', 'presentation_error', 'output_format_error'].includes(status)) return null;
  // A zero with a specific runtime failure should keep that diagnostic.
  if (score === 0) return status && status !== 'wrong_answer' ? null : { label: '오답', tone: 'danger' } as const;
  if (score < maximum) return { label: '부분 정답', tone: 'partial' } as const;
  return { label: '정답', tone: 'success' } as const;
}
