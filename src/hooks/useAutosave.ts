
"use client";

import { useState, useEffect, useRef } from 'react';
import { useDebouncedCallback } from 'use-debounce';

type SaveStatus = 'not-saved' | 'saving' | 'saved' | 'error';

export function useAutosave<T>(
  data: T,
  onSave: (data: T) => Promise<string | null | void>,
  delay: number = 3000
) {
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('not-saved');
  const initialDataRef = useRef(data);
  const isMounted = useRef(false);

  useEffect(() => {
    // On mount, set the initial data ref.
    initialDataRef.current = data;
    isMounted.current = true;
  }, []); // Runs only once on mount

  const debouncedSave = useDebouncedCallback(async () => {
    if (JSON.stringify(data) === JSON.stringify(initialDataRef.current)) {
      return;
    }
    
    setIsSaving(true);
    setSaveStatus('saving');
    try {
      await onSave(data);
      setSaveStatus('saved');
      initialDataRef.current = data; // Update baseline after successful save
    } catch (error) {
      console.error("Autosave failed:", error);
      setSaveStatus('error');
    } finally {
      setIsSaving(false);
    }
  }, delay);

  useEffect(() => {
    if (isMounted.current && JSON.stringify(data) !== JSON.stringify(initialDataRef.current)) {
      setSaveStatus('not-saved');
      debouncedSave();
    }
  }, [data, debouncedSave]);

  return { isSaving, saveStatus };
}
