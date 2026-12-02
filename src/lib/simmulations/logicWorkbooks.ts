/**
 * Persistent free-build workbooks for the Logic Gates simulator.
 *
 * Workbooks are browser-local: a student can create as many as they like without
 * an account change, migration or server call. The circuit inside each workbook
 * is validated on read, because localStorage is user-writable and a corrupt
 * entry must never break the workspace.
 */
import {
  GATE_SPECS,
  type Bit,
  type Circuit,
  type GateKind,
  type LogicNode,
  type LogicWire,
} from "@/lib/simmulations/logicGates";

export const WORKBOOKS_STORAGE_KEY = "leou:simmulations:logic-gates:workbooks:v1";
export const WORKBOOKS_EVENT = "leou:simmulations:workbooks";

export type Workbook = {
  id: string;
  name: string;
  circuit: Circuit;
  createdAt: string;
  updatedAt: string;
};

export function emptyCircuit(): Circuit {
  return { nodes: [], wires: [] };
}

export function newWorkbookId() {
  return `wb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Impure helpers live here rather than in components so React's render-purity
 * rule stays satisfied: components only call these from event handlers.
 */
export function nowIso() {
  return new Date().toISOString();
}

export function newGateId(kind: GateKind) {
  return `${kind.toLowerCase()}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function newWireId() {
  return `w-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function formatClock(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString();
  } catch {
    return iso;
  }
}

export function createWorkbook(name: string): Workbook {
  const now = new Date().toISOString();
  return { id: newWorkbookId(), name: name.trim() || "Untitled circuit", circuit: emptyCircuit(), createdAt: now, updatedAt: now };
}

const GATE_KINDS = Object.keys(GATE_SPECS) as GateKind[];

function int(value: unknown, min: number, max: number, fallback: number) {
  const n = typeof value === "number" && Number.isFinite(value) ? Math.round(value) : fallback;
  return Math.max(min, Math.min(max, n));
}

export function sanitizeCircuit(raw: unknown): Circuit {
  if (!raw || typeof raw !== "object") return emptyCircuit();
  const data = raw as { nodes?: unknown; wires?: unknown };
  const nodes: LogicNode[] = [];
  const ids = new Set<string>();
  if (Array.isArray(data.nodes)) {
    for (const item of data.nodes) {
      if (!item || typeof item !== "object") continue;
      const node = item as Partial<LogicNode>;
      if (typeof node.id !== "string" || !node.id || ids.has(node.id)) continue;
      if (typeof node.kind !== "string" || !GATE_KINDS.includes(node.kind as GateKind)) continue;
      ids.add(node.id);
      nodes.push({
        id: node.id,
        kind: node.kind as GateKind,
        x: int(node.x, 0, 7, 0),
        y: int(node.y, 0, 4, 2),
        label: typeof node.label === "string" ? node.label.slice(0, 24) : undefined,
        value: node.value === 1 ? 1 : 0,
      });
    }
  }
  const wires: LogicWire[] = [];
  const sockets = new Set<string>();
  if (Array.isArray(data.wires)) {
    for (const item of data.wires) {
      if (!item || typeof item !== "object") continue;
      const wire = item as Partial<LogicWire>;
      if (typeof wire.id !== "string" || typeof wire.from !== "string" || typeof wire.to !== "string") continue;
      if (!ids.has(wire.from) || !ids.has(wire.to)) continue;
      const target = nodes.find((node) => node.id === wire.to)!;
      const socket = int(wire.input, 0, Math.max(0, GATE_SPECS[target.kind].inputs - 1), 0);
      const key = `${wire.to}:${socket}`;
      if (sockets.has(key)) continue;
      sockets.add(key);
      wires.push({ id: wire.id, from: wire.from, to: wire.to, input: socket });
    }
  }
  return { nodes, wires };
}

export function sanitizeWorkbook(raw: unknown): Workbook | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Partial<Workbook>;
  if (typeof data.id !== "string" || !data.id) return null;
  return {
    id: data.id,
    name: typeof data.name === "string" && data.name.trim() ? data.name.slice(0, 60) : "Untitled circuit",
    circuit: sanitizeCircuit(data.circuit),
    createdAt: typeof data.createdAt === "string" ? data.createdAt : new Date().toISOString(),
    updatedAt: typeof data.updatedAt === "string" ? data.updatedAt : new Date().toISOString(),
  };
}

function parseWorkbooks(raw: string | null): Workbook[] {
  try {
    const parsed: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(sanitizeWorkbook)
      .filter((book): book is Workbook => book !== null)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch {
    return [];
  }
}

export function readWorkbooks(): Workbook[] {
  if (typeof window === "undefined") return [];
  try {
    return parseWorkbooks(window.localStorage.getItem(WORKBOOKS_STORAGE_KEY));
  } catch {
    return [];
  }
}

/**
 * `useSyncExternalStore` needs a stable snapshot object between renders, so the
 * parsed list is cached against the raw localStorage string.
 */
const EMPTY_BOOKS: Workbook[] = [];
let snapshotRaw: string | null = null;
let snapshotBooks: Workbook[] = EMPTY_BOOKS;
let snapshotLoaded = false;

export function workbooksSnapshot(): Workbook[] {
  if (typeof window === "undefined") return EMPTY_BOOKS;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(WORKBOOKS_STORAGE_KEY);
  } catch {
    raw = null;
  }
  if (snapshotLoaded && raw === snapshotRaw) return snapshotBooks;
  snapshotRaw = raw;
  snapshotLoaded = true;
  snapshotBooks = parseWorkbooks(raw);
  return snapshotBooks;
}

export function workbooksServerSnapshot(): Workbook[] {
  return EMPTY_BOOKS;
}

export function subscribeWorkbooks(callback: () => void) {
  window.addEventListener(WORKBOOKS_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(WORKBOOKS_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function writeWorkbooks(books: Workbook[]): Workbook[] {
  const sorted = [...books].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(WORKBOOKS_STORAGE_KEY, JSON.stringify(sorted));
    } catch {
      // Private browsing can deny storage; the current session still works.
    }
    window.dispatchEvent(new Event(WORKBOOKS_EVENT));
  }
  return sorted;
}

export function saveWorkbook(book: Workbook): Workbook[] {
  const others = readWorkbooks().filter((item) => item.id !== book.id);
  return writeWorkbooks([{ ...book, updatedAt: new Date().toISOString() }, ...others]);
}

export function getWorkbook(id: string): Workbook | null {
  return readWorkbooks().find((book) => book.id === id) ?? null;
}

export function deleteWorkbook(id: string): Workbook[] {
  return writeWorkbooks(readWorkbooks().filter((book) => book.id !== id));
}

export function duplicateWorkbook(book: Workbook, name = `${book.name} copy`): Workbook {
  const copy = createWorkbook(name);
  copy.circuit = {
    nodes: book.circuit.nodes.map((node) => ({ ...node })),
    wires: book.circuit.wires.map((wire) => ({ ...wire })),
  };
  return copy;
}

/**
 * Boolean expressions for every output lamp, built from the live wiring.
 * A `0` means an input socket is left unconnected (pulled LOW in the engine).
 */
export function circuitExpression(circuit: Circuit): string[] {
  const byId = new Map(circuit.nodes.map((node) => [node.id, node]));
  const inputs = circuit.nodes
    .filter((node) => node.kind === "INPUT")
    .sort((a, b) => a.y - b.y || a.x - b.x);
  const names = new Map(
    inputs.map((node, i) => [node.id, "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[i] ?? `I${i + 1}`]),
  );
  const incoming = new Map<string, LogicWire[]>();
  for (const wire of circuit.wires) {
    if (!byId.has(wire.from) || !byId.has(wire.to)) continue;
    const sockets = incoming.get(wire.to) ?? [];
    sockets[wire.input] = wire;
    incoming.set(wire.to, sockets);
  }

  function expression(id: string, seen: Set<string>): string {
    if (seen.has(id)) return "loop";
    const node = byId.get(id);
    if (!node) return "0";
    if (node.kind === "INPUT") return names.get(id) ?? "?";
    const nextSeen = new Set(seen).add(id);
    const args = Array.from({ length: GATE_SPECS[node.kind].inputs }, (_, i) => {
      const wire = incoming.get(id)?.[i];
      return wire ? expression(wire.from, nextSeen) : "0";
    });
    const [a = "0", b = "0"] = args;
    switch (node.kind) {
      case "OUTPUT": return a;
      case "AND": return `(${a}·${b})`;
      case "OR": return `(${a}+${b})`;
      case "NOT": return `¬${a}`;
      case "NAND": return `¬(${a}·${b})`;
      case "NOR": return `¬(${a}+${b})`;
      case "XOR": return `(${a}⊕${b})`;
      case "XNOR": return `¬(${a}⊕${b})`;
      default: return "?";
    }
  }

  const outputs = circuit.nodes
    .filter((node) => node.kind === "OUTPUT")
    .sort((a, b) => a.y - b.y || a.x - b.x);
  if (!outputs.length) return [];
  return outputs.map((node) => expression(node.id, new Set()));
}

/** Live input bits as a readable binary word, e.g. `1011₂ = 11`. */
export function binaryWord(bits: readonly Bit[]): { binary: string; decimal: number } {
  return {
    binary: bits.join("") || "0",
    decimal: bits.reduce<number>((value, bit) => value * 2 + bit, 0),
  };
}
