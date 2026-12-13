import AsyncStorage from '@react-native-async-storage/async-storage';
import {createContext, type PropsWithChildren, useContext, useEffect, useMemo, useState, useSyncExternalStore} from 'react';

/** Stand-in for the OOBE-vs-signed-in session state that the root layout guards on. Persisted so cold starts work. */
let signedIn = false;
let loaded = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());

export const setSignedIn = (v: boolean) => {
  signedIn = v;
  AsyncStorage.setItem('spike.signedIn', v ? '1' : '0').catch(() => {});
  emit();
};

AsyncStorage.getItem('spike.signedIn')
  .then(v => {
    signedIn = v === '1';
  })
  .catch(() => {})
  .finally(() => {
    loaded = true;
    emit();
  });

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useSpikeState = () => {
  const s = useSyncExternalStore(subscribe, () => signedIn);
  const l = useSyncExternalStore(subscribe, () => loaded);
  return {signedIn: s, loaded: l, setSignedIn};
};
export const SpikeStateProvider = ({children}: PropsWithChildren) => <>{children}</>;
void createContext; void useContext; void useEffect; void useMemo; void useState;
