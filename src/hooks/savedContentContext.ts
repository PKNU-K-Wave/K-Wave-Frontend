import { createContext, useContext } from 'react';
import type { KWaveContent } from '../types/content';

type SavedState = { items: KWaveContent[]; ready: boolean; error: string | null; toggle: (item: KWaveContent) => void; signedIn: boolean; busy: boolean; loading: boolean; retrying: boolean; retry: () => void; dismiss: () => void };
export const SavedContentContext = createContext<SavedState>({ items: [], ready: true, error: null, toggle: () => undefined, signedIn: false, busy: false, loading: false, retrying: false, retry: () => undefined, dismiss: () => undefined });
export const useSavedContent = () => useContext(SavedContentContext);
