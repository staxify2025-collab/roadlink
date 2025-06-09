"use client";
import { useState, type FormEvent, type ChangeEvent } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { FlaskConical, ThermometerSnowflake, Percent } from 'lucide-react';

interface FormData {
  grossGal: string;
  tempApp: string;
  coefficient: string;
  sy: string;
}

const AsphaltVolumeCorrectionForm = () => {
  const [formData, setFormData] = useState<FormData>({
    grossGal: '',
    tempApp: '',
    coefficient: '0.00035',
    sy: '',
  });
  const [results, setResults] = useState<{ galAt60: number; rate: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCoefficientChange = (value: string) => {
    setFormData((prev) => ({ ...prev, coefficient: value }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setResults(null);

    const grossGal = parseFloat(formData.grossGal);
    const tempApp = parseFloat(formData.tempApp);
    const coefficient = parseFloat(formData.coefficient);
    const sy = parseFloat(formData.sy);

    if (isNaN(grossGal) || isNaN(tempApp) || isNaN(coefficient) || isNaN(sy)) {
      setError('All input fields must be valid numbers.');
      return;
    }
     if (grossGal <= 0 || tempApp <= 0 || coefficient <=0 || sy <= 0 ) {
      setError('All input values must be positive.');
      return;
    }


    const galAt60 = grossGal - (grossGal * coefficient * (tempApp - 60));
    const rate = galAt60 / sy;

    setResults({ galAt60, rate });
  };

  return (
    <Card className="w-full max-w-lg mx-auto shadow-lg">
      <CardHeader>
        <CardTitle className="text-2xl font-semibold flex items-center gap-2">
          <FlaskConical className="h-6 w-6 text-primary" />
          Asphalt Volume Correction
        </CardTitle>
        <CardDescription>Calculate corrected asphalt volume at 60°F and application rate.</CardDescription>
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
            <Label htmlFor="grossGal">Gross Gallons</Label>
            <Input id="grossGal" name="grossGal" type="number" value={formData.grossGal} onChange={handleInputChange} placeholder="e.g., 5000" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tempApp">Temperature Applied (°F)</Label>
            <Input id="tempApp" name="tempApp" type="number" value={formData.tempApp} onChange={handleInputChange} placeholder="e.g., 300" required />
          </div>
          <div className="space-y-2">
            <Label>Coefficient</Label>
            <RadioGroup name="coefficient" value={formData.coefficient} onValueChange={handleCoefficientChange} className="flex space-x-4">
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="0.00035" id="c1" />
                <Label htmlFor="c1">0.00035</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="0.00025" id="c2" />
                <Label htmlFor="c2">0.00025</Label>
              </div>
            </RadioGroup>
          </div>
          <div className="space-y-2">
            <Label htmlFor="sy">Square Yards (SY)</Label>
            <Input id="sy" name="sy" type="number" value={formData.sy} onChange={handleInputChange} placeholder="e.g., 10000" required />
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-4">
          <Button type="submit" className="w-full">Calculate</Button>
          {results && (
            <div className="w-full space-y-3">
              <Alert variant="default" className="bg-primary/10 border-primary">
                <ThermometerSnowflake className="h-5 w-5 text-primary" />
                <AlertTitle className="font-semibold text-primary">Gallons @ 60°F</AlertTitle>
                <AlertDescription className="text-lg font-bold text-primary">
                  {results.galAt60.toFixed(2)} gal
                </AlertDescription>
              </Alert>
              <Alert variant="default" className="bg-secondary/10 border-secondary">
                <Percent className="h-5 w-5 text-secondary" />
                <AlertTitle className="font-semibold text-secondary">Application Rate</AlertTitle>
                <AlertDescription className="text-lg font-bold text-secondary">
                  {results.rate.toFixed(4)} gal/SY
                </AlertDescription>
              </Alert>
            </div>
          )}
        </CardFooter>
      </form>
    </Card>
  );
};

export default AsphaltVolumeCorrectionForm;
