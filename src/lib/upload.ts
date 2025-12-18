'use client';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { app } from '@/lib/firebase';

// Simple unique id
function makeId() {
  return crypto?.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2);
}

export async function uploadPhoto(file: File | Blob, folder = 'photos', fileName?: string) {
  const storage = getStorage(app);
  
  let name, ext;
  if (fileName) {
    name = fileName;
    ext = (name.split('.').pop() || 'bin').toLowerCase();
  } else if (file instanceof File) {
    name = file.name;
    ext = (name.split('.').pop() || 'bin').toLowerCase();
  } else {
    // For Blobs without a name (like video recordings)
    name = 'blob-upload';
    ext = (file.type.split('/')[1] || 'bin').toLowerCase();
  }

  const id = makeId();
  const finalFileName = fileName ? `${id}-${fileName}` : `${id}-${name}`;
  const path = `${folder}/${finalFileName}`;
  
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, file);
  const url = await getDownloadURL(storageRef);
  return { url, path };
}
