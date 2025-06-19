
// src/types/forms.ts
import type { Timestamp } from 'firebase/firestore';

// For FieldBookTable.tsx and FieldBookTableSummary.tsx
export interface FieldBookRow {
  id: number; // Client-side key only, not stored in Firestore directly on the row object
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

// Represents a Field Book document stored in Firestore (for both standard and summary)
// Rows stored in Firestore should not have the client-side 'id'
export interface FieldBookEntryData {
  rows: Omit<FieldBookRow, 'id'>[];
  createdAt: Timestamp | Date;
  updatedAt?: Timestamp | Date | null;
  entryType: 'standard' | 'summary';
}
export interface FieldBookEntryDocument extends FieldBookEntryData {
  id: string; // Firestore document ID, added when fetching
}


// For AldotBc101Form.tsx
export interface AldotFormData {
  id?: string; // Firestore document ID, added when fetching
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
  createdAt?: Timestamp | Date; 
  updatedAt?: Timestamp | Date | null;
}

// For Dashboard - ALDOT Forms List
export interface DashboardAldotFormEntry {
  id: string;
  projectName: string;
  date: string; 
  inspectorName: string;
  createdAt: Timestamp | Date; 
  updatedAt?: Timestamp | Date | null;
}

// For Dashboard - Field Book Entries List (Standard & Summary)
export interface DashboardFieldBookEntry {
  id: string;
  createdAt: Timestamp | Date; 
  updatedAt?: Timestamp | Date | null;
  rows: Omit<FieldBookRow, 'id'>[]; 
  entryType: 'standard' | 'summary';
}

    