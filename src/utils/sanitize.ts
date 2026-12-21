import DOMPurify from 'dompurify';
import type { AuditIssue, DOMNodeSummary } from '../types/pulsarity';

let nodeCounter = 100;

export function generateNodeId(prefix = 'node'): string {
  nodeCounter += 1;
  return `${prefix}-${Date.now().toString(36).slice(-4)}-${nodeCounter}`;
}

export function sanitizeHtml(dirty: string): string {
  if (!dirty) return '';
  if (typeof window !== 'undefined' && DOMPurify?.sanitize) {
    return DOMPurify.sanitize(dirty, {
      FORBID_TAGS: ['script', 'object', 'embed', 'applet', 'base'],
      FORBID_ATTR: [
        'onerror',
        'onload',
        'onclick',
        'onmouseover',
        'onfocus',
        'onblur',
        'onsubmit',
        'onchange',
        'onkeydown',
        'onkeyup',
        'onanimationstart',
      ],
      ADD_ATTR: ['data-node-id', 'target', 'rel', 'style', 'class', 'aria-label', 'role', 'alt'],
      ALLOW_DATA_ATTR: true,
    });
  }
  // Safe fallback for Node unit tests
  return dirty
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '#blocked:');
}

export function ensureDataNodeIds(html: string): string {
  const clean = sanitizeHtml(html);
  if (typeof DOMParser === 'undefined') {
    let idx = 1;
    return clean.replace(/<([a-z][a-z0-9]*)(\s[^>]*)?>/gi, (match, tag, attrs = '') => {
      if (/data-node-id=/i.test(attrs)) return match;
      const lower = String(tag).toLowerCase();
      if (['br', 'hr', 'meta', 'link', 'source', 'param'].includes(lower)) return match;
      const id = `n-${lower}-${idx++}`;
      return `<${tag}${attrs} data-node-id="${id}">`;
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

  const nodesToInsert = Array.from(fragRoot.childNodes).map((n) => doc.importNode(n, true));
  // Re-tag inserted nodes with fresh unique node ids so duplicates never collide
  const retag = (node: Node) => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as Element;
      el.setAttribute('data-node-id', generateNodeId(el.tagName.toLowerCase()));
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
  if (typeof DOMParser === 'undefined') return '';
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div id="__pulsar_root__">${ensureDataNodeIds(html)}</div>`, 'text/html');
  const target = doc.querySelector(`[data-node-id="${CSS.escape(nodeId)}"]`);
  return target ? target.outerHTML : '';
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
