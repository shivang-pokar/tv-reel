import React from 'react';
import {Composition} from 'remotion';
import {Spike} from './Spike';

export const FPS = 30;

export const Root: React.FC = () => (
  <>
    <Composition id="Spike" component={Spike} fps={FPS} width={1080} height={1920} durationInFrames={60} />
  </>
);
