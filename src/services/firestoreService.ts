
"use client";
import { db } from '@/lib/firebase';
import { collection, addDoc, getDocs, query, orderBy, limit, serverTimestamp, Timestamp, doc, updateDoc, deleteDoc, getDoc, collectionGroup } from 'firebase/firestore';
import type { AldotFormData, FieldBookEntryDocument, FieldBookRow, DefectReportData, DefectReportDocument, ProjectPhotoReportData, ProjectPhotoReportDocument, FieldBookEntryData, DashboardEntry, StripeQuantitiesData, StripeQuantitiesDocument, StripeQuantitiesRow } from '@/types/forms';


// --- ALDOT BC-101 Form ---
export async function saveAldotForm(formData: Omit<AldotFormData, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  try {
    const dataToSave = {
      ...formData,
      date: formData.date ? Timestamp.fromDate(new Date(formData.date + 'T00:00:00Z')) : serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const docRef = await addDoc(collection(db, "aldotForms"), dataToSave);
    return docRef.id;
  } catch (e) {
    console.error("Error adding ALDOT form document: ", e);
    throw new Error("Failed to save ALDOT form to Firestore.");
  }
}

export async function updateAldotForm(id: string, formData: Partial<Omit<AldotFormData, 'id' | 'createdAt'>>): Promise<void> {
  try {
    const formDocRef = doc(db, "aldotForms", id);
    const dataToUpdate: Record<string, any> = { ...formData };
    
    if (formData.date && typeof formData.date === 'string') {
        dataToUpdate.date = Timestamp.fromDate(new Date(formData.date + 'T00:00:00Z'));
    }
    dataToUpdate.updatedAt = serverTimestamp();

    await updateDoc(formDocRef, dataToUpdate);
  } catch (e) {
    console.error("Error updating ALDOT form document: ", e);
    throw new Error("Failed to update ALDOT form in Firestore.");
  }
}

export async function getAldotFormById(id: string): Promise<AldotFormData | null> {
    try {
        const docRef = doc(db, "aldotForms", id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            const data = docSnap.data();
            // Return full ISO string for robust parsing on client, especially for print page.
            const formDate = data.date instanceof Timestamp ? data.date.toDate().toISOString() : data.date;

            return { 
                id: docSnap.id, 
                ...data,
                // For form inputs, we still only want the YYYY-MM-DD part.
                date: formDate.split('T')[0],
                // Add full date for other uses like printing
                fullDate: formDate,
            } as AldotFormData;
        } else {
            return null;
        }
    } catch (e) {
        console.error("Error fetching ALDOT form by ID: ", e);
        throw new Error("Failed to fetch ALDOT form from Firestore.");
    }
}

// --- Field Book Entries (Original and Summary) ---
export async function saveFieldBookEntry(
  entryData: Partial<FieldBookEntryData>,
  collectionName: "fieldBookEntries" | "fieldBookSummaryEntries"
): Promise<string> {
  try {
    const docRef = await addDoc(collection(db, collectionName), {
      ...entryData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return docRef.id;
  } catch (e) {
    console.error(`Error adding Field Book Entry document to ${collectionName}: `, e);
    throw new Error(`Failed to save Field Book Entry to Firestore collection ${collectionName}.`);
  }
}

export async function updateFieldBookEntry(
  id: string,
  entryData: Partial<FieldBookEntryData>,
  collectionName: "fieldBookEntries" | "fieldBookSummaryEntries"
): Promise<void> {
  try {
    const entryDocRef = doc(db, collectionName, id);
    await updateDoc(entryDocRef, {
        ...entryData,
        updatedAt: serverTimestamp()
    });
  } catch (e) {
    console.error(`Error updating Field Book Entry document in ${collectionName}: `, e);
    throw new Error(`Failed to update Field Book Entry in Firestore collection ${collectionName}.`);
  }
}

export async function getFieldBookEntryById(id: string, collectionName: "fieldBookEntries" | "fieldBookSummaryEntries"): Promise<FieldBookEntryDocument | null> {
    try {
        const docRef = doc(db, collectionName, id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            const data = docSnap.data();
             return { 
                id: docSnap.id, 
                ...data
            } as FieldBookEntryDocument;
        } else {
            return null;
        }
    } catch (e) {
        console.error(`Error fetching Field Book entry by ID from ${collectionName}: `, e);
        throw new Error(`Failed to fetch Field Book entry from Firestore collection ${collectionName}.`);
    }
}

// --- Stripe Quantities ---
export async function saveStripeQuantities(entryData: Omit<StripeQuantitiesDocument, 'id'>): Promise<string> {
    try {
        const dataToSave = {
            ...entryData,
            reportDate: Timestamp.fromDate(new Date(entryData.reportDate + 'T00:00:00Z')),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
        };
        const docRef = await addDoc(collection(db, "stripeQuantities"), dataToSave);
        return docRef.id;
    } catch (e) {
        console.error("Error adding Stripe Quantities document: ", e);
        throw new Error("Failed to save Stripe Quantities to Firestore.");
    }
}

export async function updateStripeQuantities(id: string, entryData: Partial<StripeQuantitiesData>): Promise<void> {
    try {
        const entryDocRef = doc(db, "stripeQuantities", id);
        const dataToUpdate: Record<string, any> = { ...entryData };

        if (entryData.reportDate && typeof entryData.reportDate === 'string') {
            dataToUpdate.reportDate = Timestamp.fromDate(new Date(entryData.reportDate + 'T00:00:00Z'));
        }
        dataToUpdate.updatedAt = serverTimestamp();
        
        await updateDoc(entryDocRef, dataToUpdate);
    } catch (e) {
        console.error("Error updating Stripe Quantities document: ", e);
        throw new Error("Failed to update Stripe Quantities in Firestore.");
    }
}

export async function getStripeQuantitiesById(id: string): Promise<StripeQuantitiesDocument | null> {
    try {
        const docRef = doc(db, "stripeQuantities", id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            const data = docSnap.data();
            const reportDate = data.reportDate instanceof Timestamp ? data.reportDate.toDate().toISOString().split('T')[0] : data.reportDate;
            return { id: docSnap.id, ...data, reportDate } as StripeQuantitiesDocument;
        } else {
            return null;
        }
    } catch (e) {
        console.error("Error fetching Stripe Quantities by ID: ", e);
        throw new Error("Failed to fetch Stripe Quantities from Firestore.");
    }
}

// --- Defect Reports (Video/Photo) ---
export async function saveDefectReport(reportData: Partial<DefectReportData>): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, "defectReports"), {
        ...reportData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return docRef.id;
    } catch (e) {
      console.error("Error adding Defect Report document: ", e);
      throw new Error("Failed to save Defect Report to Firestore.");
    }
}

export async function updateDefectReport(id: string, reportData: Partial<DefectReportData>): Promise<void> {
    try {
        const reportDocRef = doc(db, "defectReports", id);
        await updateDoc(reportDocRef, {
            ...reportData,
            updatedAt: serverTimestamp()
        });
    } catch (e) {
        console.error("Error updating Defect Report document: ", e);
        throw new Error("Failed to update Defect Report in Firestore.");
    }
}

export async function getDefectReportById(id: string): Promise<DefectReportDocument | null> {
    try {
        const docRef = doc(db, "defectReports", id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            return { id: docSnap.id, ...docSnap.data() } as DefectReportDocument;
        } else {
            return null;
        }
    } catch (e) {
        console.error("Error fetching Defect Report by ID: ", e);
        throw new Error("Failed to fetch Defect Report from Firestore.");
    }
}

// --- Project Photos ---
export async function saveProjectPhotoReport(reportData: ProjectPhotoReportData): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, "projectPhotoReports"), {
        ...reportData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return docRef.id;
    } catch (e) {
      console.error("Error adding Project Photo Report document: ", e);
      throw new Error("Failed to save Project Photo Report to Firestore.");
    }
}

export async function updateProjectPhotoReport(id: string, reportData: Partial<ProjectPhotoReportData>): Promise<void> {
    try {
        const reportDocRef = doc(db, "projectPhotoReports", id);
        await updateDoc(reportDocRef, {
            ...reportData,
            updatedAt: serverTimestamp()
        });
    } catch (e) {
        console.error("Error updating Project Photo Report document: ", e);
        throw new Error("Failed to update Project Photo Report in Firestore.");
    }
}

export async function getProjectPhotoReportById(id: string): Promise<ProjectPhotoReportDocument | null> {
    try {
        const docRef = doc(db, "projectPhotoReports", id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            return { id: docSnap.id, ...docSnap.data() } as ProjectPhotoReportDocument;
        } else {
            return null;
        }
    } catch (e) {
        console.error("Error fetching Project Photo Report by ID: ", e);
        throw new Error("Failed to fetch Project Photo Report from Firestore.");
    }
}


// --- AGGREGATED DASHBOARD FETCH ---
export async function getAllEntriesGroupedByProject(): Promise<Record<string, DashboardEntry[]>> {
    const collectionsToFetch = [
        { name: "aldotForms", type: "ALDOT BC-101" as const },
        { name: "fieldBookEntries", type: "Field Book" as const },
        { name: "fieldBookSummaryEntries", type: "Field Book" as const },
        { name: "defectReports", type: "Defect Report" as const },
        { name: "projectPhotoReports", type: "Project Photos" as const },
        { name: "stripeQuantities", type: "Stripe Quantities" as const },
    ];

    const allEntries: DashboardEntry[] = [];
    const allPromises = collectionsToFetch.map(async ({ name, type }) => {
        const collRef = collection(db, name);
        const q = query(collRef, orderBy("updatedAt", "desc"), limit(100));
        const snapshot = await getDocs(q);
        
        snapshot.forEach(doc => {
            const data = doc.data();

            if (data.updatedAt && data.projectName) {
                 let entry: DashboardEntry | null = null;
                 if (type === 'ALDOT BC-101') {
                    entry = { type, id: doc.id, projectName: data.projectName, updatedAt: data.updatedAt, inspectorName: data.inspectorName || '' };
                 } else if (type === 'Field Book') {
                    entry = { type, id: doc.id, projectName: data.projectName, updatedAt: data.updatedAt, rows: data.rows || [], entryType: data.entryType };
                 } else if (type === 'Defect Report') {
                    entry = { type, id: doc.id, projectName: data.projectName, updatedAt: data.updatedAt, title: data.title, attachments: data.attachments || [] };
                 } else if (type === 'Project Photos') {
                    entry = { type, id: doc.id, projectName: data.projectName, updatedAt: data.updatedAt, attachmentCount: data.attachments?.length || 0 };
                 } else if (type === 'Stripe Quantities') {
                    const rows = (data.rows || []) as StripeQuantitiesRow[];
                    const totalMileage = rows.reduce((sum, row) => sum + parseFloat(row.mileage || '0'), 0);
                    entry = { type, id: doc.id, projectName: data.projectName, updatedAt: data.updatedAt, rowCount: rows.length, totalMileage };
                 }
                
                if (entry) {
                    allEntries.push(entry);
                }
            }
        });
    });

    await Promise.all(allPromises);
    
    // Group by project name
    const grouped: Record<string, DashboardEntry[]> = {};
    for (const entry of allEntries) {
        const projectName = entry.projectName || "Uncategorized";
        if (!grouped[projectName]) {
            grouped[projectName] = [];
        }
        grouped[projectName].push(entry);
    }

    // Sort entries within each project group by date
    for(const projectName in grouped) {
        grouped[projectName].sort((a, b) => {
            const dateA = a.updatedAt;
            const dateB = b.updatedAt;
            if (dateA instanceof Timestamp && dateB instanceof Timestamp) {
                return dateB.toMillis() - dateA.toMillis();
            }
            return new Date(dateB as any).getTime() - new Date(dateA as any).getTime();
        });
    }

    return grouped;
}

    