import { Play, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { ACCEPT, checkFile, coverItem, newItem, sizeText } from './uploads.js';

export default function MediaManager({ items, coverKey, rejected, disabled, onItems, onCover, onRejected, onRemove }) {
  const picker = useRef(null);
  const replacer = useRef(null);
  const replacing = useRef(null);
  const [over, setOver] = useState(false);
  const cover = coverItem(items, coverKey);

  const add = (files) => {
    const good = [];
    const bad = [];
    for (const file of files) {
      const { kind, reason } = checkFile(file);
      if (kind) good.push(newItem(file, kind));
      else bad.push({ name: file.name, reason });
    }
    onItems([...items, ...good]);
    onRejected(bad);
  };

  const replace = (file) => {
    const target = replacing.current;
    const { kind, reason } = checkFile(file);
    if (kind !== target.kind) {
      onRejected([{ name: file.name, reason: reason ?? `Replace a ${target.kind === 'image' ? 'photo with a photo' : 'video with a video'}.` }]);
      return;
    }
    const next = newItem(file, kind);
    if (target.pending && target.url.startsWith('blob:')) URL.revokeObjectURL(target.url);
    onItems(items.map((i) => (i.key === target.key ? { ...next, key: target.key, mediaId: target.mediaId } : i)));
    onRejected([]);
  };

  // Clearing the input lets the same file be chosen again.
  const pickedMany = (event) => {
    add([...event.target.files]);
    event.target.value = '';
  };
  const pickedOne = (event) => {
    replace(event.target.files[0]);
    event.target.value = '';
  };

  return (
    <div className="fields">
      <div
        className={`drop${over ? ' is-over' : ''}`}
        onDragOver={(event) => { event.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => { event.preventDefault(); setOver(false); if (!disabled) add([...event.dataTransfer.files]); }}
      >
        <Upload className="icon" />
        <p className="desktop-only">Drop photos and videos here</p>
        <button type="button" className="btn secondary" disabled={disabled} onClick={() => picker.current.click()}>Choose files</button>
        <input ref={picker} type="file" accept={ACCEPT} multiple hidden onChange={pickedMany} />
        <input ref={replacer} type="file" accept={ACCEPT} hidden onChange={pickedOne} />
      </div>

      {rejected.length > 0 && (
        <ul className="rejected" role="alert">
          {rejected.map((file) => <li key={file.name} className="error"><strong>{file.name}</strong> wasn&apos;t added. {file.reason}</li>)}
        </ul>
      )}

      {items.length > 0 && (
        <ul className="uploads">
          {items.map((item) => (
            <li className={`upload${item.failed ? ' is-failed' : ''}`} key={item.key}>
              <div className="upload-thumb">
                {item.kind === 'image'
                  ? <img className="photo" src={item.src} alt="" />
                  : <><video className="photo" src={item.src} preload="metadata" muted /><span className="play"><Play className="icon" /></span></>}
              </div>
              <div className="upload-info">
                <strong title={item.originalName}>{item.originalName}</strong>
                <span className="muted">{sizeText(item.size)}{item.pending && !item.failed && item.progress === undefined && ', not saved yet'}</span>
                {item.progress !== undefined && <progress value={item.progress} max="1" aria-label={`Uploading ${item.originalName}`} />}
                {item.failed && <span className="error">{item.failed}</span>}
                <div>
                  {item.kind === 'image' && (item.key === cover?.key
                    ? <span>Main image</span>
                    : <button type="button" className="link-btn" disabled={disabled} onClick={() => onCover(item.key)}>Set as main</button>)}
                  <button type="button" className="link-btn" disabled={disabled} onClick={() => { replacing.current = item; replacer.current.click(); }}>Replace</button>
                  <button type="button" className="link-btn is-danger" disabled={disabled} aria-label={`Remove ${item.originalName}`} onClick={() => onRemove(item)}>Remove</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
