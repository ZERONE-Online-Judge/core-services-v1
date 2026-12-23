import { scoreResult } from './score.js';

const labels = {
  accepted: '정답',
  wrong_answer: '오답',
  pending: '채점 중',
  unsubmitted: '미제출',
} as const;

type Props = {
  status: keyof typeof labels;
  score?: number | null;
  maximum?: number | null;
  compact?: boolean;
  className?: string;
};

/** Personal progress only. A submission receipt can also have a runtime diagnostic. */
export function ProblemResultBadge({ status, score, maximum, compact, className }: Props) {
  const completed = status === 'accepted' || status === 'wrong_answer';
  const points = completed ? score?.toLocaleString('ko-KR') : undefined;
  const result = scoreResult(score, maximum, status);
  const label = result?.label ?? labels[status];
  const total = maximum == null ? '' : ` / ${maximum.toLocaleString('ko-KR')}`;
  const description = points == null ? label : `${label} · ${points}${total}점`;
  const scoreOnly = compact && points != null;

  return (
    <span
      className={className ? `zoj-problem-result ${className}` : 'zoj-problem-result'}
      data-compact={compact || undefined}
      data-state={result?.tone === 'partial' ? 'partial' : status}
      data-score-tone={result?.tone}
      title={scoreOnly ? description : undefined}
    >
      {scoreOnly ? `${points}점` : description}
    </span>
  );
}
