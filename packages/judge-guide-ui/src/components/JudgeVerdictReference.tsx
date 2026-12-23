import { useState } from "react";
import InterfaceIcon from "./InterfaceIcon.js";
import { ExperienceReveal } from "./ExperienceReveal.js";
import {
  submissionStatusLabel,
  submissionStatusTone,
} from "../verdictPolicy.js";

const verdicts = [
  {
    status: "accepted",
    short: "AC",
    title: "등록된 테스트를 모두 통과했습니다.",
    description:
      "문제의 출력 조건과 자원 제한을 만족했습니다. 등록된 테스트에 대한 정답 판정이에요.",
    next: "다른 문제를 선택해 제출할 수 있습니다.",
    visual: [
      { text: "테스트 01  ", icon: "check" },
      { text: "테스트 02  ", icon: "check" },
      { text: "테스트 03  ", icon: "check" },
    ],
  },
  {
    status: "wrong_answer",
    short: "WA",
    title: "출력이 정답 조건과 달라요.",
    description:
      "예제는 맞아도 다른 입력에서 실패할 수 있어요. 경계값, 중복, 정렬 조건과 자료형 범위를 살펴보세요.",
    next: "작은 입력을 직접 만들어 기대한 답과 비교해 보세요.",
    visual: ["입력         2 3", "기대 출력    5", "내 출력      -1"],
  },
  {
    status: "compile_error",
    short: "CE",
    title: "컴파일에 실패했습니다.",
    description:
      "컴파일 단계의 오류입니다. 선택한 언어와 문법, 라이브러리 사용을 확인해 주세요.",
    next: "표시된 컴파일 메시지에서 오류 위치를 확인하세요.",
    visual: ["int answer = 5", "              ^", "error: expected ;"],
  },
  {
    status: "runtime_error",
    short: "RE",
    title: "실행 도중 프로그램이 비정상 종료됐습니다.",
    description:
      "배열 범위 초과, 0으로 나누기, 처리하지 않은 예외 등을 확인해 보세요.",
    next: "최소·최대 입력에서도 정상 종료하는지 살펴보세요.",
    visual: [
      "배열 크기     3",
      "유효 인덱스   0  1  2",
      { text: "접근 위치     3  ", icon: "close" },
    ],
  },
  {
    status: "time_limit_exceeded",
    short: "TLE",
    title: "실행 시간 제한을 초과했습니다.",
    description:
      "입력이 커질 때 반복 횟수가 얼마나 늘어나는지 확인해요. 무한 반복이나 느린 입출력도 원인이 됩니다.",
    next: "문제와 언어에 적용되는 시간 제한을 확인하세요.",
    visual: [
      { text: "실행 시작     ", icon: "arrowRight" },
      "시간 제한     ┃",
      "제한 도달 → 실행 중단",
    ],
  },
  {
    status: "memory_limit_exceeded",
    short: "MLE",
    title: "메모리 제한을 초과했습니다.",
    description:
      "큰 배열, 너무 많은 객체, 깊은 재귀처럼 메모리가 늘어나는 부분을 찾아보세요.",
    next: "최대 입력 기준으로 자료구조 크기를 계산해 보세요.",
    visual: [
      "배열 + 객체 + 실행 환경",
      { text: "", icon: "memory" },
      "메모리 제한 초과",
    ],
  },
  {
    status: "output_limit_exceeded",
    short: "OLE",
    title: "출력한 데이터가 너무 많아요.",
    description:
      "출력량이 허용 범위를 넘었습니다. 디버그 출력이나 끝나지 않는 출력 반복문을 확인해 주세요.",
    next: "문제에서 요구한 내용만 출력해 주세요.",
    visual: ["debug: 1", "debug: 2", "debug: … → 출력 제한"],
  },
  {
    status: "output_format_error",
    short: "WA · 형식",
    title: "출력 형식을 확인해 주세요.",
    description:
      "공용 제출 채점에서는 출력 형식이 잘못된 경우도 오답(WA)으로 처리해요. 줄바꿈·공백·요구 형식을 확인하세요.",
    next: "문제의 출력 설명과 채점 메시지를 함께 확인하세요.",
    visual: [
      "요구 형식     YES",
      "내 출력       Answer: YES",
      "불필요한 문구 확인",
    ],
  },
  {
    status: "system_error",
    short: "SYSTEM",
    title: "채점 시스템 오류가 발생했습니다.",
    description:
      "풀이가 틀렸다는 뜻은 아닙니다. 채점 환경이나 문제 자료를 운영자가 확인해야 해요.",
    next: "문의에서 제출 번호와 오류 메시지를 함께 전달해 주세요.",
    visual: [
      { text: "코드 접수     ", icon: "check" },
      { text: "채점 처리     ", icon: "alert" },
      "운영자 확인 필요",
    ],
  },
] as const;

const displayVerdict = (status: string) =>
  status === "output_format_error" ? "wrong_answer" : status;

function VerdictBadge({ status }: { status: string }) {
  return (
    <span
      className={`judge-demo-badge is-${submissionStatusTone(displayVerdict(status))}`}
    >
      {submissionStatusLabel(displayVerdict(status))}
    </span>
  );
}

function VerdictReferenceContent() {
  const [selected, setSelected] = useState(0);
  const verdict = verdicts[selected];
  return (
    <section className="experience-soft-section" id="judge-verdicts">
      <div className="experience-container experience-section">
        <ExperienceReveal>
          <div className="experience-section-heading">
            <div>
              <p className="experience-eyebrow">판정 확인</p>
              <h2>채점 판정의 의미</h2>
            </div>
            <p>판정을 고르면 의미와 다음에 확인할 것이 보여요.</p>
          </div>
          <div className="judge-verdict-layout">
            <div
              className="judge-verdict-options"
              role="group"
              aria-label="채점 결과 종류"
            >
              {verdicts.map((item, index) => (
                <button
                  type="button"
                  key={item.status}
                  aria-pressed={selected === index}
                  onClick={() => setSelected(index)}
                >
                  <span>{item.short}</span>
                  {submissionStatusLabel(displayVerdict(item.status))}
                  <i aria-hidden="true">
                    <InterfaceIcon name="arrowUpRight" />
                  </i>
                </button>
              ))}
            </div>
            <div
              className={`judge-verdict-detail is-${submissionStatusTone(displayVerdict(verdict.status))}`}
              aria-live="polite"
            >
              <VerdictBadge status={verdict.status} />
              <div key={verdict.status} className="judge-animate-in">
                <h3>{verdict.title}</h3>
                <p>{verdict.description}</p>
                <pre className="judge-verdict-visual">
                  <code>
                    {verdict.visual.map((line, index) => (
                      <span key={index}>
                        {typeof line === "string" ? (
                          line
                        ) : (
                          <>
                            {line.text}
                            <InterfaceIcon
                              name={line.icon}
                              size={16}
                              width={
                                line.icon === "arrowRight"
                                  ? 90
                                  : line.icon === "memory"
                                    ? 126
                                    : 16
                              }
                              preserveAspectRatio="none"
                            />
                          </>
                        )}
                        {index < verdict.visual.length - 1 ? "\n" : ""}
                      </span>
                    ))}
                  </code>
                </pre>
                <span className="judge-small-label">확인 사항</span>
                <p className="judge-verdict-next">{verdict.next}</p>
              </div>
              <p className="judge-card-caption">
                입력·출력과 메시지는 이해를 돕는 예시입니다.
              </p>
            </div>
          </div>
        </ExperienceReveal>
      </div>
    </section>
  );
}

export default function JudgeVerdictReference() {
  return (
    <div
      className="zoj-judge-guide public-experience judge-experience"
      data-zoj-judge-section="verdicts"
      data-zoj-judge-version="1.1.7"
    >
      <VerdictReferenceContent />
    </div>
  );
}
