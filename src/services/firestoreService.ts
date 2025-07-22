
'use server';
import { db } from '@/lib/firebase';
import { collection, addDoc, getDocs, query, orderBy, limit, serverTimestamp, Timestamp, doc, updateDoc, deleteDoc, getDoc } from 'firebase/firestore';
import type { AldotFormData, FieldBookEntryDocument, FieldBookRow, DashboardAldotFormEntry, DashboardFieldBookEntry, DefectReportData, DefectReportDocument, DashboardDefectReportEntry } from '@/types/forms';

// Helper to convert Timestamps to Dates for form population if needed, though usually forms take strings/numbers
// For now, forms handle Timestamps by just taking other fields. If Date objects were needed for date pickers from Firestore data:
// const convertTimestamps = (data: any) => {
//   const newData = { ...data };
//   for (const key in newData) {
//     if (newData[key] instanceof Timestamp) {
//       newData[key] = newData[key].toDate();
//     }
//   }
//   return newData;
// };


// --- ALDOT BC-101 Form ---
export async function saveAldotForm(formData: Omit<AldotFormData, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  try {
    const dataToSave = {
      ...formData,
      // Ensure date is a consistent timestamp, assuming UTC
      date: formData.date ? Timestamp.fromDate(new Date(formData.date + 'T00:00:00Z')) : serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const docRef = await addDoc(collection(db, "aldotForms"), dataToSave);
    console.log("ALDOT Form Document written with ID: ", docRef.id);
    return docRef.id;
  } catch (e) {
    console.error("Error adding ALDOT form document: ", e);
    throw new Error("Failed to save ALDOT form to Firestore.");
  }
}

export async function updateAldotForm(id: string, formData: Partial<Omit<AldotFormData, 'id' | 'createdAt'>>): Promise<void> {
  try {
    const formDocRef = doc(db, "aldotForms", id);
    const dataToUpdate = {
        ...formData,
        // Ensure date is a consistent timestamp if it's being updated
        ...(formData.date && { date: Timestamp.fromDate(new Date(formData.date + 'T00:00:00Z')) }),
        updatedAt: serverTimestamp()
    };
    await updateDoc(formDocRef, dataToUpdate);
    console.log("ALDOT Form Document updated with ID: ", id);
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
            // Convert Firestore Timestamp back to a 'yyyy-MM-dd' string for the form input
            const formDate = data.date instanceof Timestamp ? data.date.toDate().toISOString().split('T')[0] : data.date;

            return { 
                id: docSnap.id, 
                ...data,
                date: formDate,
            } as AldotFormData;
        } else {
            console.log("No such ALDOT form document!");
            return null;
        }
    } catch (e) {
        console.error("Error fetching ALDOT form by ID: ", e);
        throw new Error("Failed to fetch ALDOT form from Firestore.");
    }
}

export async function getRecentAldotForms(count: number = 20): Promise<DashboardAldotFormEntry[]> {
  try {
    const formsCollection = collection(db, "aldotForms");
    const q = query(formsCollection, orderBy("updatedAt", "desc"), limit(count));
    const querySnapshot = await getDocs(q);
    
    const forms: DashboardAldotFormEntry[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      // Convert timestamp to a readable date string for the dashboard
      const displayDate = data.date instanceof Timestamp ? data.date.toDate().toLocaleDateString('en-US') : 'N/A';

      forms.push({
        id: doc.id,
        projectName: data.projectName || 'N/A',
        date: displayDate, 
        inspectorName: data.inspectorName || 'N/A',
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      });
    });
    return forms;
  } catch (e) {
    console.error("Error fetching recent ALDOT forms: ", e);
    throw new Error("Failed to fetch ALDOT forms from Firestore.");
  }
}

export async function deleteAldotForm(id: string): Promise<void> {
    try {
        await deleteDoc(doc(db, "aldotForms", id));
        console.log("ALDOT Form document deleted with ID: ", id);
    } catch (e) {
        console.error("Error deleting ALDOT form document: ", e);
        throw new Error("Failed to delete ALDOT form from Firestore.");
    }
}


// --- Field Book Entries (Original and Summary) ---
export async function saveFieldBookEntry(
  entryData: { rows: Omit<FieldBookRow, 'id'>[], entryType: 'standard' | 'summary' }, // Omit client-side id from rows
  collectionName: "fieldBookEntries" | "fieldBookSummaryEntries"
): Promise<string> {
  try {
    // Rows are already pre-processed (non-empty, id omitted) by the calling component
    if (entryData.rows.length === 0) {
        throw new Error("Cannot save an empty field book entry.");
    }

    const docRef = await addDoc(collection(db, collectionName), {
      rows: entryData.rows, // Save rows without client-side id
      entryType: entryData.entryType,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    console.log(`Field Book Entry Document written to ${collectionName} with ID: `, docRef.id);
    return docRef.id;
  } catch (e) {
    console.error(`Error adding Field Book Entry document to ${collectionName}: `, e);
    throw new Error(`Failed to save Field Book Entry to Firestore collection ${collectionName}.`);
  }
}

export async function updateFieldBookEntry(
  id: string,
  entryData: { rows: Omit<FieldBookRow, 'id'>[], entryType: 'standard' | 'summary' }, // Omit client-side id from rows
  collectionName: "fieldBookEntries" | "fieldBookSummaryEntries"
): Promise<void> {
  try {
    // Rows are already pre-processed by the calling component
    if (entryData.rows.length === 0) {
        throw new Error("Cannot update with an empty field book entry.");
    }
    const entryDocRef = doc(db, collectionName, id);
    await updateDoc(entryDocRef, {
        rows: entryData.rows, // Save rows without client-side id
        entryType: entryData.entryType, // Though entryType typically doesn't change
        updatedAt: serverTimestamp()
    });
    console.log(`Field Book Entry document in ${collectionName} updated with ID: `, id);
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
                rows: data.rows || [], // Ensure rows is always an array
                createdAt: data.createdAt,
                updatedAt: data.updatedAt,
                entryType: data.entryType,
            } as FieldBookEntryDocument;
        } else {
            console.log(`No such Field Book document in ${collectionName}!`);
            return null;
        }
    } catch (e) {
        console.error(`Error fetching Field Book entry by ID from ${collectionName}: `, e);
        throw new Error(`Failed to fetch Field Book entry from Firestore collection ${collectionName}.`);
    }
}

export async function getRecentFieldBookEntries(count: number = 20): Promise<DashboardFieldBookEntry[]> {
  try {
    const entriesCollection = collection(db, "fieldBookEntries"); 
    const q = query(entriesCollection, orderBy("updatedAt", "desc"), limit(count));
    const querySnapshot = await getDocs(q);
    
    const entries: DashboardFieldBookEntry[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data() as FieldBookEntryDocument;
      entries.push({
        id: doc.id,
        createdAt: data.createdAt, 
        updatedAt: data.updatedAt,
        rows: data.rows || [], 
        entryType: 'standard',
      });
    });
    return entries;
  } catch (e) {
    console.error("Error fetching recent Standard Field Book entries: ", e);
    throw new Error("Failed to fetch Standard Field Book entries from Firestore.");
  }
}

export async function getRecentFieldBookSummaryEntries(count: number = 20): Promise<DashboardFieldBookEntry[]> {
  try {
    const entriesCollection = collection(db, "fieldBookSummaryEntries");
    const q = query(entriesCollection, orderBy("updatedAt", "desc"), limit(count));
    const querySnapshot = await getDocs(q);
    
    const entries: DashboardFieldBookEntry[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data() as FieldBookEntryDocument;
      entries.push({
        id: doc.id,
        createdAt: data.createdAt, 
        updatedAt: data.updatedAt,
        rows: data.rows || [],
        entryType: 'summary',
      });
    });
    return entries;
  } catch (e) {
    console.error("Error fetching recent Field Book Summary entries: ", e);
    throw new Error("Failed to fetch Field Book Summary entries from Firestore.");
  }
}

export async function deleteFieldBookEntry(id: string, collectionName: "fieldBookEntries" | "fieldBookSummaryEntries"): Promise<void> {
    try {
        await deleteDoc(doc(db, collectionName, id));
        console.log(`Field Book Entry document in ${collectionName} deleted with ID: `, id);
    } catch (e) {
        console.error(`Error deleting Field Book entry document from ${collectionName}: `, e);
        throw new Error(`Failed to delete Field Book entry from Firestore collection ${collectionName}.`);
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

export async function getRecentDefectReports(count: number = 20): Promise<DashboardDefectReportEntry[]> {
    try {
      const reportsCollection = collection(db, "defectReports");
      const q = query(reportsCollection, orderBy("updatedAt", "desc"), limit(count));
      const querySnapshot = await getDocs(q);
      
      const reports: DashboardDefectReportEntry[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        reports.push({
          id: doc.id,
          title: data.title || 'Untitled Report',
          reportDate: data.reportDate, 
          inspectorName: data.inspectorName || 'N/A',
          attachmentCount: data.attachments?.length || 0,
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
        });
      });
      return reports;
    } catch (e) {
      console.error("Error fetching recent defect reports: ", e);
      throw new Error("Failed to fetch defect reports from Firestore.");
    }
  }

