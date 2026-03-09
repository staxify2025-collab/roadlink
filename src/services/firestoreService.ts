
"use client";
import { db } from '@/lib/firebase';
import { collection, addDoc, getDocs, query, orderBy, limit, serverTimestamp, Timestamp, doc, updateDoc, deleteDoc, getDoc, collectionGroup, where } from 'firebase/firestore';
import type { AldotFormData, FieldBookEntryDocument, FieldBookRow, ProjectPhotosData, ProjectPhotosDocument, VideoReportData, VideoReportDocument, FieldBookEntryData, DashboardEntry, StripeQuantitiesData, StripeQuantitiesDocument, StripeQuantitiesRow, RoadAssessmentData, RoadAssessmentDocument, DeliveryTicketData, DeliveryTicketDocument } from '@/types/forms';


// --- ALDOT BC-101 Form ---
export async function saveAldotForm(formData: Omit<AldotFormData, 'id' | 'createdAt' | 'updatedAt'>, tenantId: string): Promise<string> {
  try {
    const dataToSave = {
      ...formData,
      tenantId,
      date: formData.date || '', // ensure it's a string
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
    
    if (formData.date) {
      dataToUpdate.date = formData.date;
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
            const date = data.date instanceof Timestamp ? data.date.toDate().toISOString() : data.date;

            return { 
                id: docSnap.id, 
                ...data,
                date,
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
  collectionName: "fieldBookEntries" | "fieldBookSummaryEntries",
  tenantId: string
): Promise<string> {
  try {
    const docRef = await addDoc(collection(db, collectionName), {
      ...entryData,
      tenantId,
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

// --- Project Photos ---
export async function saveProjectPhotos(reportData: ProjectPhotosData, tenantId: string): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, "projectPhotos"), {
        ...reportData,
        tenantId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return docRef.id;
    } catch (e) {
      console.error("Error adding Project Photos document: ", e);
      throw new Error("Failed to save Project Photos to Firestore.");
    }
}

export async function updateProjectPhotos(id: string, reportData: Partial<ProjectPhotosData>): Promise<void> {
    try {
        const reportDocRef = doc(db, "projectPhotos", id);
        await updateDoc(reportDocRef, {
            ...reportData,
            updatedAt: serverTimestamp()
        });
    } catch (e) {
        console.error("Error updating Project Photos document: ", e);
        throw new Error("Failed to update Project Photos in Firestore.");
    }
}

export async function getProjectPhotosById(id: string): Promise<ProjectPhotosDocument | null> {
    try {
        const docRef = doc(db, "projectPhotos", id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            return { id: docSnap.id, ...docSnap.data() } as ProjectPhotosDocument;
        } else {
            return null;
        }
    } catch (e) {
        console.error("Error fetching Project Photos by ID: ", e);
        throw new Error("Failed to fetch Project Photos from Firestore.");
    }
}


// --- Stripe Quantities ---
export async function saveStripeQuantities(entryData: Omit<StripeQuantitiesDocument, 'id'>, tenantId: string): Promise<string> {
    try {
        const dataToSave = {
            ...entryData,
            tenantId,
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

// --- Video Reports ---
export async function saveVideoReport(reportData: VideoReportData, tenantId: string): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, "videoReports"), {
        ...reportData,
        tenantId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return docRef.id;
    } catch (e) {
      console.error("Error adding Video Report document: ", e);
      throw new Error("Failed to save Video Report to Firestore.");
    }
}

export async function updateVideoReport(id: string, reportData: Partial<VideoReportData>): Promise<void> {
    try {
        const reportDocRef = doc(db, "videoReports", id);
        await updateDoc(reportDocRef, {
            ...reportData,
            updatedAt: serverTimestamp()
        });
    } catch (e) {
        console.error("Error updating Video Report document: ", e);
        throw new Error("Failed to update Video Report in Firestore.");
    }
}

export async function getVideoReportById(id: string): Promise<VideoReportDocument | null> {
    try {
        const docRef = doc(db, "videoReports", id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            return { id: docSnap.id, ...docSnap.data() } as VideoReportDocument;
        } else {
            return null;
        }
    } catch (e) {
        console.error("Error fetching Video Report by ID: ", e);
        throw new Error("Failed to fetch Video Report from Firestore.");
    }
}

// --- Road Assessments ---
export async function saveRoadAssessment(reportData: RoadAssessmentData, tenantId: string): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, "roadAssessments"), {
        ...reportData,
        tenantId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return docRef.id;
    } catch (e) {
      console.error("Error adding Road Assessment document: ", e);
      throw new Error("Failed to save Road Assessment to Firestore.");
    }
}

export async function updateRoadAssessment(id: string, reportData: Partial<RoadAssessmentData>): Promise<void> {
    try {
        const reportDocRef = doc(db, "roadAssessments", id);
        await updateDoc(reportDocRef, {
            ...reportData,
            updatedAt: serverTimestamp()
        });
    } catch (e) {
        console.error("Error updating Road Assessment document: ", e);
        throw new Error("Failed to update Road Assessment in Firestore.");
    }
}

export async function getRoadAssessmentById(id: string): Promise<RoadAssessmentDocument | null> {
    try {
        const docRef = doc(db, "roadAssessments", id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            return { id: docSnap.id, ...docSnap.data() } as RoadAssessmentDocument;
        } else {
            return null;
        }
    } catch (e) {
        console.error("Error fetching Road Assessment by ID: ", e);
        throw new Error("Failed to fetch Road Assessment from Firestore.");
    }
}

// --- Delivery Tickets ---
export async function saveDeliveryTicket(ticketData: Omit<DeliveryTicketData, 'id' | 'createdAt' | 'updatedAt'>, tenantId: string): Promise<string> {
    try {
        const dataToSave = {
            ...ticketData,
            tenantId,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
        };
        const docRef = await addDoc(collection(db, "deliveryTickets"), dataToSave);
        return docRef.id;
    } catch (e) {
        console.error("Error adding delivery ticket: ", e);
        throw new Error("Failed to save delivery ticket to Firestore.");
    }
}

export async function updateDeliveryTicket(id: string, ticketData: Partial<DeliveryTicketData>): Promise<void> {
    try {
        const docRef = doc(db, "deliveryTickets", id);
        await updateDoc(docRef, {
            ...ticketData,
            updatedAt: serverTimestamp()
        });
    } catch (e) {
        console.error("Error updating delivery ticket: ", e);
        throw new Error("Failed to update delivery ticket in Firestore.");
    }
}

export async function getDeliveryTicketById(id: string): Promise<DeliveryTicketDocument | null> {
    try {
        const docRef = doc(db, "deliveryTickets", id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            return { id: docSnap.id, ...docSnap.data() } as DeliveryTicketDocument;
        }
        return null;
    } catch (e) {
        console.error("Error fetching delivery ticket by ID: ", e);
        throw new Error("Failed to fetch delivery ticket from Firestore.");
    }
}


// --- AGGREGATED DASHBOARD FETCH ---
export async function getAllEntriesGroupedByProject(tenantId: string): Promise<Record<string, DashboardEntry[]>> {
    const collectionsToFetch = [
        { name: "aldotForms", type: "ALDOT BC-101" as const },
        { name: "fieldBookEntries", type: "Field Book" as const },
        { name: "fieldBookSummaryEntries", type: "Field Book" as const },
        { name: "videoReports", type: "Video Report" as const },
        { name: "stripeQuantities", type: "Stripe Quantities" as const },
        { name: "roadAssessments", type: "Road Assessment" as const },
        { name: "projectPhotos", type: "Project Photos" as const },
        { name: "deliveryTickets", type: "Delivery Ticket" as const },
    ];

    const allEntries: DashboardEntry[] = [];
    const allPromises = collectionsToFetch.map(async ({ name, type }) => {
        const collRef = collection(db, name);
        const q = query(
          collRef, 
          where("tenantId", "==", tenantId),
          orderBy("updatedAt", "desc"), 
          limit(100)
        );
        const snapshot = await getDocs(q);
        
        snapshot.forEach(doc => {
            const data = doc.data();

            if (data.updatedAt && data.projectName) {
                 let entry: DashboardEntry | null = null;
                 if (type === 'ALDOT BC-101') {
                    entry = { type, id: doc.id, projectName: data.projectName, updatedAt: data.updatedAt, inspectorName: data.inspectorName || '' };
                 } else if (type === 'Field Book') {
                    entry = { type, id: doc.id, projectName: data.projectName, updatedAt: data.updatedAt, rows: data.rows || [], entryType: data.entryType };
                 } else if (type === 'Video Report') {
                    entry = { type, id: doc.id, projectName: data.projectName, updatedAt: data.updatedAt, videoUrl: data.videoUrl };
                 } else if (type === 'Road Assessment') {
                    entry = { type, id: doc.id, projectName: data.projectName, updatedAt: data.updatedAt, videoUrl: data.videoUrl };
                 } else if (type === 'Stripe Quantities') {
                    const rows = (data.rows || []) as StripeQuantitiesRow[];
                    const totalMileage = rows.reduce((sum, row) => sum + parseFloat(row.mileage || '0'), 0);
                    entry = { type, id: doc.id, projectName: data.projectName, updatedAt: data.updatedAt, rowCount: rows.length, totalMileage };
                 } else if (type === 'Project Photos') {
                    const attachments = (data.attachments || []);
                    entry = { type, id: doc.id, projectName: data.projectName, updatedAt: data.updatedAt, attachmentCount: attachments.length };
                 } else if (type === 'Delivery Ticket') {
                    entry = { type, id: doc.id, projectName: data.projectName, updatedAt: data.updatedAt, ticketNumber: data.ticketNumber, tons: data.tons };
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
