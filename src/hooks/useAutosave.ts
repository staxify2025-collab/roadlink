
"use client";

import { useState, useEffect, useRef, useCallback } from 'react';
import { useDebouncedCallback } from 'use-debounce';

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export function useAutosave<T>(
  data: T,
  onSave: (data: T) => Promise<string | null | void>,
  delay: number = 2000
) {
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const initialDataRef = useRef(data);

  const hasChanged = JSON.stringify(data) !== JSON.stringify(initialDataRef.current);

  const debouncedSave = useDebouncedCallback(async () => {
    if (!hasChanged) {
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
    // When data changes, if it's different from the initial state,
    // change status to idle to show "Unsaved Changes"
    if (hasChanged) {
        setSaveStatus('idle');
        debouncedSave();
    }
  }, [data, debouncedSave, hasChanged]);

  return { isSaving, saveStatus };
}

    