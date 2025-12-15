import AppLayout from '@/components/layout/AppLayout';
import VideoReportForm from '@/components/VideoReportForm';

export default function VideoReportPage() {
  return (
    <AppLayout>
      <div className="flex justify-center">
        <VideoReportForm />
      </div>
    </AppLayout>
  );
}
