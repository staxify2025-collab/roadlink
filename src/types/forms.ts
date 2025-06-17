
// src/types/forms.ts
import type { Timestamp } from 'firebase/firestore';

// For FieldBookTable.tsx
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

// Represents a Field Book document stored in Firestore
export interface FieldBookEntryDocument {
  id?: string; // Firestore document ID, added when fetching
  rows: Omit<FieldBookRow, 'id'>[]; // Array of row data, client-side id is omitted
  createdAt: Timestamp | Date; // Firestore Timestamp
}

// For AldotBc101Form.tsx
export interface AldotFormData {
  id?: string; // Firestore document ID, added when fetching
  projectName: string;
  date: string; // Stored as string as input by user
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
  createdAt?: Timestamp | Date; // Firestore Timestamp
}

// For Dashboard - ALDOT Forms List
export interface DashboardAldotFormEntry {
  id: string;
  projectName: string;
  date: string; // This is the form's date field, not createdAt
  inspectorName: string;
  createdAt: Timestamp | Date; // To know when it was saved
}

// For Dashboard - Field Book Entries List
export interface DashboardFieldBookEntry {
  id: string;
  createdAt: Timestamp | Date; // To know when it was saved
  rows: Omit<FieldBookRow, 'id'>[]; // Include rows data for potential quick view or summary
}
