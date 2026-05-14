import { Document, Image, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import type { ReactElement } from 'react';

const PALETTE = {
  ink: '#0f172a',
  inkMuted: '#475569',
  inkSubtle: '#94a3b8',
  brand: '#1e3a5f',
  brandSoft: '#e8eef5',
  border: '#cbd5e1',
  borderSubtle: '#e2e8f0',
  alt: '#f8fafc',
  warning: '#b45309',
  danger: '#b91c1c',
  success: '#15803d',
};

const styles = StyleSheet.create({
  page: {
    paddingTop: 32,
    paddingBottom: 60,
    paddingHorizontal: 36,
    fontSize: 10,
    color: PALETTE.ink,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
    borderBottomWidth: 2,
    borderBottomColor: PALETTE.brand,
    marginBottom: 16,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logo: { width: 52, height: 52, objectFit: 'contain' },
  labBrand: { marginLeft: 12 },
  labName: { fontSize: 16, fontWeight: 700, color: PALETTE.brand, letterSpacing: -0.3 },
  labTagline: {
    fontSize: 9,
    color: PALETTE.inkMuted,
    marginTop: 2,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  labMeta: { fontSize: 8.5, color: PALETTE.inkMuted, marginTop: 1 },
  headerRight: { alignItems: 'flex-end' },
  protocolBadge: {
    backgroundColor: PALETTE.brand,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 4,
    color: '#ffffff',
  },
  protocolNumber: { fontSize: 14, fontWeight: 700, color: '#ffffff', letterSpacing: 0.5 },
  protocolLabel: {
    fontSize: 7,
    color: '#ffffff',
    textTransform: 'uppercase',
    letterSpacing: 1,
    opacity: 0.85,
    marginBottom: 1,
  },
  protocolDate: { fontSize: 9, color: PALETTE.inkMuted, marginTop: 5 },
  section: { marginBottom: 14 },
  sectionTitle: {
    fontSize: 9,
    fontWeight: 700,
    color: PALETTE.brand,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  infoCard: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: PALETTE.alt,
    borderWidth: 0.6,
    borderColor: PALETTE.borderSubtle,
    borderRadius: 4,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  infoBlock: { width: '50%', marginVertical: 3 },
  infoLabel: {
    fontSize: 7.5,
    color: PALETTE.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 1,
  },
  infoValue: { fontSize: 10, color: PALETTE.ink },
  table: { borderWidth: 0.6, borderColor: PALETTE.border, borderRadius: 4, overflow: 'hidden' },
  tableHead: {
    flexDirection: 'row',
    backgroundColor: PALETTE.brand,
    paddingVertical: 7,
    paddingHorizontal: 8,
  },
  th: {
    color: '#ffffff',
    fontSize: 7.5,
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  tableRow: {
    flexDirection: 'row',
    borderTopWidth: 0.4,
    borderTopColor: PALETTE.borderSubtle,
    paddingVertical: 7,
    paddingHorizontal: 8,
    alignItems: 'flex-start',
  },
  tableRowAlt: { backgroundColor: PALETTE.alt },
  cell: { fontSize: 9.5, color: PALETTE.ink },
  cellMuted: { fontSize: 8.5, color: PALETTE.inkMuted },
  colName: { flex: 3.4, paddingRight: 6 },
  colValue: { flex: 1.3, textAlign: 'right', paddingRight: 10 },
  colUnit: { flex: 1, paddingRight: 6 },
  colRange: { flex: 1.8, paddingRight: 6 },
  colFlag: { flex: 1.2, textAlign: 'right' },
  practiceName: { fontSize: 10, color: PALETTE.ink, fontWeight: 600 },
  practiceCode: { fontSize: 7.5, color: PALETTE.inkSubtle, marginTop: 1 },
  flagNormal: { color: PALETTE.success, fontSize: 8.5 },
  flagAbnormal: { color: PALETTE.warning, fontSize: 8.5, fontWeight: 700 },
  flagCritical: { color: PALETTE.danger, fontSize: 8.5, fontWeight: 700 },
  methodLine: { fontSize: 7.5, color: PALETTE.inkMuted, fontStyle: 'italic', marginTop: 2 },
  notesLine: { fontSize: 7.5, color: PALETTE.inkMuted, marginTop: 1 },
  signature: {
    position: 'absolute',
    bottom: 70,
    right: 36,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  signatureBox: {
    width: 220,
    borderTopWidth: 0.8,
    borderTopColor: PALETTE.ink,
    paddingTop: 6,
    alignItems: 'center',
  },
  signatureName: { fontSize: 10, color: PALETTE.ink, fontWeight: 600 },
  signatureMp: { fontSize: 8.5, color: PALETTE.inkMuted, marginTop: 1 },
  signatureRole: {
    fontSize: 7,
    color: PALETTE.inkSubtle,
    marginTop: 3,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  footer: {
    position: 'absolute',
    bottom: 22,
    left: 36,
    right: 36,
    flexDirection: 'row',
    justifyContent: 'space-between',
    fontSize: 7,
    color: PALETTE.inkSubtle,
    borderTopWidth: 0.4,
    borderTopColor: PALETTE.borderSubtle,
    paddingTop: 6,
  },
  footerLeft: { fontSize: 7, color: PALETTE.inkSubtle },
  footerRight: { fontSize: 7, color: PALETTE.inkSubtle },
  watermark: {
    position: 'absolute',
    top: 340,
    left: 0,
    right: 0,
    textAlign: 'center',
    fontSize: 78,
    color: '#0000000a',
    transform: 'rotate(-28deg)',
    fontWeight: 700,
  },
});

export type InformeData = {
  lab: {
    legalName: string;
    cuit: string;
    address: string;
    cityProvince: string;
    phone?: string | null;
    email?: string | null;
    logoSrc?: string | null;
  };
  protocol: { number: string; orderDate: string; issuedAt: string };
  patient: {
    fullName: string;
    dni: string;
    sex: 'F' | 'M' | 'X' | null;
    age: string;
    birthDate: string;
  };
  insurer: { name: string; affiliateNumber: string | null };
  doctor: { name: string | null; mp: string | null; diagnosis: string | null };
  results: Array<{
    nbuCode: string;
    name: string;
    value: string;
    unit: string | null;
    range: string | null;
    flag: 'normal' | 'low' | 'high' | 'critical_low' | 'critical_high' | null;
    methodology: string | null;
    notes: string | null;
  }>;
  signedBy: { name: string; matricula: string | null };
  draft?: boolean;
};

function flagStyle(flag: InformeData['results'][number]['flag']) {
  switch (flag) {
    case 'critical_low':
    case 'critical_high':
      return styles.flagCritical;
    case 'low':
    case 'high':
      return styles.flagAbnormal;
    default:
      return styles.flagNormal;
  }
}

function flagText(flag: InformeData['results'][number]['flag']): string {
  switch (flag) {
    case 'low':
      return 'BAJO';
    case 'high':
      return 'ALTO';
    case 'critical_low':
      return 'CRITICO BAJO';
    case 'critical_high':
      return 'CRITICO ALTO';
    case 'normal':
      return 'Normal';
    default:
      return '-';
  }
}

export function InformeTemplate({ data }: { data: InformeData }): ReactElement {
  return (
    <Document
      title={`Informe ${data.protocol.number} · ${data.patient.fullName}`}
      author={data.lab.legalName}
      subject="Informe de laboratorio bioquímico"
    >
      <Page size="A4" style={styles.page}>
        {data.draft && <Text style={styles.watermark}>BORRADOR</Text>}

        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {data.lab.logoSrc && <Image src={data.lab.logoSrc} style={styles.logo} />}
            <View style={styles.labBrand}>
              <Text style={styles.labName}>{data.lab.legalName}</Text>
              <Text style={styles.labTagline}>Análisis clínicos · Santa Fe</Text>
              <Text style={styles.labMeta}>
                {data.lab.address} · {data.lab.cityProvince}
              </Text>
              {(data.lab.phone || data.lab.email) && (
                <Text style={styles.labMeta}>
                  {data.lab.phone ?? ''}
                  {data.lab.phone && data.lab.email ? ' · ' : ''}
                  {data.lab.email ?? ''}
                </Text>
              )}
              <Text style={styles.labMeta}>CUIT {data.lab.cuit}</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <View style={styles.protocolBadge}>
              <Text style={styles.protocolLabel}>Protocolo</Text>
              <Text style={styles.protocolNumber}>{data.protocol.number}</Text>
            </View>
            <Text style={styles.protocolDate}>{data.protocol.orderDate}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Paciente</Text>
          <View style={styles.infoCard}>
            <View style={styles.infoBlock}>
              <Text style={styles.infoLabel}>Apellido, Nombre</Text>
              <Text style={styles.infoValue}>{data.patient.fullName}</Text>
            </View>
            <View style={styles.infoBlock}>
              <Text style={styles.infoLabel}>DNI</Text>
              <Text style={styles.infoValue}>{data.patient.dni}</Text>
            </View>
            <View style={styles.infoBlock}>
              <Text style={styles.infoLabel}>Sexo · Edad</Text>
              <Text style={styles.infoValue}>
                {data.patient.sex ?? '—'} · {data.patient.age}
              </Text>
            </View>
            <View style={styles.infoBlock}>
              <Text style={styles.infoLabel}>Fecha de nacimiento</Text>
              <Text style={styles.infoValue}>{data.patient.birthDate}</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Cobertura y médico solicitante</Text>
          <View style={styles.infoCard}>
            <View style={styles.infoBlock}>
              <Text style={styles.infoLabel}>Obra social</Text>
              <Text style={styles.infoValue}>
                {data.insurer.name}
                {data.insurer.affiliateNumber ? ` · ${data.insurer.affiliateNumber}` : ''}
              </Text>
            </View>
            <View style={styles.infoBlock}>
              <Text style={styles.infoLabel}>Médico</Text>
              <Text style={styles.infoValue}>
                {data.doctor.name ?? '—'}
                {data.doctor.mp ? ` · M.P. ${data.doctor.mp}` : ''}
              </Text>
            </View>
            {data.doctor.diagnosis && (
              <View style={[styles.infoBlock, { width: '100%' }]}>
                <Text style={styles.infoLabel}>Diagnóstico presuntivo</Text>
                <Text style={styles.infoValue}>{data.doctor.diagnosis}</Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Resultados</Text>
          <View style={styles.table}>
            <View style={styles.tableHead}>
              <Text style={[styles.th, styles.colName]}>Práctica</Text>
              <Text style={[styles.th, styles.colValue]}>Valor</Text>
              <Text style={[styles.th, styles.colUnit]}>Unidad</Text>
              <Text style={[styles.th, styles.colRange]}>Referencia</Text>
              <Text style={[styles.th, styles.colFlag]}>Estado</Text>
            </View>
            {data.results.length === 0 && (
              <View style={styles.tableRow}>
                <Text style={[styles.cell, styles.colName]}>Sin resultados cargados.</Text>
              </View>
            )}
            {data.results.map((r, idx) => (
              <View
                key={`${r.nbuCode}-${idx}`}
                style={idx % 2 === 1 ? [styles.tableRow, styles.tableRowAlt] : styles.tableRow}
              >
                <View style={styles.colName}>
                  <Text style={styles.practiceName}>{r.name}</Text>
                  <Text style={styles.practiceCode}>NBU {r.nbuCode}</Text>
                  {r.methodology && <Text style={styles.methodLine}>Método: {r.methodology}</Text>}
                  {r.notes && <Text style={styles.notesLine}>{r.notes}</Text>}
                </View>
                <Text style={[styles.cell, styles.colValue]}>{r.value || '—'}</Text>
                <Text style={[styles.cellMuted, styles.colUnit]}>{r.unit ?? '—'}</Text>
                <Text style={[styles.cellMuted, styles.colRange]}>{r.range ?? '—'}</Text>
                <Text style={[styles.colFlag, flagStyle(r.flag)]}>{flagText(r.flag)}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.signature} fixed>
          <View style={styles.signatureBox}>
            <Text style={styles.signatureName}>{data.signedBy.name}</Text>
            {data.signedBy.matricula && (
              <Text style={styles.signatureMp}>{data.signedBy.matricula}</Text>
            )}
            <Text style={styles.signatureRole}>Profesional firmante</Text>
          </View>
        </View>

        <View style={styles.footer} fixed>
          <Text style={styles.footerLeft}>
            {data.lab.legalName} · Emitido el {data.protocol.issuedAt}
          </Text>
          <Text
            style={styles.footerRight}
            render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`}
          />
        </View>
      </Page>
    </Document>
  );
}
