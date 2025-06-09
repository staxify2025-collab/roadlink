import AppLayout from '@/components/layout/AppLayout';
import AsphaltVolumeCorrectionForm from '@/components/AsphaltVolumeCorrectionForm';

export default function AsphaltVolumeCorrectionPage() {
  return (
    <AppLayout>
      <div className="flex justify-center">
        <AsphaltVolumeCorrectionForm />
      </div>
    </AppLayout>
  );
}
