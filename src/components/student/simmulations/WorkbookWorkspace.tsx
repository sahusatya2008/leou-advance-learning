"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Binary,
  CheckCircle2,
  CircuitBoard,
  Copy,
  Gauge,
  Lightbulb,
  ListChecks,
  Pause,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  TriangleAlert,
  Zap,
} from "lucide-react";
import { Scene3D } from "@/components/learning/Scene3D";
import { GateBody, GateIcon } from "@/components/student/simmulations/GateGlyphs";
import {
  BOARD_H,
  BOARD_W,
  CELL_X,
  CELL_Y,
  NODE_W,
  center,
  inputPort,
  outputPort,
  slotFromPoint,
  wirePath,
} from "@/lib/simmulations/circuitBoard";
import {
  GATE_ORDER,
  GATE_SPECS,
  circuitTruthTable,
  cloneCircuit,
  evaluateCircuit,
  nodeLabel,
  nextFreeSlot,
  wouldCreateCycle,
  type Circuit,
  type GateKind,
  type LogicNode,
} from "@/lib/simmulations/logicGates";
import { buildLogicScene } from "@/lib/simmulations/logicGateScenes";
import {
  binaryWord,
  circuitExpression,
  duplicateWorkbook,
  emptyCircuit,
  formatClock,
  getWorkbook,
  newGateId,
  newWireId,
  nowIso,
  saveWorkbook,
  subscribeWorkbooks,
  workbooksServerSnapshot,
  workbooksSnapshot,
} from "@/lib/simmulations/logicWorkbooks";
import { cn } from "@/lib/utils";

const GATE_DND_TYPE = "application/x-leou-gate";
const SPEEDS = [
  { label: "0.5×", ms: 1500 },
  { label: "1×", ms: 850 },
  { label: "2×", ms: 360 },
];

type DragState = {
  id: string;
  dx: number;
  dy: number;
  startX: number;
  startY: number;
  moved: boolean;
};
type RunState = { steps: ReturnType<typeof evaluateCircuit>["steps"]; index: number; playing: boolean };

function noopSubscribe() {
  return () => {};
}
function clientSnapshot() {
  return true;
}
function serverSnapshot() {
  return false;
}

/** Browser-local data can only be read after hydration, so this gates the editor. */
export function WorkbookWorkspace({ workbookId }: { workbookId: string }) {
  const ready = useSyncExternalStore(noopSubscribe, clientSnapshot, serverSnapshot);
  if (!ready) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-20 text-center">
        <p className="text-sm text-muted-foreground">Opening workbook…</p>
      </div>
    );
  }
  return <WorkbookEditor key={workbookId} workbookId={workbookId} />;
}

function WorkbookEditor({ workbookId }: { workbookId: string }) {
  const router = useRouter();
  // Lazy initialisers run once on mount, so no setState-in-effect is needed.
  const [initial] = useState(() => getWorkbook(workbookId));
  const [name, setName] = useState(initial?.name ?? "Untitled circuit");
  const [circuit, setCircuit] = useState<Circuit>(() =>
    initial ? cloneCircuit(initial.circuit) : emptyCircuit(),
  );
  const [pendingFrom, setPendingFrom] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(
    initial ? null : "This workbook is missing from this browser. You can keep building and it will be saved as a new one.",
  );
  const [run, setRun] = useState<RunState | null>(null);
  const [speed, setSpeed] = useState(1);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const savedRef = useRef(false);

  const storedBooks = useSyncExternalStore(
    subscribeWorkbooks,
    workbooksSnapshot,
    workbooksServerSnapshot,
  );
  const savedAt = storedBooks.find((book) => book.id === workbookId)?.updatedAt ?? null;
  // Stable per mount: a fresh timestamp on every render would re-trigger autosave.
  const [createdAt] = useState(() => initial?.createdAt ?? nowIso());

  // Every change to the name or circuit is persisted immediately. Writing to
  // localStorage is an external-system sync, so an effect is the right place.
  useEffect(() => {
    if (!savedRef.current) {
      savedRef.current = true;
      return;
    }
    saveWorkbook({ id: workbookId, name, circuit, createdAt, updatedAt: nowIso() });
  }, [workbookId, name, circuit, createdAt]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!run?.playing) return;
    const timer = window.setInterval(() => {
      setRun((prev) => {
        if (!prev) return null;
        if (prev.index >= prev.steps.length - 1) return { ...prev, playing: false };
        return { ...prev, index: prev.index + 1 };
      });
    }, SPEEDS[speed]!.ms);
    return () => window.clearInterval(timer);
  }, [run?.playing, speed]);

  const evaluation = useMemo(() => evaluateCircuit(circuit), [circuit]);
  const table = useMemo(() => circuitTruthTable(circuit, 6), [circuit]);
  const expressions = useMemo(() => circuitExpression(circuit), [circuit]);
  const activeStep = run?.steps[run.index] ?? null;
  const activeNodeId = activeStep?.nodeId ?? null;
  const scene = useMemo(
    () => buildLogicScene(circuit, evaluation.values, activeNodeId),
    [circuit, evaluation.values, activeNodeId],
  );
  const inputs = circuit.nodes.filter((node) => node.kind === "INPUT");
  const liveBits = inputs.map((node) => node.value === 1 ? 1 : 0);
  const liveBinary = binaryWord(liveBits);
  const outputBinary = binaryWord(evaluation.outputs);
  const selectedNode = circuit.nodes.find((node) => node.id === selected) ?? null;

  function boardPoint(event: { clientX: number; clientY: number }) {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * BOARD_W,
      y: ((event.clientY - rect.top) / rect.height) * BOARD_H,
    };
  }

  function addGate(kind: GateKind, at?: { x: number; y: number }) {
    const slot = at ? slotFromPoint(circuit, at) : nextFreeSlot(circuit);
    const id = newGateId(kind);
    const sameKind = circuit.nodes.filter((node) => node.kind === kind).length + 1;
    setCircuit((prev) => ({
      ...prev,
      nodes: [
        ...prev.nodes,
        {
          id,
          kind,
          x: slot.x,
          y: slot.y,
          value: kind === "INPUT" ? 0 : undefined,
          label:
            kind === "INPUT" ? `IN ${sameKind}` : kind === "OUTPUT" ? `OUT ${sameKind}` : undefined,
        },
      ],
    }));
    setSelected(id);
    setRun(null);
  }

  function toggleInput(id: string) {
    setCircuit((prev) => ({
      ...prev,
      nodes: prev.nodes.map((node) => node.id === id ? { ...node, value: node.value === 1 ? 0 : 1 } : node),
    }));
    setRun(null);
  }

  function startDrag(event: ReactPointerEvent<SVGGElement>, node: LogicNode) {
    event.stopPropagation();
    const point = boardPoint(event);
    dragRef.current = {
      id: node.id,
      dx: node.x - (point.x - 60) / CELL_X,
      dy: node.y - (point.y - 55) / CELL_Y,
      startX: point.x,
      startY: point.y,
      moved: false,
    };
    setSelected(node.id);
    svgRef.current?.setPointerCapture(event.pointerId);
  }

  function onBoardMove(event: ReactPointerEvent<SVGSVGElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    const point = boardPoint(event);
    if (Math.abs(point.x - drag.startX) > 4 || Math.abs(point.y - drag.startY) > 4) drag.moved = true;
    const x = Math.max(0, Math.min(7, Math.round((point.x - 60) / CELL_X + drag.dx)));
    const y = Math.max(0, Math.min(4, Math.round((point.y - 55) / CELL_Y + drag.dy)));
    setCircuit((prev) => ({
      ...prev,
      nodes: prev.nodes.map((node) => node.id === drag.id ? { ...node, x, y } : node),
    }));
  }

  function onBoardUp(event: ReactPointerEvent<SVGSVGElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    try {
      svgRef.current?.releasePointerCapture(event.pointerId);
    } catch {
      // A pointer that was already released needs no cleanup.
    }
    if (!drag.moved) {
      const node = circuit.nodes.find((item) => item.id === drag.id);
      if (node?.kind === "INPUT") toggleInput(node.id);
    }
  }

  function handlePort(nodeId: string, direction: "in" | "out", socket: number) {
    if (direction === "out") {
      setPendingFrom((prev) => prev === nodeId ? null : nodeId);
      setNotice(null);
      return;
    }
    if (!pendingFrom) {
      setNotice("First click the glowing output dot on the gate that sends the signal.");
      return;
    }
    if (wouldCreateCycle(circuit, pendingFrom, nodeId)) {
      setNotice("That wire would create a feedback loop. Logic circuits need a path that only moves forward.");
      setPendingFrom(null);
      return;
    }
    const wire = {
      id: newWireId(),
      from: pendingFrom,
      to: nodeId,
      input: socket,
    };
    setCircuit((prev) => ({
      ...prev,
      wires: [...prev.wires.filter((item) => !(item.to === nodeId && item.input === socket)), wire],
    }));
    setPendingFrom(null);
    setRun(null);
    setNotice(null);
  }

  function removeNode(id: string) {
    setCircuit((prev) => ({
      nodes: prev.nodes.filter((node) => node.id !== id),
      wires: prev.wires.filter((wire) => wire.from !== id && wire.to !== id),
    }));
    setSelected(null);
    setPendingFrom(null);
    setRun(null);
  }

  function removeWire(id: string) {
    setCircuit((prev) => ({ ...prev, wires: prev.wires.filter((wire) => wire.id !== id) }));
    setRun(null);
  }

  function clearBoard() {
    if (!window.confirm("Clear all gates and wires from this workbook?")) return;
    setCircuit(emptyCircuit());
    setSelected(null);
    setPendingFrom(null);
    setRun(null);
  }

  function startRun() {
    const result = evaluateCircuit(circuit);
    if (!result.ok) {
      setRun(null);
      setNotice(result.error ?? "This circuit cannot be evaluated.");
      return;
    }
    if (result.steps.length === 0) {
      setNotice("Add gates from the palette first, then press Run.");
      return;
    }
    setNotice(null);
    setRun({ steps: result.steps, index: 0, playing: result.steps.length > 1 });
  }

  function stepForward() {
    if (!run) {
      const result = evaluateCircuit(circuit);
      if (!result.ok) {
        setNotice(result.error ?? "This circuit cannot be evaluated.");
        return;
      }
      setRun({ steps: result.steps, index: 0, playing: false });
      return;
    }
    setRun({ ...run, playing: false, index: Math.min(run.steps.length - 1, run.index + 1) });
  }

  function saveNow() {
    saveWorkbook({ id: workbookId, name, circuit, createdAt, updatedAt: nowIso() });
    setNotice("Workbook saved in this browser.");
  }

  function handleDuplicate() {
    const copy = duplicateWorkbook({ id: workbookId, name, circuit, createdAt, updatedAt: nowIso() });
    saveWorkbook(copy);
    router.push(`/dashboard/simmulations/logic-gates/workbooks/${copy.id}`);
  }

  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6">
      <header className="mb-6">
        <Link
          href="/dashboard/simmulations/logic-gates/workbooks"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> All workbooks
        </Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-[11px] font-medium text-primary">
              <CircuitBoard className="h-3.5 w-3.5" /> Free build · every logic gate unlocked
            </div>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-label="Workbook name"
              className="w-full max-w-xl rounded-xl border border-border bg-background/60 px-3 py-2 text-2xl font-bold tracking-tight text-foreground outline-none ring-primary/50 focus:ring-2"
            />
            <p className="mt-2 text-xs text-muted-foreground">
              {savedAt ? `Saved ${formatClock(savedAt)} · changes save automatically` : "Changes save automatically"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={saveNow}
              className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary/60 hover:text-primary"
            >
              <Save className="h-4 w-4" /> Save now
            </button>
            <button
              type="button"
              onClick={handleDuplicate}
              className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary/60 hover:text-primary"
            >
              <Copy className="h-4 w-4" /> Save as copy
            </button>
          </div>
        </div>
      </header>

      <div className="grid gap-5 xl:grid-cols-[228px_minmax(0,1fr)_340px]">
        <aside className="space-y-4">
          <section className="rounded-2xl border border-border bg-card/60 p-3">
            <p className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              <Zap className="h-3.5 w-3.5 text-cyan-300" /> Gate palette · all gates
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {GATE_ORDER.map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => addGate(kind)}
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.setData(GATE_DND_TYPE, kind);
                    event.dataTransfer.effectAllowed = "copy";
                  }}
                  title={`Add ${GATE_SPECS[kind].name} — tap to place or drag onto the board`}
                  className="rounded-lg border border-border bg-background/60 px-1 py-1.5 text-[10px] font-bold text-foreground/80 transition-colors hover:border-primary/60 hover:bg-primary/10 hover:text-primary"
                >
                  <GateIcon kind={kind} className="mx-auto h-6 w-11" />
                  <span className="mt-0.5 block">{GATE_SPECS[kind].short}</span>
                </button>
              ))}
            </div>
            <p className="mt-2 px-1 text-[10px] leading-4 text-muted-foreground">
              Tap or drag a gate onto the board. Drag gates to move them. Click an output dot, then an input dot to connect a wire. Click a wire to remove it.
            </p>
          </section>

          <section className="rounded-2xl border border-border bg-card/60 p-3">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">How to read a signal</p>
            <div className="space-y-2 text-[11px] leading-4 text-muted-foreground">
              <p><span className="font-mono font-bold text-cyan-300">1</span> = HIGH = switch on = glowing wire</p>
              <p><span className="font-mono font-bold text-slate-400">0</span> = LOW = switch off = dark wire</p>
              <p>Unconnected inputs read <span className="font-mono text-slate-300">0</span>, just like a pulled-down pin.</p>
            </div>
          </section>
        </aside>

        <div className="min-w-0 space-y-5">
          <section className="overflow-hidden rounded-2xl border border-border bg-card/60">
            <div className="flex flex-wrap items-center gap-2 border-b border-border/70 px-4 py-3">
              <button
                type="button"
                onClick={startRun}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-cyan-500/20 transition hover:brightness-110"
              >
                <Play className="h-3.5 w-3.5 fill-white" /> Run circuit
              </button>
              <button
                type="button"
                onClick={stepForward}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs text-foreground/80 transition-colors hover:border-primary/60 hover:text-primary"
              >
                <ListChecks className="h-3.5 w-3.5" /> Step
              </button>
              <button
                type="button"
                onClick={() => setRun((prev) => prev ? { ...prev, playing: !prev.playing } : null)}
                disabled={!run}
                aria-label={run?.playing ? "Pause playback" : "Resume playback"}
                className="grid h-9 w-9 place-items-center rounded-xl border border-border text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
              >
                {run?.playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              <div className="inline-flex items-center gap-1 rounded-xl border border-border bg-background/50 p-1">
                <Gauge className="ml-1 h-3.5 w-3.5 text-muted-foreground" />
                {SPEEDS.map((item, i) => (
                  <button
                    key={item.label}
                    type="button"
                    aria-pressed={speed === i}
                    onClick={() => setSpeed(i)}
                    className={cn(
                      "rounded-lg px-2 py-1 text-[10px] font-semibold transition-colors",
                      speed === i ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <div className="ml-auto flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={clearBoard}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Clear board
                </button>
                <button
                  type="button"
                  onClick={() => selected && removeNode(selected)}
                  disabled={!selected}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-[11px] text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete gate
                </button>
              </div>
            </div>

            <div className="relative bg-[#070d1c] p-2 sm:p-3">
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(34,211,238,0.12),transparent_65%)]" />
              <svg
                ref={svgRef}
                viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}
                className="relative w-full touch-none select-none"
                style={{ aspectRatio: `${BOARD_W} / ${BOARD_H}` }}
                onPointerMove={onBoardMove}
                onPointerUp={onBoardUp}
                onPointerCancel={onBoardUp}
                onDragOver={(event) => {
                  if (event.dataTransfer.types.includes(GATE_DND_TYPE)) {
                    event.preventDefault();
                    event.dataTransfer.dropEffect = "copy";
                  }
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  const kind = event.dataTransfer.getData(GATE_DND_TYPE) as GateKind;
                  if (GATE_ORDER.includes(kind)) addGate(kind, boardPoint(event));
                }}
                aria-label="Logic gate workbook circuit board"
              >
                <defs>
                  <pattern id="wb-grid" width="140" height="100" patternUnits="userSpaceOnUse">
                    <path d="M 140 0 L 0 0 0 100" fill="none" stroke="rgba(99,102,241,0.14)" strokeWidth="1" />
                  </pattern>
                  <filter id="wb-glow" x="-70%" y="-70%" width="240%" height="240%">
                    <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur" />
                    <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
                  </filter>
                </defs>
                <rect width={BOARD_W} height={BOARD_H} fill="url(#wb-grid)" />
                <rect
                  width={BOARD_W}
                  height={BOARD_H}
                  fill="transparent"
                  onPointerDown={() => { setPendingFrom(null); setSelected(null); }}
                />

                {circuit.wires.map((wire) => {
                  const from = circuit.nodes.find((item) => item.id === wire.from);
                  const to = circuit.nodes.find((item) => item.id === wire.to);
                  if (!from || !to) return null;
                  const spec = GATE_SPECS[to.kind];
                  const path = wirePath(outputPort(from), inputPort(to, wire.input, spec.inputs));
                  const high = evaluation.values[wire.from] === 1;
                  return (
                    <g key={wire.id}>
                      <path d={path} fill="none" stroke={high ? "#22d3ee" : "#475569"} strokeWidth={high ? 3 : 2} className={high ? "sim-wire-flow" : ""} />
                      <path d={path} fill="none" stroke="transparent" strokeWidth={18} className="cursor-pointer" onClick={() => removeWire(wire.id)}>
                        <title>Click to remove this wire</title>
                      </path>
                      {high && (
                        <circle r="5" fill="#a5f3fc" filter="url(#wb-glow)">
                          <animateMotion dur="1.4s" repeatCount="indefinite" path={path} />
                        </circle>
                      )}
                    </g>
                  );
                })}

                {circuit.nodes.map((node) => {
                  const spec = GATE_SPECS[node.kind];
                  const c = center(node);
                  const value = evaluation.values[node.id] ?? 0;
                  const high = value === 1;
                  const active = activeNodeId === node.id;
                  const isSelected = selected === node.id;
                  return (
                    <g
                      key={node.id}
                      transform={`translate(${c.x} ${c.y})`}
                      className="cursor-grab active:cursor-grabbing"
                      onPointerDown={(event) => startDrag(event, node)}
                    >
                      <rect x={-60} y={-36} width={120} height={72} rx="14" fill="transparent" />
                      {active && (
                        <rect x={-64} y={-40} width={128} height={80} rx="18" fill="none" stroke="#fbbf24" strokeWidth="3" className="sim-glow" />
                      )}
                      <GateBody kind={node.kind} high={high} selected={isSelected} />
                      <text y={-40} textAnchor="middle" fontSize="12" fontWeight="700" fill={high ? "#a5f3fc" : "#e2e8f0"}>
                        {nodeLabel(node)}
                      </text>
                      <text y={42} textAnchor="middle" fontSize="11" fill="#94a3b8">
                        {node.kind === "INPUT" || node.kind === "OUTPUT" ? `= ${value}` : spec.short}
                      </text>
                      {Array.from({ length: spec.inputs }, (_, i) => {
                        const port = inputPort(node, i, spec.inputs);
                        return (
                          <circle
                            key={`in-${i}`}
                            cx={port.x - c.x}
                            cy={port.y - c.y}
                            r="8"
                            fill="#0b1426"
                            stroke={pendingFrom ? "#fbbf24" : "#64748b"}
                            strokeWidth="2.5"
                            className="cursor-crosshair"
                            onPointerDown={(event) => { event.stopPropagation(); handlePort(node.id, "in", i); }}
                          >
                            <title>Input {i + 1}</title>
                          </circle>
                        );
                      })}
                      {spec.hasOutput && (
                        <circle
                          cx={NODE_W / 2}
                          cy={0}
                          r="9"
                          fill={high ? "#22d3ee" : "#1e293b"}
                          stroke="#a5f3fc"
                          strokeWidth="2"
                          filter={high ? "url(#wb-glow)" : undefined}
                          className="cursor-crosshair"
                          onPointerDown={(event) => { event.stopPropagation(); handlePort(node.id, "out", 0); }}
                        >
                          <title>Click to start a wire from here</title>
                        </circle>
                      )}
                    </g>
                  );
                })}

                {circuit.nodes.length === 0 && (
                  <g>
                    <text x={BOARD_W / 2} y={BOARD_H / 2 - 12} textAnchor="middle" fontSize="24" fill="#64748b">
                      Your empty workbook is ready
                    </text>
                    <text x={BOARD_W / 2} y={BOARD_H / 2 + 18} textAnchor="middle" fontSize="15" fill="#475569">
                      Drag gates here from the palette, then connect the dots to build a circuit
                    </text>
                  </g>
                )}
              </svg>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-border/70 px-4 py-3 text-xs">
              {pendingFrom ? (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-400/10 px-2.5 py-1 text-amber-200">
                  <Zap className="h-3.5 w-3.5" /> Now click an input dot to connect the wire
                </span>
              ) : evaluation.ok ? (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background/60 px-2.5 py-1 text-muted-foreground">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  {evaluation.outputs.length ? `Output: ${evaluation.outputs.join(" ")}` : "Connect an output lamp to see the result"}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-red-400/40 bg-red-400/10 px-2.5 py-1 text-red-200">
                  <TriangleAlert className="h-3.5 w-3.5" /> {evaluation.error}
                </span>
              )}
              {notice && <span className="text-amber-300">{notice}</span>}
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-card/60 p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2 border-b border-border/70 pb-3">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <Sparkles className="h-4 w-4 text-primary" /> Step-by-step explanation
              </p>
              <span className="text-[11px] text-muted-foreground">
                {run ? `Step ${run.index + 1} / ${run.steps.length}` : `${evaluation.steps.length} steps ready`}
              </span>
            </div>
            {evaluation.steps.length === 0 ? (
              <p className="text-sm text-muted-foreground">Build a circuit to generate the explanation.</p>
            ) : (
              <ol className="space-y-2">
                {evaluation.steps.map((step, i) => (
                  <li
                    key={`${step.nodeId}-${i}`}
                    className={cn(
                      "flex gap-3 rounded-xl border px-3 py-2.5 transition-all duration-300",
                      run && run.index === i
                        ? "border-amber-400/60 bg-amber-400/[0.08] shadow-lg shadow-amber-500/10"
                        : "border-border/60 bg-background/40",
                    )}
                  >
                    <span className={cn(
                      "mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold",
                      run && run.index === i ? "bg-amber-400 text-slate-900" : "bg-secondary text-muted-foreground",
                    )}>
                      {i + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-foreground">{step.label}</span>
                        <code className="rounded-md border border-border bg-background/70 px-1.5 py-0.5 font-mono text-[10px] text-cyan-200">{step.formula}</code>
                        {step.output !== null && (
                          <span className={cn("font-mono text-[11px] font-bold", step.output === 1 ? "text-cyan-300" : "text-slate-400")}>
                            → {step.output}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] leading-5 text-muted-foreground">{step.sentence}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
            {activeStep && (
              <p className="mt-3 rounded-xl border border-cyan-400/30 bg-cyan-400/[0.07] px-3 py-2 text-xs text-cyan-100 sim-glow">
                <span className="font-bold">Right now: </span>{activeStep.sentence}
              </p>
            )}
          </section>
        </div>

        <aside className="space-y-5">
          <section className="rounded-2xl border border-border bg-card/60 p-4">
            <p className="mb-3 flex items-center gap-2 text-sm font-semibold"><Zap className="h-4 w-4 text-amber-300" /> Live switches</p>
            {inputs.length === 0 ? (
              <p className="text-xs text-muted-foreground">Add an INPUT gate to create a switch.</p>
            ) : (
              <div className="space-y-2">
                {inputs.map((node) => (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => toggleInput(node.id)}
                    aria-pressed={node.value === 1}
                    className={cn(
                      "flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs transition-colors",
                      node.value === 1
                        ? "border-cyan-400/50 bg-cyan-400/10 text-cyan-100"
                        : "border-border bg-background/50 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <span className="font-semibold">{nodeLabel(node)}</span>
                    <span className="font-mono font-bold">{node.value === 1 ? "HIGH · 1" : "LOW · 0"}</span>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-card/60 p-4">
            <p className="mb-3 flex items-center gap-2 text-sm font-semibold"><Binary className="h-4 w-4 text-fuchsia-300" /> Binary representation</p>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-border bg-background/50 p-3">
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Inputs now</p>
                <p className="mt-1 font-mono text-xl font-bold text-cyan-200">{liveBinary.binary}<span className="text-xs">₂</span></p>
                <p className="text-[10px] text-muted-foreground">= {liveBinary.decimal} in decimal</p>
              </div>
              <div className="rounded-xl border border-border bg-background/50 p-3">
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Outputs now</p>
                <p className="mt-1 font-mono text-xl font-bold text-fuchsia-200">{outputBinary.binary}<span className="text-xs">₂</span></p>
                <p className="text-[10px] text-muted-foreground">= {outputBinary.decimal} in decimal</p>
              </div>
            </div>
            <div className="mt-3 space-y-1">
              {expressions.length ? expressions.map((formula, i) => (
                <p key={i} className="rounded-lg border border-border/70 bg-background/40 px-3 py-2 font-mono text-[11px] text-cyan-100">
                  Y{i + 1} = {formula}
                </p>
              )) : (
                <p className="text-[11px] text-muted-foreground">Connect an OUTPUT lamp to get a Boolean expression.</p>
              )}
            </div>
            {selectedNode && (
              <p className="mt-2 text-[11px] text-muted-foreground">
                Selected: <span className="font-semibold text-foreground">{nodeLabel(selectedNode)}</span> · {GATE_SPECS[selectedNode.kind].plain}
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-card/60 p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="flex items-center gap-2 text-sm font-semibold"><Lightbulb className="h-4 w-4 text-cyan-300" /> Auto truth table</p>
              <span className="text-[10px] text-muted-foreground">up to 6 inputs</span>
            </div>
            {table.truncated ? (
              <p className="text-xs text-muted-foreground">This circuit has more than 6 inputs — remove some to see every combination.</p>
            ) : table.rows.length === 0 ? (
              <p className="text-xs text-muted-foreground">Add at least one INPUT switch and one OUTPUT lamp.</p>
            ) : (
              <div className="max-h-72 overflow-auto">
                <table className="w-full border-collapse text-center font-mono text-[11px]">
                  <thead>
                    <tr className="text-muted-foreground">
                      {table.inputIds.map((id) => <th key={id} className="border-b border-border px-2 py-1.5">{id}</th>)}
                      <th className="border-b border-border px-2 py-1.5 text-primary">→</th>
                      {table.outputIds.map((id) => <th key={id} className="border-b border-border px-2 py-1.5 text-cyan-300">{id}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {table.rows.map((row, i) => (
                      <tr key={i} className={i % 2 ? "bg-background/30" : ""}>
                        {row.inputs.map((bit, j) => (
                          <td key={`i-${j}`} className={cn("border-b border-border/40 px-2 py-1 font-bold", bit ? "text-cyan-300" : "text-slate-500")}>{bit}</td>
                        ))}
                        <td className="border-b border-border/40 px-2 py-1 text-primary">→</td>
                        {row.outputs.map((bit, j) => (
                          <td key={`o-${j}`} className={cn("border-b border-border/40 px-2 py-1 font-bold", bit ? "text-cyan-300" : "text-slate-500")}>{bit}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="overflow-hidden rounded-2xl border border-border bg-card/60">
            <div className="border-b border-border/70 px-4 py-3">
              <p className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="h-4 w-4 text-cyan-300" /> 3D signal map</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">Orbit your circuit. Active gate: {activeStep ? activeStep.label : "idle"}</p>
            </div>
            <Scene3D spec={scene} className="h-[300px] rounded-none border-0 sm:h-[340px]" />
          </section>
        </aside>
      </div>
    </div>
  );
}
