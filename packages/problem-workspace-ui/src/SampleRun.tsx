import {
  memo,
  useEffect,
  useId,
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
const paths = {
  console:
    "M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM6 9l3 3-3 3m6 0h5",
  ok: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 12l3 3 5-6",
  failed: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9l6 6m0-6-6 6",
  pending: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 7v5l3 2",
  timer: "M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0M10 2h4m-2 4V2m0 12 3-4m3-2 2-2",
  memory: "M3 6h18v12H3zM6 10v3m4-3v3m4-3v3m4-3v3M6 18v2m4-2v2m4-2v2m4-2v2",
  space: "M18 20V4h2H9a5 5 0 1 0 0 10h3m0-10v16",
  down: "m6 9 6 6 6-6",
  up: "m6 15 6-6 6 6",
};
function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}

function tone(item?: Result) {
  return !item ? "pending" : item.status === "accepted" ? "ok" : "failed";
}

function resultLabel(item: Result | undefined, busy: boolean) {
  return item
    ? (labels[item.status] ?? "실행 오류")
    : busy
      ? "대기 중"
      : "미실행";
}

// Compare corresponding lines only after a wrong-answer verdict. A tolerant
// checker may accept different spellings or even a different valid answer.
function outputLines(text: string, other?: string) {
  const lines = text.split("\n");
  // Keep long outputs copyable without mounting a node for every line.
  if (lines.length > 2000) return text;
  const compared = other?.split("\n");
  return lines.map((line, i) => {
    const newline = i < lines.length - 1;
    if (!line && !newline) return null;
    const ref = compared?.[i];
    const different =
      compared && (line !== ref || newline !== i < compared.length - 1);
    return (
      <span key={i} className={different ? "zoj-sample-diff" : undefined}>
        <span
          className="zoj-sample-line"
          aria-hidden="true"
          data-line={i + 1}
        />
        {different ? highlightChange(line, ref ?? "") : line}
        {newline ? "\n" : ""}
      </span>
    );
  });
}

function highlightChange(line: string, other: string) {
  const a = Array.from(line),
    b = Array.from(other);
  const limit = Math.min(a.length, b.length);
  let left = 0,
    right = 0;
  while (left < limit && a[left] === b[left]) left++;
  while (
    right < limit - left &&
    a[a.length - right - 1] === b[b.length - right - 1]
  )
    right++;
  return (
    <>
      {a.slice(0, left).join("")}
      <mark>{a.slice(left, a.length - right).join("")}</mark>
      {a.slice(a.length - right).join("")}
    </>
  );
}

const ConsoleBlock = memo(function ConsoleBlock({
  label,
  text,
  empty,
  showSpaces,
  input,
  compare,
  control,
}: {
  label: string;
  text: string;
  empty: string;
  showSpaces: boolean;
  input?: boolean;
  compare?: string;
  control?: ReactNode;
}) {
  // Only the original string is selectable. Generated markers have no text
  // nodes and never enter the clipboard or the accessibility tree.
  return (
    <section
      className={input ? "zoj-sample-input" : "zoj-sample-output"}
      data-multiline={
        input && (text.length > 42 || text.slice(0, -1).includes("\n"))
      }
    >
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
            {input ? <span>{text}</span> : outputLines(text, compare)}
            {/* A real line box keeps the final newline in browser selections. */}
            {text.endsWith("\n") && <br aria-hidden="true" />}
          </span>
        ) : (
          <span className="zoj-sample-empty">{empty}</span>
        )}
      </pre>
      {control}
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
    icon?: ReactNode;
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
  const [consoleOpen, setConsoleOpen] = useState(true);
  const consoleId = useId();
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
    if (!el || !consoleOpen) return;
    const first =
      (selection &&
        el.querySelector<HTMLElement>('[data-example="' + selection + '"]')) ||
      el.querySelector<HTMLElement>(".zoj-sample-diagnostic");
    if (!first) el.scrollTop = el.scrollHeight;
    else {
      el.scrollLeft = 0;
      el.scrollTop = Math.max(0, first.offsetTop - 30);
    }
  }, [log, open, consoleOpen, selection]);

  async function start() {
    setOpen(true);
    setConsoleOpen(true);
    if (current.current || disabled) return;
    const control = new AbortController();
    const { signal } = control;
    current.current = control;
    const began = performance.now();
    const record = (line: string, diagnostic?: string, index?: number) => {
      if (diagnostic) setConsoleOpen(true);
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
          if (data.status === "system_error") setConsoleOpen(true);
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
        setConsoleOpen(true);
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
  const compare = result?.status === "wrong_answer" && !result.truncated;
  const tabs = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = tabs.current;
    const item = box?.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    if (!box || !item) return;
    const left = item.offsetLeft;
    if (left < box.scrollLeft) box.scrollLeft = left;
    else if (left + item.offsetWidth > box.scrollLeft + box.clientWidth)
      box.scrollLeft = left + item.offsetWidth - box.clientWidth;
  }, [index, open, pairs.length]);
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
          className={
            pairs.some(({ output }) => /[^\n]{46}/.test(output))
              ? "zoj-sample-dialog zoj-sample-wide"
              : "zoj-sample-dialog"
          }
          onClose={() => setOpen(false)}
          icon={<Icon name="console" />}
          footer={
            <>
              <button
                type="button"
                className="zoj-sample-toggle"
                aria-expanded={consoleOpen}
                aria-controls={consoleId}
                onClick={() => {
                  setConsoleOpen(!consoleOpen);
                  if (!consoleOpen)
                    window.requestAnimationFrame?.(() =>
                      logBox.current?.parentElement?.scrollIntoView({
                        block: "nearest",
                      }),
                    );
                }}
              >
                <Icon name="console" /> 콘솔{" "}
                <Icon name={consoleOpen ? "down" : "up"} />
              </button>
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
            </>
          }
        >
          <div className="zoj-sample">
            {changed && (
              <small role="status">코드 또는 언어가 변경되었습니다.</small>
            )}
            {failure && <div role="alert">{failure}</div>}
            {status === "compile_error" && (
              <div role="status" data-result="failed">
                <Icon name="failed" /> 컴파일 오류
              </div>
            )}
            {(!pairs.length || status === "compile_error") && busy && (
              <div role="status">
                {labels[status || "waiting"] ?? "실행 중"}
              </div>
            )}
            {pairs.length > 0 && status !== "compile_error" && (
              <div className="zoj-sample-summary">
                <div
                  className="zoj-sample-list"
                  ref={tabs}
                  role="group"
                  aria-label="예제별 결과"
                >
                  {pairs.map((_, i) => {
                    const item = byIndex.get(i + 1);
                    const label = "예제 " + (i + 1);
                    return (
                      <button
                        type="button"
                        key={i}
                        aria-label={[
                          label,
                          resultLabel(item, busy),
                          item && metrics(item),
                        ]
                          .filter(Boolean)
                          .join(", ")}
                        aria-pressed={index === i + 1}
                        onClick={() => {
                          select(i + 1);
                          if (item?.error) setConsoleOpen(true);
                        }}
                      >
                        <span data-result={tone(item)}>
                          <Icon name={tone(item)} />
                        </span>
                        {label}
                      </button>
                    );
                  })}
                </div>
                <div className="zoj-sample-count" role="status">
                  {pairs.length <= 16 && (
                    <span className="zoj-sample-meter" aria-hidden="true">
                      {pairs.map((_, i) => (
                        <i key={i} data-result={tone(byIndex.get(i + 1))} />
                      ))}
                    </span>
                  )}
                  {busy ? (labels[status || "waiting"] ?? "실행 중") : null}
                  <b>
                    {cases.filter((r) => r.status === "accepted").length} /{" "}
                    {pairs.length}
                  </b>{" "}
                  일치
                </div>
              </div>
            )}
            {pair && status !== "compile_error" && (
              <div className="zoj-sample-detail" key={index}>
                <div className="zoj-sample-heading">
                  <h3 data-result={tone(result)}>
                    <Icon name={tone(result)} />
                    <span className="zoj-sample-case">예제 {index}</span>
                    {resultLabel(result, busy)}
                  </h3>
                  <div className="zoj-sample-usage">
                    {result?.runtime_ms != null && (
                      <span>
                        <Icon name="timer" />
                        {result.runtime_ms.toLocaleString("ko-KR")} ms
                      </span>
                    )}
                    {result?.memory_kb != null && (
                      <span>
                        <Icon name="memory" />
                        {result.memory_kb.toLocaleString("ko-KR")} KiB
                      </span>
                    )}
                  </div>
                </div>
                <div className="zoj-sample-data">
                  <ConsoleBlock
                    input
                    label="입력"
                    text={pair.input}
                    empty="입력 없음"
                    showSpaces={showSpaces}
                    control={
                      <button
                        type="button"
                        className="zoj-sample-spaces"
                        aria-pressed={showSpaces}
                        onClick={() => setShowSpaces(!showSpaces)}
                      >
                        <Icon name="space" />
                        공백 표시
                      </button>
                    }
                  />
                  <div
                    className="zoj-sample-compare"
                    data-long={
                      /[^\n]{25}/.test(pair.output) ||
                      /[^\n]{25}/.test(result?.output ?? "")
                    }
                  >
                    <ConsoleBlock
                      label="예상 출력"
                      text={pair.output}
                      empty="빈 출력"
                      showSpaces={showSpaces}
                      compare={compare ? result?.output : undefined}
                    />
                    <ConsoleBlock
                      label="실행 출력"
                      text={result?.output ?? ""}
                      empty={
                        result ? "빈 출력" : busy ? "결과 대기 중" : "미실행"
                      }
                      showSpaces={showSpaces}
                      compare={compare ? pair.output : undefined}
                    />
                  </div>
                </div>
                {result?.truncated && (
                  <small>출력이 길어 앞부분만 표시합니다.</small>
                )}
              </div>
            )}
            <section
              id={consoleId}
              className="zoj-sample-terminal"
              hidden={!consoleOpen}
              data-priority={diagnostics.length > 0 || !!failure}
            >
              <header>
                <Icon name="console" />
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
              </div>
            </section>
          </div>
        </Dialog>
      )}
    </>
  );
}
