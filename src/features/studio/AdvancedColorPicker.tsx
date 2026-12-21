import React, { useEffect, useState } from 'react';
import { Pipette, Star } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import {
  formatOklchApprox,
  hexToRgb,
  hslToRgb,
  hsvToRgb,
  normalizeHex,
  parseColorToRgb,
  rgbToHex,
  rgbToHsl,
  rgbToHsv,
} from '../../utils/color';

interface AdvancedColorPickerProps {
  label: string;
  value: string;
  onChange: (nextColor: string) => void;
}

export const AdvancedColorPicker: React.FC<AdvancedColorPickerProps> = ({ label, value, onChange }) => {
  const { activeProject, globalSwatches, trackRecentColor, toggleFavoriteColor } = useApp();
  const [scope, setScope] = useState<'project' | 'global'>('project');
  const [format, setFormat] = useState<'HEX' | 'RGB' | 'HSL' | 'HSV' | 'OKLCH'>('HEX');

  const rgb = parseColorToRgb(value);
  const hex = normalizeHex(rgbToHex(rgb.r, rgb.g, rgb.b)) ?? '#3F876A';
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
  const alpha = rgb.a ?? 1;

  const [hexDraft, setHexDraft] = useState(hex);
  useEffect(() => {
    setHexDraft(hex);
  }, [hex]);

  const swatches = scope === 'global' || !activeProject ? globalSwatches : activeProject.swatches;

  const commitHex = (nextHex: string, nextAlpha = alpha, recordRecent = true) => {
    const norm = normalizeHex(nextHex);
    if (!norm) return;
    setHexDraft(norm);
    if (nextAlpha < 1) {
      const c = hexToRgb(norm);
      onChange(`rgba(${c.r}, ${c.g}, ${c.b}, ${nextAlpha.toFixed(2)})`);
    } else {
      onChange(norm);
    }
    if (recordRecent) {
      trackRecentColor(norm, scope);
    }
  };

  const handleEyeDropper = async () => {
    const win = window as unknown as { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } };
    if (!win.EyeDropper) return;
    try {
      const res = await new win.EyeDropper().open();
      if (res.sRGBHex) commitHex(res.sRGBHex);
    } catch {
      // cancelled
    }
  };

  return (
    <div className="space-y-2.5 p-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold capitalize">{label}</span>
        <div className="flex items-center gap-1">
          {(['HEX', 'RGB', 'HSL', 'HSV', 'OKLCH'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFormat(f)}
              className={`px-1.5 py-0.5 text-[9px] font-mono rounded ${
                format === f ? 'text-white' : 'text-[var(--text-subtle)]'
              }`}
              style={format === f ? { backgroundColor: 'var(--pulsarity-accent)' } : undefined}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Saturation / Lightness quick control + native swatch + EyeDropper */}
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label} picker`}
          value={hex}
          onChange={(e) => commitHex(e.target.value)}
          className="w-9 h-8 rounded border border-[var(--border-hairline)] bg-transparent shrink-0"
        />
        {format === 'HEX' && (
          <input
            aria-label={`${label} hex input`}
            value={hexDraft}
            onChange={(e) => {
              const v = e.target.value;
              setHexDraft(v);
              const cleaned = v.trim();
              if (/^#?[0-9a-fA-F]{6}$/.test(cleaned)) {
                commitHex(cleaned, alpha, true);
              }
            }}
            onBlur={() => {
              const norm = normalizeHex(hexDraft);
              if (norm) commitHex(norm, alpha, true);
              else setHexDraft(hex);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                const norm = normalizeHex(hexDraft);
                if (norm) commitHex(norm, alpha, true);
              }
            }}
            className="flex-1 px-2 py-1 text-[11px] font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
          />
        )}
        {format === 'RGB' && (
          <div className="flex-1 grid grid-cols-3 gap-1">
            {(['r', 'g', 'b'] as const).map((ch) => (
              <input
                key={ch}
                type="number"
                min={0}
                max={255}
                aria-label={`${ch.toUpperCase()} channel`}
                value={rgb[ch]}
                onChange={(e) => {
                  const next = { ...rgb, [ch]: Number(e.target.value) };
                  commitHex(rgbToHex(next.r, next.g, next.b));
                }}
                className="px-1.5 py-1 text-[11px] font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
              />
            ))}
          </div>
        )}
        {format === 'HSL' && (
          <div className="flex-1 grid grid-cols-3 gap-1">
            <input
              type="number" min={0} max={360} value={hsl.h}
              onChange={(e) => { const c = hslToRgb(Number(e.target.value), hsl.s, hsl.l); commitHex(rgbToHex(c.r, c.g, c.b)); }}
              className="px-1.5 py-1 text-[11px] font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
            />
            <input
              type="number" min={0} max={100} value={hsl.s}
              onChange={(e) => { const c = hslToRgb(hsl.h, Number(e.target.value), hsl.l); commitHex(rgbToHex(c.r, c.g, c.b)); }}
              className="px-1.5 py-1 text-[11px] font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
            />
            <input
              type="number" min={0} max={100} value={hsl.l}
              onChange={(e) => { const c = hslToRgb(hsl.h, hsl.s, Number(e.target.value)); commitHex(rgbToHex(c.r, c.g, c.b)); }}
              className="px-1.5 py-1 text-[11px] font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
            />
          </div>
        )}
        {format === 'HSV' && (
          <div className="flex-1 grid grid-cols-3 gap-1">
            <input
              type="number" min={0} max={360} value={hsv.h}
              onChange={(e) => { const c = hsvToRgb(Number(e.target.value), hsv.s, hsv.v); commitHex(rgbToHex(c.r, c.g, c.b)); }}
              className="px-1.5 py-1 text-[11px] font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
            />
            <input
              type="number" min={0} max={100} value={hsv.s}
              onChange={(e) => { const c = hsvToRgb(hsv.h, Number(e.target.value), hsv.v); commitHex(rgbToHex(c.r, c.g, c.b)); }}
              className="px-1.5 py-1 text-[11px] font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
            />
            <input
              type="number" min={0} max={100} value={hsv.v}
              onChange={(e) => { const c = hsvToRgb(hsv.h, hsv.s, Number(e.target.value)); commitHex(rgbToHex(c.r, c.g, c.b)); }}
              className="px-1.5 py-1 text-[11px] font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
            />
          </div>
        )}
        {format === 'OKLCH' && (
          <input
            readOnly
            value={formatOklchApprox(hex)}
            className="flex-1 px-2 py-1 text-[11px] font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)]"
          />
        )}
        {typeof window !== 'undefined' && 'EyeDropper' in window && (
          <button
            type="button"
            onClick={handleEyeDropper}
            aria-label="Pick color with eyedropper"
            className="p-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
          >
            <Pipette className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Alpha slider */}
      <div className="flex items-center gap-2 text-[10px] text-[var(--text-subtle)]">
        <span className="w-10">Alpha</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.02}
          value={alpha}
          onChange={(e) => commitHex(hex, Number(e.target.value), false)}
          className="flex-1"
        />
        <span className="w-8 text-right font-mono tabular-nums">{Math.round(alpha * 100)}%</span>
      </div>

      {/* Scope toggle + 5 Recent + 5 Favorite swatches */}
      <div className="pt-2 border-t border-[var(--border-hairline)] space-y-1.5">
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-[var(--text-subtle)]">Swatch memory scope</span>
          <div className="inline-flex rounded border border-[var(--border-hairline)] overflow-hidden">
            <button
              type="button"
              aria-pressed={scope === 'project'}
              onClick={() => setScope('project')}
              className={`px-2 py-0.5 ${scope === 'project' ? 'bg-[var(--bg-elevated)] font-semibold text-[var(--text-primary)]' : 'text-[var(--text-subtle)]'}`}
            >
              This Project
            </button>
            <button
              type="button"
              aria-pressed={scope === 'global'}
              onClick={() => setScope('global')}
              className={`px-2 py-0.5 ${scope === 'global' ? 'bg-[var(--bg-elevated)] font-semibold text-[var(--text-primary)]' : 'text-[var(--text-subtle)]'}`}
            >
              All Projects
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] text-[var(--text-subtle)] w-12">Recent</span>
          <div className="flex items-center gap-1.5 flex-1">
            {Array.from({ length: 5 }).map((_, i) => {
              const c = swatches.recent[i];
              return (
                <button
                  key={`rec-${scope}-${i}`}
                  type="button"
                  disabled={!c}
                  onClick={() => c && commitHex(c, alpha, true)}
                  aria-label={c ? `Apply recent color ${i + 1}: ${c}` : `Recent color slot ${i + 1} empty`}
                  title={c ? `${c} (${scope === 'global' ? 'All Projects' : 'This Project'})` : 'Empty slot'}
                  className="h-5 flex-1 rounded-sm border border-[var(--border-hairline)]"
                  style={{ backgroundColor: c || 'transparent' }}
                />
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] text-[var(--text-subtle)] w-12 inline-flex items-center gap-0.5">
            <Star className="w-2.5 h-2.5" /> Favs
          </span>
          <div className="flex items-center gap-1.5 flex-1">
            {Array.from({ length: 5 }).map((_, i) => {
              const c = swatches.favorites[i];
              return (
                <button
                  key={`fav-${scope}-${i}`}
                  type="button"
                  onClick={() => {
                    if (c) commitHex(c, alpha, true);
                    else toggleFavoriteColor(hex, scope, i);
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    toggleFavoriteColor(hex, scope, i);
                  }}
                  aria-label={
                    c
                      ? `Apply favorite color ${i + 1}: ${c}`
                      : `Pin current color ${hex} to favorite slot ${i + 1}`
                  }
                  title={c ? `${c} (right-click to replace with ${hex})` : `Click to pin ${hex}`}
                  className="h-5 flex-1 rounded-sm border border-[var(--border-hairline)]"
                  style={{ backgroundColor: c || 'transparent' }}
                />
              );
            })}
            <button
              type="button"
              onClick={() => toggleFavoriteColor(hex, scope)}
              aria-label={
                swatches.favorites.some((f) => normalizeHex(f) === hex)
                  ? `Remove ${hex} from favorites`
                  : `Pin ${hex} to favorites`
              }
              title={
                swatches.favorites.some((f) => normalizeHex(f) === hex)
                  ? `Remove ${hex} from favorites (${scope === 'global' ? 'All Projects' : 'This Project'})`
                  : `Pin ${hex} to favorites (${scope === 'global' ? 'All Projects' : 'This Project'})`
              }
              className="text-[10px] px-1.5 py-0.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
            >
              {swatches.favorites.some((f) => normalizeHex(f) === hex) ? '−' : '+'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
