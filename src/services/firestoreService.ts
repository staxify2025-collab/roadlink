
'use server';
import { db } from '@/lib/firebase';
import { collection, addDoc, getDocs, query, orderBy, limit, serverTimestamp, Timestamp } from 'firebase/firestore';
import type { AldotFormData, FieldBookEntryDocument, FieldBookRow, DashboardAldotFormEntry, DashboardFieldBookEntry } from '@/types/forms';


// --- ALDOT BC-101 Form ---

export async function saveAldotForm(formData: AldotFormData): Promise<string> {
  try {
    const docRef = await addDoc(collection(db, 'aldotForms'), {
      ...formData,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (e) {
    console.error('Error adding ALDOT form: ', e);
    throw new Error('Failed to save ALDOT form.');
  }
}

export async function getRecentAldotForms(count: number = 10): Promise<DashboardAldotFormEntry[]> {
  try {
    const q = query(collection(db, 'aldotForms'), orderBy('createdAt', 'desc'), limit(count));
    const querySnapshot = await getDocs(q);
    const forms: DashboardAldotFormEntry[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      // Convert Firestore Timestamp to a serializable format (ISO string)
      const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : new Date().toISOString();
      
      forms.push({
        id: doc.id,
        projectName: data.projectName || 'N/A',
        date: data.date || 'N/A', // Assuming date is stored directly as a string
        workDayNumber: data.workDayNumber || 'N/A',
        contractor: data.contractor || 'N/A',
        inspectorName: data.inspectorName || 'N/A',
        createdAt, // Keep as ISO string
      });
    });
    return forms;
  } catch (e) {
    console.error('Error fetching ALDOT forms: ', e);
    throw new Error('Failed to fetch ALDOT forms.');
  }
}

// --- Field Book Entries ---

export async function saveFieldBookEntry(rows: FieldBookRow[], remarks?: string): Promise<string> {
  // Filter out completely empty rows before saving, if desired
  const nonEmptyRows = rows.filter(row => 
    Object.values(row).some(value => typeof value === 'string' && value.trim() !== '')
  );

  if (nonEmptyRows.length === 0) {
    throw new Error("Cannot save an empty field book.");
  }

  try {
    const docRef = await addDoc(collection(db, 'fieldBookEntries'), {
      rows: nonEmptyRows,
      entryRemarks: remarks || '', // Optional overall remarks for the entry
      createdAt: serverTimestamp(),
      entryDate: new Date().toISOString().split('T')[0], // Save the date of the entry
      numberOfRows: nonEmptyRows.length,
    });
    return docRef.id;
  } catch (e) {
    console.error('Error adding field book entry: ', e);
    throw new Error('Failed to save field book entry.');
  }
}

export async function getRecentFieldBookEntries(count: number = 10): Promise<DashboardFieldBookEntry[]> {
  try {
    const q = query(collection(db, 'fieldBookEntries'), orderBy('createdAt', 'desc'), limit(count));
    const querySnapshot = await getDocs(q);
    const entries: DashboardFieldBookEntry[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      // Convert Firestore Timestamp to a serializable format (ISO string)
       const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : new Date().toISOString();

      entries.push({
        id: doc.id,
        entryDate: data.entryDate || 'N/A', // The date the field book itself refers to
        numberOfRows: data.numberOfRows || 0,
        entryRemarks: data.entryRemarks || 'No remarks',
        createdAt, // The timestamp when this entry was saved to Firestore
      });
    });
    return entries;
  } catch (e) {
    console.error('Error fetching field book entries: ', e);
    throw new Error('Failed to fetch field book entries.');
  }
}
