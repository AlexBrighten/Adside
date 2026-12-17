'use client';

import React, { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from 'react';

const PITCH_MODAL_STORAGE_KEY = 'adside_intro_pitch_dismissed_v1';
const PITCH_MODAL_EVENT = 'adside-pitch-modal-change';
let memoryDismissed = false;

interface PitchModalContextValue {
  isOpen: boolean;
  openModal: () => void;
  closeModal: () => void;
}

const PitchModalContext = createContext<PitchModalContextValue | null>(null);

function subscribePitchModal(onStoreChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === PITCH_MODAL_STORAGE_KEY) {
      onStoreChange();
    }
  };
  const onCustom = () => {
    onStoreChange();
  };

  window.addEventListener('storage', onStorage);
  window.addEventListener(PITCH_MODAL_EVENT, onCustom);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(PITCH_MODAL_EVENT, onCustom);
  };
}

function getPitchModalSnapshot(): boolean {
  if (memoryDismissed) return false;
  try {
    return window.sessionStorage.getItem(PITCH_MODAL_STORAGE_KEY) !== '1';
  } catch {
    return !memoryDismissed;
  }
}

function getPitchModalServerSnapshot(): boolean {
  return false;
}

export function PitchModalProvider({ children }: { children: React.ReactNode }) {
  const isOpen = useSyncExternalStore(
    subscribePitchModal,
    getPitchModalSnapshot,
    getPitchModalServerSnapshot
  );

  const openModal = useCallback(() => {
    memoryDismissed = false;
    try {
      window.sessionStorage.removeItem(PITCH_MODAL_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new Event(PITCH_MODAL_EVENT));
  }, []);

  const closeModal = useCallback(() => {
    memoryDismissed = true;
    try {
      window.sessionStorage.setItem(PITCH_MODAL_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new Event(PITCH_MODAL_EVENT));
  }, []);

  const value = useMemo(
    () => ({ isOpen, openModal, closeModal }),
    [isOpen, openModal, closeModal]
  );

  return <PitchModalContext.Provider value={value}>{children}</PitchModalContext.Provider>;
}

export function usePitchModal(): PitchModalContextValue {
  const ctx = useContext(PitchModalContext);
  if (!ctx) {
    throw new Error('usePitchModal must be used inside PitchModalProvider');
  }
  return ctx;
}
