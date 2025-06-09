"use client";
import { useState, type FormEvent, type ChangeEvent } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { ClipboardEdit, Save } from 'lucide-react';

interface AldotFormData {
  projectName: string;
  date: string;
  contractor: string;
  weather: string;
  temperature: string;
  workPerformed: string;
  equipment: string;
  manpower: string;
  materialsReceived: string;
  delays: string;
  inspectorName: string;
  // signature field omitted as it's complex for a simple form
}

const AldotBc101Form = () => {
  const [formData, setFormData] = useState<AldotFormData>({
    projectName: '',
    date: new Date().toISOString().split('T')[0], // Default to today's date
    contractor: '',
    weather: '',
    temperature: '',
    workPerformed: '',
    equipment: '',
    manpower: '',
    materialsReceived: '',
    delays: '',
    inspectorName: '',
  });

  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    // In a real app, this would submit the form data
    console.log('ALDOT BC-101 Form Data:', formData);
    alert('Form BC-101 submitted (logged to console).');
  };

  return (
    <Card className="w-full max-w-3xl mx-auto shadow-lg">
      <CardHeader>
        <CardTitle className="text-2xl font-semibold flex items-center gap-2">
          <ClipboardEdit className="h-6 w-6 text-primary" />
          ALDOT Construction Form BC-101 (Simplified)
        </CardTitle>
        <CardDescription>Fill out the daily construction report details below.</CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="projectName">Project Name/Number</Label>
              <Input id="projectName" name="projectName" value={formData.projectName} onChange={handleInputChange} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input id="date" name="date" type="date" value={formData.date} onChange={handleInputChange} required />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <Label htmlFor="contractor">Contractor</Label>
              <Input id="contractor" name="contractor" value={formData.contractor} onChange={handleInputChange} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="weather">Weather Conditions</Label>
              <Input id="weather" name="weather" value={formData.weather} onChange={handleInputChange} placeholder="e.g., Sunny, Cloudy" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="temperature">Temperature (°F)</Label>
              <Input id="temperature" name="temperature" value={formData.temperature} onChange={handleInputChange} placeholder="e.g., 75°F - 85°F" />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="workPerformed">Work Performed Today</Label>
            <Textarea id="workPerformed" name="workPerformed" value={formData.workPerformed} onChange={handleInputChange} rows={4} required />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="equipment">Equipment on Site</Label>
              <Textarea id="equipment" name="equipment" value={formData.equipment} onChange={handleInputChange} rows={3} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="manpower">Manpower (Number & Classification)</Label>
              <Textarea id="manpower" name="manpower" value={formData.manpower} onChange={handleInputChange} rows={3} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="materialsReceived">Materials Received</Label>
            <Textarea id="materialsReceived" name="materialsReceived" value={formData.materialsReceived} onChange={handleInputChange} rows={3} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="delays">Delays or Problems Encountered</Label>
            <Textarea id="delays" name="delays" value={formData.delays} onChange={handleInputChange} rows={3} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="inspectorName">Inspector Name</Label>
            <Input id="inspectorName" name="inspectorName" value={formData.inspectorName} onChange={handleInputChange} required />
          </div>
        </CardContent>
        <CardFooter>
          <Button type="submit" className="w-full">
            <Save className="mr-2 h-4 w-4" />
            Submit Form BC-101
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
};

export default AldotBc101Form;
