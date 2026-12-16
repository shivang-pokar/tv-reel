import React from 'react';
import {SetProps} from '../kit/timeline';
import {HeroTV} from './HeroTV';

/** Every set name in scripts/sets.json maps to a component here. */
export const SETS: Record<string, React.FC<SetProps>> = {
  'hero-tv': HeroTV,
};
