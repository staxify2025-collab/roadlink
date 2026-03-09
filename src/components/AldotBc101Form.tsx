"use client";
import { useState, type ChangeEvent, useEffect } from 'react';
import { format } from "date-fns";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { MultiSelect } from "@/components/ui/multi-select";
import { Badge } from "@/components/ui/badge";
import { 
  ClipboardEdit, Download, CalendarDays, CloudSun, Users, 
  Shovel, BarChart3, AlertTriangle, Save, Loader2, Edit, FileDown,
  CalendarIcon, Plus, Trash2 
} from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { saveAldotForm, updateAldotForm } from '@/services/firestoreService';
import { useAuth } from '@/contexts/AuthContext';
import type { AldotFormData } from '@/types/forms';
import { useRouter } from 'next/navigation';
import { cn } from "@/lib/utils";

interface AldotBc101FormProps {
  initialData?: AldotFormData | null;
  formId?: string | null; 
}

const defaultFormData: Omit<AldotFormData, 'id' | 'createdAt' | 'updatedAt'> = {
  projectName: '',
  date: '',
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
};

const DAY_OPTIONS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const WEATHER_OPTIONS = ["Clear", "Cloudy", "Partly Cloudy", "Rain", "Snow", "Windy"];
const TEMP_OPTIONS = Array.from({ length: 141 }, (_, i) => (i - 10).toString()); // -10 to 130
const PERSONNEL_OPTIONS = [
  { value: "Joshua Jackson", label: "Joshua Jackson" },
  { value: "Rusty Jones", label: "Rusty Jones" },
  { value: "Chris Trawick", label: "Chris Trawick" },
  { value: "Tyler Larsen", label: "Tyler Larsen" },
  { value: "Morgan Curtis", label: "Morgan Curtis" },
];
const EQUIPMENT_OPTIONS = [
  "Paver", "Motor Grader", "Backhoe", "Power Broom", 
  "Roller", "Distributor", "Water Truck", "Pick ups"
];

type EquipmentEntry = { type: string; count: number };

const parseEquipmentString = (str: string): EquipmentEntry[] => {
  if (!str) return [];
  try {
      const lines = str.split("\n");
      return lines.map(line => {
           const [type, countStr] = line.split(" x");
           if (type && countStr) {
               return { type: type.trim(), count: parseInt(countStr) || 1 };
           }
           return { type: line.trim(), count: 1 };
      }).filter(e => e.type);
  } catch(e) {
      return [];
  }
}

const parseEngineeringString = (str: string): string[] => {
  if (!str) return [];
  return str.split(",").map(s => s.trim()).filter(Boolean);
};

const AldotBc101Form: React.FC<AldotBc101FormProps> = ({ initialData = null, formId: propFormId = null }) => {
  const { toast } = useToast();
  const router = useRouter();
  const { tenantId } = useAuth();
  const [formId, setFormId] = useState<string | null>(propFormId);
  const [isEditMode, setIsEditMode] = useState(!!(propFormId && initialData));
  const [isSaving, setIsSaving] = useState(false);
  
  const [formData, setFormData] = useState<Omit<AldotFormData, 'id' | 'createdAt' | 'updatedAt'>>(defaultFormData);

  // Advanced UI States
  const [dateObj, setDateObj] = useState<Date | undefined>(undefined);
  const [engineeringPersonnelArr, setEngineeringPersonnelArr] = useState<string[]>([]);
  const [equipmentEntries, setEquipmentEntries] = useState<EquipmentEntry[]>([]);
  const [newEqType, setNewEqType] = useState<string>("");
  const [newEqCount, setNewEqCount] = useState<string>("1");

  useEffect(() => {
    if (initialData && propFormId) {
      const { id, createdAt, updatedAt, ...dataToSet } = initialData;
      setFormData(dataToSet);
      setFormId(propFormId);
      setIsEditMode(true);

      if (dataToSet.date) {
        const parsed = new Date(dataToSet.date);
        if (!isNaN(parsed.getTime())) {
          setDateObj(parsed);
        }
      }
      
      if (dataToSet.engineeringPersonnel) {
        setEngineeringPersonnelArr(parseEngineeringString(dataToSet.engineeringPersonnel));
      }

      if (dataToSet.equipment) {
        setEquipmentEntries(parseEquipmentString(dataToSet.equipment));
      }

    } else {
      setFormData(defaultFormData);
      setFormId(null);
      setIsEditMode(false);
      setDateObj(undefined);
      setEngineeringPersonnelArr([]);
      setEquipmentEntries([]);
    }
  }, [initialData, propFormId]);
  
  const handleSave = async () => {
    setIsSaving(true);
    try {
      if (formId) {
        await updateAldotForm(formId, formData);
        toast({
          title: "Form Updated!",
          description: "Changes have been successfully saved.",
          variant: "default",
        });
      } else {
        if (!tenantId) throw new Error("No active tenant configuration found.");
        const newId = await saveAldotForm(formData, tenantId);
        if (newId) {
          setFormId(newId);
          setIsEditMode(true);
          toast({
            title: "Form Saved!",
            description: "A new form has been created.",
          });
          router.replace(`/aldot-bc-101/edit/${newId}`, { scroll: false });
        }
      }
    } catch (error) {
      console.error("Error saving form:", error);
      toast({
        title: "Error",
        description: "There was a problem saving the form.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleDateSelect = (date: Date | undefined) => {
    setDateObj(date);
    if (date) {
      setFormData(prev => ({ ...prev, date: format(date, "MM/dd/yyyy") }));
    } else {
      setFormData(prev => ({ ...prev, date: "" }));
    }
  };

  const handleEngineeringChange = (selected: string[]) => {
    setEngineeringPersonnelArr(selected);
    setFormData(prev => ({ ...prev, engineeringPersonnel: selected.join(", ") }));
  };

  const addEquipment = () => {
    if (!newEqType || !newEqCount) return;
    const newEntries = [...equipmentEntries, { type: newEqType, count: parseInt(newEqCount) || 1 }];
    setEquipmentEntries(newEntries);
    
    // Format clearly for the string field (e.g. "Paver x1\nRoller x2")
    const formattedString = newEntries.map(e => `${e.type} x${e.count}`).join("\n");
    setFormData(prev => ({ ...prev, equipment: formattedString }));
    
    setNewEqType("");
    setNewEqCount("1");
  };

  const removeEquipment = (index: number) => {
    const newEntries = [...equipmentEntries];
    newEntries.splice(index, 1);
    setEquipmentEntries(newEntries);
    const formattedString = newEntries.map(e => `${e.type} x${e.count}`).join("\n");
    setFormData(prev => ({ ...prev, equipment: formattedString }));
  };

  const downloadJson = (data: any, filename: string) => {
    const jsonString = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownload = () => {
    downloadJson(formData, `ALDOT_BC101_${formData.date || 'draft'}.json`);
  };

  const handleDownloadPdf = () => {
    if (formId) {
      window.open(`/aldot-bc-101/${formId}/print`, '_blank');
    }
  };

  const cardTitle = isEditMode ? `Edit ALDOT BC-101: ${formData.projectName || 'Draft'}` : "Inspector's Daily Report";

  return (
    <Card className="shadow-lg mb-8 max-w-5xl mx-auto border-t-4 border-t-primary">
      <CardHeader>
        <div className="flex items-center gap-3">
          <ClipboardEdit className="h-8 w-8 text-primary" />
          <div>
            <CardTitle className="text-2xl font-semibold">
              {cardTitle}
            </CardTitle>
            <CardDescription className="text-sm text-muted-foreground">(ALDOT BC-101)</CardDescription>
          </div>
        </div>
      </CardHeader>
      <form onSubmit={(e) => { e.preventDefault(); handleSave(); }}>
        <CardContent className="space-y-8">
          
          {/* Project & Date Information */}
          <div>
            <h3 className="text-lg font-medium mb-3 flex items-center gap-2"><CalendarDays className="h-5 w-5 text-secondary" /> Project & Date Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <Label htmlFor="projectName">Project Name/Number</Label>
                <Input id="projectName" name="projectName" value={formData.projectName} onChange={handleInputChange} required />
              </div>
              
              <div className="space-y-1 flex flex-col">
                <Label htmlFor="date" className="block mb-[0.1rem]">Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant={"outline"}
                      className={cn(
                        "w-full justify-start text-left font-normal h-10",
                        !dateObj && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {dateObj ? format(dateObj, "PPP") : <span>Pick a date</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 border">
                    <Calendar
                      mode="single"
                      selected={dateObj}
                      onSelect={handleDateSelect}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                {/* Hidden input to ensure required form validation passes if needed, though handled by handler */}
                <input type="hidden" name="date" value={formData.date} required />
              </div>

              <div className="space-y-1">
                <Label htmlFor="dayOfWeek">Day of Week</Label>
                <Select value={formData.dayOfWeek} onValueChange={(v) => handleSelectChange('dayOfWeek', v)}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select day" />
                  </SelectTrigger>
                  <SelectContent>
                    {DAY_OPTIONS.map(day => (
                      <SelectItem key={day} value={day}>{day}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <Separator />

          {/* Weather & Work Schedule */}
          <div>
            <h3 className="text-lg font-medium mb-3 flex items-center gap-2"><CloudSun className="h-5 w-5 text-secondary" /> Weather & Work Schedule</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1">
                <Label htmlFor="weather">Weather Conditions</Label>
                <Select value={formData.weather} onValueChange={(v) => handleSelectChange('weather', v)}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select weather" />
                  </SelectTrigger>
                  <SelectContent>
                    {WEATHER_OPTIONS.map(w => (
                      <SelectItem key={w} value={w}>{w}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="tempHigh">Temp. High (°F)</Label>
                <Select value={formData.tempHigh} onValueChange={(v) => handleSelectChange('tempHigh', v)}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select Temp" />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {TEMP_OPTIONS.map(t => (
                      <SelectItem key={t} value={t}>{t}°F</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="tempLow">Temp. Low (°F)</Label>
                <Select value={formData.tempLow} onValueChange={(v) => handleSelectChange('tempLow', v)}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select Temp" />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {TEMP_OPTIONS.map(t => (
                      <SelectItem key={t} value={t}>{t}°F</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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

          {/* Contractor & Personnel */}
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
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
              <div className="space-y-1 md:col-span-1">
                <Label htmlFor="engineeringPersonnel">Engineering Personnel</Label>
                <MultiSelect
                  options={PERSONNEL_OPTIONS}
                  selected={engineeringPersonnelArr}
                  onChange={handleEngineeringChange}
                  placeholder="Select personnel..."
                />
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

          {/* Operations & Materials */}
          <div>
            <h3 className="text-lg font-medium mb-3 flex items-center gap-2"><Shovel className="h-5 w-5 text-secondary" /> Operations & Materials</h3>
            <div className="space-y-6">
              <div className="space-y-1">
                <Label htmlFor="workPerformed">Details of Daily Operations</Label>
                <Textarea id="workPerformed" name="workPerformed" value={formData.workPerformed} onChange={handleInputChange} rows={5} required />
              </div>

              {/* Advanced Equipment Section */}
              <div className="space-y-3 bg-muted/30 p-4 rounded-lg border">
                <Label>Equipment on Site</Label>
                
                {equipmentEntries.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-3">
                    {equipmentEntries.map((eq, idx) => (
                      <Badge key={idx} variant="secondary" className="px-3 py-1 text-sm bg-white dark:bg-zinc-800 border-zinc-200">
                        {eq.type}
                        <Badge className="ml-2 bg-primary/20 text-primary hover:bg-primary/20">{eq.count}</Badge>
                        <button
                          type="button"
                          onClick={() => removeEquipment(idx)}
                          className="ml-2 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="flex gap-2 items-end">
                  <div className="flex-1 space-y-1">
                    <Label className="text-xs text-muted-foreground">Equipment Type</Label>
                    <Select value={newEqType} onValueChange={setNewEqType}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select type..." />
                      </SelectTrigger>
                      <SelectContent>
                        {EQUIPMENT_OPTIONS.map(opt => (
                          <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="w-24 space-y-1">
                    <Label className="text-xs text-muted-foreground">Quantity</Label>
                    <Input 
                      type="number" 
                      min="1" 
                      value={newEqCount} 
                      onChange={(e) => setNewEqCount(e.target.value)} 
                    />
                  </div>
                  <Button type="button" variant="secondary" onClick={addEquipment} disabled={!newEqType}>
                    <Plus className="h-4 w-4 mr-1" /> Add
                  </Button>
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="materialsReceived">Materials Received (Type & Quantity)</Label>
                <Textarea id="materialsReceived" name="materialsReceived" value={formData.materialsReceived} onChange={handleInputChange} rows={3} />
              </div>
            </div>
          </div>
          <Separator />

          {/* Daily Totals */}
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
          
          {/* Issues */}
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
             <Button type="submit" disabled={isSaving}>
                {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                {isEditMode ? "Save & Update" : "Save Form"}
            </Button>
            <Button type="button" variant="outline" onClick={handleDownloadPdf} disabled={isSaving || !isEditMode}>
                <FileDown className="mr-2 h-4 w-4" />
                Download PDF
            </Button>
            <Button type="button" variant="outline" onClick={handleDownload} disabled={isSaving || !isEditMode}>
                <Download className="mr-2 h-4 w-4" />
                Download JSON
            </Button>
        </CardFooter>
      </form>
    </Card>
  );
};

export default AldotBc101Form;