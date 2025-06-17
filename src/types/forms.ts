
// src/types/forms.ts

// For FieldBookTable.tsx
export interface FieldBookRow {
  id: number; 
  sta1: string;
  sta2: string;
  length: string;
  width: string;
  sy: string;
  ticket: string;
  tons: string;
  totalTons: string; 
  lbs: string;
  rate: string;
  remarks: string;
}

// FieldBookEntryDocument is no longer needed if not saving to Firestore
// export interface FieldBookEntryDocument { ... }

// For AldotBc101Form.tsx (matches existing state, no Firestore specific fields like id or createdAt needed for local download)
export interface AldotFormData {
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
  // Removed: createdAt?: any; // Firestore Timestamp or serverTimestamp()
  // Removed: id?: string; // Firestore document ID
}


// Dashboard types are no longer needed
// export interface DashboardAldotFormEntry { ... }
// export interface DashboardFieldBookEntry { ... }
