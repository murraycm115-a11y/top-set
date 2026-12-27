import type { Program } from '@/lib/logic';
/** The wide program grid only exists in a browser. Phones and iPads use the regular program page. */
export const Grid = (_: { p: Program }) => null;
