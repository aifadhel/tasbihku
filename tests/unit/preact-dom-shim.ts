export interface MiniDomStyle {
  setProperty: (k: string, v: string) => void;
  removeProperty: (k: string) => void;
  [k: string]: unknown;
}

export interface MiniDomNode {
  nodeType: number;
  tagName?: string;
  data: string;
  attrs: Record<string, string>;
  style: MiniDomStyle;
  classList: { add: (...c: string[]) => void; remove: (...c: string[]) => void };
  childNodes: MiniDomNode[];
  parentNode: MiniDomNode | null;
  appendChild: (c: MiniDomNode) => MiniDomNode;
  insertBefore: (c: MiniDomNode, ref: MiniDomNode | null) => MiniDomNode;
  removeChild: (c: MiniDomNode) => MiniDomNode;
  remove: () => void;
  setAttribute: (k: string, v: string) => void;
  removeAttribute: (k: string) => void;
  listeners: Record<string, (e: unknown) => void>;
  addEventListener: (evt: string, fn: (e: unknown) => void) => void;
  removeEventListener: (evt: string) => void;
  [k: string]: unknown;
}

export function createMiniDomNode(nodeType: number, tagOrText: string): MiniDomNode {
  let textData = nodeType === 3 ? String(tagOrText) : '';
  const style: MiniDomStyle = {
    setProperty(k, v) {
      style[k] = String(v);
    },
    removeProperty(k) {
      delete style[k];
    }
  };
  const n: MiniDomNode = {
    nodeType,
    tagName: nodeType === 1 ? tagOrText.toUpperCase() : undefined,
    get data() {
      return textData;
    },
    set data(v: string) {
      textData = String(v);
    },
    get nodeValue() {
      return textData;
    },
    set nodeValue(v: string) {
      textData = String(v);
    },
    attrs: {},
    style,
    classList: { add: () => {}, remove: () => {} },
    childNodes: [],
    parentNode: null,
    appendChild(c) {
      c.parentNode = n;
      n.childNodes.push(c);
      return c;
    },
    insertBefore(c, ref) {
      c.parentNode = n;
      const idx = ref ? n.childNodes.indexOf(ref) : -1;
      if (idx === -1) n.childNodes.push(c);
      else n.childNodes.splice(idx, 0, c);
      return c;
    },
    removeChild(c) {
      const idx = n.childNodes.indexOf(c);
      if (idx !== -1) n.childNodes.splice(idx, 1);
      c.parentNode = null;
      return c;
    },
    remove() {
      n.parentNode?.removeChild(n);
    },
    setAttribute(k, v) {
      n.attrs[k] = String(v);
    },
    removeAttribute(k) {
      delete n.attrs[k];
    },
    listeners: {},
    addEventListener(evt: string, fn: (e: unknown) => void) {
      n.listeners[evt] = fn;
    },
    removeEventListener(evt: string) {
      delete n.listeners[evt];
    }
  };
  return n;
}

export function createMiniDocument(): Document {
  return {
    createElement: (tag: string) => createMiniDomNode(1, tag),
    createElementNS: (_ns: string, tag: string) => createMiniDomNode(1, tag),
    createTextNode: (txt: string) => createMiniDomNode(3, txt),
    querySelector: () => null,
    getElementById: () => null
  } as unknown as Document;
}

export function findMiniNodeById(root: MiniDomNode, id: string): MiniDomNode | null {
  if (root.id === id || root.attrs.id === id) return root;
  for (const c of root.childNodes) {
    const hit = findMiniNodeById(c, id);
    if (hit) return hit;
  }
  return null;
}
