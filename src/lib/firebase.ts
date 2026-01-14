'use client';
import {initializeApp} from 'firebase/app';
import {getFirestore, enableIndexedDbPersistence} from 'firebase/firestore';
import {getStorage} from 'firebase/storage';

const firebaseConfig = {
  apiKey: 'AIzaSyChInoEnirLQd5J3X2pS3J1bWf6sJso8_Y',
  authDomain: 'roadlink-2400-p8blo.firebaseapp.com',
  projectId: 'roadlink-2400-p8blo',
  storageBucket: 'roadlink-2400-p8blo.appspot.com',
  messagingSenderId: '779532684534',
  appId: '1:779532684534:web:0d18804921ad5859187399',
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const storage = getStorage(app);

// Enable persistence only on the client-side
if (typeof window !== 'undefined') {
    enableIndexedDbPersistence(db).catch((err) => {
        if (err.code == 'failed-precondition') {
            console.warn(
                'Firestore Persistence could not be enabled. ' +
                'This is likely because another tab is already open with persistence enabled.'
            );
        } else if (err.code == 'unimplemented') {
            console.warn(
                'Firestore Persistence is not available in this browser environment.'
            );
        }
    });
}


export {app};
