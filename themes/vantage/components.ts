/** Vantage's components, read from `components/` (see shared/components.ts). */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { componentLoader } from '../../shared/components';
import { VANTAGE } from './pack';

export const { loadComponent, loadComponents } = componentLoader(VANTAGE, join(dirname(fileURLToPath(import.meta.url)), 'components'));
