
'use server';
import { db } from '@/lib/firebase';
import { collection, addDoc, getDocs, query, orderBy, limit, serverTimestamp, Timestamp, doc, updateDoc, deleteDoc, getDoc } from 'firebase/firestore';
import type { AldotFormData, FieldBookEntryDocument, FieldBookRow, DashboardAldotFormEntry, DashboardFieldBookEntry } from '@/types/forms';


// --- ALDOT BC-101 Form ---
export async function saveAldotForm(formData: Omit<AldotFormData, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  try {
    const docRef = await addDoc(collection(db, "aldotForms"), {
      ...formData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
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
    await updateDoc(formDocRef, {
        ...formData,
        updatedAt: serverTimestamp()
    });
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
            return { id: docSnap.id, ...docSnap.data() } as AldotFormData;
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
    const q = query(formsCollection, orderBy("updatedAt", "desc"), limit(count)); // Order by updatedAt
    const querySnapshot = await getDocs(q);
    
    const forms: DashboardAldotFormEntry[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      forms.push({
        id: doc.id,
        projectName: data.projectName || 'N/A',
        date: data.date, 
        inspectorName: data.inspectorName || 'N/A',
        createdAt: data.createdAt, // Keep createdAt for "created" info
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
  entryData: { rows: FieldBookRow[], entryType: 'standard' | 'summary' },
  collectionName: "fieldBookEntries" | "fieldBookSummaryEntries"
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
  entryData: { rows: FieldBookRow[], entryType: 'standard' | 'summary' },
  collectionName: "fieldBookEntries" | "fieldBookSummaryEntries"
): Promise<void> {
  try {
    const rowsToSave = entryData.rows.filter(row => 
        Object.values(row).some(val => typeof val === 'string' && val.trim() !== '' && val !== '0.00' && val !== '0')
    ).map(({ id, ...rest }) => rest);

    if (rowsToSave.length === 0) {
        throw new Error("Cannot update with an empty field book entry.");
    }
    const entryDocRef = doc(db, collectionName, id);
    await updateDoc(entryDocRef, {
        rows: rowsToSave,
        entryType: entryData.entryType,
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
            return { id: docSnap.id, ...docSnap.data() } as FieldBookEntryDocument;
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
    const q = query(entriesCollection, orderBy("updatedAt", "desc"), limit(count)); // Order by updatedAt
    const querySnapshot = await getDocs(q);
    
    const entries: DashboardFieldBookEntry[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data() as FieldBookEntryDocument;
      entries.push({
        id: doc.id,
        createdAt: data.createdAt, // Keep createdAt for "created" info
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
    const q = query(entriesCollection, orderBy("updatedAt", "desc"), limit(count)); // Order by updatedAt
    const querySnapshot = await getDocs(q);
    
    const entries: DashboardFieldBookEntry[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data() as FieldBookEntryDocument;
      entries.push({
        id: doc.id,
        createdAt: data.createdAt, // Keep createdAt for "created" info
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
