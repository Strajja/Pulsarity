import type { CSSProperties } from 'react';
import type { ElementMotion, ElementStyles, InteractiveState, StylingEngine, StudioElement } from '../types/pulsarity';

export function buildBackgroundValue(styles: ElementStyles, isHover = false): string {
  if (isHover && styles.hoverBackgroundColor) return styles.hoverBackgroundColor;
  if (styles.backgroundType === 'solid' || styles.gradientStops.length < 2) {
    return styles.backgroundColor;
  }
  const stops = [...styles.gradientStops]
    .sort((a, b) => a.position - b.position)
    .map((s) => `${s.color} ${s.position}%`)
    .join(', ');
  if (styles.backgroundType === 'linear') {
    return `linear-gradient(${styles.gradientAngle}deg, ${stops})`;
  }
  if (styles.backgroundType === 'radial') {
    return `radial-gradient(circle, ${stops})`;
  }
  return `conic-gradient(from ${styles.gradientAngle}deg, ${stops})`;
}

export function buildShadowValue(styles: ElementStyles): string {
  if (!styles.shadows.length) return 'none';
  return styles.shadows
    .map((s) => `${s.inset ? 'inset ' : ''}${s.x}px ${s.y}px ${s.blur}px ${s.spread}px ${s.color}`)
    .join(', ');
}

export function buildFilterValue(styles: ElementStyles): string {
  const parts: string[] = [];
  if (styles.brightness !== 100) parts.push(`brightness(${styles.brightness}%)`);
  if (styles.contrast !== 100) parts.push(`contrast(${styles.contrast}%)`);
  if (styles.saturate !== 100) parts.push(`saturate(${styles.saturate}%)`);
  if (styles.grayscale > 0) parts.push(`grayscale(${styles.grayscale}%)`);
  if (styles.filterBlur > 0) parts.push(`blur(${styles.filterBlur}px)`);
  return parts.length ? parts.join(' ') : 'none';
}

export function buildMotionStyle(motion: ElementMotion, paused = false): CSSProperties {
  if (motion.category === 'none' || !motion.preset || motion.preset === 'none') {
    return {};
  }
  const easing =
    motion.easing === 'cubic-bezier'
      ? `cubic-bezier(${motion.cubicBezier.join(', ')})`
      : motion.easing;

  return {
    animationName: `pulsar-${motion.preset}`,
    animationDuration: `${motion.durationMs}ms`,
    animationDelay: `${motion.delayMs}ms`,
    animationTimingFunction: easing,
    animationIterationCount: motion.iterationCount,
    animationDirection: motion.direction,
    animationFillMode: motion.fillMode,
    animationPlayState: paused ? 'paused' : 'running',
    transformOrigin: motion.transformOrigin || 'center',
  };
}

export function computeReactStyle(
  styles: ElementStyles,
  motion: ElementMotion,
  simState: InteractiveState = 'default',
  motionPaused = false
): CSSProperties {
  const isHover = simState === 'hover';
  const isActive = simState === 'active';
  const isFocus = simState === 'focus';
  const isDisabled = simState === 'disabled';
  const isError = simState === 'error';

  const css: CSSProperties = {
    background: buildBackgroundValue(styles, isHover),
    color: isHover && styles.hoverTextColor ? styles.hoverTextColor : styles.textColor,
    borderStyle: styles.borderStyle,
    borderTopWidth: `${styles.borderTopWidth}px`,
    borderRightWidth: `${styles.borderRightWidth}px`,
    borderBottomWidth: `${styles.borderBottomWidth}px`,
    borderLeftWidth: `${styles.borderLeftWidth}px`,
    borderColor: isError ? '#DC2626' : styles.borderColor,
    outlineStyle: isFocus ? 'solid' : styles.outlineStyle,
    outlineWidth: isFocus ? '2px' : `${styles.outlineWidth}px`,
    outlineColor: isFocus ? 'var(--pulsarity-accent)' : styles.outlineColor,
    outlineOffset: `${isFocus ? 2 : styles.outlineOffset}px`,
    borderTopLeftRadius: `${styles.radiusTopLeft}${styles.radiusUnit}`,
    borderTopRightRadius: `${styles.radiusTopRight}${styles.radiusUnit}`,
    borderBottomRightRadius: `${styles.radiusBottomRight}${styles.radiusUnit}`,
    borderBottomLeftRadius: `${styles.radiusBottomLeft}${styles.radiusUnit}`,
    boxShadow: buildShadowValue(styles),
    backdropFilter: styles.backdropBlur > 0 ? `blur(${styles.backdropBlur}px)` : undefined,
    filter: buildFilterValue(styles),
    opacity: isDisabled ? Math.min(styles.opacity, 0.5) : styles.opacity,
    cursor: isDisabled ? 'not-allowed' : styles.cursor,
    visibility: styles.visibility === 'hidden' ? 'hidden' : 'visible',
    display: styles.visibility === 'none' ? 'none' : styles.display,
    flexDirection: styles.flexDirection,
    justifyContent: styles.justifyContent,
    alignItems: styles.alignItems,
    flexWrap: styles.flexWrap,
    gap: `${styles.gap}px`,
    gridTemplateColumns:
      styles.display === 'grid' ? `repeat(${Math.max(1, styles.gridColumns)}, minmax(0, 1fr))` : undefined,
    paddingTop: `${styles.paddingTop}px`,
    paddingRight: `${styles.paddingRight}px`,
    paddingBottom: `${styles.paddingBottom}px`,
    paddingLeft: `${styles.paddingLeft}px`,
    marginTop: `${styles.marginTop}px`,
    marginRight: `${styles.marginRight}px`,
    marginBottom: `${styles.marginBottom}px`,
    marginLeft: `${styles.marginLeft}px`,
    width: styles.width || 'auto',
    minWidth: styles.minWidth || undefined,
    maxWidth: styles.maxWidth || undefined,
    height: styles.height || 'auto',
    minHeight: styles.minHeight || undefined,
    maxHeight: styles.maxHeight || undefined,
    position: styles.position,
    top: styles.position !== 'static' && styles.top ? styles.top : undefined,
    right: styles.position !== 'static' && styles.right ? styles.right : undefined,
    bottom: styles.position !== 'static' && styles.bottom ? styles.bottom : undefined,
    left: styles.position !== 'static' && styles.left ? styles.left : undefined,
    zIndex: styles.position !== 'static' ? styles.zIndex : undefined,
    overflow: styles.overflow,
    fontFamily: styles.fontFamily,
    fontWeight: styles.fontWeight,
    fontSize: `${styles.fontSize}px`,
    lineHeight: styles.lineHeight,
    letterSpacing: `${styles.letterSpacing}px`,
    textAlign: styles.textAlign,
    textTransform: styles.textTransform,
    textDecoration: styles.textDecoration,
    textShadow: styles.textShadow || undefined,
    transform: isActive ? 'scale(0.97)' : isHover && motion.category === 'hover' && motion.preset === 'lift' ? 'translateY(-3px)' : isHover && motion.category === 'hover' && motion.preset === 'scale' ? 'scale(1.03)' : undefined,
    transition: 'background 160ms ease, color 160ms ease, transform 160ms cubic-bezier(0.16,1,0.3,1), box-shadow 160ms ease, border-color 160ms ease',
    ...buildMotionStyle(motion, motionPaused),
  };

  return css;
}

export function styleToInlineCssString(styles: ElementStyles, motion: ElementMotion): string {
  const parts: string[] = [
    `background: ${buildBackgroundValue(styles)}`,
    `color: ${styles.textColor}`,
    `padding: ${styles.paddingTop}px ${styles.paddingRight}px ${styles.paddingBottom}px ${styles.paddingLeft}px`,
    `margin: ${styles.marginTop}px ${styles.marginRight}px ${styles.marginBottom}px ${styles.marginLeft}px`,
    `border: ${styles.borderTopWidth}px ${styles.borderStyle} ${styles.borderColor}`,
    `border-radius: ${styles.radiusTopLeft}${styles.radiusUnit} ${styles.radiusTopRight}${styles.radiusUnit} ${styles.radiusBottomRight}${styles.radiusUnit} ${styles.radiusBottomLeft}${styles.radiusUnit}`,
    `font-family: ${styles.fontFamily}`,
    `font-weight: ${styles.fontWeight}`,
    `font-size: ${styles.fontSize}px`,
    `line-height: ${styles.lineHeight}`,
    `display: ${styles.display}`,
    `gap: ${styles.gap}px`,
    `align-items: ${styles.alignItems}`,
    `justify-content: ${styles.justifyContent}`,
  ];
  if (styles.width && styles.width !== 'auto') parts.push(`width: ${styles.width}`);
  if (styles.height && styles.height !== 'auto') parts.push(`height: ${styles.height}`);
  if (styles.opacity < 1) parts.push(`opacity: ${styles.opacity}`);
  const shadow = buildShadowValue(styles);
  if (shadow !== 'none') parts.push(`box-shadow: ${shadow}`);
  if (styles.outlineStyle !== 'none' && styles.outlineWidth > 0) {
    parts.push(`outline: ${styles.outlineWidth}px ${styles.outlineStyle} ${styles.outlineColor}`);
    parts.push(`outline-offset: ${styles.outlineOffset}px`);
  }
  if (motion.category !== 'none' && motion.preset !== 'none') {
    const easing =
      motion.easing === 'cubic-bezier'
        ? `cubic-bezier(${motion.cubicBezier.join(', ')})`
        : motion.easing;
    parts.push(
      `animation: pulsar-${motion.preset} ${motion.durationMs}ms ${easing} ${motion.delayMs}ms ${motion.iterationCount} ${motion.direction} ${motion.fillMode}`
    );
  }
  return parts.join('; ');
}

export function escapeHtml(str: string): string {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function generateElementHtmlSnippet(element: StudioElement): string {
  if (element.customHtmlOverride) return element.customHtmlOverride;
  const styleAttr = styleToInlineCssString(element.styles, element.motion);
  const tag = element.tag || 'div';
  const idAttr = element.content.htmlId ? ` id="${escapeHtml(element.content.htmlId)}"` : '';
  const ariaAttr = element.content.ariaLabel ? ` aria-label="${escapeHtml(element.content.ariaLabel)}"` : '';
  const text = escapeHtml(element.content.text);

  if (tag === 'input') {
    return `<input${idAttr}${ariaAttr} type="text" placeholder="${escapeHtml(element.content.placeholder || text)}" style="${styleAttr}" />`;
  }
  if (tag === 'img') {
    return `<img${idAttr} src="${escapeHtml(element.content.mediaUrl || '')}" alt="${escapeHtml(element.content.mediaAlt || text)}" style="${styleAttr}; object-fit: ${element.content.mediaFit || 'cover'};" />`;
  }
  if (tag === 'a') {
    return `<a${idAttr}${ariaAttr} href="${escapeHtml(element.content.href || '#')}" target="${element.content.target || '_self'}" style="${styleAttr}; text-decoration: ${element.styles.textDecoration};">${text}</a>`;
  }
  if (element.catalogType === 'hero-section') {
    return `<section${idAttr} style="${styleAttr}">\n  <h1 style="font-size: 2.25rem; font-weight: 700; margin: 0 0 12px 0; line-height: 1.15;">${text}</h1>\n  <p style="opacity: 0.82; max-width: 56ch; margin: 0 0 20px 0;">${escapeHtml(element.content.subtext || 'Build faster with modular components and clean engineering output.')}</p>\n  <div style="display:flex; gap:12px; flex-wrap:wrap;"><a href="#start" style="background:#3F876A;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:600;">Get started</a><a href="#docs" style="border:1px solid rgba(148,163,184,0.35);color:inherit;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:500;">Read docs</a></div>\n</section>`;
  }
  if (element.catalogType === 'navbar') {
    const links = (element.content.options || ['Product', 'Pricing', 'Docs', 'Changelog'])
      .map((l) => `<a href="#${escapeHtml(l.toLowerCase())}" style="color:inherit;opacity:0.8;text-decoration:none;font-size:13px;font-weight:500;">${escapeHtml(l)}</a>`)
      .join('\n    ');
    return `<header${idAttr} style="${styleAttr}">\n  <div style="font-weight:700;letter-spacing:-0.01em;">${text}</div>\n  <nav style="display:flex;align-items:center;gap:20px;">\n    ${links}\n  </nav>\n  <button style="background:#3F876A;color:#fff;border:none;border-radius:6px;padding:7px 14px;font-size:12px;font-weight:600;cursor:pointer;">Sign in</button>\n</header>`;
  }
  if (element.catalogType === 'pricing-card' || element.catalogType === 'card' || element.catalogType === 'stats-kpi') {
    return `<div${idAttr} style="${styleAttr}">\n  <div style="font-weight:700;font-size:18px;margin-bottom:6px;">${text}</div>\n  <p style="margin:0;opacity:0.78;font-size:13px;line-height:1.55;">${escapeHtml(element.content.subtext || 'Structured surface block ready for responsive insertion.')}</p>\n</div>`;
  }
  if (element.catalogType === 'footer') {
    return `<footer${idAttr} style="${styleAttr}">\n  <span style="font-weight:600;">${text}</span>\n  <span style="opacity:0.65;font-size:12px;">${escapeHtml(element.content.subtext || '© 2026 All rights reserved')}</span>\n</footer>`;
  }

  return `<${tag}${idAttr}${ariaAttr} style="${styleAttr}">${text}</${tag}>`;
}

export function generateElementCode(element: StudioElement, engine: StylingEngine, includeComments = true): string {
  const name = element.name.replace(/[^a-zA-Z0-9_]/g, '') || 'PulsarElement';
  const comment = includeComments ? `// Generated by Pulsarity (${engine})\n` : '';
  const s = element.styles;
  const m = element.motion;

  if (engine === 'Tailwind CSS') {
    const cls = [
      s.display === 'flex' ? 'flex' : s.display === 'grid' ? 'grid' : s.display === 'inline-flex' ? 'inline-flex' : s.display,
      `items-center`,
      `justify-center`,
      `font-semibold`,
      `px-[${s.paddingLeft}px]`,
      `py-[${s.paddingTop}px]`,
      `rounded-[${s.radiusTopLeft}${s.radiusUnit}]`,
      `text-[${s.fontSize}px]`,
      `bg-[${s.backgroundColor}]`,
      `text-[${s.textColor}]`,
      s.borderStyle !== 'none' && s.borderTopWidth > 0 ? `border border-[${s.borderColor}]` : '',
      m.category !== 'none' && m.preset !== 'none' ? `animate-[pulsar-${m.preset}_${m.durationMs}ms_${m.easing}]` : '',
    ]
      .filter(Boolean)
      .join(' ');

    return `${comment}export function ${name}() {\n  return (\n    <${element.tag} className="${cls}">\n      ${element.content.text}\n    </${element.tag}>\n  );\n}`;
  }

  if (engine === 'Bootstrap 5') {
    return `${comment}<!-- Bootstrap 5 Component: ${name} -->\n<${element.tag} class="btn fw-semibold px-4 py-2" style="background:${buildBackgroundValue(s)};color:${s.textColor};border-radius:${s.radiusTopLeft}${s.radiusUnit};">\n  ${element.content.text}\n</${element.tag}>`;
  }

  if (engine === 'SCSS / Sass') {
    return `${comment}.pulsar-${name.toLowerCase()} {\n  background: ${buildBackgroundValue(s)};\n  color: ${s.textColor};\n  padding: ${s.paddingTop}px ${s.paddingRight}px ${s.paddingBottom}px ${s.paddingLeft}px;\n  border: ${s.borderTopWidth}px ${s.borderStyle} ${s.borderColor};\n  border-radius: ${s.radiusTopLeft}${s.radiusUnit};\n  font-family: ${s.fontFamily};\n  font-size: ${s.fontSize}px;\n  font-weight: ${s.fontWeight};\n  &:hover {\n    background: ${s.hoverBackgroundColor};\n    color: ${s.hoverTextColor};\n  }\n}`;
  }

  if (engine === 'CSS Modules') {
    return `${comment}/* ${name}.module.css */\n.root {\n  background: ${buildBackgroundValue(s)};\n  color: ${s.textColor};\n  padding: ${s.paddingTop}px ${s.paddingRight}px ${s.paddingBottom}px ${s.paddingLeft}px;\n  border-radius: ${s.radiusTopLeft}${s.radiusUnit};\n  font-size: ${s.fontSize}px;\n  font-weight: ${s.fontWeight};\n}`;
  }

  return `${comment}.${name.toLowerCase()} {\n  ${styleToInlineCssString(s, m).split('; ').join(';\n  ')};\n}\n\n<${element.tag} class="${name.toLowerCase()}">${element.content.text}</${element.tag}>`;
}

export function generateFramerMotionSnippet(motion: ElementMotion, name: string): string {
  const safeName = name.replace(/[^a-zA-Z0-9_]/g, '') || 'MotionBlock';
  if (motion.category === 'none' || motion.preset === 'none') {
    return `// No animation active on ${safeName}`;
  }
  const durationSec = (motion.durationMs / 1000).toFixed(2);
  const delaySec = (motion.delayMs / 1000).toFixed(2);
  return `import { motion } from 'framer-motion';\n\nexport const ${safeName} = () => (\n  <motion.div\n    initial={{ opacity: 0, y: ${motion.preset.includes('slide-up') ? 18 : 0}, scale: ${motion.preset.includes('zoom') ? 0.9 : 1} }}\n    animate={{ opacity: 1, y: 0, scale: 1 }}\n    transition={{ duration: ${durationSec}, delay: ${delaySec}, ease: [${motion.cubicBezier.join(', ')}] }}\n  >\n    {/* Content */}\n  </motion.div>\n);`;
}
