
'use server';
import { db } from '@/lib/firebase';
import { collection, addDoc, getDocs, query, orderBy, limit, serverTimestamp, Timestamp, doc, updateDoc, deleteDoc, getDoc, collectionGroup } from 'firebase/firestore';
import type { AldotFormData, FieldBookEntryDocument, FieldBookRow, DefectReportData, DefectReportDocument, ProjectPhotoReportData, ProjectPhotoReportDocument, FieldBookEntryData, DashboardEntry } from '@/types/forms';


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
            const formDate = data.date instanceof Timestamp ? data.date.toDate().toISOString().split('T')[0] : data.date;

            return { 
                id: docSnap.id, 
                ...data,
                date: formDate,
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

// --- Defect Reports (Video/Photo) ---
export async function saveDefectReport(reportData: DefectReportData): Promise<string> {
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
    ];

    const allEntries: DashboardEntry[] = [];

    for (const { name, type } of collectionsToFetch) {
        const collRef = collection(db, name);
        const q = query(collRef, orderBy("updatedAt", "desc"), limit(100));
        const snapshot = await getDocs(q);
        
        snapshot.forEach(doc => {
            const data = doc.data();

            // All documents must have updatedAt and projectName for this to be stable.
            // These fields are now enforced in the save/update functions.
            if (data.updatedAt && data.projectName) {
                 const entry: DashboardEntry = {
                    id: doc.id,
                    type: type,
                    projectName: data.projectName,
                    updatedAt: data.updatedAt,
                    // Add specific fields needed for display
                    ...(type === 'ALDOT BC-101' && { inspectorName: data.inspectorName || '' }),
                    ...(type === 'Field Book' && { rows: data.rows || [], entryType: data.entryType }),
                    ...(type === 'Defect Report' && { title: data.title, attachmentCount: data.attachments?.length || 0 }),
                    ...(type === 'Project Photos' && { attachmentCount: data.attachments?.length || 0 }),
                };
                allEntries.push(entry);
            }
        });
    }
    
    // Group by project name
    const grouped: Record<string, DashboardEntry[]> = {};
    for (const entry of allEntries) {
        const projectName = entry.projectName || "Uncategorized";
        if (!grouped[projectName]) {
            grouped[projectName] = [];
        }
        grouped[projectName].push(entry);
    }

    // Sort entries within each project group by date (already sorted by query, but good practice)
    for(const projectName in grouped) {
        grouped[projectName].sort((a, b) => {
            const dateA = a.updatedAt;
            const dateB = b.updatedAt;
            if (dateA instanceof Timestamp && dateB instanceof Timestamp) {
                return dateB.toMillis() - dateA.toMillis();
            }
            // Fallback for just-created items that might not have a Timestamp object yet
            return new Date(dateB as any).getTime() - new Date(dateA as any).getTime();
        });
    }

    return grouped;
}
