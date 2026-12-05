import { ACTIVE_LANGUAGES, type ActiveLanguage } from "./catalog.js";
export type JudgeLanguage = ActiveLanguage;
export const LANGUAGE_TIME_ADJUSTMENTS: Partial<
  Record<JudgeLanguage, { multiplier: number; bonusMs: number }>
> = Object.fromEntries(
  ACTIVE_LANGUAGES.filter(
    (profile) => profile.timeMultiplier !== 1 || profile.timeBonusMs !== 0,
  ).map((profile) => [
    profile.id,
    { multiplier: profile.timeMultiplier, bonusMs: profile.timeBonusMs },
  ]),
);
export const LANGUAGE_MEMORY_ADJUSTMENTS: Partial<
  Record<JudgeLanguage, { multiplier: number; bonusMb: number }>
> = Object.fromEntries(
  ACTIVE_LANGUAGES.filter(
    (profile) => profile.memoryMultiplier !== 1 || profile.memoryBonusMb !== 0,
  ).map((profile) => [
    profile.id,
    { multiplier: profile.memoryMultiplier, bonusMb: profile.memoryBonusMb },
  ]),
);
