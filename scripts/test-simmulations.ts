/**
 * Verification for the student Simmulations lab.
 *
 * Pure engine tests — no database, no browser and no network. They guard the
 * rules the UI depends on: gate truth tables, lesson examples, cycle detection,
 * challenge truth tables and 3D scene generation.
 *
 *   npx tsx --tsconfig scripts/tsconfig.json scripts/test-simmulations.ts
 */
import { LESSONS } from "@/lib/simmulations/logicGateCatalog";
import { buildLogicScene } from "@/lib/simmulations/logicGateScenes";
import {
  applyGate,
  circuitTruthTable,
  cloneCircuit,
  evaluateCircuit,
  gateTruthTable,
  nextFreeSlot,
  rowsMatch,
  wouldCreateCycle,
  type Bit,
  type Circuit,
  type GateKind,
  type TruthRow,
} from "@/lib/simmulations/logicGates";

let checks = 0;
let failures = 0;

function check(label: string, condition: boolean) {
  checks++;
  if (!condition) {
    failures++;
    console.error(`FAIL  ${label}`);
  }
}

function rows(columns: readonly (readonly Bit[])[]): TruthRow[] {
  return columns.map((column) => ({
    inputs: column.slice(0, -1) as Bit[],
    outputs: [column[column.length - 1]!],
  }));
}

const EXPECTED: Record<Exclude<GateKind, "INPUT" | "OUTPUT">, TruthRow[]> = {
  AND: rows([[0, 0, 0], [0, 1, 0], [1, 0, 0], [1, 1, 1]]),
  OR: rows([[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 1]]),
  NOT: rows([[0, 1], [1, 0]]),
  NAND: rows([[0, 0, 1], [0, 1, 1], [1, 0, 1], [1, 1, 0]]),
  NOR: rows([[0, 0, 1], [0, 1, 0], [1, 0, 0], [1, 1, 0]]),
  XOR: rows([[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 0]]),
  XNOR: rows([[0, 0, 1], [0, 1, 0], [1, 0, 0], [1, 1, 1]]),
};

console.log("Simmulations verification\n");

// 1. Every single gate obeys its textbook truth table.
for (const [kind, expected] of Object.entries(EXPECTED)) {
  const table = gateTruthTable(kind as keyof typeof EXPECTED);
  const actual = rows(table);
  check(`${kind} truth table`, rowsMatch(actual, expected));
  check(`${kind} gate function`, actual.every((row, i) =>
    applyGate(kind as GateKind, row.inputs) === row.outputs[0] && expected[i]));
}
check("NOT has two truth-table rows", gateTruthTable("NOT").length === 2);
check("AND has four truth-table rows", gateTruthTable("AND").length === 4);

// 2. Every lesson example must run and its goal must match its own example.
for (const item of LESSONS) {
  const result = evaluateCircuit(item.starter);
  check(`${item.id}: example evaluates`, result.ok);
  check(`${item.id}: no dangling evaluation`, result.steps.length === item.starter.nodes.length);
  check(`${item.id}: error is empty`, result.error === undefined);
  const table = circuitTruthTable(item.starter);
  check(`${item.id}: goal table is populated`, table.rows.length > 0);
  check(`${item.id}: goal matches example`, rowsMatch(table.rows, item.goal.rows));
}

// 3. The headline lessons produce the exact expected arithmetic/logic answers.
const byId = new Map(LESSONS.map((item) => [item.id, item]));
const half = byId.get("half-adder")!;
check("half adder 1+1 = 10", rowsMatch(circuitTruthTable(half.starter).rows, [
  { inputs: [0, 0], outputs: [0, 0] },
  { inputs: [0, 1], outputs: [1, 0] },
  { inputs: [1, 0], outputs: [1, 0] },
  { inputs: [1, 1], outputs: [0, 1] },
]));

const full = byId.get("full-adder")!;
check("full adder 1+1+1 = 11",
  evaluateCircuit(full.starter, { a: 1, b: 1, cin: 1 }).outputs.join("") === "11");
check("full adder 0+0+1 = 10 (sum 1, carry 0)",
  evaluateCircuit(full.starter, { a: 0, b: 0, cin: 1 }).outputs.join("") === "10");

const decoder = byId.get("decoder")!;
check("decoder address 10 lights Y10",
  evaluateCircuit(decoder.starter, { a: 1, b: 0 }).outputs.join("") === "0010");
check("decoder address 11 lights Y11",
  evaluateCircuit(decoder.starter, { a: 1, b: 1 }).outputs.join("") === "0001");

const majority = byId.get("majority-voter")!;
check("majority 1,0,1 = 1", evaluateCircuit(majority.starter, { a: 1, b: 0, c: 1 }).outputs[0] === 1);
check("majority 1,0,0 = 0", evaluateCircuit(majority.starter, { a: 1, b: 0, c: 0 }).outputs[0] === 0);

const parity = byId.get("parity-tree")!;
check("parity of 1,0,0,1 is even", evaluateCircuit(parity.starter, { a: 1, b: 0, c: 0, d: 1 }).outputs[0] === 0);
check("parity of 1,0,0,0 is odd", evaluateCircuit(parity.starter, { a: 1, b: 0, c: 0, d: 0 }).outputs[0] === 1);
check("four-bit parity has 16 rows", circuitTruthTable(parity.starter).rows.length === 16);

// 4. Feedback loops are rejected before they can hang the explorer.
const loop: Circuit = {
  nodes: [
    { id: "in", kind: "INPUT", x: 0, y: 0, value: 1 },
    { id: "g1", kind: "AND", x: 2, y: 0 },
    { id: "g2", kind: "AND", x: 4, y: 0 },
    { id: "out", kind: "OUTPUT", x: 6, y: 0 },
  ],
  wires: [
    { id: "w1", from: "in", to: "g1", input: 0 },
    { id: "w2", from: "g2", to: "g1", input: 1 },
    { id: "w3", from: "g1", to: "g2", input: 0 },
    { id: "w4", from: "g2", to: "out", input: 0 },
  ],
};
check("cycle is detected before wiring", wouldCreateCycle(loop, "g2", "g1"));
const loopResult = evaluateCircuit(loop);
check("cycle cannot be evaluated", !loopResult.ok);
check("cycle reports a useful error", (loopResult.error ?? "").includes("feedback loop"));
check("forward circuit has no cycle", !wouldCreateCycle(loop, "in", "out"));

// 5. A wrong circuit must fail the challenge rather than being accepted.
const broken = cloneCircuit(byId.get("and-gate")!.starter);
broken.wires = broken.wires.filter((wire) => wire.from !== "b");
check("wrong circuit fails the goal", !rowsMatch(circuitTruthTable(broken).rows, byId.get("and-gate")!.goal.rows));

// 6. Scene generation: the 3D stage needs real boxes, labels and signal paths.
const scene = buildLogicScene(full.starter, evaluateCircuit(full.starter).values, "x1");
check("scene has objects", scene.objects.length > 10);
check("scene has gate slabs", scene.objects.some((object) => object.kind === "box"));
check("scene has text labels", scene.objects.some((object) => object.kind === "text"));
check("scene has wires", scene.objects.some((object) => object.kind === "line"));
check("scene has halos", scene.objects.some((object) => object.kind === "disc"));
check("scene has a caption", Boolean(scene.caption));
check("scene ids are unique", new Set(scene.objects.map((object) => object.id)).size === scene.objects.length);

// 7. Catalog integrity.
check("13 lessons from beginner to advanced", LESSONS.length === 13);
check("lesson ids are unique", new Set(LESSONS.map((item) => item.id)).size === LESSONS.length);
for (const item of LESSONS) {
  const ids = new Set(item.starter.nodes.map((node) => node.id));
  check(`${item.id}: no duplicate node ids`, ids.size === item.starter.nodes.length);
  check(`${item.id}: wires reference real nodes`, item.starter.wires.every((wire) => ids.has(wire.from) && ids.has(wire.to)));
  check(`${item.id}: palette covers the example`, item.starter.nodes.every((node) => item.gates.includes(node.kind)));
  check(`${item.id}: quiz answer is in range`, item.quiz.answer >= 0 && item.quiz.answer < item.quiz.choices.length);
  check(`${item.id}: story is complete`, item.story.length >= 3);
}
check("clone is deep", (() => {
  const copy = cloneCircuit(full.starter);
  copy.nodes[0]!.x = 99;
  return full.starter.nodes[0]!.x !== 99;
})());
check("next slot avoids occupied cells", (() => {
  const slot = nextFreeSlot(full.starter);
  return !full.starter.nodes.some((node) => node.x === slot.x && node.y === slot.y);
})());

console.log(`\n${checks - failures}/${checks} checks passed`);
if (failures > 0) process.exitCode = 1;
