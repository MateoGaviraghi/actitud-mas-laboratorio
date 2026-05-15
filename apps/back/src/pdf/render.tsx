import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { renderToBuffer } from '@react-pdf/renderer';

import type { Db } from '@/db/client';
import { getLabConfig } from '@/db/queries/lab-config';
import type { OrderPractice } from '@/db/schema/order-practice';
import type { Result } from '@/db/schema/result';

import { type InformeData, InformeTemplate } from './templates/informe';

export type RenderInformeInput = {
  order: {
    id: number;
    protocolNumber: number;
    orderDate: Date;
    diagnosis: string | null;
    insuranceAffiliateNumber: string | null;
    referringDoctorName: string | null;
    referringDoctorMp: string | null;
    pdfReportIssuedAt?: Date | null;
  };
  patient: {
    firstName: string;
    lastName: string;
    dni: string;
    sex: 'F' | 'M' | 'X' | null;
    birthDate: Date;
  };
  insurer: { name: string };
  lines: OrderPractice[];
  results: Array<{ result: Result | null; line: { id: number } }>;
  signedBy: { name: string; role: 'admin' | 'recepcion' | 'bioquimico' };
  draft?: boolean;
};

function formatDate(d: Date): string {
  return d.toLocaleDateString('es-AR', { timeZone: 'America/Argentina/Cordoba' });
}

function formatDateTime(d: Date): string {
  return d.toLocaleString('es-AR', {
    timeZone: 'America/Argentina/Cordoba',
    hour12: false,
  });
}

function ageString(birth: Date): string {
  const diffMs = Date.now() - birth.getTime();
  const years = Math.floor(diffMs / (365.2425 * 24 * 60 * 60 * 1000));
  return `${years} años`;
}

function formatRange(low: string | null, high: string | null, unit: string | null): string | null {
  if (!low && !high) return null;
  const a = low ?? '−∞';
  const b = high ?? '+∞';
  const u = unit ? ` ${unit}` : '';
  return `${a} – ${b}${u}`;
}

function loadLogo(): string | null {
  // Logo is bundled with the lab-back container under /workspace/lab-back/public.
  // In dev, process.cwd() points to the repo root and the file lives there.
  const candidates = [
    resolve(process.cwd(), 'public', 'lab-logo.jpg'),
    resolve(process.cwd(), '..', 'lab-front', 'public', 'lab-logo.jpg'),
  ];
  for (const p of candidates) {
    if (existsSync(p)) {
      try {
        const buf = readFileSync(p);
        return `data:image/jpeg;base64,${buf.toString('base64')}`;
      } catch {
        // fall through
      }
    }
  }
  return null;
}

export async function renderInformePdf(db: Db, input: RenderInformeInput): Promise<Buffer> {
  const lab = await getLabConfig(db);
  if (!lab) throw new Error('lab_config row not found.');

  // Logo precedence: lab_config.logo_url (admin-managed) → bundled fallback.
  // @react-pdf supports remote URLs as `src` directly, so we pass it through.
  const logoSrc = lab.logoUrl || loadLogo();
  const resultsByLineId = new Map(input.results.map((r) => [r.line.id, r.result]));

  const data: InformeData = {
    lab: {
      legalName: lab.legalName,
      cuit: lab.cuit,
      address: lab.streetAddress,
      cityProvince: `${lab.city}, ${lab.province}`,
      phone: lab.phone,
      email: lab.email,
      logoSrc,
    },
    protocol: {
      number: String(input.order.protocolNumber).padStart(8, '0'),
      orderDate: formatDate(input.order.orderDate),
      issuedAt: formatDateTime(input.order.pdfReportIssuedAt ?? new Date()),
    },
    patient: {
      fullName: `${input.patient.lastName}, ${input.patient.firstName}`,
      dni: input.patient.dni,
      sex: input.patient.sex,
      age: ageString(input.patient.birthDate),
      birthDate: formatDate(input.patient.birthDate),
    },
    insurer: {
      name: input.insurer.name,
      affiliateNumber: input.order.insuranceAffiliateNumber,
    },
    doctor: {
      name: input.order.referringDoctorName,
      mp: input.order.referringDoctorMp,
      diagnosis: input.order.diagnosis,
    },
    results: input.lines
      .filter((l) => l.includeInReport && l.practiceId != null)
      .map((line) => {
        const r = resultsByLineId.get(line.id);
        const value = r?.valueNumeric != null ? r.valueNumeric.toString() : (r?.valueText ?? '');
        return {
          nbuCode: line.nbuCodeSnapshot,
          name: line.nameSnapshot,
          value,
          unit: r?.unit ?? null,
          range: r ? formatRange(r.referenceRangeLow, r.referenceRangeHigh, r.unit) : null,
          flag: r?.flag ?? null,
          methodology: r?.methodology ?? null,
          notes: r?.notes ?? null,
        };
      }),
    signedBy: {
      name: input.signedBy.name,
      matricula: lab.signingProfessionalMp
        ? lab.signingProfessionalMp.startsWith('M.P.')
          ? lab.signingProfessionalMp
          : `M.P. ${lab.signingProfessionalMp}`
        : null,
    },
    draft: input.draft ?? false,
  };

  return renderToBuffer(<InformeTemplate data={data} />);
}
