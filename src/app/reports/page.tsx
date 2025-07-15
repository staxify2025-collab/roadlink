import AppLayout from '@/components/layout/AppLayout';
import DefectReportSection from '@/components/DefectReportSection';

export default function DefectReportPage() {
  return (
    <AppLayout>
      <div className="flex justify-center">
        <DefectReportSection />
      </div>
    </AppLayout>
  );
}
