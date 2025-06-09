import AppLayout from '@/components/layout/AppLayout';
import TonnageCalculatorForm from '@/components/TonnageCalculatorForm';

export default function TonnageCalculatorPage() {
  return (
    <AppLayout>
      <div className="flex justify-center">
        <TonnageCalculatorForm />
      </div>
    </AppLayout>
  );
}
