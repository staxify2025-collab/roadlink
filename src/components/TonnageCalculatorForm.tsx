
"use client";
import { useState, type FormEvent, type ChangeEvent } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Calculator, Waves } from 'lucide-react'; // Replaced Ruler with Waves for area

interface FormData {
  areaSY: string; // Changed from length & width
  thickness: string;
  density: string;
}

const TonnageCalculatorForm = () => {
  const [formData, setFormData] = useState<FormData>({
    areaSY: '',
    thickness: '',
    density: '145', // Default density for HMA in lbs/ft³
  });
  const [tonnage, setTonnage] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setTonnage(null);

    const areaSY = parseFloat(formData.areaSY);
    const thicknessIn = parseFloat(formData.thickness);
    const densityLbsCf = parseFloat(formData.density);

    if (isNaN(areaSY) || isNaN(thicknessIn) || isNaN(densityLbsCf)) {
      setError('All input fields must be valid numbers.');
      return;
    }
    if (areaSY <= 0 || thicknessIn <= 0 || densityLbsCf <= 0) {
      setError('All input values must be positive.');
      return;
    }

    const thicknessFt = thicknessIn / 12; // Convert thickness to feet
    // Convert area from SY to SF (1 SY = 9 SF), then calculate volume in cubic feet
    const volumeCf = areaSY * 9 * thicknessFt; 
    const weightLbs = volumeCf * densityLbsCf;
    const calculatedTonnage = weightLbs / 2000; // Convert lbs to tons

    setTonnage(calculatedTonnage);
  };

  return (
    <Card className="w-full max-w-lg mx-auto shadow-lg">
      <CardHeader>
        <CardTitle className="text-2xl font-semibold flex items-center gap-2">
          <Calculator className="h-6 w-6 text-primary" />
          Asphalt Tonnage Calculator
        </CardTitle>
        <CardDescription>Calculate the required asphalt tonnage based on area and thickness.</CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <div className="space-y-2">
            <Label htmlFor="areaSY">Area (Square Yards)</Label>
            <Input id="areaSY" name="areaSY" type="number" value={formData.areaSY} onChange={handleInputChange} placeholder="e.g., 1200" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="thickness">Thickness (inches)</Label>
            <Input id="thickness" name="thickness" type="number" value={formData.thickness} onChange={handleInputChange} placeholder="e.g., 2" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="density">Asphalt Density (lbs/ft³)</Label>
            <Input id="density" name="density" type="number" value={formData.density} onChange={handleInputChange} placeholder="e.g., 145" required />
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-4">
          <Button type="submit" className="w-full">Calculate Tonnage</Button>
          {tonnage !== null && (
            <Alert variant="default" className="w-full bg-primary/10 border-primary">
               <Calculator className="h-5 w-5 text-primary" />
              <AlertTitle className="font-semibold text-primary">Calculated Tonnage</AlertTitle>
              <AlertDescription className="text-lg font-bold text-primary">
                {tonnage.toFixed(2)} tons
              </AlertDescription>
            </Alert>
          )}
        </CardFooter>
      </form>
    </Card>
  );
};

export default TonnageCalculatorForm;
