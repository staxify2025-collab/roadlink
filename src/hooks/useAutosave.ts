
"use client";

import { useState, useEffect, useRef, useCallback } from 'react';
import { useDebouncedCallback } from 'use-debounce';

type SaveStatus = 'not-saved' | 'saving' | 'saved' | 'error';

// Helper function to create a stable string representation of the data
const getStableJson = (data: any): string => {
  if (data === undefined) return 'undefined';
  if (data === null) return 'null';
  if (typeof data !== 'object') return JSON.stringify(data);

  const sortedData = Object.keys(data)
    .sort()
    .reduce((acc, key) => {
      acc[key] = data[key];
      return acc;
    }, {} as any);
  
  return JSON.stringify(sortedData);
};


export function useAutosave<T>(
  data: T,
  onSave: (data: T) => Promise<string | null | void>,
  delay: number = 3000
) {
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('not-saved');
  
  const lastSavedDataRef = useRef<string | null>(null);
  const isMounted = useRef(false);

  useEffect(() => {
    isMounted.current = true;
    lastSavedDataRef.current = getStableJson(data);
    return () => { isMounted.current = false; };
     // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const debouncedSave = useDebouncedCallback(async (dataToSave: T) => {
    const dataJson = getStableJson(dataToSave);
    if (dataJson === lastSavedDataRef.current) {
      return;
    }
    
    setIsSaving(true);
    setSaveStatus('saving');
    try {
      await onSave(dataToSave);
      if (isMounted.current) {
        setSaveStatus('saved');
        lastSavedDataRef.current = dataJson;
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

  const forceSave = useCallback(async () => {
    debouncedSave.cancel();
    setIsSaving(true);
    setSaveStatus('saving');
    try {
      await onSave(data);
      if (isMounted.current) {
        setSaveStatus('saved');
        lastSavedDataRef.current = getStableJson(data);
        return 'saved';
      }
    } catch (error) {
      console.error("Manual save failed:", error);
      if (isMounted.current) {
        setSaveStatus('error');
        return 'error';
      }
    } finally {
      if (isMounted.current) {
        setIsSaving(false);
      }
    }
    return 'error';
  }, [onSave, data, debouncedSave]);


  useEffect(() => {
    if (!isMounted.current) return;

    if (getStableJson(data) !== lastSavedDataRef.current) {
      setSaveStatus('not-saved');
      debouncedSave(data);
    }
  }, [data, debouncedSave]);

  return { isSaving, saveStatus, forceSave, debouncedSave };
}

    