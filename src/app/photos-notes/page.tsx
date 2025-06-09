import AppLayout from '@/components/layout/AppLayout';
import PhotoNotesSection from '@/components/PhotoNotesSection';

export default function PhotosNotesPage() {
  return (
    <AppLayout>
      <div className="flex justify-center">
        <PhotoNotesSection />
      </div>
    </AppLayout>
  );
}
