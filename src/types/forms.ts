
// src/types/forms.ts

// For FieldBookTable.tsx
export interface FieldBookRow {
  id: number; // Keep for local key, won't be saved directly if batching
  sta1: string;
  sta2: string;
  length: string;
  width: string;
  sy: string;
  ticket: string;
  tons: string;
  totalTons: string; // This seems like a running total, manage locally or derive
  lbs: string;
  rate: string;
  remarks: string;
}

// Structure for a single Field Book document in Firestore
export interface FieldBookEntryDocument {
  id?: string; // Firestore document ID
  rows: FieldBookRow[];
  entryRemarks?: string;
  createdAt: any; // Firestore Timestamp or serverTimestamp()
  entryDate: string; // e.g., "2024-07-30"
  numberOfRows: number;
}

// For AldotBc101Form.tsx (matches existing state)
export interface AldotFormData {
  id?: string; // Firestore document ID
  projectName: string;
  date: string;
  dayOfWeek: string;
  weather: string;
  tempHigh: string;
  tempLow: string;
  workDayNumber: string;
  timeWorkStarted: string;
  timeWorkEnded: string;
  totalHoursWorked: string;
  contractor: string;
  contractorSupt: string;
  contractorForeman: string;
  contractorOperators: string;
  contractorSkilledLaborers: string;
  contractorUnskilledLaborers: string;
  engineeringPersonnel: string;
  eiHours: string;
  eiVehicleHours: string;
  workPerformed: string;
  equipment: string;
  materialsReceived: string;
  totalTonnage: string;
  totalSquareYardage: string;
  avgRate: string;
  tackGallons: string;
  tempStripeBroken: string;
  tempStripeSolid: string;
  delays: string;
  inspectorName: string;
  createdAt?: any; // Firestore Timestamp or serverTimestamp()
}


// For Dashboard Display
export interface DashboardAldotFormEntry {
  id: string;
  projectName: string;
  date: string;
  workDayNumber: string;
  contractor: string;
  inspectorName: string;
  createdAt: string; // ISO date string
}

export interface DashboardFieldBookEntry {
  id: string;
  entryDate: string; // Date the field book entry refers to
  numberOfRows: number;
  entryRemarks: string;
  createdAt: string; // ISO date string when saved
}
