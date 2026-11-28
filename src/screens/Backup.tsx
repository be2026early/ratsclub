import React, { useRef, useState } from 'react';
import type { AppData } from '../lib/types';
import { parseBackup } from '../lib/store';
import { Sheet } from '../ui';

export function Backup({ data, onClose, onRestore }: { data?: AppData; onClose: () => void; onRestore: (d: AppData) => void }) {
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  const [pending, setPending] = useState<AppData | null>(null);
  const out = useRef<HTMLTextAreaElement>(null);
  const json = data ? JSON.stringify(data) : '';
  const copy = () => navigator.clipboard?.writeText(json).then(() => setMsg('Copied. Paste it into Notes to keep it safe.'),
    () => { out.current?.select(); setMsg('Copying is blocked here. The text is selected, so copy it by hand.'); })
    ?? (out.current?.select(), setMsg('Copy the selected text by hand.'));
  return <Sheet title={data ? 'Back up or restore' : 'Restore a backup'} onClose={onClose}>
    {data && <><label className="field" htmlFor="b-out"><span>Your backup</span><textarea id="b-out" ref={out} readOnly rows={4} value={json} /></label>
      <button onClick={copy}>Copy backup</button></>}
    <label className="field" htmlFor="b-in"><span>Paste a backup to restore it</span><textarea id="b-in" rows={4} value={text} onChange={e => { setText(e.target.value); setPending(null); }} /></label>
    {msg && <p role="status">{msg}</p>}
    {pending
      ? <><p className="error">Restoring replaces everything now saved on this device.</p><button className="danger" onClick={() => onRestore(pending)}>Replace my data</button></>
      : <button disabled={!text.trim()} onClick={() => { try { const d = parseBackup(text); data?.profile ? (setPending(d), setMsg('')) : onRestore(d); } catch (e) { setMsg((e as Error).message); } }}>Restore backup</button>}
  </Sheet>;
}
