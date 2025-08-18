
import {initializeApp, getApp, getApps} from 'firebase/app';
import {getFirestore} from 'firebase/firestore';
import {getStorage} from 'firebase/storage';
import {getAuth} from 'firebase/auth';

const firebaseConfig = {
  projectId: "roadlink-2400-p8blo",
  appId: "1:999825818914:web:17dfe332a87393750cd17b",
  storageBucket: "roadlink-2400-p8blo.firebasestorage.app",
  apiKey: "AIzaSyAalZ1IoFqPTvut_UXqgvKKxALX66Vd0_4",
  authDomain: "roadlink-2400-p8blo.firebaseapp.com",
  messagingSenderId: "999825818914",
};

// Initialize Firebase
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

const db = getFirestore(app);
const storage = getStorage(app);
const auth = getAuth(app);

export {app, db, storage, auth};
