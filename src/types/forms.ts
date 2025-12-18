
// src/types/forms.ts
import type { Timestamp } from 'firebase/firestore';
import type { AnalyzeDefectOutput } from '@/ai/flows/analyze-defect-flow';
import { AnalyzeVideoReportOutput } from '@/ai/flows/analyze-video-report-flow';
import { OcrResult } from '@/ai/flows/read-handwritten-notes-flow';
import type { AnalyzeRoadVideoOutput } from '@/ai/flows/analyze-road-video-flow';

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
  projectName: string; 
  rows: Omit<FieldBookRow, 'id' | 'totalTons'>[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
  entryType: 'standard' | 'summary';
}
export interface FieldBookEntryDocument extends FieldBookEntryData {
  id: string; // Firestore document ID, added when fetching
}


// For AldotBc101Form.tsx
export interface AldotFormData {
  id: string; // Firestore document ID, added when fetching
  projectName: string;
  date: string; // Stored and retrieved as a string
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
  createdAt: Timestamp; 
  updatedAt: Timestamp;
}

// For DefectReportSection.tsx (New for Photo reports)
export interface MediaAttachment {
  id: string; // client-side UUID
  type: 'image';
  fileName: string;
  fileUrl: string; // a local blob or data URI for previews
  storagePath: string; // path in Firebase Storage after upload
  notes: string;
  analysis?: AnalyzeDefectOutput;
  location?: {
    latitude: number;
    longitude: number;
  };
}

export interface DefectReportData {
  projectName: string;
  title: string;
  reportDate: string; // ISO String
  inspectorName: string;
  attachments: Omit<MediaAttachment, 'id' | 'fileUrl'>[];
  createdAt?: any;
  updatedAt?: any;
}

export interface DefectReportDocument extends DefectReportData {
  id: string; // Firestore document ID
}


// For VideoReportForm component
export interface VideoReportData {
  projectName: string;
  reportDate: string; // ISO String
  inspectorName: string;
  videoUrl: string;
  analysis?: AnalyzeVideoReportOutput;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface VideoReportDocument extends VideoReportData {
  id: string; // Firestore document ID
}

// For StripeQuantitiesForm.tsx
export interface StripeQuantitiesRow {
  id: number;
  stations: string;
  footage: string;
  mileage: string;
  type: string;
  color: string;
}

export interface StripeQuantitiesData {
    projectName: string;
    reportDate: string;
    rows: Omit<StripeQuantitiesRow, 'id'>[];
    createdAt: Timestamp;
    updatedAt: Timestamp;
}

export interface StripeQuantitiesDocument extends StripeQuantitiesData {
    id: string;
}

// For RoadAssessmentForm
export interface RoadAssessmentData {
  projectName: string;
  reportDate: string; // ISO String
  inspectorName: string;
  videoUrl: string;
  analysis?: AnalyzeRoadVideoOutput;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}
export interface RoadAssessmentDocument extends RoadAssessmentData {
    id: string; // Firestore document ID
}


// This is the unified, simplified type for the dashboard.
// It only contains the fields absolutely necessary for display, reducing complexity.
export type DashboardEntry = {
    id: string;
    type: 'ALDOT BC-101' | 'Field Book' | 'Video Report' | 'Stripe Quantities' | 'Road Assessment';
    projectName: string;
    updatedAt: Timestamp;
} & (
    { type: 'ALDOT BC-101', inspectorName: string } |
    { type: 'Field Book', rows: FieldBookRow[], entryType: 'standard' | 'summary' } |
    { type: 'Video Report', videoUrl: string } |
    { type: 'Stripe Quantities', rowCount: number, totalMileage: number } |
    { type: 'Road Assessment', videoUrl: string }
);

export type OcrFieldBookData = OcrResult;
