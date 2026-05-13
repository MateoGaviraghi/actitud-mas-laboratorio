import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';

export type InformeProps = {
  labName: string;
  protocolNumber: string;
  patientName: string;
  patientDni: string;
  emittedAt: string;
};

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 11 },
  header: { fontSize: 16, marginBottom: 12, fontWeight: 'bold' },
  row: { flexDirection: 'row', marginBottom: 4 },
  label: { width: 120, fontWeight: 'bold' },
});

export function InformeTemplate(props: InformeProps) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.header}>{props.labName}</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Protocolo:</Text>
          <Text>{props.protocolNumber}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Paciente:</Text>
          <Text>{props.patientName}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>DNI:</Text>
          <Text>{props.patientDni}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Emitido:</Text>
          <Text>{props.emittedAt}</Text>
        </View>
      </Page>
    </Document>
  );
}
