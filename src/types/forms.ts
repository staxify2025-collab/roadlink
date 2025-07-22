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
  projectName?: string; // Add project name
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
  date: string | Timestamp; // Allow both for form input (string) and Firestore (Timestamp)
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
  date: string; // Display date as a string
  inspectorName: string;
  createdAt: Timestamp | Date; 
  updatedAt?: Timestamp | Date | null;
}

// For Dashboard - Field Book Entries List (Standard & Summary)
export interface DashboardFieldBookEntry {
  id: string;
  projectName?: string;
  createdAt: Timestamp | Date; 
  updatedAt?: Timestamp | Date | null;
  rows: Omit<FieldBookRow, 'id'>[]; 
  entryType: 'standard' | 'summary';
}

// For DefectReportSection.tsx (New for Photo reports)
export interface MediaAttachment {
  id: string; // client-side UUID
  type: 'image';
  fileName: string;
  fileUrl: string; // a local blob or data URI for previews
  storagePath: string; // path in Firebase Storage after upload
  notes: string;
}

export interface DefectReportData {
  title: string;
  reportDate: string; // ISO String
  inspectorName: string;
  attachments: Omit<MediaAttachment, 'id' | 'fileUrl'>[]; // Store only persistent data
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date | null;
  projectName?: string; // Add project name
}

export interface DefectReportDocument extends DefectReportData {
  id: string; // Firestore document ID
}

export interface DashboardDefectReportEntry {
    id: string;
    title: string;
    reportDate: string;
    inspectorName: string;
    attachmentCount: number;
    createdAt: Timestamp | Date;
    updatedAt?: Timestamp | Date | null;
    projectName?: string;
}

// For ProjectPhotos component
export interface ProjectPhotoReportData {
  projectName: string;
  reportDate: string; // ISO String
  inspectorName: string;
  attachments: Omit<MediaAttachment, 'id' | 'fileUrl'>[];
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date | null;
}

export interface ProjectPhotoReportDocument extends ProjectPhotoReportData {
  id: string; // Firestore document ID
}

export interface DashboardProjectPhotoReportEntry {
    id: string;
    projectName: string;
    reportDate: string;
    inspectorName: string;
    attachmentCount: number;
    createdAt: Timestamp | Date;
    updatedAt?: Timestamp | Date | null;
}

// For the aggregated dashboard view
export type DashboardEntry = 
  | ({ type: 'ALDOT BC-101' } & DashboardAldotFormEntry)
  | ({ type: 'Field Book' } & DashboardFieldBookEntry)
  | ({ type: 'Defect Report' } & DashboardDefectReportEntry)
  | ({ type: 'Project Photos' } & DashboardProjectPhotoReportEntry);

