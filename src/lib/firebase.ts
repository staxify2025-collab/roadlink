// src/lib/firebase.ts
'use client';

import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// COPY from Firebase Console → Project settings → Your apps → Web app
const firebaseConfig = {
  apiKey: 'AIzaSyAaI2lIoFrPqTwUt_UXgvqKKXAL6v6do_4',
  authDomain: 'roadlink-2400-p8blo.firebaseapp.com',
  projectId: 'roadlink-2400-p8blo',
  storageBucket: 'roadlink-2400-p8blo.firebasestorage.app',
  messagingSenderId: '999285188914',
  appId: '1:999285188914:web:17dfe332a87397530cd17b',
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

const db = getFirestore(app);
const storage = getStorage(app);

export { app, db, storage };
