
import AppLayout from '@/components/layout/AppLayout';
import OcrFieldBookForm from '@/components/OcrFieldBookForm';

export default function DefectReportPage() {
  return (
    <AppLayout>
      <div className="flex justify-center">
        <OcrFieldBookForm />
      </div>
    </AppLayout>
  );
}
