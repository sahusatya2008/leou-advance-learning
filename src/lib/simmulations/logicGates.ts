/**
 * Pure logic-gate engine for the Simmulations lab.
 *
 * This module has no React, server or database imports: it can run in the
 * browser, in a test script and in a Node process with exactly the same result.
 * A circuit is a small graph of gates and wires; evaluation is a topological
 * walk that also reports every intermediate decision, so the UI can explain
 * *how* a result was produced instead of only showing the final bit.
 */

export type Bit = 0 | 1;

export type GateKind =
  | "INPUT"
  | "OUTPUT"
  | "AND"
  | "OR"
  | "NOT"
  | "NAND"
  | "NOR"
  | "XOR"
  | "XNOR";

export type LogicNode = {
  id: string;
  kind: GateKind;
  /** Board grid coordinates. The renderer turns these into pixels. */
  x: number;
  y: number;
  label?: string;
  /** The current value of an INPUT node. */
  value?: Bit;
};

export type LogicWire = {
  id: string;
  from: string;
  to: string;
  /** Which input socket of the target gate this wire feeds. */
  input: number;
};

export type Circuit = { nodes: LogicNode[]; wires: LogicWire[] };

export type GateSpec = {
  kind: GateKind;
  name: string;
  short: string;
  symbol: string;
  inputs: number;
  hasOutput: boolean;
  formula: string;
  plain: string;
};

export const GATE_SPECS: Record<GateKind, GateSpec> = {
  INPUT: {
    kind: "INPUT",
    name: "Input switch",
    short: "IN",
    symbol: "1",
    inputs: 0,
    hasOutput: true,
    formula: "A = 0 or 1",
    plain: "A switch the student can flip. HIGH is 1, LOW is 0.",
  },
  OUTPUT: {
    kind: "OUTPUT",
    name: "Output lamp",
    short: "OUT",
    symbol: "Y",
    inputs: 1,
    hasOutput: false,
    formula: "Y = A",
    plain: "A lamp that lights when the arriving signal is HIGH.",
  },
  AND: {
    kind: "AND",
    name: "AND gate",
    short: "AND",
    symbol: "&",
    inputs: 2,
    hasOutput: true,
    formula: "Y = A · B",
    plain: "Outputs 1 only when both inputs are 1.",
  },
  OR: {
    kind: "OR",
    name: "OR gate",
    short: "OR",
    symbol: "≥1",
    inputs: 2,
    hasOutput: true,
    formula: "Y = A + B",
    plain: "Outputs 1 when at least one input is 1.",
  },
  NOT: {
    kind: "NOT",
    name: "NOT gate",
    short: "NOT",
    symbol: "¬",
    inputs: 1,
    hasOutput: true,
    formula: "Y = Ā",
    plain: "Flips the signal: 1 becomes 0 and 0 becomes 1.",
  },
  NAND: {
    kind: "NAND",
    name: "NAND gate",
    short: "NAND",
    symbol: "&̅",
    inputs: 2,
    hasOutput: true,
    formula: "Y = A · B",
    plain: "An AND gate followed by a NOT. Only 0 when both inputs are 1.",
  },
  NOR: {
    kind: "NOR",
    name: "NOR gate",
    short: "NOR",
    symbol: "≥1̅",
    inputs: 2,
    hasOutput: true,
    formula: "Y = A + B",
    plain: "An OR gate followed by a NOT. Only 1 when both inputs are 0.",
  },
  XOR: {
    kind: "XOR",
    name: "XOR gate",
    short: "XOR",
    symbol: "=1",
    inputs: 2,
    hasOutput: true,
    formula: "Y = A ⊕ B",
    plain: "Outputs 1 when the inputs are different — exactly one is 1.",
  },
  XNOR: {
    kind: "XNOR",
    name: "XNOR gate",
    short: "XNOR",
    symbol: "=",
    inputs: 2,
    hasOutput: true,
    formula: "Y = A ⊙ B",
    plain: "Outputs 1 when the inputs are the same — an equality detector.",
  },
};

/** Palette order used by the lab. */
export const GATE_ORDER: GateKind[] = [
  "INPUT",
  "OUTPUT",
  "AND",
  "OR",
  "NOT",
  "NAND",
  "NOR",
  "XOR",
  "XNOR",
];

export function applyGate(kind: GateKind, inputs: readonly Bit[]): Bit {
  const a: Bit = inputs[0] ?? 0;
  const b: Bit = inputs[1] ?? 0;
  switch (kind) {
    case "INPUT":
    case "OUTPUT":
      return a;
    case "AND":
      return (a && b) ? 1 : 0;
    case "OR":
      return (a || b) ? 1 : 0;
    case "NOT":
      return a ? 0 : 1;
    case "NAND":
      return (a && b) ? 0 : 1;
    case "NOR":
      return (a || b) ? 0 : 1;
    case "XOR":
      return a === b ? 0 : 1;
    case "XNOR":
      return a === b ? 1 : 0;
  }
}

/** The classic truth table of a single gate, including its output column. */
export function gateTruthTable(kind: GateKind): Bit[][] {
  const spec = GATE_SPECS[kind];
  if (spec.inputs === 0) return [[0, 0], [1, 1]];
  const rows: Bit[][] = [];
  for (let mask = 0; mask < 2 ** spec.inputs; mask++) {
    const inputs: Bit[] = Array.from({ length: spec.inputs }, (_, i) =>
      ((mask >> (spec.inputs - 1 - i)) & 1) as Bit,
    );
    rows.push([...inputs, applyGate(kind, inputs)]);
  }
  return rows;
}

export function nodeLabel(node: LogicNode): string {
  if (node.label) return node.label;
  if (node.kind === "INPUT" || node.kind === "OUTPUT") return node.kind === "INPUT" ? "IN" : "OUT";
  return GATE_SPECS[node.kind].short;
}

function word(bit: Bit): string {
  return bit === 1 ? "HIGH (1)" : "LOW (0)";
}

/** Human sentence used by the step-by-step explanation after a run. */
export function describeStep(
  kind: GateKind,
  label: string,
  inputs: readonly Bit[],
  output: Bit | null,
): string {
  const [a = 0, b = 0] = inputs;
  switch (kind) {
    case "INPUT":
      return `${label} is an input switch set to ${word(a)}. The signal enters the circuit from here.`;
    case "OUTPUT":
      return `${label} receives ${word(a)}. The lamp ${a === 1 ? "lights up" : "stays dark"}: the circuit's result is ${a}.`;
    case "AND":
      return `${label} is an AND gate: ${word(a)} and ${word(b)}. Both must be HIGH for an output of 1, so it sends ${word(output ?? 0)}.`;
    case "OR":
      return `${label} is an OR gate: ${word(a)} or ${word(b)}. At least one HIGH input is enough, so it sends ${word(output ?? 0)}.`;
    case "NOT":
      return `${label} is a NOT gate: it inverts ${word(a)}, so it sends ${word(output ?? 0)}.`;
    case "NAND":
      return `${label} is a NAND gate: it is an AND followed by NOT. Only two HIGH inputs make its output LOW, so it sends ${word(output ?? 0)}.`;
    case "NOR":
      return `${label} is a NOR gate: it is an OR followed by NOT. Only two LOW inputs make its output HIGH, so it sends ${word(output ?? 0)}.`;
    case "XOR":
      return `${label} is an XOR gate: ${word(a)} versus ${word(b)}. The inputs are ${a === b ? "the same, so it sends LOW (0)" : "different, so it sends HIGH (1)"}.`;
    case "XNOR":
      return `${label} is an XNOR gate: ${word(a)} versus ${word(b)}. The inputs are ${a === b ? "the same, so it sends HIGH (1)" : "different, so it sends LOW (0)"}.`;
  }
}

export type EvalStep = {
  nodeId: string;
  kind: GateKind;
  label: string;
  inputs: Bit[];
  output: Bit | null;
  formula: string;
  sentence: string;
};

export type Evaluation = {
  ok: boolean;
  values: Record<string, Bit>;
  steps: EvalStep[];
  outputs: Bit[];
  error?: string;
};

/**
 * Evaluate every reachable gate. INPUT nodes keep their own `value` unless an
 * override is supplied (used by truth-table generation). Unconnected sockets
 * read LOW, which matches real TTL/CMOS inputs being pulled down.
 */
export function evaluateCircuit(circuit: Circuit, overrides: Record<string, Bit> = {}): Evaluation {
  const byId = new Map(circuit.nodes.map((node) => [node.id, node]));
  const values: Record<string, Bit> = {};
  const steps: EvalStep[] = [];

  // One wire per socket: a later connection replaces an earlier one.
  const incoming = new Map<string, LogicWire[]>();
  for (const wire of circuit.wires) {
    const target = byId.get(wire.to);
    if (!target || !byId.has(wire.from)) continue;
    if (wire.input < 0 || wire.input >= GATE_SPECS[target.kind].inputs) continue;
    const sockets = incoming.get(wire.to) ?? [];
    sockets[wire.input] = wire;
    incoming.set(wire.to, sockets);
  }

  // Kahn's algorithm: a gate may only run after every gate feeding it. Any node
  // that never becomes ready belongs to a feedback loop, which is rejected
  // before evaluation so no wire silently reads a default zero.
  const indegree = new Map<string, number>();
  const dependents = new Map<string, string[]>();
  for (const id of byId.keys()) indegree.set(id, 0);
  for (const [target, sockets] of incoming) {
    const sources = new Set<string>();
    for (const wire of sockets) if (wire) sources.add(wire.from);
    indegree.set(target, sources.size);
    for (const source of sources) {
      const list = dependents.get(source) ?? [];
      list.push(target);
      dependents.set(source, list);
    }
  }
  const queue = [...byId.keys()].filter((id) => indegree.get(id) === 0);
  const order: string[] = [];
  while (queue.length) {
    const id = queue.shift()!;
    order.push(id);
    for (const target of dependents.get(id) ?? []) {
      const left = (indegree.get(target) ?? 0) - 1;
      indegree.set(target, left);
      if (left === 0) queue.push(target);
    }
  }

  if (order.length !== byId.size) {
    const names = [...byId.keys()]
      .filter((id) => (indegree.get(id) ?? 0) > 0)
      .map((id) => nodeLabel(byId.get(id)!))
      .join(", ");
    return {
      ok: false,
      values,
      steps,
      outputs: [],
      error: `This circuit has a feedback loop through ${names}. A logic circuit needs a forward path from inputs to outputs — remove one wire in the loop.`,
    };
  }

  for (const id of order) {
    const node = byId.get(id)!;
    const spec = GATE_SPECS[node.kind];
    const sockets = incoming.get(id) ?? [];
    const inputs: Bit[] = node.kind === "INPUT"
      ? []
      : Array.from({ length: spec.inputs }, (_, i) => {
        const from = sockets[i]?.from;
        return from !== undefined && values[from] !== undefined ? values[from]! : 0;
      });
    if (node.kind === "INPUT") {
      const raw = overrides[id] ?? node.value ?? 0;
      values[id] = raw === 1 ? 1 : 0;
    } else {
      values[id] = applyGate(node.kind, inputs);
    }
    const output = node.kind === "OUTPUT" ? null : values[id]!;
    const label = nodeLabel(node);
    steps.push({
      nodeId: id,
      kind: node.kind,
      label,
      inputs,
      output,
      formula: spec.formula,
      sentence: describeStep(node.kind, label, inputs, output),
    });
  }

  const outputs = circuit.nodes
    .filter((node) => node.kind === "OUTPUT")
    .sort((a, b) => a.x - b.x || a.y - b.y)
    .map((node) => values[node.id] ?? 0);

  return { ok: true, values, steps, outputs };
}

/** True when adding from → to would close a cycle in the current circuit. */
export function wouldCreateCycle(circuit: Circuit, from: string, to: string): boolean {
  if (from === to) return true;
  const adjacency = new Map<string, string[]>();
  for (const wire of circuit.wires) {
    const list = adjacency.get(wire.from) ?? [];
    list.push(wire.to);
    adjacency.set(wire.from, list);
  }
  // Is `from` already downstream of `to`? Then the new wire closes a loop.
  const stack = [to];
  const seen = new Set<string>();
  while (stack.length) {
    const id = stack.pop()!;
    if (id === from) return true;
    if (seen.has(id)) continue;
    seen.add(id);
    stack.push(...(adjacency.get(id) ?? []));
  }
  return false;
}

export type TruthRow = { inputs: Bit[]; outputs: Bit[] };

export type TruthTable = {
  rows: TruthRow[];
  inputIds: string[];
  outputIds: string[];
  truncated: boolean;
};

/** Brute-force truth table for the circuit's input switches and output lamps. */
export function circuitTruthTable(circuit: Circuit, maxInputs = 4): TruthTable {
  const inputIds = circuit.nodes
    .filter((node) => node.kind === "INPUT")
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .map((node) => node.id);
  const outputIds = circuit.nodes
    .filter((node) => node.kind === "OUTPUT")
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .map((node) => node.id);
  const truncated = inputIds.length > maxInputs;
  if (!inputIds.length || !outputIds.length || truncated) {
    return { rows: [], inputIds, outputIds, truncated };
  }
  const rows: TruthRow[] = [];
  for (let mask = 0; mask < 2 ** inputIds.length; mask++) {
    const overrides: Record<string, Bit> = {};
    inputIds.forEach((id, i) => {
      overrides[id] = ((mask >> (inputIds.length - 1 - i)) & 1) as Bit;
    });
    const result = evaluateCircuit(circuit, overrides);
    rows.push({
      inputs: inputIds.map((id) => overrides[id]!),
      outputs: outputIds.map((id) => result.values[id] ?? 0),
    });
  }
  return { rows, inputIds, outputIds, truncated };
}

export function rowsMatch(actual: readonly TruthRow[], expected: readonly TruthRow[]): boolean {
  if (actual.length !== expected.length) return false;
  return actual.every((row, i) => {
    const target = expected[i]!;
    return (
      row.inputs.join("") === target.inputs.join("") &&
      row.outputs.join("") === target.outputs.join("")
    );
  });
}

export function cloneCircuit(circuit: Circuit): Circuit {
  return {
    nodes: circuit.nodes.map((node) => ({ ...node })),
    wires: circuit.wires.map((wire) => ({ ...wire })),
  };
}

export function nextFreeSlot(circuit: Circuit): { x: number; y: number } {
  for (let y = 0; y <= 4; y++) {
    for (let x = 0; x <= 7; x++) {
      if (!circuit.nodes.some((node) => node.x === x && node.y === y)) return { x, y };
    }
  }
  return { x: 7, y: 4 };
}
