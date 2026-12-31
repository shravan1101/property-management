import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { mediaUrl } from '../api/media.js';

// Full-screen photos. `index` is null when closed.
export default function MediaViewer({ photos, index, onChange }) {
  const ref = useRef(null);
  const startX = useRef(0);
  const open = index !== null;
  const step = (by) => onChange((index + by + photos.length) % photos.length);

  useEffect(() => {
    if (open && !ref.current.open) ref.current.showModal();
    if (!open && ref.current.open) ref.current.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="viewer"
      aria-label="Photo viewer"
      onClose={() => open && onChange(null)}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') step(-1);
        if (event.key === 'ArrowRight') step(1);
      }}
      onTouchStart={(event) => { startX.current = event.touches[0].clientX; }}
      onTouchEnd={(event) => {
        const moved = event.changedTouches[0].clientX - startX.current;
        if (Math.abs(moved) > 50) step(moved < 0 ? 1 : -1);
      }}
    >
      {open && (
        <>
          <div className="viewer-bar">
            <span className="num" aria-live="polite">{index + 1} of {photos.length}</span>
            <button type="button" className="icon-btn" aria-label="Close" onClick={() => onChange(null)}><X className="icon" /></button>
          </div>
          <button type="button" className="icon-btn step" aria-label="Previous photo" onClick={() => step(-1)}><ChevronLeft className="icon" /></button>
          <img src={mediaUrl(photos[index])} alt={`Photo ${index + 1}`} />
          <button type="button" className="icon-btn step" aria-label="Next photo" onClick={() => step(1)}><ChevronRight className="icon" /></button>
        </>
      )}
    </dialog>
  );
}
