
'use server';
import { db } from '@/lib/firebase';
import { collection, addDoc, getDocs, query, orderBy, limit, serverTimestamp, Timestamp } from 'firebase/firestore';
import type { AldotFormData, FieldBookEntryDocument, FieldBookRow, DashboardAldotFormEntry, DashboardFieldBookEntry } from '@/types/forms';


// --- ALDOT BC-101 Form ---
export async function saveAldotForm(formData: Omit<AldotFormData, 'id' | 'createdAt'>): Promise<string> {
  try {
    const docRef = await addDoc(collection(db, "aldotForms"), {
      ...formData,
      createdAt: serverTimestamp() 
    });
    console.log("ALDOT Form Document written with ID: ", docRef.id);
    return docRef.id;
  } catch (e) {
    console.error("Error adding ALDOT form document: ", e);
    throw new Error("Failed to save ALDOT form to Firestore.");
  }
}

export async function getRecentAldotForms(count: number = 20): Promise<DashboardAldotFormEntry[]> {
  try {
    const formsCollection = collection(db, "aldotForms");
    const q = query(formsCollection, orderBy("createdAt", "desc"), limit(count));
    const querySnapshot = await getDocs(q);
    
    const forms: DashboardAldotFormEntry[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      forms.push({
        id: doc.id,
        projectName: data.projectName || 'N/A',
        date: data.date, 
        inspectorName: data.inspectorName || 'N/A',
        createdAt: data.createdAt, 
      });
    });
    return forms;
  } catch (e) {
    console.error("Error fetching recent ALDOT forms: ", e);
    throw new Error("Failed to fetch ALDOT forms from Firestore.");
  }
}


// --- Field Book Entries (Original and Summary) ---
export async function saveFieldBookEntry(
  entryData: { rows: FieldBookRow[] },
  collectionName: "fieldBookEntries" | "fieldBookSummaryEntries" = "fieldBookEntries" // Default to original
): Promise<string> {
  try {
    const rowsToSave = entryData.rows.filter(row => 
        Object.values(row).some(val => typeof val === 'string' && val.trim() !== '' && val !== '0.00' && val !== '0')
    ).map(({ id, ...rest }) => rest); 

    if (rowsToSave.length === 0) {
        throw new Error("Cannot save an empty field book entry.");
    }

    const docRef = await addDoc(collection(db, collectionName), {
      rows: rowsToSave,
      createdAt: serverTimestamp()
    });
    console.log(`Field Book Entry Document written to ${collectionName} with ID: `, docRef.id);
    return docRef.id;
  } catch (e) {
    console.error(`Error adding Field Book Entry document to ${collectionName}: `, e);
    throw new Error(`Failed to save Field Book Entry to Firestore collection ${collectionName}.`);
  }
}

// Fetches from the original fieldBookEntries collection for the dashboard
export async function getRecentFieldBookEntries(count: number = 20): Promise<DashboardFieldBookEntry[]> {
  try {
    const entriesCollection = collection(db, "fieldBookEntries"); // Specific to original for now
    const q = query(entriesCollection, orderBy("createdAt", "desc"), limit(count));
    const querySnapshot = await getDocs(q);
    
    const entries: DashboardFieldBookEntry[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data() as FieldBookEntryDocument;
      entries.push({
        id: doc.id,
        createdAt: data.createdAt,
        rows: data.rows || [], 
      });
    });
    return entries;
  } catch (e) {
    console.error("Error fetching recent Field Book entries: ", e);
    throw new Error("Failed to fetch Field Book entries from Firestore.");
  }
}

// If you later want to fetch summary entries for a different dashboard/view:
// export async function getRecentFieldBookSummaryEntries(count: number = 20): Promise<DashboardFieldBookEntry[]> {
//   try {
//     const entriesCollection = collection(db, "fieldBookSummaryEntries");
//     const q = query(entriesCollection, orderBy("createdAt", "desc"), limit(count));
//     // ... similar logic as getRecentFieldBookEntries
//   } catch (e) {
//     console.error("Error fetching recent Field Book Summary entries: ", e);
//     throw new Error("Failed to fetch Field Book Summary entries from Firestore.");
//   }
// }

    