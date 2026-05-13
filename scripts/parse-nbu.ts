/**
 * NBU catalog parser — converts the three source PDFs into a normalized JSON
 * that `pnpm db:seed` (Phase 1) loads into the `practice` table.
 *
 * Source PDFs (place under ./nbu-source/):
 *   - anexo-2023.pdf
 *   - anexo-2024.pdf
 *   - NBU-2012-act-2016.pdf
 *
 * Output: ./scripts/nbu-catalog.json
 *
 * Run: pnpm tsx scripts/parse-nbu.ts
 *
 * Status: PARSER IS A SKELETON. The actual PDF parsing logic needs to be
 * implemented once we have the source PDFs in `./nbu-source/`. The shape
 * below is the contract Phase 1's seed script consumes.
 *
 * Implementation hints when wiring the real parser:
 *   - `pdf-parse` for raw text extraction.
 *   - Tables in the NBU PDFs are predictable column-aligned text — a regex
 *     per known section (Hematología, Química Clínica, …) works.
 *   - Special acts (660001, 661200, 662001, 662002, 662003) deserve a manual
 *     pass to set is_special_act = true.
 *   - Reference value templates live in a separate clinical table — Phase 2.
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { z } from 'zod';

import { SPECIAL_NBU_CODES } from '@lab/shared/constants';

const practiceShape = z.object({
  nbuCode: z.string().regex(/^\d{6}$/),
  name: z.string().min(1),
  shortName: z.string().optional(),
  section: z.string().optional(),
  units: z.string().regex(/^\d+(\.\d{1,2})?$/),
  requiresAuthorization: z.boolean().default(false),
  isSpecialAct: z.boolean().default(false),
});

const catalogShape = z.object({
  generatedAt: z.string().datetime(),
  sources: z.array(z.string()),
  practices: z.array(practiceShape),
});

type Practice = z.infer<typeof practiceShape>;

const SPECIAL_CODES = new Set<string>(Object.values(SPECIAL_NBU_CODES));

/**
 * STUB — replace with the real PDF parsing when the source files arrive.
 */
function parseNbuPdf(_path: string): Practice[] {
  return [];
}

function markSpecialActs(practices: Practice[]): Practice[] {
  return practices.map((p) => ({
    ...p,
    isSpecialAct: SPECIAL_CODES.has(p.nbuCode),
  }));
}

function main(): void {
  const sourceDir = resolve(__dirname, 'nbu-source');
  const sources = ['anexo-2023.pdf', 'anexo-2024.pdf', 'NBU-2012-act-2016.pdf'];

  const all: Practice[] = sources.flatMap((file) => parseNbuPdf(resolve(sourceDir, file)));
  const normalized = markSpecialActs(all);
  const seen = new Set<string>();
  const unique = normalized.filter((p) => {
    if (seen.has(p.nbuCode)) return false;
    seen.add(p.nbuCode);
    return true;
  });

  const catalog = catalogShape.parse({
    generatedAt: new Date().toISOString(),
    sources,
    practices: unique,
  });

  const outPath = resolve(__dirname, 'nbu-catalog.json');
  writeFileSync(outPath, JSON.stringify(catalog, null, 2), 'utf-8');

  // biome-ignore lint/suspicious/noConsoleLog: script output
  console.log(`Wrote ${unique.length} practices → ${outPath}`);
}

main();
