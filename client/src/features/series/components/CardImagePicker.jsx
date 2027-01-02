import { ImagePlus, X } from 'lucide-react';
import { toBase64 } from '../../../shared/files/toBase64.js';

const MAX_IMAGE = 3 * 1024 * 1024;

/** Le visuel d'une carte libre : choisi sur l'ordinateur, lu en base64, 3 Mo au plus. */
export function CardImagePicker({ image, onPick, onError }) {
  const pick = async (file) => {
    if (!file) return;
    if (file.size > MAX_IMAGE) { onError('Visuel trop lourd (3 Mo maximum)'); return; }
    try {
      onPick({ data: await toBase64(file), name: file.name });
      onError(null);
    } catch (err) {
      onError(err.message);
    }
  };

  if (image) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2">
        <img src={image.data} alt="" className="h-12 w-9 rounded object-cover" />
        <span className="min-w-0 flex-1 truncate text-[0.8rem]">{image.name}</span>
        <button
          type="button"
          onClick={() => onPick(null)}
          className="grid size-7 pointer-coarse:size-10 place-items-center rounded-lg text-[var(--text-3)] hover:bg-rose-500/15 hover:text-rose"
          aria-label="Retirer le visuel"
        >
          <X className="size-4" />
        </button>
      </div>
    );
  }

  return (
    <label className="flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[var(--line-strong)] px-3 text-[0.84rem] text-[var(--text-2)] hover:border-volt-400/50">
      <ImagePlus className="size-4" /> Choisir une image
      <input
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => pick(e.target.files?.[0])}
      />
    </label>
  );
}
