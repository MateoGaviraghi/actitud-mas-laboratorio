export const LOCALE = 'es-AR' as const;
export const TIMEZONE = 'America/Argentina/Cordoba' as const;
export const CURRENCY = 'ARS' as const;

export const PDF_SIGNED_URL_TTL_SECONDS = 15 * 60;
export const MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024;

export const SPECIAL_NBU_CODES = {
  ACTO_BIOQUIMICO: '660001',
  URGENCIA: '661200',
  ABC: '662001',
  ACTO_ADMIN_A: '662002',
  ACTO_ADMIN_B: '662003',
} as const;
