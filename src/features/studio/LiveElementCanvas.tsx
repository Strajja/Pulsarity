import React from 'react';
import type { InteractiveState, StudioElement } from '../../types/pulsarity';
import { computeReactStyle } from '../../utils/elementCodeGen';

interface LiveElementPreviewProps {
  element: StudioElement;
  simState: InteractiveState;
  motionPaused: boolean;
  motionKey: number;
}

export const LiveElementPreview: React.FC<LiveElementPreviewProps> = ({
  element,
  simState,
  motionPaused,
  motionKey,
}) => {
  const style = computeReactStyle(element.styles, element.motion, simState, motionPaused);
  const text = element.content.text;

  if (element.catalogType === 'divider') {
    return <hr key={motionKey} style={{ ...style, margin: '12px 0' }} />;
  }

  if (element.catalogType === 'input' || element.catalogType === 'password-input' || element.catalogType === 'search-bar' || element.catalogType === 'date-picker') {
    return (
      <input
        key={motionKey}
        type={element.catalogType === 'password-input' ? 'password' : element.catalogType === 'date-picker' ? 'date' : 'text'}
        placeholder={element.content.placeholder || text}
        defaultValue={element.catalogType === 'password-input' ? text : undefined}
        disabled={simState === 'disabled'}
        style={style}
      />
    );
  }

  if (element.catalogType === 'textarea') {
    return <textarea key={motionKey} defaultValue={text} disabled={simState === 'disabled'} style={style} />;
  }

  if (element.catalogType === 'image-frame') {
    return (
      <div key={motionKey} style={style}>
        {element.content.mediaUrl ? (
          <img
            src={element.content.mediaUrl}
            alt={element.content.mediaAlt || text}
            referrerPolicy="no-referrer"
            style={{ width: '100%', height: '100%', objectFit: element.content.mediaFit || 'cover' }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs opacity-60">{text || 'Image Frame'}</div>
        )}
      </div>
    );
  }

  if (element.catalogType === 'navbar') {
    return (
      <header key={motionKey} style={style}>
        <div className="font-bold">{text}</div>
        <nav className="flex items-center gap-4 text-xs opacity-80">
          {(element.content.options || ['Product', 'Pricing', 'Docs']).map((opt) => (
            <span key={opt}>{opt}</span>
          ))}
        </nav>
        <span
          className="px-3 py-1 rounded text-[11px] font-semibold text-white"
          style={{ backgroundColor: 'var(--pulsarity-accent)' }}
        >
          Sign in
        </span>
      </header>
    );
  }

  if (element.catalogType === 'hero-section') {
    return (
      <section key={motionKey} style={style}>
        <h2 className="text-2xl font-bold leading-tight mb-2">{text}</h2>
        <p className="text-xs opacity-80 mb-4 max-w-md">{element.content.subtext}</p>
        <div className="flex gap-2">
          <span className="px-4 py-2 rounded text-xs font-semibold text-white" style={{ backgroundColor: 'var(--pulsarity-accent)' }}>
            Get Started
          </span>
          <span className="px-4 py-2 rounded text-xs border border-current/25">Read Docs</span>
        </div>
      </section>
    );
  }

  if (
    element.catalogType === 'card' ||
    element.catalogType === 'pricing-card' ||
    element.catalogType === 'stats-kpi' ||
    element.catalogType === 'testimonial-card' ||
    element.catalogType === 'kanban-card' ||
    element.catalogType === 'modal' ||
    element.catalogType === 'empty-state'
  ) {
    return (
      <div key={motionKey} style={style}>
        {element.content.mediaUrl && (
          <img
            src={element.content.mediaUrl}
            alt={element.content.mediaAlt || ''}
            referrerPolicy="no-referrer"
            className="w-full h-24 object-cover rounded mb-3"
          />
        )}
        <div className="font-bold mb-1">{text}</div>
        {element.content.subtext && <p className="text-xs opacity-75 leading-relaxed">{element.content.subtext}</p>}
      </div>
    );
  }

  if (element.catalogType === 'footer') {
    return (
      <footer key={motionKey} style={style}>
        <span className="font-semibold">{text}</span>
        <span className="text-xs opacity-65">{element.content.subtext}</span>
      </footer>
    );
  }

  if (element.catalogType === 'feature-grid') {
    return (
      <div key={motionKey} style={style}>
        {(element.content.options || ['Fast', 'Accessible', 'Clean']).map((opt) => (
          <div key={opt} className="p-3 rounded border border-current/15 text-xs font-medium text-center">
            {opt}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div key={motionKey} style={style}>
      {simState === 'loading' ? 'Loading…' : text || element.name}
    </div>
  );
};
