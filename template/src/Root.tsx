import React from 'react';
import {Composition, staticFile} from 'remotion';
import {Reel, ReelProps} from './Reel';
import {Timeline} from './kit/timeline';
import {Spike} from './Spike';

export const FPS = 30;

export const Root: React.FC = () => (
  <>
    <Composition
      id="Reel"
      component={Reel}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={FPS * 10}
      defaultProps={{slug: '_dev', draft: false, tl: null} as ReelProps}
      calculateMetadata={async ({props}) => {
        const tl: Timeline = await fetch(staticFile(`reels/${props.slug}/timeline.json`)).then((r) => r.json());
        return {durationInFrames: Math.ceil(tl.total * FPS), width: tl.width, height: tl.height, props: {...props, tl}};
      }}
    />
    <Composition id="Spike" component={Spike} fps={FPS} width={1080} height={1920} durationInFrames={60} />
  </>
);
