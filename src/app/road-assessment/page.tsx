
import AppLayout from '@/components/layout/AppLayout';
import RoadAssessmentForm from '@/components/RoadAssessmentForm';

export default function RoadAssessmentPage() {
  return (
    <AppLayout>
      <div className="flex justify-center">
        <RoadAssessmentForm />
      </div>
    </AppLayout>
  );
}
