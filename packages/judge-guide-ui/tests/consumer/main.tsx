import { createRoot } from "react-dom/client";
import {
  JudgeGuideCommon,
  judgeTimeBenchmark,
  judgeMemoryBenchmark,
  judgeTimeSources,
  judgeInfrastructure,
  estimateTimeBudget,
  type TimeComplexity,
} from "@zoj/judge-guide-ui";
import "@zoj/judge-guide-ui/styles.css";
const complexity: TimeComplexity = "quadratic";
if (
  !estimateTimeBudget(judgeTimeBenchmark.cases[0], complexity, 10000) ||
  judgeMemoryBenchmark.measurementCount !== 264 ||
  Object.keys(judgeTimeSources).length !== 132 ||
  judgeInfrastructure.host.physical_cores !== 64
)
  throw new Error("Guide contract mismatch");
createRoot(document.getElementById("root")!).render(<JudgeGuideCommon />);
