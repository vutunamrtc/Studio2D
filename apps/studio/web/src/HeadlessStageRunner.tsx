import React, { useEffect, useRef, useState } from 'react';
import { Studio25DComposition, type Studio25DCompositionHandle } from '../../../remotion-studio/src/compositions/Studio25DComposition.js';
import type { Character, Script, Timeline } from '../../../../packages/core/index.js';

interface HeadlessJob {
  script: Script;
  characters: Character[];
  timeline: Timeline;
  themeOverride?: string;
}

declare global {
  interface Window {
    __STAGE_READY__?: boolean;
    __CAPTURE_FRAME__?: (frame: number, width?: number, height?: number) => Promise<string | null>;
  }
}

export function HeadlessStageRunner() {
  const [job, setJob] = useState<HeadlessJob | null>(null);
  const compRef = useRef<Studio25DCompositionHandle | null>(null);

  useEffect(() => {
    fetch('/api/headless-job')
      .then((r) => r.json())
      .then((data: HeadlessJob) => setJob(data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!job) return;
    const timer = setTimeout(() => {
      window.__CAPTURE_FRAME__ = async (frame: number, width?: number, height?: number) => {
        if (!compRef.current) return null;
        return compRef.current.captureCompositeFrameAt(frame, width, height);
      };
      window.__STAGE_READY__ = true;
    }, 350);
    return () => clearTimeout(timer);
  }, [job]);

  if (!job) {
    return <div style={{ width: '100vw', height: '100vh', background: '#090b10' }} />;
  }

  return (
    <div style={{ width: job.timeline.width, height: job.timeline.height, overflow: 'hidden', background: '#090b10' }}>
      <Studio25DComposition
        ref={compRef}
        script={job.script}
        characters={job.characters}
        timeline={job.timeline}
        currentFrame={0}
        themeOverride={job.themeOverride}
      />
    </div>
  );
}
