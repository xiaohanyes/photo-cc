import type { Layout } from '@/types/layout';
import { gridLayouts } from './grid';
import { freeformLayouts } from './freeform';

export const builtinLayouts: Layout[] = [...gridLayouts, ...freeformLayouts];
