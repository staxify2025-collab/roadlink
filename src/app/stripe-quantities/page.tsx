import AppLayout from '@/components/layout/AppLayout';
import StripeQuantitiesForm from '@/components/StripeQuantitiesForm';

export default function StripeQuantitiesPage() {
  return (
    <AppLayout>
      <div className="flex justify-center">
        <StripeQuantitiesForm />
      </div>
    </AppLayout>
  );
}
