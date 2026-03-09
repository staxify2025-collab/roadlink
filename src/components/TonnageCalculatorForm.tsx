
"use client";
import { useState, type FormEvent, type ChangeEvent } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Calculator, Layers, Ruler } from 'lucide-react';

interface FormData {
  lengthFt: string; 
  widthFt: string;
  densityLbsSY: string; // Changed from density (lbs/ft³) and removed thickness
}

interface ResultsData {
  tonnage: number;
  densityLbsSY: number; // This will be the input density
  areaSY: number;
}

const TonnageCalculatorForm = () => {
  const [formData, setFormData] = useState<FormData>({
    lengthFt: '',
    widthFt: '',
    densityLbsSY: '220', // Default density in lbs/SY (e.g., for a 2-inch lift at 145 lbs/cf)
  });
  const [results, setResults] = useState<ResultsData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setResults(null);

    const lengthFt = parseFloat(formData.lengthFt);
    const widthFt = parseFloat(formData.widthFt);
    const densityLbsSY = parseFloat(formData.densityLbsSY);

    if (isNaN(lengthFt) || isNaN(widthFt) || isNaN(densityLbsSY)) {
      setError('All input fields must be valid numbers.');
      return;
    }
    if (lengthFt <= 0 || widthFt <= 0 || densityLbsSY <= 0) {
      setError('All input values must be positive.');
      return;
    }

    const areaSF = lengthFt * widthFt;
    const areaSY = areaSF / 9;
    
    const weightLbs = areaSY * densityLbsSY;
    const calculatedTonnage = weightLbs / 2000; // Convert lbs to tons

    setResults({ tonnage: calculatedTonnage, densityLbsSY: densityLbsSY, areaSY });
  };

  return (
    <Card className="w-full max-w-lg mx-auto shadow-lg">
      <CardHeader>
        <CardTitle className="text-2xl font-semibold flex items-center gap-2">
          <Calculator className="h-6 w-6 text-primary" />
          Asphalt Tonnage Calculator
        </CardTitle>
        <CardDescription>Calculate asphalt tonnage based on area and target pounds per square yard.</CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="lengthFt">Length (feet)</Label>
              <Input id="lengthFt" name="lengthFt" type="number" value={formData.lengthFt} onChange={handleInputChange} placeholder="e.g., 100" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="widthFt">Width (feet)</Label>
              <Input id="widthFt" name="widthFt" type="number" value={formData.widthFt} onChange={handleInputChange} placeholder="e.g., 12" required />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="densityLbsSY">Asphalt Rate (lbs/SY)</Label>
            <Input id="densityLbsSY" name="densityLbsSY" type="number" value={formData.densityLbsSY} onChange={handleInputChange} placeholder="e.g., 220" required />
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-4">
          <Button type="submit" className="w-full">Calculate</Button>
          {results && (
            <div className="w-full space-y-3">
              <Alert variant="default" className="text-center bg-background border text-foreground">
                <Ruler className="h-5 w-5 text-muted-foreground inline-block mr-2" />
                <AlertTitle className="font-medium inline">Calculated Area</AlertTitle>
                <AlertDescription className="text-md font-semibold text-muted-foreground ml-1 inline">
                  {results.areaSY.toFixed(2)} SY
                </AlertDescription>
              </Alert>
              <Alert variant="default" className="bg-primary/10 border-primary">
                <Calculator className="h-5 w-5 text-primary" />
                <AlertTitle className="font-semibold text-primary">Total Tonnage Needed</AlertTitle>
                <AlertDescription className="text-lg font-bold text-primary">
                  {results.tonnage.toFixed(2)} tons
                </AlertDescription>
              </Alert>
              <Alert variant="default" className="bg-secondary/10 border-secondary">
                <Layers className="h-5 w-5 text-secondary" />
                <AlertTitle className="font-semibold text-secondary">Target Rate</AlertTitle>
                <AlertDescription className="text-lg font-bold text-secondary">
                  {results.densityLbsSY.toFixed(2)} lbs/SY
                </AlertDescription>
              </Alert>
            </div>
          )}
        </CardFooter>
      </form>
    </Card>
  );
};

export default TonnageCalculatorForm;
