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
  estimateTimeBudget,
  type TimeComplexity,
} from "./data/judgeTimeBenchmark.js";
export { currentJudgeTimeBenchmark as judgeTimeBenchmark } from "./data/currentJudgeTimeBenchmark.js";
export { currentJudgeTimeSources as judgeTimeSources } from "./data/currentJudgeTimeSources.js";
export { judgeTimeBenchmark as historicalJudgeTimeBenchmark } from "./data/judgeTimeBenchmark.js";
export { judgeTimeSources as historicalJudgeTimeSources } from "./data/judgeTimeSources.js";
export { currentJudgeMemoryBenchmark as judgeMemoryBenchmark } from "./data/currentJudgeMemoryBenchmark.js";
export { judgeMemoryBenchmark as historicalJudgeMemoryBenchmark } from "./data/judgeMemoryBenchmark.js";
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

export {
  ACTIVE_LANGUAGES,
  ACTIVE_LANGUAGE_IDS,
  LANGUAGE_PROFILES,
  CATALOG_ID,
  CATALOG_DIGEST,
  languageProfile,
  languageLabel,
  sourceExtension,
  languagesForFilename,
  inferSourceLanguage,
  isActiveLanguage,
  type ActiveLanguage,
} from "./catalog.js";
