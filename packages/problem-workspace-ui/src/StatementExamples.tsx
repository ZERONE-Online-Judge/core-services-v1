import type { ReactNode } from 'react';

type Example = { input: string; output: string; note?: string };

function ExampleBox({ title, value, copyIcon }: { title: string; value: string; copyIcon: ReactNode }) {
  return (
    <section className="zoj-inset zoj-example-box">
      <header>
        <span>{title}</span>
        <button
          aria-label={`${title} 복사`}
          onClick={() => void navigator.clipboard?.writeText(value)}
          type="button"
        >
          {copyIcon}
        </button>
      </header>
      <pre>{value}</pre>
    </section>
  );
}

export function StatementExamples({
  examples,
  copyIcon,
  renderNote,
}: {
  examples: readonly Example[];
  copyIcon: ReactNode;
  renderNote: (note: string) => ReactNode;
}) {
  if (!examples.length) return null;

  return (
    <div className="zoj-problem-examples">
      {examples.map(({ input, output, note }, index) => (
        <div className="zoj-example-pair" role="group" aria-label={`예제 ${index + 1}`} key={index}>
          <ExampleBox title={`예제 입력 ${index + 1}`} value={input} copyIcon={copyIcon} />
          <ExampleBox title={`예제 출력 ${index + 1}`} value={output} copyIcon={copyIcon} />
          {note?.trim() && (
            <section className="zoj-card zoj-example-note">
              <h3>예제 설명 {index + 1}</h3>
              {renderNote(note)}
            </section>
          )}
        </div>
      ))}
    </div>
  );
}
