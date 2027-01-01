import { useEffect, useRef } from 'react';
import { LandLines } from './landLines.js';

// Decoration only: hidden from screen readers, and clicks go straight through.
// around is a ref to an element the lines should leave clear.
export default function Lines({ kind, shore, around }) {
  const canvas = useRef(null);
  const lines = useRef(null);
  const first = useRef(shore);

  useEffect(() => {
    const drawn = new LandLines(canvas.current, { kind, shore: first.current, around: around?.current });
    lines.current = drawn;
    return () => drawn.stop();
  }, [kind, around]);

  useEffect(() => {
    first.current = shore;
    lines.current.setShore(shore);
  }, [shore]);

  return <div className={`lines ${kind}`} aria-hidden="true"><canvas ref={canvas} /></div>;
}
