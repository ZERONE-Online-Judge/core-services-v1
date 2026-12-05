import { ExperienceReveal } from "./ExperienceReveal.js";
import {
  LANGUAGE_MEMORY_ADJUSTMENTS,
  LANGUAGE_TIME_ADJUSTMENTS,
} from "../resourcePolicy.js";
import { ACTIVE_LANGUAGES } from "../catalog.js";
const languages = ACTIVE_LANGUAGES;

const exampleBaseSeconds = 1;
const exampleBaseMemoryMib = 256;

function JudgeLanguageReferenceContent() {
  return (
    <section
      className="experience-container experience-section"
      id="judge-languages"
    >
      <ExperienceReveal>
        <div className="experience-section-heading">
          <div>
            <p className="experience-eyebrow">SUPPORTED LANGUAGES</p>
            <h2>지원 언어와 버전</h2>
          </div>
          <p>
            언어별 실행 환경과 시간·메모리 제한이 적용되는 방식을 확인하세요.
          </p>
        </div>
        <div
          className="zoj-horizontal-scroll"
          role="region"
          aria-label="지원 언어와 시간·메모리 제한 보정 표"
          tabIndex={0}
        >
          <table className="judge-language-table">
            <caption className="sr-only">
              지원 언어 {languages.length}종의 실행 환경과 시간·메모리 제한 자동
              보정
            </caption>
            <thead>
              <tr>
                <th scope="col">언어</th>
                <th scope="col">시간 제한 자동 보정</th>
                <th scope="col">메모리 제한 자동 보정</th>
                <th scope="col">컴파일러·런타임 버전</th>
                <th scope="col">컴파일 및 실행 방식</th>
              </tr>
            </thead>
            <tbody>
              {languages.map((language) => {
                const time = LANGUAGE_TIME_ADJUSTMENTS[language.id];
                const memory = LANGUAGE_MEMORY_ADJUSTMENTS[language.id];
                const timeFormula = time
                  ? `기본 시간 × ${time.multiplier} + ${time.bonusMs / 1000}초`
                  : "기본 시간 그대로";
                const memoryFormula = memory
                  ? `기본 메모리 × ${memory.multiplier} + ${memory.bonusMb} MiB`
                  : "기본 메모리 그대로";
                const exampleSeconds = time
                  ? exampleBaseSeconds * time.multiplier + time.bonusMs / 1000
                  : exampleBaseSeconds;
                const exampleMemoryMib = memory
                  ? exampleBaseMemoryMib * memory.multiplier + memory.bonusMb
                  : exampleBaseMemoryMib;
                return (
                  <tr key={language.id}>
                    <th scope="row">{language.label}</th>
                    <td className="judge-language-adjustment">
                      <strong>{timeFormula}</strong>
                      <small>
                        기본 {exampleBaseSeconds}초 → {exampleSeconds}초
                      </small>
                    </td>
                    <td className="judge-language-adjustment">
                      <strong>{memoryFormula}</strong>
                      <small>
                        기본 {exampleBaseMemoryMib} MiB → {exampleMemoryMib} MiB
                      </small>
                    </td>
                    <td>{language.version}</td>
                    <td>
                      <span>{language.compileCommand}</span>
                      <br />
                      <span>{language.runCommand}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="judge-section-footnote">
          시간과 메모리는 각각 테스트별 제한, 언어별 직접 설정값, 자동 보정
          순으로 적용합니다. 자동 보정을 끈 언어는 따로 지정한 제한이 없으면
          문제의 기본 제한을 사용합니다. 문제 화면에 MB로 표시된 메모리 값은
          채점 시 MiB 단위로 적용됩니다.
        </p>
        <p className="judge-section-footnote">
          문제마다 허용 언어가 다를 수 있어요. 실제 제출 화면에서 선택 가능한
          언어를 확인하세요. 이전 실행 환경의 제출 기록은 코드와 결과를 열람할
          수 있지만 재채점할 수 없습니다. 에디터의 기존 자료는 현재 지원
          환경으로 이관되며 다시 검증해야 합니다.
        </p>
        <p className="judge-section-footnote">
          컴파일·실행 명령과 자동 보정은 BOJ 공개 기준을 따릅니다. ZOJ 추가
          언어와 Kotlin의 공개 OpenJDK 사용, JVM의 동적 힙 제한은 별도
          적용합니다. Java·Kotlin의 $JVM_OPTS에는 문제의 유효 메모리 제한에 맞춰
          계산한 힙과 실행 설정이 들어갑니다. 전체 메모리 M(MiB)에서
          reserve=min((M+1)//2,max(64,(M+3)//4))를 남기고 힙은
          max(1,M−reserve)MiB로 제한합니다. UTF-8·SerialGC·스택 512MiB
          (-Xss512m)와 CPU 1개(-XX:ActiveProcessorCount=1) 설정도 적용합니다.
        </p>
      </ExperienceReveal>
    </section>
  );
}

export default function JudgeLanguageReference() {
  return (
    <div
      className="zoj-judge-guide public-experience judge-experience"
      data-zoj-judge-section="languages"
      data-zoj-judge-version="1.1.1"
    >
      <JudgeLanguageReferenceContent />
    </div>
  );
}
