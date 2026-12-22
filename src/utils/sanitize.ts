import DOMPurify from 'dompurify';
import type { AuditIssue, DOMNodeSummary } from '../types/pulsarity';

let nodeCounter = 100;

export interface LocalNodeContext {
  nodeId: string;
  tagName: string;
  outerHtml: string;
  parentTag: string;
  parentClassName: string;
}

const VOID_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

const FORBIDDEN_TAGS = [
  'script',
  'object',
  'embed',
  'applet',
  'base',
  'iframe',
  'foreignobject',
  'foreignObject',
];

const FORBIDDEN_ATTRS = [
  'onerror',
  'onload',
  'onclick',
  'onmouseover',
  'onmouseout',
  'onmouseenter',
  'onmouseleave',
  'onmousedown',
  'onmouseup',
  'onfocus',
  'onblur',
  'onsubmit',
  'onchange',
  'oninput',
  'onkeydown',
  'onkeyup',
  'onkeypress',
  'onanimationstart',
  'onanimationend',
  'ontransitionend',
  'ontoggle',
  'onpointerenter',
  'onpointerdown',
  'srcdoc',
  'formaction',
];

// Allow standard safe schemes and relative URLs; disallow javascript:, vbscript:, and executable data: URLs.
const SAFE_URI_RE =
  /^(?:(?:https?|mailto|tel|callto|sms|cid|xmpp):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i;
const SAFE_RASTER_DATA_URI_RE = /^data:image\/(?:png|jpe?g|gif|webp|avif);base64,[a-z0-9+/=\s]+$/i;
const SAFE_SVG_UTF8_DATA_URI_RE = /^data:image\/svg\+xml;(?:charset=utf-?8|utf8),/i;
const SVG_UNSAFE_CONTENT_RE = /<\s*(?:script|foreignobject|iframe|object|embed)\b|\bon[a-z]+\s*=|javascript\s*:|vbscript\s*:/i;

function decodeEntitiesMinimal(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);?/gi, (_m, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);?/g, (_m, dec) => String.fromCharCode(parseInt(dec, 10)));
}

export function isSafeAttributeUrl(attrName: string, rawValue: string, tagName?: string): boolean {
  const normalizedAttr = attrName.toLowerCase();
  const normalizedTag = (tagName || '').toLowerCase();
  const decoded = decodeEntitiesMinimal(rawValue).replace(/[\u0000-\u0020]+/g, '');
  if (!decoded) return true;

  if (/^(?:javascript|vbscript):/i.test(decoded)) {
    return false;
  }

  if (/^data:/i.test(decoded)) {
    // Only allow safe image data URIs on <img> src attributes; never on href/xlink:href/action/etc.
    if (normalizedAttr === 'src' && normalizedTag === 'img') {
      if (SAFE_RASTER_DATA_URI_RE.test(rawValue.trim())) return true;
      if (SAFE_SVG_UTF8_DATA_URI_RE.test(rawValue.trim())) {
        try {
          const payload = decodeURIComponent(rawValue.trim().slice(rawValue.trim().indexOf(',') + 1));
          return !SVG_UNSAFE_CONTENT_RE.test(payload);
        } catch {
          return false;
        }
      }
    }
    return false;
  }

  return SAFE_URI_RE.test(decoded);
}

let domPurifyHookInstalled = false;

function ensureDomPurifyHook(): void {
  if (domPurifyHookInstalled || typeof window === 'undefined' || !DOMPurify?.addHook) return;
  domPurifyHookInstalled = true;
  DOMPurify.addHook('uponSanitizeAttribute', (node, data) => {
    const attr = data.attrName.toLowerCase();
    if (attr.startsWith('on') || attr === 'srcdoc' || attr === 'formaction') {
      data.keepAttr = false;
      return;
    }
    if (attr === 'href' || attr === 'xlink:href' || attr === 'src' || attr === 'action' || attr === 'poster' || attr === 'background') {
      if (!isSafeAttributeUrl(attr, data.attrValue || '', node?.nodeName)) {
        data.keepAttr = false;
      }
    }
  });
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sanitizeHtmlFallback(dirty: string): string {
  let out = dirty;
  // Strip forbidden paired tags and their content (repeat to neutralize nested evasions)
  const pairedForbidden = ['script', 'object', 'embed', 'applet', 'iframe', 'foreignobject'];
  for (let pass = 0; pass < 3; pass++) {
    let changed = false;
    for (const tag of pairedForbidden) {
      const pairedRe = new RegExp(`<\\s*${tag}\\b[^>]*>[\\s\\S]*?<\\s*\\/\\s*${tag}\\s*>`, 'gi');
      const next = out.replace(pairedRe, '');
      if (next !== out) changed = true;
      out = next;
      const openRe = new RegExp(`<\\s*\\/?\\s*${tag}\\b[^>]*\\/?>`, 'gi');
      const next2 = out.replace(openRe, '');
      if (next2 !== out) changed = true;
      out = next2;
    }
    out = out.replace(/<\s*\/?\s*base\b[^>]*\/?>/gi, '');
    if (!changed) break;
  }

  // Strip inline on* handlers, srcdoc, formaction, and unsafe URL attributes per opening tag.
  // Use a quote-aware attribute matcher so `>` inside quoted attribute values (e.g. data:text/html,<script>) cannot break matching.
  out = out.replace(/<([a-z][a-z0-9:-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\s*\/?)>/gi, (full, tag: string, attrs = '', selfClose = '') => {
    if (!attrs) return full;
    const cleanedAttrs = attrs.replace(
      /\s+([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g,
      (attrMatch: string, name: string, dq?: string, sq?: string, uq?: string) => {
        const lower = name.toLowerCase();
        if (lower.startsWith('on') || lower === 'srcdoc' || lower === 'formaction') {
          return '';
        }
        const val = dq ?? sq ?? uq ?? '';
        if (lower === 'href' || lower === 'xlink:href' || lower === 'src' || lower === 'action' || lower === 'poster' || lower === 'background') {
          if (!isSafeAttributeUrl(lower, val, tag)) {
            return '';
          }
        }
        return attrMatch;
      }
    );
    return `<${tag}${cleanedAttrs}${selfClose}>`;
  });

  // Final defense against any stray unquoted javascript:/vbscript: schemes
  out = out.replace(/(?:javascript|vbscript)\s*:/gi, '#blocked:');
  return out;
}

export function generateNodeId(prefix = 'node'): string {
  nodeCounter += 1;
  return `${prefix}-${Date.now().toString(36).slice(-4)}-${nodeCounter}`;
}

export function sanitizeHtml(dirty: string): string {
  if (!dirty) return '';
  if (typeof window !== 'undefined' && DOMPurify?.sanitize) {
    ensureDomPurifyHook();
    return DOMPurify.sanitize(dirty, {
      FORBID_TAGS: FORBIDDEN_TAGS,
      FORBID_ATTR: FORBIDDEN_ATTRS,
      ADD_ATTR: ['data-node-id', 'target', 'rel', 'style', 'class', 'aria-label', 'role', 'alt'],
      ALLOW_DATA_ATTR: true,
      ALLOW_UNKNOWN_PROTOCOLS: false,
      WHOLE_DOCUMENT: false,
    });
  }
  return sanitizeHtmlFallback(dirty);
}

export function ensureDataNodeIds(html: string): string {
  const clean = sanitizeHtml(html);
  if (typeof DOMParser === 'undefined') {
    const used = new Set<string>();
    let seq = 1;
    const nextUniqueId = (tag: string): string => {
      const lower = tag.toLowerCase();
      let candidate = `n-${lower}-${seq++}`;
      while (used.has(candidate)) {
        candidate = `n-${lower}-${seq++}`;
      }
      used.add(candidate);
      return candidate;
    };

    return clean.replace(/<([a-z][a-z0-9-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\s*\/?)>/gi, (match, tag: string, attrs = '', selfClose = '') => {
      const lower = tag.toLowerCase();
      if (['br', 'hr', 'meta', 'link', 'source', 'param'].includes(lower)) return match;
      const existingMatch = /\bdata-node-id\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i.exec(attrs);
      if (existingMatch) {
        const existingId = (existingMatch[1] ?? existingMatch[2] ?? existingMatch[3] ?? '').trim();
        if (existingId && !used.has(existingId)) {
          used.add(existingId);
          return match;
        }
        const replacement = nextUniqueId(lower);
        const updatedAttrs = attrs.replace(
          /\bdata-node-id\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+)/i,
          `data-node-id="${replacement}"`
        );
        return `<${tag}${updatedAttrs}${selfClose}>`;
      }
      const id = nextUniqueId(lower);
      return `<${tag}${attrs} data-node-id="${id}"${selfClose}>`;
    });
  }
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div id="__pulsar_root__">${clean}</div>`, 'text/html');
  const root = doc.getElementById('__pulsar_root__');
  if (!root) return clean;
  const used = new Set<string>();
  const all = root.querySelectorAll('*');
  let seq = 1;
  all.forEach((el) => {
    const existing = el.getAttribute('data-node-id');
    if (existing && !used.has(existing)) {
      used.add(existing);
    } else {
      let candidate = `n-${el.tagName.toLowerCase()}-${seq++}`;
      while (used.has(candidate)) {
        candidate = `n-${el.tagName.toLowerCase()}-${seq++}`;
      }
      el.setAttribute('data-node-id', candidate);
      used.add(candidate);
    }
  });
  return root.innerHTML;
}

export function extractDomTree(html: string): DOMNodeSummary[] {
  if (typeof DOMParser === 'undefined') return [];
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div id="__pulsar_root__">${sanitizeHtml(html)}</div>`, 'text/html');
  const root = doc.getElementById('__pulsar_root__');
  if (!root) return [];

  const walk = (el: Element): DOMNodeSummary => {
    const textDirect = Array.from(el.childNodes)
      .filter((n) => n.nodeType === Node.TEXT_NODE)
      .map((n) => n.textContent?.trim() ?? '')
      .join(' ')
      .trim();

    return {
      nodeId: el.getAttribute('data-node-id') || '',
      tag: el.tagName.toLowerCase(),
      idAttr: el.id || '',
      className: typeof el.className === 'string' ? el.className : '',
      textPreview: textDirect.slice(0, 32),
      children: Array.from(el.children)
        .filter((c) => !['style', 'svg', 'path', 'circle', 'rect', 'line'].includes(c.tagName.toLowerCase()))
        .map(walk),
    };
  };

  return Array.from(root.children).map(walk);
}

export function mutateDomByNodeId(
  html: string,
  targetNodeId: string,
  position: 'inside-start' | 'inside-end' | 'before' | 'after' | 'replace',
  fragmentHtml: string
): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div id="__pulsar_root__">${ensureDataNodeIds(html)}</div>`, 'text/html');
  const root = doc.getElementById('__pulsar_root__');
  if (!root) return html;

  const target = targetNodeId
    ? root.querySelector(`[data-node-id="${CSS.escape(targetNodeId)}"]`)
    : root.lastElementChild || root;

  const fragDoc = parser.parseFromString(`<div id="__frag__">${ensureDataNodeIds(fragmentHtml)}</div>`, 'text/html');
  const fragRoot = fragDoc.getElementById('__frag__');
  if (!fragRoot) return html;

  const existingIds = new Set<string>();
  root.querySelectorAll('[data-node-id]').forEach((el) => {
    const id = el.getAttribute('data-node-id');
    if (id) existingIds.add(id);
  });
  const nodesToInsert = Array.from(fragRoot.childNodes).map((n) => doc.importNode(n, true));
  // Re-tag inserted nodes and all nested descendants with fresh unique node ids so duplicates never collide
  const retag = (node: Node) => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as Element;
      let fresh = generateNodeId(el.tagName.toLowerCase());
      while (existingIds.has(fresh)) {
        fresh = generateNodeId(el.tagName.toLowerCase());
      }
      el.setAttribute('data-node-id', fresh);
      existingIds.add(fresh);
      Array.from(el.children).forEach(retag);
    }
  };
  nodesToInsert.forEach(retag);

  if (!target || target === root) {
    if (position === 'inside-start') {
      nodesToInsert.reverse().forEach((n) => root.insertBefore(n, root.firstChild));
    } else {
      nodesToInsert.forEach((n) => root.appendChild(n));
    }
    return root.innerHTML;
  }

  switch (position) {
    case 'inside-start':
      nodesToInsert.reverse().forEach((n) => target.insertBefore(n, target.firstChild));
      break;
    case 'inside-end':
      nodesToInsert.forEach((n) => target.appendChild(n));
      break;
    case 'before':
      nodesToInsert.forEach((n) => target.parentNode?.insertBefore(n, target));
      break;
    case 'after': {
      const next = target.nextSibling;
      nodesToInsert.forEach((n) => target.parentNode?.insertBefore(n, next));
      break;
    }
    case 'replace':
      nodesToInsert.forEach((n) => target.parentNode?.insertBefore(n, target));
      target.parentNode?.removeChild(target);
      break;
  }

  return root.innerHTML;
}

export function performNodeAction(
  html: string,
  nodeId: string,
  action: 'delete' | 'duplicate' | 'wrap' | 'move-up' | 'move-down'
): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div id="__pulsar_root__">${ensureDataNodeIds(html)}</div>`, 'text/html');
  const root = doc.getElementById('__pulsar_root__');
  if (!root) return html;
  const target = root.querySelector(`[data-node-id="${CSS.escape(nodeId)}"]`);
  if (!target || !target.parentNode) return html;

  if (action === 'delete') {
    target.parentNode.removeChild(target);
  } else if (action === 'duplicate') {
    const clone = target.cloneNode(true) as Element;
    const retag = (el: Element) => {
      el.setAttribute('data-node-id', generateNodeId(el.tagName.toLowerCase()));
      Array.from(el.children).forEach(retag);
    };
    retag(clone);
    target.parentNode.insertBefore(clone, target.nextSibling);
  } else if (action === 'wrap') {
    const wrapper = doc.createElement('div');
    wrapper.setAttribute('data-node-id', generateNodeId('div'));
    wrapper.setAttribute('class', 'p-3 rounded-lg border border-dashed border-neutral-500/40');
    target.parentNode.insertBefore(wrapper, target);
    wrapper.appendChild(target);
  } else if (action === 'move-up' && target.previousElementSibling) {
    target.parentNode.insertBefore(target, target.previousElementSibling);
  } else if (action === 'move-down' && target.nextElementSibling) {
    target.parentNode.insertBefore(target.nextElementSibling, target);
  }

  return root.innerHTML;
}

export function getNodeOuterHtml(html: string, nodeId: string): string {
  const ctx = extractLocalNodeContext(html, nodeId);
  return ctx ? ctx.outerHtml : '';
}

function getAttrFromTagString(attrs: string, name: string): string {
  const re = new RegExp(`\\b${escapeRegExp(name)}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>` + '`' + `]+))`, 'i');
  const m = re.exec(attrs);
  return m ? (m[1] ?? m[2] ?? m[3] ?? '') : '';
}

/**
 * Extracts only the selected `data-node-id` block plus lightweight parent tag/class
 * context so AI edits send minimal local context instead of the full page HTML.
 */
export function extractLocalNodeContext(html: string, nodeId: string): LocalNodeContext | null {
  if (!html || !nodeId) return null;
  const tagged = ensureDataNodeIds(html);

  if (typeof DOMParser !== 'undefined') {
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<div id="__pulsar_root__">${tagged}</div>`, 'text/html');
    const root = doc.getElementById('__pulsar_root__');
    if (!root) return null;
    const selector =
      typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
        ? `[data-node-id="${CSS.escape(nodeId)}"]`
        : `[data-node-id="${nodeId.replace(/["\\]/g, '\\$&')}"]`;
    const target = root.querySelector(selector);
    if (!target) return null;
    const parent = target.parentElement && target.parentElement !== root ? target.parentElement : null;
    return {
      nodeId,
      tagName: target.tagName.toLowerCase(),
      outerHtml: target.outerHTML,
      parentTag: parent ? parent.tagName.toLowerCase() : 'body',
      parentClassName: parent && typeof parent.className === 'string' ? parent.className.trim() : '',
    };
  }

  // Stack-based HTML scanner fallback for Node unit tests
  const tokenRe = /<\/?([a-z][a-z0-9-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\s*\/?)>/gi;
  const stack: Array<{ tag: string; className: string; start: number; nodeId: string }> = [];
  let match: RegExpExecArray | null;

  while ((match = tokenRe.exec(tagged)) !== null) {
    const full = match[0];
    const tag = match[1].toLowerCase();
    const attrs = match[2] || '';
    const selfClose = Boolean(match[3] && match[3].includes('/')) || VOID_TAGS.has(tag);
    const isClosing = full.startsWith('</');

    if (isClosing) {
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].tag === tag) {
          const entry = stack.splice(i)[0];
          if (entry.nodeId === nodeId) {
            const parent = stack.length > 0 ? stack[stack.length - 1] : null;
            return {
              nodeId,
              tagName: entry.tag,
              outerHtml: tagged.slice(entry.start, match.index + full.length),
              parentTag: parent ? parent.tag : 'body',
              parentClassName: parent ? parent.className : '',
            };
          }
          break;
        }
      }
      continue;
    }

    const foundId = getAttrFromTagString(attrs, 'data-node-id');
    const className = getAttrFromTagString(attrs, 'class').trim();

    if (selfClose) {
      if (foundId === nodeId) {
        const parent = stack.length > 0 ? stack[stack.length - 1] : null;
        return {
          nodeId,
          tagName: tag,
          outerHtml: full,
          parentTag: parent ? parent.tag : 'body',
          parentClassName: parent ? parent.className : '',
        };
      }
      continue;
    }

    stack.push({ tag, className, start: match.index, nodeId: foundId });
  }

  return null;
}

export function runQuickAudit(html: string): AuditIssue[] {
  const issues: AuditIssue[] = [];
  if (typeof DOMParser === 'undefined') return issues;

  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div id="__pulsar_root__">${ensureDataNodeIds(html)}</div>`, 'text/html');
  const root = doc.getElementById('__pulsar_root__');
  if (!root) return issues;

  // Missing alt tags on img
  root.querySelectorAll('img').forEach((img, idx) => {
    const alt = img.getAttribute('alt');
    if (!alt || !alt.trim()) {
      issues.push({
        id: `audit-alt-${idx}`,
        severity: 'error',
        title: 'Image missing alt text',
        detail: 'Add descriptive alt text so screen readers and search engines understand this image.',
        nodeId: img.getAttribute('data-node-id') || undefined,
        tag: 'img',
      });
    }
  });

  // Empty buttons / links
  root.querySelectorAll('button, a').forEach((el, idx) => {
    const txt = (el.textContent || '').trim();
    const aria = (el.getAttribute('aria-label') || '').trim();
    const hasImgAlt = Boolean(el.querySelector('img[alt]'));
    if (!txt && !aria && !hasImgAlt) {
      issues.push({
        id: `audit-empty-${idx}`,
        severity: 'warning',
        title: `Empty <${el.tagName.toLowerCase()}> control`,
        detail: 'Interactive controls require visible text or an aria-label.',
        nodeId: el.getAttribute('data-node-id') || undefined,
        tag: el.tagName.toLowerCase(),
      });
    }
  });

  // Heading order check
  const headings = Array.from(root.querySelectorAll('h1, h2, h3, h4, h5, h6'));
  let prevLevel = 0;
  headings.forEach((h, idx) => {
    const level = Number(h.tagName.slice(1));
    if (prevLevel > 0 && level > prevLevel + 1) {
      issues.push({
        id: `audit-heading-${idx}`,
        severity: 'warning',
        title: `Skipped heading level (H${prevLevel} → H${level})`,
        detail: 'Maintain sequential heading hierarchy for accessibility.',
        nodeId: h.getAttribute('data-node-id') || undefined,
        tag: h.tagName.toLowerCase(),
      });
    }
    prevLevel = level;
  });

  if (headings.filter((h) => h.tagName === 'H1').length === 0) {
    issues.push({
      id: 'audit-no-h1',
      severity: 'info',
      title: 'No primary H1 heading detected',
      detail: 'Pages should typically expose a single top-level H1 heading.',
    });
  }

  return issues;
}
