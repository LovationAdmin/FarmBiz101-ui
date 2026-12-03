import { useEffect, useState } from 'react';
import { apiBlob } from './api';
import { db, type Tx } from './db';
import { scheduleSync } from './sync';

// A phone photo is several MB: shrink it to a readable receipt (~150 KB).
export async function shrinkPhoto(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close?.();
  for (const q of [0.72, 0.55, 0.4]) {
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', q));
    if (blob && (blob.size < 700_000 || q === 0.4)) return blob;
  }
  throw new Error('photo');
}

// Kept on the phone first, sent with the next sync.
export async function setReceipt(tx: Pick<Tx, 'id' | 'farmId'>, blob: Blob | null) {
  await db.receipts.put({ txId: tx.id, farmId: tx.farmId, blob, dirty: 1 });
  await db.txs.update(tx.id, { hasReceipt: !!blob });
  scheduleSync();
}

// The picture of an entry's receipt: from the phone, else from the server once.
export function useReceiptUrl(tx: Pick<Tx, 'id' | 'farmId' | 'hasReceipt'> | undefined) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!tx) return;
    let alive = true, made = '';
    (async () => {
      let r = await db.receipts.get(tx.id);
      if (!r && tx.hasReceipt && navigator.onLine) {
        const blob = await apiBlob('GET', `/farms/${tx.farmId}/transactions/${tx.id}/receipt`).catch(() => undefined);
        if (blob) { r = { txId: tx.id, farmId: tx.farmId, blob, dirty: 0 }; await db.receipts.put(r); }
      }
      if (alive && r?.blob) { made = URL.createObjectURL(r.blob); setUrl(made); } else if (alive) setUrl(null);
    })();
    return () => { alive = false; if (made) URL.revokeObjectURL(made); };
  }, [tx?.id, tx?.hasReceipt]); // eslint-disable-line react-hooks/exhaustive-deps
  return url;
}
