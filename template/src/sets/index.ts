import React from 'react';
import {SetProps} from '../kit/timeline';
import {HeroTV} from './HeroTV';
import {StudioCamera} from './StudioCamera';
import {TVWall} from './TVWall';
import {Shelf} from './Shelf';
import {CTA} from './CTA';
import {FlyThrough} from './FlyThrough';
import {Tunnel} from './Tunnel';
import {Parts} from './Parts';

/** Every set name in scripts/sets.json maps to a component here. */
export const SETS: Record<string, React.FC<SetProps>> = {
  'hero-tv': HeroTV,
  'studio-camera': StudioCamera,
  'tv-wall': TVWall,
  shelf: Shelf,
  cta: CTA,
  'fly-through': FlyThrough,
  tunnel: Tunnel,
  parts: Parts,
};
