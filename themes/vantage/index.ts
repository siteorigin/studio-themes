import type { AuthoredPack } from '@catalogue/pack';
import { VANTAGE } from './pack';
import { loadComponents } from './components';

/** Vantage: every component a real Svelte component, read from `components/`. */
export const VANTAGE_PACK: AuthoredPack = VANTAGE.define(loadComponents());
