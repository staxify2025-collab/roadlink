
"use client";

import { useState, useEffect, useRef } from 'react';
import { useDebouncedCallback } from 'use-debounce';

type SaveStatus = 'not-saved' | 'saving' | 'saved' | 'error';

// Helper function to create a stable string representation of the data
const getStableJson = (data: any): string => {
  if (data === undefined) return 'undefined';
  if (data === null) return 'null';
  // Sort object keys for a consistent string representation
  return JSON.stringify(data, Object.keys(data).sort());
};


export function useAutosave<T>(
  data: T,
  onSave: (data: T) => Promise<string | null | void>,
  delay: number = 3000
) {
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('not-saved');
  
  const lastSavedDataRef = useRef<T | null>(null);
  const isMounted = useRef(false);

  useEffect(() => {
    lastSavedDataRef.current = data;
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  const debouncedSave = useDebouncedCallback(async (dataToSave: T) => {
    // Use the stable JSON comparison
    if (getStableJson(dataToSave) === getStableJson(lastSavedDataRef.current)) {
      return;
    }
    
    setIsSaving(true);
    setSaveStatus('saving');
    try {
      await onSave(dataToSave);
      if (isMounted.current) {
        setSaveStatus('saved');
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
    if (!isMounted.current) return;

    // Use the stable JSON comparison
    if (getStableJson(data) !== getStableJson(lastSavedDataRef.current)) {
      setSaveStatus('not-saved');
      debouncedSave(data);
    }
  }, [data, debouncedSave]);

  return { isSaving, saveStatus };
}
