'use client';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { app } from '@/lib/firebase';

// Simple unique id
function makeId() {
  return crypto?.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2);
}

export async function uploadPhoto(file: File, folder = 'photos') {
  const storage = getStorage(app);
  const ext = (file.name.split('.').pop() || 'bin').toLowerCase();
  const id = makeId();
  const path = `${folder}/${id}.${ext}`;
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, file);
  const url = await getDownloadURL(storageRef);
  return { url, path };
}
