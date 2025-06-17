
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
        date: data.date, // This is already a string from the form
        inspectorName: data.inspectorName || 'N/A',
        createdAt: data.createdAt, // This will be a Firestore Timestamp
      });
    });
    return forms;
  } catch (e) {
    console.error("Error fetching recent ALDOT forms: ", e);
    throw new Error("Failed to fetch ALDOT forms from Firestore.");
  }
}


// --- Field Book Entries ---
export async function saveFieldBookEntry(entryData: { rows: FieldBookRow[] }): Promise<string> {
  try {
    // We only store non-empty rows. The id from FieldBookRow is client-side only.
    const rowsToSave = entryData.rows.filter(row => 
        Object.values(row).some(val => typeof val === 'string' && val.trim() !== '')
    ).map(({ id, ...rest }) => rest); // Exclude client-side id

    if (rowsToSave.length === 0) {
        throw new Error("Cannot save an empty field book entry.");
    }

    const docRef = await addDoc(collection(db, "fieldBookEntries"), {
      rows: rowsToSave, // Store the array of row objects
      createdAt: serverTimestamp()
    });
    console.log("Field Book Entry Document written with ID: ", docRef.id);
    return docRef.id;
  } catch (e) {
    console.error("Error adding Field Book Entry document: ", e);
    throw new Error("Failed to save Field Book Entry to Firestore.");
  }
}

export async function getRecentFieldBookEntries(count: number = 20): Promise<DashboardFieldBookEntry[]> {
  try {
    const entriesCollection = collection(db, "fieldBookEntries");
    const q = query(entriesCollection, orderBy("createdAt", "desc"), limit(count));
    const querySnapshot = await getDocs(q);
    
    const entries: DashboardFieldBookEntry[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data() as FieldBookEntryDocument; // Cast to include 'rows'
      entries.push({
        id: doc.id,
        createdAt: data.createdAt, // Firestore Timestamp
        rows: data.rows || [], // Array of FieldBookRow (without client-side id)
      });
    });
    return entries;
  } catch (e) {
    console.error("Error fetching recent Field Book entries: ", e);
    throw new Error("Failed to fetch Field Book entries from Firestore.");
  }
}
