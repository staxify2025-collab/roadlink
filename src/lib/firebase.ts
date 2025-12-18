
"use client";
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAalZ1IoFqPTvut_UXqgvKKxALX66Vd0_4",
  authDomain: "roadlink-2400-p8blo.firebaseapp.com",
  projectId: "roadlink-2400-p8blo",
  storageBucket: "roadlink-2400-p8blo.appspot.com",
  messagingSenderId: "999825818914",
  appId: "1:999825818914:web:17dfe332a87393750cd17b"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);
const auth = getAuth(app);

export { app, db, auth };
