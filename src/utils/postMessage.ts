export const MSG_NODE_SELECTED = 'PULSARITY_NODE_SELECTED' as const;
export const MSG_SYNC_INSPECT = 'PULSARITY_SYNC_INSPECT' as const;

export const MAX_NODE_ID_LENGTH = 128;
export const MAX_TAG_NAME_LENGTH = 32;
export const MAX_BREADCRUMB_ITEMS = 8;
export const MAX_BREADCRUMB_ITEM_LENGTH = 80;

const NODE_ID_RE = /^[a-zA-Z0-9_:-]+$/;
const TAG_NAME_RE = /^[a-z][a-z0-9-]*$/;

export interface NodeSelectedMessage {
  type: typeof MSG_NODE_SELECTED;
  nodeId: string;
  tagName: string;
  breadcrumb: string[];
}

export interface SyncInspectMessage {
  type: typeof MSG_SYNC_INSPECT;
  inspectEnabled: boolean;
  selectedNodeId: string;
}

export function isValidNodeId(value: unknown, allowEmpty = false): value is string {
  if (typeof value !== 'string') return false;
  if (value.length === 0) return allowEmpty;
  if (value.length > MAX_NODE_ID_LENGTH) return false;
  return NODE_ID_RE.test(value);
}

export function isValidTagName(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  if (value.length === 0 || value.length > MAX_TAG_NAME_LENGTH) return false;
  return TAG_NAME_RE.test(value);
}

export function isNodeSelectedMessage(data: unknown): data is NodeSelectedMessage {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  const candidate = data as Record<string, unknown>;
  if (candidate.type !== MSG_NODE_SELECTED) return false;
  if (!isValidNodeId(candidate.nodeId, true)) return false;
  if (!isValidTagName(candidate.tagName)) return false;
  if (!Array.isArray(candidate.breadcrumb)) return false;
  if (candidate.breadcrumb.length > MAX_BREADCRUMB_ITEMS) return false;
  for (const item of candidate.breadcrumb) {
    if (typeof item !== 'string' || item.length === 0 || item.length > MAX_BREADCRUMB_ITEM_LENGTH) {
      return false;
    }
  }
  return true;
}

export function isSyncInspectMessage(data: unknown): data is SyncInspectMessage {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  const candidate = data as Record<string, unknown>;
  if (candidate.type !== MSG_SYNC_INSPECT) return false;
  if (typeof candidate.inspectEnabled !== 'boolean') return false;
  if (!isValidNodeId(candidate.selectedNodeId, true)) return false;
  return true;
}

export interface IframeMessageEventLike {
  source: unknown;
  origin: string;
  data: unknown;
}

/**
 * Validates that a message event came strictly from the expected sandboxed iframe
 * window (`event.source === expectedSource`), has an allowed origin (`'null'` for
 * sandboxed srcdoc iframes without allow-same-origin, or exact `expectedOrigin`),
 * and matches the exact NodeSelectedMessage payload shape.
 */
export function isTrustedIframeMessageEvent(
  event: IframeMessageEventLike,
  expectedSource: unknown,
  expectedOrigin: string
): event is IframeMessageEventLike & { data: NodeSelectedMessage } {
  if (expectedSource === null || expectedSource === undefined) return false;
  if (event.source !== expectedSource) return false;
  if (typeof event.origin !== 'string') return false;
  if (event.origin !== 'null' && event.origin !== expectedOrigin) return false;
  return isNodeSelectedMessage(event.data);
}
