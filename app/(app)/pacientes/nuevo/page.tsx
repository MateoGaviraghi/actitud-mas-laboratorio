import { PageHeader } from '@/components/layout/page-header';

import { PatientForm } from '@/components/domain/patient-form';

export default function NewPatientPage() {
  return (
    <>
      <PageHeader title="Nuevo paciente" description="Datos básicos de filiación." />
      <PatientForm />
    </>
  );
}
