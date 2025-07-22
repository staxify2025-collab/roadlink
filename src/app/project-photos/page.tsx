import AppLayout from '@/components/layout/AppLayout';
import ProjectPhotosForm from '@/components/ProjectPhotosForm';

export default function ProjectPhotosPage() {
  return (
    <AppLayout>
      <div className="flex justify-center">
        <ProjectPhotosForm />
      </div>
    </AppLayout>
  );
}
