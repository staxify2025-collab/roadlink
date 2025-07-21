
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
  
  // Use a ref to store the last successfully saved data state.
  // This is crucial to compare against to see if a new save is needed.
  const lastSavedDataRef = useRef<T | null>(null);
  
  const isMounted = useRef(false);

  useEffect(() => {
    // On mount, we consider the initial data as the "last saved" state.
    lastSavedDataRef.current = data;
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []); // Runs only once on mount, note: `data` is not in deps array on purpose

  const debouncedSave = useDebouncedCallback(async (dataToSave: T) => {
    // Only save if there's an actual change from the last saved state.
    if (JSON.stringify(dataToSave) === JSON.stringify(lastSavedDataRef.current)) {
      return;
    }
    
    setIsSaving(true);
    setSaveStatus('saving');
    try {
      // The onSave function should return the new ID if one was created
      const resultId = await onSave(dataToSave);
      if (isMounted.current) {
        setSaveStatus('saved');
        // Update the baseline to the data that was just successfully saved.
        lastSavedDataRef.current = dataToSave;
      }
    } catch (error) {
      console.error("Autosave failed:", error);
      if (isMounted.current) {
        setSaveStatus('error');
      }
    } finally {
      if (isMounted.current) {
        setIsSaving(false);
      }
    }
  }, delay);

  useEffect(() => {
    // This effect runs whenever the live `data` changes.
    if (!isMounted.current) return;

    // Check if the current data is different from the last *successfully saved* data.
    if (JSON.stringify(data) !== JSON.stringify(lastSavedDataRef.current)) {
      // If it's different, it means we have unsaved changes.
      setSaveStatus('not-saved');
      debouncedSave(data);
    }
  }, [data, debouncedSave]);

  return { isSaving, saveStatus };
}
