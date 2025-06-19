
"use client";
import { useState, type FormEvent, type ChangeEvent, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ClipboardEdit, Download, CalendarDays, CloudSun, Users, Shovel, BarChart3, AlertTriangle, Save, Loader2 } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { saveAldotForm } from '@/services/firestoreService'; // Removed updateAldotForm, getAldotFormById for now
import type { AldotFormData } from '@/types/forms';

// Props might be extended later for edit mode
interface AldotBc101FormProps {
  initialData?: AldotFormData | null;
  formId?: string | null; // To know if we are editing
}

const AldotBc101Form: React.FC<AldotBc101FormProps> = ({ initialData = null, formId = null }) => {
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<Omit<AldotFormData, 'id' | 'createdAt' | 'updatedAt'>>({
    projectName: '',
    date: new Date().toISOString().split('T')[0],
    dayOfWeek: '',
    weather: '',
    tempHigh: '',
    tempLow: '',
    workDayNumber: '',
    timeWorkStarted: '',
    timeWorkEnded: '',
    totalHoursWorked: '',
    contractor: '',
    contractorSupt: '',
    contractorForeman: '',
    contractorOperators: '',
    contractorSkilledLaborers: '',
    contractorUnskilledLaborers: '',
    engineeringPersonnel: '',
    eiHours: '',
    eiVehicleHours: '',
    workPerformed: '',
    equipment: '',
    materialsReceived: '',
    totalTonnage: '',
    totalSquareYardage: '',
    avgRate: '',
    tackGallons: '',
    tempStripeBroken: '',
    tempStripeSolid: '',
    delays: '',
    inspectorName: '',
  });

  useEffect(() => {
    if (initialData) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { id, createdAt, updatedAt, ...dataToSet } = initialData;
      setFormData(dataToSet);
    }
  }, [initialData]);

  useEffect(() => {
    if (formData.date) {
      const dateObj = new Date(formData.date + 'T00:00:00'); // Ensure correct date parsing for local timezone
      const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'long' });
      setFormData(prev => ({ ...prev, dayOfWeek: dayName }));
    } else {
      setFormData(prev => ({...prev, dayOfWeek: ''}));
    }
  }, [formData.date]);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleDownload = () => {
    const dataToDownload = { ...formData, id: formId, createdAt: initialData?.createdAt, updatedAt: initialData?.updatedAt || new Date() };
    const jsonData = JSON.stringify(dataToDownload, null, 2);
    const blob = new Blob([jsonData], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const dateForFile = formData.date || new Date().toISOString().split('T')[0];
    const projectForFile = formData.projectName.replace(/[^a-z0-9]/gi, '_').toLowerCase() || "form_bc101";
    link.download = `aldot_bc101_${projectForFile}_${dateForFile}${formId ? `_id-${formId}` : ''}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast({
      title: "Form Data Downloading",
      description: "ALDOT BC-101 form data is downloading as JSON.",
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      if (formId && initialData) {
        // await updateAldotForm(formId, formData); // Update logic for Phase 2
        // toast({
        //   title: "Form Updated",
        //   description: `ALDOT BC-101 form (ID: ${formId}) updated successfully.`,
        // });
        console.log("Update logic to be implemented in Phase 2. Form ID:", formId, "Data:", formData);
         toast({
          title: "Save Action (Update Mode)",
          description: `Update for form ID ${formId} not yet implemented. Saving as new for now.`,
        });
        // For now, allow saving as new even if formId exists, to test saving flow.
        // This will change when update is implemented.
        const savedFormId = await saveAldotForm(formData);
        toast({
            title: "Form Saved to Cloud (as new)",
            description: `ALDOT BC-101 form (ID: ${savedFormId}) saved successfully.`,
        });

      } else {
        const savedFormId = await saveAldotForm(formData);
        toast({
          title: "Form Saved to Cloud",
          description: `ALDOT BC-101 form (ID: ${savedFormId}) saved successfully.`,
        });
        // Optionally, reset form or redirect here
        // For a "create new" page, you might want to reset:
        // setFormData({ ...initial state ... });
      }
    } catch (error) {
      console.error("Failed to save/update ALDOT form:", error);
      toast({
        variant: "destructive",
        title: formId ? "Update Failed" : "Save Failed",
        description: `Could not ${formId ? 'update' : 'save'} ALDOT BC-101 form. Please check console.`,
      });
    } finally {
      setIsSaving(false);
    }
  };
  
  const cardTitle = formId ? "Edit ALDOT Construction Form BC-101" : "ALDOT Construction Form BC-101";
  const buttonText = formId ? "Update Form BC-101" : "Save & Submit Form BC-101";


  return (
    <Card className="w-full max-w-4xl mx-auto shadow-lg">
      <CardHeader>
        <CardTitle className="text-2xl font-semibold flex items-center gap-2">
          <ClipboardEdit className="h-7 w-7 text-primary" />
          {cardTitle}
        </CardTitle>
        <CardDescription>Fill all applicable fields. {formId ? "Update the form details below." : "Save to cloud or download."}</CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-8">
          {/* Section 1: Project & Date Info */}
          <div>
            <h3 className="text-lg font-medium mb-3 flex items-center gap-2"><CalendarDays className="h-5 w-5 text-secondary" /> Project & Date Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <Label htmlFor="projectName">Project Name/Number</Label>
                <Input id="projectName" name="projectName" value={formData.projectName} onChange={handleInputChange} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="date">Date</Label>
                <Input id="date" name="date" type="date" value={formData.date} onChange={handleInputChange} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="dayOfWeek">Day of Week</Label>
                <Input id="dayOfWeek" name="dayOfWeek" value={formData.dayOfWeek} readOnly className="bg-muted/50" />
              </div>
            </div>
          </div>
          <Separator />

          {/* Section 2: Weather & Work Hours */}
          <div>
            <h3 className="text-lg font-medium mb-3 flex items-center gap-2"><CloudSun className="h-5 w-5 text-secondary" /> Weather & Work Schedule</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1">
                <Label htmlFor="weather">Weather Conditions</Label>
                <Input id="weather" name="weather" value={formData.weather} onChange={handleInputChange} placeholder="e.g., Sunny, Cloudy" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="tempHigh">Temp. High (°F)</Label>
                <Input id="tempHigh" name="tempHigh" type="text" value={formData.tempHigh} onChange={handleInputChange} placeholder="e.g., 85" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="tempLow">Temp. Low (°F)</Label>
                <Input id="tempLow" name="tempLow" type="text" value={formData.tempLow} onChange={handleInputChange} placeholder="e.g., 65" />
              </div>
               <div className="space-y-1">
                <Label htmlFor="workDayNumber">Work Day No.</Label>
                <Input id="workDayNumber" name="workDayNumber" type="text" value={formData.workDayNumber} onChange={handleInputChange} placeholder="e.g., 15" />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
              <div className="space-y-1">
                <Label htmlFor="timeWorkStarted">Time Work Started</Label>
                <Input id="timeWorkStarted" name="timeWorkStarted" type="time" value={formData.timeWorkStarted} onChange={handleInputChange} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="timeWorkEnded">Time Work Ended</Label>
                <Input id="timeWorkEnded" name="timeWorkEnded" type="time" value={formData.timeWorkEnded} onChange={handleInputChange} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="totalHoursWorked">Total Hours Worked</Label>
                <Input id="totalHoursWorked" name="totalHoursWorked" type="text" value={formData.totalHoursWorked} onChange={handleInputChange} placeholder="e.g., 8.5" />
              </div>
            </div>
          </div>
          <Separator />

          {/* Section 3: Contractor & Personnel */}
          <div>
            <h3 className="text-lg font-medium mb-3 flex items-center gap-2"><Users className="h-5 w-5 text-secondary" /> Contractor & Personnel</h3>
            <div className="space-y-1 mb-4">
                <Label htmlFor="contractor">Contractor</Label>
                <Input id="contractor" name="contractor" value={formData.contractor} onChange={handleInputChange} required />
            </div>
            <Label className="block mb-2 font-medium">Contractor Forces (No. of personnel)</Label>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              <div className="space-y-1">
                <Label htmlFor="contractorSupt">Supt.</Label>
                <Input id="contractorSupt" name="contractorSupt" type="number" value={formData.contractorSupt} onChange={handleInputChange} min="0" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="contractorForeman">Foreman</Label>
                <Input id="contractorForeman" name="contractorForeman" type="number" value={formData.contractorForeman} onChange={handleInputChange} min="0" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="contractorOperators">Operators</Label>
                <Input id="contractorOperators" name="contractorOperators" type="number" value={formData.contractorOperators} onChange={handleInputChange} min="0" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="contractorSkilledLaborers">Skilled</Label>
                <Input id="contractorSkilledLaborers" name="contractorSkilledLaborers" type="number" value={formData.contractorSkilledLaborers} onChange={handleInputChange} min="0" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="contractorUnskilledLaborers">Unskilled</Label>
                <Input id="contractorUnskilledLaborers" name="contractorUnskilledLaborers" type="number" value={formData.contractorUnskilledLaborers} onChange={handleInputChange} min="0" />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
              <div className="space-y-1 md:col-span-1">
                <Label htmlFor="engineeringPersonnel">Engineering Personnel</Label>
                <Textarea id="engineeringPersonnel" name="engineeringPersonnel" value={formData.engineeringPersonnel} onChange={handleInputChange} rows={2} placeholder="Names or count"/>
              </div>
              <div className="space-y-1">
                <Label htmlFor="eiHours">E&I Hours</Label>
                <Input id="eiHours" name="eiHours" type="text" value={formData.eiHours} onChange={handleInputChange} placeholder="e.g., 8" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="eiVehicleHours">E&I Vehicle Hours</Label>
                <Input id="eiVehicleHours" name="eiVehicleHours" type="text" value={formData.eiVehicleHours} onChange={handleInputChange} placeholder="e.g., 4" />
              </div>
            </div>
          </div>
          <Separator />

          {/* Section 4: Operations & Materials */}
          <div>
            <h3 className="text-lg font-medium mb-3 flex items-center gap-2"><Shovel className="h-5 w-5 text-secondary" /> Operations & Materials</h3>
            <div className="space-y-4">
              <div className="space-y-1">
                <Label htmlFor="workPerformed">Details of Daily Operations</Label>
                <Textarea id="workPerformed" name="workPerformed" value={formData.workPerformed} onChange={handleInputChange} rows={5} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="equipment">Equipment on Site</Label>
                <Textarea id="equipment" name="equipment" value={formData.equipment} onChange={handleInputChange} rows={3} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="materialsReceived">Materials Received (Type & Quantity)</Label>
                <Textarea id="materialsReceived" name="materialsReceived" value={formData.materialsReceived} onChange={handleInputChange} rows={3} />
              </div>
            </div>
          </div>
          <Separator />

          {/* Section 5: Totals & Quantities */}
          <div>
            <h3 className="text-lg font-medium mb-3 flex items-center gap-2"><BarChart3 className="h-5 w-5 text-secondary" /> Daily Totals & Quantities</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <Label htmlFor="totalTonnage">Tonnage</Label>
                <Input id="totalTonnage" name="totalTonnage" type="text" value={formData.totalTonnage} onChange={handleInputChange} placeholder="e.g., 550.25 tons" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="totalSquareYardage">Square Yardage</Label>
                <Input id="totalSquareYardage" name="totalSquareYardage" type="text" value={formData.totalSquareYardage} onChange={handleInputChange} placeholder="e.g., 3200 SY" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="avgRate">Avg. Rate</Label>
                <Input id="avgRate" name="avgRate" type="text" value={formData.avgRate} onChange={handleInputChange} placeholder="e.g., 220 lbs/SY"/>
              </div>
              <div className="space-y-1">
                <Label htmlFor="tackGallons">Tack Gallons</Label>
                <Input id="tackGallons" name="tackGallons" type="text" value={formData.tackGallons} onChange={handleInputChange} placeholder="e.g., 150 gal"/>
              </div>
              <div className="space-y-1">
                <Label htmlFor="tempStripeBroken">Temp. Stripe (Broken)</Label>
                <Input id="tempStripeBroken" name="tempStripeBroken" type="text" value={formData.tempStripeBroken} onChange={handleInputChange} placeholder="e.g., 1.5 miles" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="tempStripeSolid">Temp. Stripe (Solid)</Label>
                <Input id="tempStripeSolid" name="tempStripeSolid" type="text" value={formData.tempStripeSolid} onChange={handleInputChange} placeholder="e.g., 0.5 miles" />
              </div>
            </div>
          </div>
          <Separator />
          
          {/* Section 6: Issues & Inspector */}
          <div>
            <h3 className="text-lg font-medium mb-3 flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-secondary" /> Issues & Inspector</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div className="space-y-1">
                    <Label htmlFor="delays">Delays or Problems Encountered</Label>
                    <Textarea id="delays" name="delays" value={formData.delays} onChange={handleInputChange} rows={3} />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="inspectorName">Inspector Name</Label>
                    <Input id="inspectorName" name="inspectorName" value={formData.inspectorName} onChange={handleInputChange} required />
                  </div>
            </div>
          </div>

        </CardContent>
        <CardFooter className="flex flex-col sm:flex-row justify-end gap-3">
            <Button type="button" variant="outline" onClick={handleDownload} disabled={isSaving}>
                <Download className="mr-2 h-4 w-4" />
                Download JSON
            </Button>
            <Button type="submit" className="w-full sm:w-auto" disabled={isSaving}>
                {isSaving ? (
                    <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving...
                    </>
                ) : (
                    <>
                        <Save className="mr-2 h-4 w-4" />
                        {buttonText}
                    </>
                )}
            </Button>
        </CardFooter>
      </form>
    </Card>
  );
};

export default AldotBc101Form;
