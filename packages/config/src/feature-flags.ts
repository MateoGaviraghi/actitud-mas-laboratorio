export const FEATURE_FLAGS = {
  EMAIL_PDF_TO_PATIENT: false,
  COMMAND_PALETTE: false,
} as const;

export type FeatureFlag = keyof typeof FEATURE_FLAGS;

export function isEnabled(flag: FeatureFlag): boolean {
  return FEATURE_FLAGS[flag];
}
