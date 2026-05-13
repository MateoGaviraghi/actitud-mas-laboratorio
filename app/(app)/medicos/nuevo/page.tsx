import { PageHeader } from '@/components/layout/page-header';

import { DoctorForm } from '@/components/domain/doctor-form';

export default function NewDoctorPage() {
  return (
    <>
      <PageHeader title="Nuevo médico" description="Datos del médico solicitante." />
      <DoctorForm />
    </>
  );
}
