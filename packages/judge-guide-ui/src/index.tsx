import JudgeLanguageReference from "./components/JudgeLanguageReference.js";
import JudgeTimeReference from "./components/JudgeTimeReference.js";
import JudgeMemoryReference from "./components/JudgeMemoryReference.js";
import JudgeVerdictReference from "./components/JudgeVerdictReference.js";

export {
  JudgeLanguageReference,
  JudgeTimeReference,
  JudgeMemoryReference,
  JudgeVerdictReference,
};
export { JudgeHardwareSpecs } from "./components/JudgeHardwareSpecs.js";
export {
  judgeTimeBenchmark,
  estimateTimeBudget,
  type TimeComplexity,
} from "./data/judgeTimeBenchmark.js";
export { judgeTimeSources } from "./data/judgeTimeSources.js";
export { judgeMemoryBenchmark } from "./data/judgeMemoryBenchmark.js";
export { judgeInfrastructure } from "./data/judgeInfrastructure.js";

/** Each service retains its page title, navigation and service-specific guide. */
export function JudgeGuideCommon() {
  return (
    <>
      <JudgeLanguageReference />
      <JudgeTimeReference />
      <JudgeMemoryReference />
      <JudgeVerdictReference />
    </>
  );
}
