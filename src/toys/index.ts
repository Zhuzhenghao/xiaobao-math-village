import type { ExploreChallenge, ExploreMode } from '../core/exploreEngine';
import { compareToy } from './compareToy';
import { countPickToy } from './countPickToy';
import { numberBondToy } from './numberBondToy';
import type { ToyPlugin } from './types';

export type { ToyContext, ToyPlugin } from './types';

/**
 * Plugin registry for all non-equation playful math toys.
 * Community contributors can add a new toy by implementing ToyPlugin and registering it here.
 */
export const TOY_REGISTRY: Record<ExploreMode, ToyPlugin<never>> = {
  'count-pick': countPickToy as ToyPlugin<never>,
  'number-bond': numberBondToy as ToyPlugin<never>,
  compare: compareToy as ToyPlugin<never>,
};

export function getToyPlugin<T extends ExploreChallenge>(mode: T['mode']): ToyPlugin<T> {
  return TOY_REGISTRY[mode] as unknown as ToyPlugin<T>;
}
