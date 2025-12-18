'use client';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { app } from '@/lib/firebase';

// Simple unique id
function makeId() {
  return crypto?.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2);
}

export async function uploadPhoto(file: File | Blob, folder = 'photos', providedFileName?: string) {
  const storage = getStorage(app);
  
  let name, ext;
  if (providedFileName) {
    name = providedFileName;
    ext = (name.split('.').pop() || 'bin').toLowerCase();
  } else if (file instanceof File && file.name) {
    name = file.name;
    ext = (name.split('.').pop() || 'bin').toLowerCase();
  } else {
    // For Blobs without a name (like video recordings)
    ext = (file.type.split('/')[1] || 'bin').toLowerCase();
    name = `blob-upload.${ext}`;
  }

  const id = makeId();
  const finalFileName = `${id}-${name}`;
  const path = `${folder}/${finalFileName}`;
  
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, file);
  const url = await getDownloadURL(storageRef);
  return { url, path };
}
