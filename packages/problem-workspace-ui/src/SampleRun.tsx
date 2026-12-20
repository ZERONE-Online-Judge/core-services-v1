import {
  memo,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";

type Example = { input: string; output: string };
export type SampleReceipt = { token: string; examples: Example[] };
type Result = {
  index: number;
  status: string;
  runtime_ms: number | null;
  memory_kb: number | null;
  output: string;
  truncated: boolean;
  error: string;
};
export type SampleProgress = {
  status: string;
  current: number;
  cases: Result[];
  done: boolean;
  error: string;
};
export type SampleRunner = {
  start: (signal: AbortSignal) => Promise<SampleReceipt>;
  read: (token: string, signal: AbortSignal) => Promise<SampleProgress>;
  error: (reason: unknown) => string;
};
const labels: Record<string, string> = {
  waiting: "실행 대기",
  preparing: "컴파일 및 실행 준비",
  judging: "실행 중",
  accepted: "일치",
  wrong_answer: "출력 불일치",
  compile_error: "컴파일 오류",
  runtime_error: "런타임 오류",
  time_limit_exceeded: "시간 초과",
  memory_limit_exceeded: "메모리 초과",
  output_limit_exceeded: "출력 초과",
  system_error: "실행 서버 오류",
};
function metrics(r: Result) {
  return [
    r.runtime_ms != null && r.runtime_ms.toLocaleString("ko-KR") + " ms",
    r.memory_kb != null && r.memory_kb.toLocaleString("ko-KR") + " KiB",
  ]
    .filter(Boolean)
    .join("  ·  ");
}
const ConsoleBlock = memo(function ConsoleBlock({
  label,
  text,
  empty,
  showSpaces,
}: {
  label: string;
  text: string;
  empty: string;
  showSpaces: boolean;
}) {
  // Only the original string is selectable. Generated markers have no text
  // nodes and never enter the clipboard or the accessibility tree.
  return (
    <section>
      <h4>{label}</h4>
      <pre>
        {showSpaces && text && (
          <span className="zoj-sample-guide" aria-hidden="true">
            {text.split(/([ \t\r\n]+)/).map((run, i) => {
              if (!run) return null;
              const whitespace = i % 2 === 1;
              const visual = whitespace
                ? run.replace(/[ \t\r\n]/g, (ch) =>
                    ch === " "
                      ? "·"
                      : ch === "\t"
                        ? "→\t"
                        : ch === "\r"
                          ? "␍"
                          : "↵\n",
                  )
                : run;
              return (
                <span
                  key={i}
                  className={whitespace ? "zoj-sample-mark" : undefined}
                  data-visual={visual}
                />
              );
            })}
          </span>
        )}
        {text ? (
          <span className="zoj-sample-text">
            {text}
            {/* A real line box keeps the final newline in browser selections. */}
            {text.endsWith("\n") && <br aria-hidden="true" />}
          </span>
        ) : (
          <span className="zoj-sample-empty">{empty}</span>
        )}
      </pre>
    </section>
  );
});

type Props = {
  runner: SampleRunner;
  disabled: boolean;
  language: string;
  source: string;
  onSubmit?: () => void;
  submitLabel?: string;
  Dialog: ComponentType<{
    title: string;
    eyebrow: string;
    size: "wide";
    onClose: () => void;
    footer: ReactNode;
    children: ReactNode;
    className: string;
  }>;
};

export function SampleRunButton({
  runner,
  disabled,
  language,
  source,
  onSubmit,
  submitLabel = "제출하기",
  Dialog,
}: Props) {
  const [open, setOpen] = useState(false);
  const [pairs, setPairs] = useState<Example[]>([]);
  const [step, setStep] = useState<SampleProgress>();
  const [error, setError] = useState("");
  const [selection, select] = useState<number>();
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<
    { line: string; diagnostic?: string; index?: number }[]
  >([]);
  const [copied, setCopied] = useState("");
  const [showSpaces, setShowSpaces] = useState(false);
  const [tested, setTested] = useState<{ source: string; language: string }>();
  const current = useRef<AbortController | null>(null);
  const logBox = useRef<HTMLDivElement>(null);
  useEffect(
    () => () => {
      current.current?.abort();
      current.current = null;
    },
    [],
  );
  useEffect(() => {
    const el = logBox.current;
    if (!el) return;
    const first = el.querySelector<HTMLElement>(".zoj-sample-diagnostic");
    if (!first) el.scrollTop = el.scrollHeight;
    else if (el.scrollTop + el.clientHeight < first.offsetTop + 40)
      el.scrollTop = Math.max(0, first.offsetTop - 36);
  }, [log, open]);

  async function start() {
    setOpen(true);
    if (current.current || disabled) return;
    const control = new AbortController();
    const { signal } = control;
    current.current = control;
    const began = performance.now();
    const record = (line: string, diagnostic?: string, index?: number) => {
      const stamp = ((performance.now() - began) / 1000).toFixed(2);
      setLog((prev) => [
        ...prev,
        { line: "+" + stamp + "s  " + line, diagnostic, index },
      ]);
    };
    setLog([]);
    setCopied("");
    setTested({ source, language });
    setError("");
    setPairs([]);
    setStep(undefined);
    select(undefined);
    setBusy(true);
    record("예제 실행 요청");
    try {
      const { token, examples } = await runner.start(signal);
      if (signal.aborted) return;
      setPairs(examples);
      record("예제 " + examples.length + "개 접수");
      let phase = "";
      const seen = new Set<number>();
      let retries = 0;
      while (!signal.aborted) {
        let data: SampleProgress;
        try {
          data = await runner.read(token, signal);
          retries = 0;
        } catch (reason) {
          if (signal.aborted) return;
          if (++retries > 2) throw reason;
          await new Promise((resolve) => setTimeout(resolve, 1000));
          continue;
        }
        if (signal.aborted) return;
        setStep(data);
        if (!data.done && phase !== data.status) {
          phase = data.status;
          record(labels[phase] ?? "처리 중");
        }
        for (const r of data.cases) {
          if (seen.has(r.index)) continue;
          seen.add(r.index);
          record(
            "예제 " + r.index + "  " + labels[r.status] + "  " + metrics(r),
            r.error,
            r.index,
          );
        }
        if (data.done) {
          record(
            data.status === "compile_error" || data.status === "system_error"
              ? labels[data.status]
              : "실행 완료 · " +
                  data.cases.filter((r) => r.status === "accepted").length +
                  " / " +
                  examples.length +
                  "개 일치",
            data.status === "compile_error"
              ? data.error || "컴파일러가 진단 내용을 반환하지 않았습니다."
              : undefined,
          );
          break;
        }
        await new Promise((resolve) =>
          setTimeout(resolve, phase === "waiting" ? 1000 : 500),
        );
      }
    } catch (reason) {
      if (!signal.aborted) {
        setError(runner.error(reason));
        record("실행 정보 수신 중단");
      }
    } finally {
      if (current.current === control) {
        current.current = null;
        setBusy(false);
      }
    }
  }

  const cases = step?.cases ?? [];
  const byIndex = new Map(cases.map((r) => [r.index, r]));
  const index =
    selection ??
    cases.find((r) => r.status !== "accepted")?.index ??
    cases.at(-1)?.index ??
    1;
  const result = byIndex.get(index);
  const pair = pairs[index - 1];
  const status = step?.status;
  const failure =
    error ||
    (status === "system_error"
      ? "실행 중 문제가 발생했습니다. 다시 시도해 주세요."
      : "");
  const changed =
    tested && (tested.source !== source || tested.language !== language);
  const canSubmit =
    onSubmit &&
    !busy &&
    !disabled &&
    !changed &&
    !failure &&
    !step?.error &&
    step?.done &&
    status === "accepted" &&
    pairs.length > 0 &&
    cases.length === pairs.length &&
    pairs.every((_, i) => byIndex.get(i + 1)?.status === "accepted");
  const diagnostics = log.flatMap((entry) =>
    entry.diagnostic ? [entry.diagnostic] : [],
  );
  async function copyConsole() {
    try {
      await navigator.clipboard.writeText(diagnostics.join("\n"));
      setCopied("복사됨");
    } catch {
      setCopied("직접 선택해 복사해 주세요");
    }
  }
  return (
    <>
      <button
        type="button"
        className="zoj-sample-launch"
        aria-haspopup="dialog"
        disabled={disabled && !busy}
        onClick={() => void start()}
      >
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path d="M4 2.5 13 8 4 13.5Z" fill="currentColor" />
        </svg>
        {busy ? "실행 결과 보기" : "테스트하기"}
      </button>
      {open && (
        <Dialog
          title="예제 테스트"
          eyebrow={tested?.language ?? language}
          size="wide"
          className="zoj-sample-dialog"
          onClose={() => setOpen(false)}
          footer={
            <button
              className={canSubmit ? "zoj-sample-submit" : "zoj-sample-back"}
              type="button"
              onClick={() => {
                setOpen(false);
                if (canSubmit) onSubmit?.();
              }}
            >
              {canSubmit ? submitLabel : "돌아가기"}
            </button>
          }
        >
          <div className="zoj-sample">
            <div className="zoj-sample-summary">
              <span role="status">
                {error
                  ? "실행 중단"
                  : busy
                    ? (labels[status || "waiting"] ?? "실행 중")
                    : failure || status === "compile_error"
                      ? (labels[status || ""] ?? "실행 오류")
                      : "실행 완료"}
              </span>
              {pairs.length > 0 && (
                <b>
                  {cases.filter((r) => r.status === "accepted").length} /{" "}
                  {pairs.length}개 일치
                </b>
              )}
              {changed && <small>코드 또는 언어가 변경되었습니다.</small>}
              <button
                className="zoj-sample-retry"
                type="button"
                disabled={busy || disabled || !source.trim()}
                onClick={() => void start()}
              >
                <svg
                  viewBox="0 0 16 16"
                  width="14"
                  height="14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M2 3v4h4M2.3 7a5.8 5.8 0 1 1 1.2 4.7" />
                </svg>
                다시 실행
              </button>
            </div>
            <section className="zoj-sample-terminal">
              <header>
                <strong>콘솔</strong>
                {diagnostics.length > 0 && (
                  <button type="button" onClick={copyConsole}>
                    {copied || "오류 복사"}
                  </button>
                )}
              </header>
              <div
                className="zoj-sample-log"
                role="log"
                aria-label="실행 콘솔"
                data-errors={diagnostics.length > 0}
                ref={logBox}
                tabIndex={0}
              >
                {log.map(({ line, diagnostic, index: caseIndex }, i) => (
                  <div key={i}>
                    <div className="zoj-sample-event">{line}</div>
                    {diagnostic && (
                      <pre
                        className="zoj-sample-diagnostic"
                        data-example={caseIndex}
                      >
                        {diagnostic}
                      </pre>
                    )}
                  </div>
                ))}
                {failure && <div role="alert">{failure}</div>}
              </div>
            </section>
            {pairs.length > 0 && (
              <div className="zoj-sample-grid">
                <div
                  className="zoj-sample-list"
                  role="group"
                  aria-label="예제별 결과"
                >
                  {pairs.map((_, i) => {
                    const item = byIndex.get(i + 1);
                    return (
                      <button
                        type="button"
                        key={i}
                        aria-pressed={index === i + 1}
                        onClick={() => {
                          select(i + 1);
                          const el = logBox.current;
                          const diagnostic = el?.querySelector<HTMLElement>(
                            `[data-example="${i + 1}"]`,
                          );
                          if (el && diagnostic) {
                            el.scrollLeft = 0;
                            el.scrollTop = Math.max(
                              0,
                              diagnostic.offsetTop - 32,
                            );
                          }
                        }}
                      >
                        <span>예제 {i + 1}</span>
                        <strong
                          data-result={
                            item
                              ? item.status === "accepted"
                                ? "ok"
                                : "failed"
                              : undefined
                          }
                        >
                          {item
                            ? labels[item.status]
                            : busy
                              ? "대기 중"
                              : "미실행"}
                        </strong>
                        {item && <small>{metrics(item)}</small>}
                      </button>
                    );
                  })}
                </div>
                {pair && (
                  <div className="zoj-sample-detail">
                    <div className="zoj-sample-heading">
                      <h3>
                        예제 {index}{" "}
                        {result && <small>{metrics(result)}</small>}
                      </h3>
                      <button
                        className="zoj-sample-spaces"
                        type="button"
                        aria-pressed={showSpaces}
                        onClick={() => setShowSpaces(!showSpaces)}
                      >
                        공백 표시
                      </button>
                    </div>
                    <ConsoleBlock
                      label="입력"
                      showSpaces={showSpaces}
                      text={pair.input}
                      empty="입력 없음"
                    />
                    <div className="zoj-sample-compare">
                      <ConsoleBlock
                        label="예상 출력"
                        showSpaces={showSpaces}
                        text={pair.output}
                        empty="빈 출력"
                      />
                      <ConsoleBlock
                        label="실행 출력"
                        showSpaces={showSpaces}
                        text={result?.output ?? ""}
                        empty={
                          result ? "빈 출력" : busy ? "결과 대기 중" : "미실행"
                        }
                      />
                    </div>
                    {result?.truncated && (
                      <small>출력이 길어 앞부분만 표시합니다.</small>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </Dialog>
      )}
    </>
  );
}
