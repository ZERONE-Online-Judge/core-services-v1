export type JudgeLanguage =
  | "c99"
  | "cpp17"
  | "python311"
  | "python313"
  | "pypy3"
  | "java8"
  | "kotlin";

export const LANGUAGE_TIME_ADJUSTMENTS: Partial<
  Record<JudgeLanguage, { multiplier: number; bonusMs: number }>
> = {
  java8: { multiplier: 2, bonusMs: 1000 },
  python311: { multiplier: 3, bonusMs: 2000 },
  python313: { multiplier: 3, bonusMs: 2000 },
  pypy3: { multiplier: 3, bonusMs: 2000 },
  kotlin: { multiplier: 2, bonusMs: 1000 },
};

export const LANGUAGE_MEMORY_ADJUSTMENTS: Partial<
  Record<JudgeLanguage, { multiplier: number; bonusMb: number }>
> = {
  java8: { multiplier: 2, bonusMb: 16 },
  python311: { multiplier: 2, bonusMb: 32 },
  python313: { multiplier: 2, bonusMb: 32 },
  pypy3: { multiplier: 2, bonusMb: 128 },
  kotlin: { multiplier: 2, bonusMb: 16 },
};
