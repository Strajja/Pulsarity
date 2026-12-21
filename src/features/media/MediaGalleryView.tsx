import React, { useRef, useState } from 'react';
import {
  Folder,
  Grid,
  List,
  Plus,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
  RotateCw,
  FlipHorizontal,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import type { MediaAsset, MediaFolder } from '../../types/pulsarity';

const FOLDERS: Array<'All' | MediaFolder> = [
  'All',
  'Images',
  'Icons',
  'SVGs',
  'Videos',
  'Audio',
  'Code & Refs',
  'Generated',
];

interface MediaGalleryViewProps {
  compact?: boolean;
  onSelectAsset?: (asset: MediaAsset) => void;
}

export const MediaGalleryView: React.FC<MediaGalleryViewProps> = ({ compact = false, onSelectAsset }) => {
  const { media, addMediaAsset, deleteMediaAsset, askConfirm, notify, preferences } = useApp();
  const [folder, setFolder] = useState<'All' | MediaFolder>('All');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [activeTab, setActiveTab] = useState<'vault' | 'generate'>('vault');
  const [editorAsset, setEditorAsset] = useState<MediaAsset | null>(null);

  // Image editor state
  const [aspectPreset, setAspectPreset] = useState<'free' | '1:1' | '16:9' | '4:3' | '9:16'>('free');
  const [rotateDeg, setRotateDeg] = useState(0);
  const [flipX, setFlipX] = useState(false);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [blur, setBlur] = useState(0);
  const [grayscale, setGrayscale] = useState(0);

  // Generator state (local procedural SVG studio artwork generator)
  const [genPrompt, setGenPrompt] = useState('Minimalist architectural grid poster with sage accents');
  const [genNegative, setGenNegative] = useState('text clutter, neon glow');
  const [genStyle, setGenStyle] = useState<'Minimal Studio' | '3D Isometric' | 'Flat Vector' | 'Editorial' | 'Product Shot' | 'Photorealistic'>('Minimal Studio');
  const [genRatio, setGenRatio] = useState<'16:9' | '4:3' | '1:1' | '9:16'>('16:9');
  const fileRef = useRef<HTMLInputElement>(null);

  const filtered = media.filter((m) => (folder === 'All' ? true : m.folder === folder));

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const isSvg = file.name.endsWith('.svg');
        const isVideo = file.type.startsWith('video/');
        const isAudio = file.type.startsWith('audio/');
        const isImg = file.type.startsWith('image/');
        const targetFolder: MediaFolder = isSvg
          ? 'SVGs'
          : isVideo
          ? 'Videos'
          : isAudio
          ? 'Audio'
          : isImg
          ? 'Images'
          : 'Code & Refs';
        addMediaAsset({
          id: `media-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
          name: file.name,
          folder: targetFolder,
          mimeType: file.type || 'application/octet-stream',
          url: String(reader.result || ''),
          sizeBytes: file.size,
          altText: file.name.replace(/\.[^.]+$/, ''),
          usageCount: 0,
          createdAt: new Date().toISOString(),
        });
      };
      reader.readAsDataURL(file);
    });
  };

  const handleGenerateArtwork = (e: React.FormEvent) => {
    e.preventDefault();
    const dims =
      genRatio === '16:9' ? [800, 450] : genRatio === '4:3' ? [640, 480] : genRatio === '9:16' ? [450, 800] : [512, 512];
    const [w, h] = dims;
    const accent = preferences.accentHex;
    const safeTitle = genPrompt.trim().slice(0, 38).replace(/[<>&"]/g, '');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      <rect width="${w}" height="${h}" fill="#121619"/>
      <g stroke="#262E34" stroke-width="1">
        ${Array.from({ length: 8 }, (_, i) => `<line x1="0" y1="${(i * h) / 8}" x2="${w}" y2="${(i * h) / 8}"/>`).join('')}
        ${Array.from({ length: 8 }, (_, i) => `<line x1="${(i * w) / 8}" y1="0" x2="${(i * w) / 8}" y2="${h}"/>`).join('')}
      </g>
      <circle cx="${Math.round(w * 0.68)}" cy="${Math.round(h * 0.42)}" r="${Math.round(Math.min(w, h) * 0.28)}" fill="${accent}" fill-opacity="0.18" stroke="${accent}" stroke-width="2"/>
      <rect x="${Math.round(w * 0.14)}" y="${Math.round(h * 0.26)}" width="${Math.round(w * 0.36)}" height="${Math.round(h * 0.48)}" rx="8" fill="#181E22" stroke="#2D373F" stroke-width="2"/>
      <line x1="${Math.round(w * 0.2)}" y1="${Math.round(h * 0.42)}" x2="${Math.round(w * 0.44)}" y2="${Math.round(h * 0.42)}" stroke="${accent}" stroke-width="3"/>
      <text x="${Math.round(w * 0.14)}" y="${Math.round(h * 0.86)}" fill="#C7D0D6" font-family="sans-serif" font-size="14">${genStyle} · ${safeTitle}</text>
    </svg>`;
    const url = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
    addMediaAsset({
      id: `media-gen-${Date.now().toString(36)}`,
      name: `${genStyle.toLowerCase().replace(/\s+/g, '-')}-${genRatio.replace(':', 'x')}.svg`,
      folder: 'Generated',
      mimeType: 'image/svg+xml',
      url,
      width: w,
      height: h,
      sizeBytes: svg.length,
      altText: `${genPrompt} (${genStyle})`,
      usageCount: 0,
      createdAt: new Date().toISOString(),
    });
    setActiveTab('vault');
    setFolder('Generated');
  };

  const handleSaveEditedCopy = () => {
    if (!editorAsset) return;
    addMediaAsset({
      ...editorAsset,
      id: `media-edit-${Date.now().toString(36)}`,
      name: `edited-${editorAsset.name}`,
      createdAt: new Date().toISOString(),
      usageCount: 0,
    });
    if (onSelectAsset) onSelectAsset(editorAsset);
    setEditorAsset(null);
    notify('Adjusted copy saved', 'Ready to insert into elements or pages.', 'success');
  };

  return (
    <div className="space-y-5">
      {!compact && (
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight">Asset &amp; Media Gallery</h1>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Organize images, SVGs, videos, audio, and reference files for AI #1, AI #2, and Element Studio.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md text-white"
              style={{ backgroundColor: 'var(--pulsarity-accent)' }}
            >
              <Upload className="w-3.5 h-3.5" /> Upload Files
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
        <div className="inline-flex p-1 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={() => setActiveTab('vault')}
            className={`px-3 py-1 text-xs font-semibold rounded ${activeTab === 'vault' ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'}`}
          >
            Gallery ({media.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('generate')}
            className={`px-3 py-1 text-xs font-semibold rounded ${activeTab === 'generate' ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'}`}
          >
            Generate Artwork
          </button>
        </div>

        {activeTab === 'vault' && (
          <div className="flex items-center gap-2">
            {compact && (
              <>
                <input ref={fileRef} type="file" multiple className="hidden" onChange={(e) => handleFiles(e.target.files)} />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="px-2.5 py-1 text-[11px] font-semibold rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
                >
                  Upload
                </button>
              </>
            )}
            <div className="inline-flex border border-[var(--border-hairline)] rounded overflow-hidden">
              <button
                type="button"
                aria-label="Grid view"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 ${viewMode === 'grid' ? 'bg-[var(--bg-elevated)]' : 'text-[var(--text-subtle)]'}`}
              >
                <Grid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="List view"
                onClick={() => setViewMode('list')}
                className={`p-1.5 ${viewMode === 'list' ? 'bg-[var(--bg-elevated)]' : 'text-[var(--text-subtle)]'}`}
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {activeTab === 'generate' ? (
        <form
          onSubmit={handleGenerateArtwork}
          className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4 max-w-2xl"
        >
          <div>
            <h2 className="text-sm font-semibold">Visual Asset Studio</h2>
            <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
              Synthesizes clean vector/layout placeholder compositions directly into your Generated folder (no external broken URLs).
            </p>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Prompt</label>
            <textarea
              value={genPrompt}
              onChange={(e) => setGenPrompt(e.target.value)}
              rows={2}
              className="w-full px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Exclude / negative notes</label>
            <input
              value={genNegative}
              onChange={(e) => setGenNegative(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Style preset</label>
              <select
                value={genStyle}
                onChange={(e) => setGenStyle(e.target.value as typeof genStyle)}
                className="w-full px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
              >
                <option>Photorealistic</option>
                <option>Minimal Studio</option>
                <option>3D Isometric</option>
                <option>Flat Vector</option>
                <option>Editorial</option>
                <option>Product Shot</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Aspect ratio</label>
              <select
                value={genRatio}
                onChange={(e) => setGenRatio(e.target.value as typeof genRatio)}
                className="w-full px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
              >
                <option value="16:9">16:9 Landscape</option>
                <option value="4:3">4:3 Card</option>
                <option value="1:1">1:1 Square</option>
                <option value="9:16">9:16 Vertical</option>
              </select>
            </div>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md text-white"
            style={{ backgroundColor: 'var(--pulsarity-accent)' }}
          >
            <Plus className="w-3.5 h-3.5" /> Save to Gallery
          </button>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {FOLDERS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFolder(f)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded border transition-colors"
                style={{
                  borderColor: folder === f ? 'var(--pulsarity-accent)' : 'var(--border-hairline)',
                  backgroundColor: folder === f ? 'var(--pulsarity-accent-tint)' : 'var(--bg-surface)',
                }}
              >
                <Folder className="w-3 h-3 opacity-70" /> {f}
              </button>
            ))}
          </div>

          {viewMode === 'grid' ? (
            <div className={`grid gap-3 ${compact ? 'grid-cols-2' : 'sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4'}`}>
              {filtered.map((asset) => (
                <div
                  key={asset.id}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden flex flex-col"
                >
                  <div className="h-28 bg-[var(--bg-app)] flex items-center justify-center overflow-hidden border-b border-[var(--border-hairline)]">
                    {asset.mimeType.startsWith('image/') ? (
                      <img
                        src={asset.url}
                        alt={asset.altText}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-[11px] font-mono text-[var(--text-subtle)]">{asset.folder}</span>
                    )}
                  </div>
                  <div className="p-3 space-y-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{asset.name}</div>
                      <div className="text-[10px] text-[var(--text-subtle)] tabular-nums">
                        {asset.width && asset.height ? `${asset.width}×${asset.height} · ` : ''}
                        {(asset.sizeBytes / 1024).toFixed(1)} KB
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      {onSelectAsset ? (
                        <button
                          type="button"
                          onClick={() => onSelectAsset(asset)}
                          className="px-2 py-1 text-[11px] font-semibold rounded text-white"
                          style={{ backgroundColor: 'var(--pulsarity-accent)' }}
                        >
                          Use
                        </button>
                      ) : (
                        <span className="text-[10px] text-[var(--text-subtle)]">{asset.folder}</span>
                      )}
                      <div className="flex items-center gap-1">
                        {asset.mimeType.startsWith('image/') && (
                          <button
                            type="button"
                            aria-label={`Edit ${asset.name}`}
                            onClick={() => {
                              setEditorAsset(asset);
                              setRotateDeg(0);
                              setFlipX(false);
                              setBrightness(100);
                              setContrast(100);
                              setSaturate(100);
                              setBlur(0);
                              setGrayscale(0);
                            }}
                            className="p-1 text-[var(--text-subtle)] hover:text-[var(--text-primary)]"
                          >
                            <SlidersHorizontal className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={`Delete ${asset.name}`}
                          onClick={() =>
                            askConfirm({
                              title: `Delete "${asset.name}"?`,
                              description: 'Removes this asset from your gallery.',
                              confirmLabel: 'Delete',
                              destructive: true,
                              onConfirm: () => deleteMediaAsset(asset.id),
                            })
                          }
                          className="p-1 text-[var(--text-subtle)] hover:text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Name</th>
                    <th className="px-3 py-2 font-semibold">Folder</th>
                    <th className="px-3 py-2 font-semibold">Size</th>
                    <th className="px-3 py-2 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {filtered.map((a) => (
                    <tr key={a.id}>
                      <td className="px-3 py-2 font-medium">{a.name}</td>
                      <td className="px-3 py-2 text-[var(--text-muted)]">{a.folder}</td>
                      <td className="px-3 py-2 tabular-nums text-[var(--text-subtle)]">{(a.sizeBytes / 1024).toFixed(1)} KB</td>
                      <td className="px-3 py-2 text-right">
                        {onSelectAsset && (
                          <button
                            type="button"
                            onClick={() => onSelectAsset(a)}
                            className="mr-2 font-semibold hover:underline"
                            style={{ color: 'var(--pulsarity-accent)' }}
                          >
                            Use
                          </button>
                        )}
                        <button type="button" onClick={() => deleteMediaAsset(a.id)} className="text-rose-400 hover:underline">
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Quick In-Browser Image Editor Modal */}
      {editorAsset && (
        <div className="fixed inset-0 z-[90] bg-black/70 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-3xl rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-hairline)]">
              <div className="text-sm font-semibold">Quick Image Editor · {editorAsset.name}</div>
              <button type="button" onClick={() => setEditorAsset(null)} aria-label="Close editor">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid md:grid-cols-12">
              <div className="md:col-span-7 p-6 checkerboard-bg flex items-center justify-center min-h-[280px]">
                <img
                  src={editorAsset.url}
                  alt={editorAsset.altText}
                  referrerPolicy="no-referrer"
                  className="max-h-64 max-w-full rounded object-cover transition-all"
                  style={{
                    aspectRatio: aspectPreset === 'free' ? undefined : aspectPreset.replace(':', ' / '),
                    transform: `rotate(${rotateDeg}deg) scaleX(${flipX ? -1 : 1})`,
                    filter: `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%) blur(${blur}px) grayscale(${grayscale}%)`,
                  }}
                />
              </div>
              <div className="md:col-span-5 p-4 border-l border-[var(--border-hairline)] space-y-3 text-xs">
                <div>
                  <div className="font-semibold mb-1.5">Crop Aspect Ratio</div>
                  <div className="flex flex-wrap gap-1.5">
                    {(['free', '1:1', '16:9', '4:3', '9:16'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setAspectPreset(r)}
                        className="px-2 py-1 rounded border text-[11px]"
                        style={{
                          borderColor: aspectPreset === r ? 'var(--pulsarity-accent)' : 'var(--border-hairline)',
                          backgroundColor: aspectPreset === r ? 'var(--pulsarity-accent-tint)' : 'var(--bg-app)',
                        }}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setRotateDeg((d) => (d + 90) % 360)}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
                  >
                    <RotateCw className="w-3.5 h-3.5" /> Rotate 90°
                  </button>
                  <button
                    type="button"
                    onClick={() => setFlipX((v) => !v)}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
                  >
                    <FlipHorizontal className="w-3.5 h-3.5" /> Flip
                  </button>
                </div>
                {[
                  { label: `Brightness (${brightness}%)`, val: brightness, set: setBrightness, min: 40, max: 180 },
                  { label: `Contrast (${contrast}%)`, val: contrast, set: setContrast, min: 40, max: 180 },
                  { label: `Saturation (${saturate}%)`, val: saturate, set: setSaturate, min: 0, max: 200 },
                  { label: `Grayscale (${grayscale}%)`, val: grayscale, set: setGrayscale, min: 0, max: 100 },
                  { label: `Blur (${blur}px)`, val: blur, set: setBlur, min: 0, max: 12 },
                ].map((s) => (
                  <div key={s.label}>
                    <div className="flex justify-between text-[11px] text-[var(--text-muted)] mb-1">
                      <span>{s.label}</span>
                    </div>
                    <input
                      type="range"
                      min={s.min}
                      max={s.max}
                      value={s.val}
                      onChange={(e) => s.set(Number(e.target.value))}
                      className="w-full"
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={handleSaveEditedCopy}
                  className="w-full mt-2 py-2 rounded-md text-white font-semibold"
                  style={{ backgroundColor: 'var(--pulsarity-accent)' }}
                >
                  Save Adjusted Copy
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
