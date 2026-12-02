"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Binary,
  BookOpen,
  CheckCircle2,
  CircuitBoard,
  Circle,
  Cpu,
  Gauge,
  Lightbulb,
  ListChecks,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trash2,
  TriangleAlert,
  Zap,
} from "lucide-react";
import { Scene3D } from "@/components/learning/Scene3D";
import { GateBody, GateIcon } from "@/components/student/simmulations/GateGlyphs";
import {
  LESSONS,
  getLesson,
  type GateLesson,
  type LessonLevel,
} from "@/lib/simmulations/logicGateCatalog";
import { buildLogicScene } from "@/lib/simmulations/logicGateScenes";
import {
  GATE_ORDER,
  GATE_SPECS,
  circuitTruthTable,
  cloneCircuit,
  evaluateCircuit,
  gateTruthTable,
  nextFreeSlot,
  nodeLabel,
  rowsMatch,
  wouldCreateCycle,
  type Circuit,
  type GateKind,
  type LogicNode,
} from "@/lib/simmulations/logicGates";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "leou:simmulations:logic-gates:v1";
const PROGRESS_EVENT = "leou:simmulations:progress";
const GATE_DND_TYPE = "application/x-leou-gate";
const LEVELS: LessonLevel[] = ["Beginner", "Intermediate", "Advanced"];

const BOARD_W = 1120;
const BOARD_H = 560;
const NODE_W = 116;
const CELL_X = 140;
const CELL_Y = 100;

function subscribeProgress(callback: () => void) {
  window.addEventListener(PROGRESS_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(PROGRESS_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getProgressSnapshot(): string {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string").join("|")
      : "";
  } catch {
    return "";
  }
}

function getProgressServerSnapshot() {
  return "";
}

function center(node: LogicNode) {
  return { x: 60 + node.x * CELL_X, y: 55 + node.y * CELL_Y };
}

function inputPort(node: LogicNode, index: number, count: number) {
  const c = center(node);
  return { x: c.x - NODE_W / 2, y: c.y + (index - (count - 1) / 2) * 24 };
}

function outputPort(node: LogicNode) {
  const c = center(node);
  return { x: c.x + NODE_W / 2, y: c.y };
}

function wirePath(from: { x: number; y: number }, to: { x: number; y: number }) {
  const bend = Math.max(45, Math.abs(to.x - from.x) * 0.45);
  return `M ${from.x} ${from.y} C ${from.x + bend} ${from.y}, ${to.x - bend} ${to.y}, ${to.x} ${to.y}`;
}

/** A dropped gate snaps to the nearest free grid cell. */
function slotFromPoint(circuit: Circuit, point: { x: number; y: number }) {
  const x = Math.max(0, Math.min(7, Math.round((point.x - 60) / CELL_X)));
  const y = Math.max(0, Math.min(4, Math.round((point.y - 55) / CELL_Y)));
  if (!circuit.nodes.some((node) => node.x === x && node.y === y)) return { x, y };
  return nextFreeSlot(circuit);
}

type DragState = {
  id: string;
  dx: number;
  dy: number;
  startX: number;
  startY: number;
  moved: boolean;
};

type RunState = { steps: ReturnType<typeof evaluateCircuit>["steps"]; index: number; playing: boolean };

const SPEEDS = [
  { label: "0.5×", ms: 1500 },
  { label: "1×", ms: 850 },
  { label: "2×", ms: 360 },
];

type LessonLabProps = {
  lesson: GateLesson;
  index: number;
  done: string[];
  markDone: (id: string) => void;
  goTo: (next: number) => void;
};

export function LogicGateLab() {
  const [index, setIndex] = useState(0);
  const progressRaw = useSyncExternalStore(subscribeProgress, getProgressSnapshot, getProgressServerSnapshot);
  const done = useMemo(() => (progressRaw ? progressRaw.split("|") : []), [progressRaw]);

  const markDone = useCallback((id: string) => {
    const current = getProgressSnapshot();
    if (current.split("|").includes(id)) return;
    const next = [...current.split("|").filter(Boolean), id].join("|");
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next.split("|")));
      window.dispatchEvent(new Event(PROGRESS_EVENT));
    } catch {
      // Private browsing can deny localStorage; the lesson still works.
    }
  }, []);

  const goTo = useCallback((next: number) => {
    setIndex(Math.max(0, Math.min(LESSONS.length - 1, next)));
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const lesson = getLesson(index);
  // The key remounts a lesson with a clean board. That avoids an effect that
  // writes state after render, which React flags as a cascading render.
  return <LessonLab key={lesson.id} lesson={lesson} index={index} done={done} markDone={markDone} goTo={goTo} />;
}

function LessonLab({ lesson, index, done, markDone, goTo }: LessonLabProps) {
  const [circuit, setCircuit] = useState<Circuit>(() => cloneCircuit(lesson.starter));
  const [pendingFrom, setPendingFrom] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [run, setRun] = useState<RunState | null>(null);
  const [speed, setSpeed] = useState(1);
  const [answer, setAnswer] = useState<number | null>(null);
  const [showAllGates, setShowAllGates] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<DragState | null>(null);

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

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if ((event.key === "Delete" || event.key === "Backspace") && selected) {
        event.preventDefault();
        removeNode(selected);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const evaluation = useMemo(() => evaluateCircuit(circuit), [circuit]);
  const table = useMemo(() => circuitTruthTable(circuit), [circuit]);
  const passed = useMemo(
    () => rowsMatch(table.rows, lesson.goal.rows),
    [table.rows, lesson.goal.rows],
  );

  useEffect(() => {
    if (passed) markDone(lesson.id);
  }, [passed, lesson.id, markDone]);

  const activeNodeId = run?.steps[run.index]?.nodeId ?? null;
  const scene = useMemo(
    () => buildLogicScene(circuit, evaluation.values, activeNodeId),
    [circuit, evaluation.values, activeNodeId],
  );
  const pct = Math.round((done.length / LESSONS.length) * 100);

  function toggleInput(id: string) {
    setCircuit((prev) => ({
      ...prev,
      nodes: prev.nodes.map((node) =>
        node.id === id ? { ...node, value: node.value === 1 ? 0 : 1 } : node,
      ),
    }));
    setRun(null);
  }

  function boardPoint(event: { clientX: number; clientY: number }) {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * BOARD_W,
      y: ((event.clientY - rect.top) / rect.height) * BOARD_H,
    };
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
      nodes: prev.nodes.map((node) => (node.id === drag.id ? { ...node, x, y } : node)),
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
      setPendingFrom((prev) => (prev === nodeId ? null : nodeId));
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
      id: `w-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      from: pendingFrom,
      to: nodeId,
      input: socket,
    };
    setCircuit((prev) => ({
      ...prev,
      wires: [
        ...prev.wires.filter((item) => !(item.to === nodeId && item.input === socket)),
        wire,
      ],
    }));
    setPendingFrom(null);
    setRun(null);
    setNotice(null);
  }

  function addGate(kind: GateKind, at?: { x: number; y: number }) {
    const slot = at ? slotFromPoint(circuit, at) : nextFreeSlot(circuit);
    const id = `${kind.toLowerCase()}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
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

  function startRun() {
    const result = evaluateCircuit(circuit);
    if (!result.ok) {
      setRun(null);
      setNotice(result.error ?? "This circuit cannot be evaluated.");
      return;
    }
    if (result.steps.length === 0) {
      setNotice("Add some gates from the palette first, then press Run.");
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
    setRun({
      ...run,
      playing: false,
      index: Math.min(run.steps.length - 1, run.index + 1),
    });
  }

  const activeStep = run?.steps[run.index] ?? null;
  const inputs = circuit.nodes.filter((node) => node.kind === "INPUT");
  const selectedNode = circuit.nodes.find((node) => node.id === selected) ?? null;
  const resultBits = evaluation.outputs;

  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6">
      <header className="mb-6">
        <Link
          href="/dashboard/simmulations"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> All simulations
        </Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-[11px] font-medium text-primary">
              <CircuitBoard className="h-3.5 w-3.5" /> Logic Gates · open to every student
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              <span className="bg-gradient-to-r from-cyan-300 via-indigo-300 to-fuchsia-300 bg-clip-text text-transparent">
                Logic Gates Lab
              </span>
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Build a real circuit, run it, and watch a rotating 3D signal map explain every gate on the way to the answer.
            </p>
          </div>
          <div className="w-full max-w-[240px]">
            <div className="mb-1 flex justify-between text-[11px] text-muted-foreground">
              <span>Lessons mastered</span>
              <span>{done.length}/{LESSONS.length}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-fuchsia-400 transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>
      </header>

      <div className="grid gap-5 xl:grid-cols-[228px_minmax(0,1fr)_340px]">
        <aside className="min-w-0 space-y-4">
          <section className="rounded-2xl border border-border bg-card/60 p-3">
            <p className="mb-2 flex items-center gap-2 px-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              <BookOpen className="h-3.5 w-3.5 text-primary" /> Curriculum
            </p>
            <div className="space-y-3">
              {LEVELS.map((level) => (
                <div key={level}>
                  <p className="mb-1 px-1 text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground/70">{level}</p>
                  <div className="space-y-1">
                    {LESSONS.map((item, i) => (item.level === level ? (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => goTo(i)}
                        aria-current={i === index ? "step" : undefined}
                        className={cn(
                          "flex w-full items-start gap-2 rounded-xl border px-2.5 py-2 text-left text-xs transition-colors",
                          i === index
                            ? "border-primary/60 bg-primary/10 text-foreground"
                            : "border-transparent text-muted-foreground hover:border-border hover:bg-secondary/60",
                        )}
                      >
                        {done.includes(item.id)
                          ? <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                          : i === index
                            ? <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                            : <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />}
                        <span className="min-w-0 flex-1 leading-4">{item.title}</span>
                      </button>
                    ) : null))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-card/60 p-3">
            <div className="mb-2 flex items-center justify-between gap-2 px-1">
              <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                <Zap className="h-3.5 w-3.5 text-cyan-300" /> Gate palette
              </p>
              <button
                type="button"
                aria-pressed={showAllGates}
                onClick={() => setShowAllGates((prev) => !prev)}
                className={cn(
                  "rounded-md border px-1.5 py-0.5 text-[9px] font-bold transition-colors",
                  showAllGates
                    ? "border-primary/60 bg-primary/15 text-primary"
                    : "border-border text-muted-foreground hover:text-foreground",
                )}
              >
                {showAllGates ? "All gates ✓" : "All gates"}
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {GATE_ORDER.filter((kind) => showAllGates || lesson.gates.includes(kind)).map((kind) => (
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
              Tap a gate to place it or drag it onto the board. Drag gates to move them; click an output dot then an input dot to wire.
            </p>
          </section>
        </aside>

        <div className="min-w-0 space-y-5">
          <section className="relative overflow-hidden rounded-2xl border border-border bg-card/60 p-4 sm:p-5">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent sim-scan" />
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[10px] font-semibold text-primary">{lesson.level}</span>
                  <span className="text-[11px] text-muted-foreground">{lesson.minutes} min · Lesson {index + 1}</span>
                </div>
                <h2 className="mt-2 text-xl font-bold tracking-tight">{lesson.title}</h2>
                <p className="mt-0.5 text-sm font-medium text-cyan-300">{lesson.tagline}</p>
              </div>
              <div className="max-w-xs rounded-xl border border-border bg-background/50 px-3 py-2 text-right">
                <p className="text-xs font-semibold text-foreground">{lesson.concept}</p>
              </div>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {lesson.story.map((block, i) => (
                <div key={i} className="rounded-xl border border-border/70 bg-background/40 p-3">
                  <p className="text-xs font-semibold text-indigo-200">{block.heading}</p>
                  <p className="mt-1 text-[11px] leading-5 text-muted-foreground">{block.body}</p>
                </div>
              ))}
            </div>
          </section>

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
                <ArrowRight className="h-3.5 w-3.5" /> Step
              </button>
              <button
                type="button"
                onClick={() => setRun((prev) => (prev ? { ...prev, playing: !prev.playing } : null))}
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
                  onClick={() => { setCircuit(cloneCircuit(lesson.starter)); setRun(null); setPendingFrom(null); setSelected(null); setNotice("Example loaded."); }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Load example
                </button>
                <button
                  type="button"
                  onClick={() => { setCircuit({ nodes: [], wires: [] }); setRun(null); setPendingFrom(null); setSelected(null); }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear
                </button>
                <button
                  type="button"
                  onClick={() => selected && removeNode(selected)}
                  disabled={!selected}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-[11px] text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
                >
                  Delete gate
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
                aria-label="Logic gate circuit board"
              >
                <defs>
                  <pattern id="sim-grid" width="140" height="100" patternUnits="userSpaceOnUse">
                    <path d="M 140 0 L 0 0 0 100" fill="none" stroke="rgba(99,102,241,0.14)" strokeWidth="1" />
                  </pattern>
                  <filter id="sim-glow" x="-70%" y="-70%" width="240%" height="240%">
                    <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur" />
                    <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
                  </filter>
                </defs>
                <rect width={BOARD_W} height={BOARD_H} fill="url(#sim-grid)" />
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
                      <path
                        d={path}
                        fill="none"
                        stroke="transparent"
                        strokeWidth={18}
                        className="cursor-pointer"
                        onClick={() => removeWire(wire.id)}
                      >
                        <title>Click to remove this wire</title>
                      </path>
                      {high && (
                        <circle r="5" fill="#a5f3fc" filter="url(#sim-glow)">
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
                      {/* Invisible hit area keeps the old drag target while the visible block is a real gate symbol. */}
                      <rect x={-60} y={-36} width={120} height={72} rx="14" fill="transparent" />
                      {active && (
                        <rect x={-64} y={-40} width={128} height={80} rx="18"
                          fill="none" stroke="#fbbf24" strokeWidth="3" className="sim-glow" />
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
                            cx={port.x - c.x} cy={port.y - c.y} r="8"
                            fill="#0b1426" stroke={pendingFrom ? "#fbbf24" : "#64748b"} strokeWidth="2.5"
                            className="cursor-crosshair"
                            onPointerDown={(event) => { event.stopPropagation(); handlePort(node.id, "in", i); }}
                          >
                            <title>Input {i + 1}</title>
                          </circle>
                        );
                      })}
                      {spec.hasOutput && (
                        <circle
                          cx={NODE_W / 2} cy={0} r="9"
                          fill={high ? "#22d3ee" : "#1e293b"}
                          stroke="#a5f3fc" strokeWidth="2"
                          filter={high ? "url(#sim-glow)" : undefined}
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
                  <text x={BOARD_W / 2} y={BOARD_H / 2} textAnchor="middle" fontSize="24" fill="#64748b">
                    Pick a gate from the palette to begin
                  </text>
                )}
              </svg>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-border/70 px-4 py-3 text-xs">
              {pendingFrom ? (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-400/10 px-2.5 py-1 text-amber-200">
                  <Zap className="h-3.5 w-3.5" /> Now click an input dot to connect the wire
                </span>
              ) : evaluation.ok ? (
                <span className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1",
                  passed ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-200" : "border-border bg-background/60 text-muted-foreground",
                )}>
                  {passed ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Lightbulb className="h-3.5 w-3.5" />}
                  {resultBits.length ? `Output: ${resultBits.join(" ")}` : "Connect an output lamp to see the result"}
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
                <ListChecks className="h-4 w-4 text-primary" /> How your circuit is being run
              </p>
              <span className="text-[11px] text-muted-foreground">
                {run ? `Step ${run.index + 1} / ${run.steps.length}` : `${evaluation.steps.length} steps ready`}
              </span>
            </div>
            {evaluation.steps.length === 0 ? (
              <p className="text-sm text-muted-foreground">Build a circuit to generate the explanation.</p>
            ) : (
              <ol className="space-y-2">
                {evaluation.steps.map((step, i) => {
                  const active = run ? run.index === i : false;
                  return (
                    <li
                      key={`${step.nodeId}-${i}`}
                      className={cn(
                        "flex gap-3 rounded-xl border px-3 py-2.5 transition-all duration-300",
                        active
                          ? "border-amber-400/60 bg-amber-400/[0.08] shadow-lg shadow-amber-500/10"
                          : "border-border/60 bg-background/40",
                      )}
                    >
                      <span className={cn(
                        "mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold",
                        active ? "bg-amber-400 text-slate-900" : "bg-secondary text-muted-foreground",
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
                  );
                })}
              </ol>
            )}
            {activeStep && (
              <p className="mt-3 rounded-xl border border-cyan-400/30 bg-cyan-400/[0.07] px-3 py-2 text-xs text-cyan-100 sim-glow">
                <span className="font-bold">Right now: </span>{activeStep.sentence}
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-card/60 p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-2 text-sm font-semibold"><Cpu className="h-4 w-4 text-fuchsia-300" /> Truth table</p>
              <span className={cn("rounded-full border px-2.5 py-0.5 text-[10px] font-semibold",
                passed ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-200" : "border-border bg-background/50 text-muted-foreground")}>
                {passed ? "Challenge solved" : "Not matched yet"}
              </span>
            </div>
            {table.truncated ? (
              <p className="text-sm text-muted-foreground">This board has more than four inputs — remove some to see its full truth table.</p>
            ) : table.rows.length === 0 ? (
              <p className="text-sm text-muted-foreground">Add at least one input switch and one output lamp.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-center text-xs">
                  <thead>
                    <tr className="text-muted-foreground">
                      {table.inputIds.map((id) => <th key={id} className="border-b border-border px-3 py-2 font-mono">{id}</th>)}
                      <th className="border-b border-l border-border px-3 py-2 text-primary">→</th>
                      {table.outputIds.map((id) => <th key={id} className="border-b border-border px-3 py-2 font-mono text-cyan-300">{id}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {table.rows.map((row, i) => (
                      <tr key={i} className={i % 2 ? "bg-background/30" : ""}>
                        {row.inputs.map((bit, j) => (
                          <td key={`i-${j}`} className={cn("border-b border-border/40 px-3 py-1.5 font-mono font-bold", bit ? "text-cyan-300" : "text-slate-500")}>{bit}</td>
                        ))}
                        <td className="border-b border-l border-border/40 px-3 py-1.5 text-primary">→</td>
                        {row.outputs.map((bit, j) => (
                          <td key={`o-${j}`} className={cn("border-b border-border/40 px-3 py-1.5 font-mono font-bold", bit ? "text-cyan-300" : "text-slate-500")}>{bit}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="mt-3 rounded-xl border border-border/60 bg-background/40 px-3 py-2 text-[11px] leading-5 text-muted-foreground">
              <span className="font-semibold text-foreground">Goal: </span>{lesson.goal.description}
            </p>
          </section>
        </div>

        <aside className="min-w-0 space-y-5">
          <section className="overflow-hidden rounded-2xl border border-border bg-card/60">
            <div className="border-b border-border/70 px-4 py-3">
              <p className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="h-4 w-4 text-cyan-300" /> 3D signal map</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">Orbit the running circuit. Active gate: {activeStep ? activeStep.label : "idle"}</p>
            </div>
            <Scene3D spec={scene} className="h-[300px] rounded-none border-0 sm:h-[340px]" />
          </section>

          <section className="rounded-2xl border border-border bg-card/60 p-4">
            <p className="mb-3 flex items-center gap-2 text-sm font-semibold"><Zap className="h-4 w-4 text-amber-300" /> Live input switches</p>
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
            <p className="mb-3 flex items-center gap-2 text-sm font-semibold"><Binary className="h-4 w-4 text-cyan-300" /> Know your bits</p>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-border bg-background/50 px-3 py-2">
                <p className="font-mono text-2xl font-bold text-slate-400">0</p>
                <p className="text-[11px] leading-4 text-muted-foreground">LOW · switch off · lamp dark</p>
              </div>
              <div className="rounded-xl border border-cyan-400/30 bg-cyan-400/[0.07] px-3 py-2">
                <p className="font-mono text-2xl font-bold text-cyan-300">1</p>
                <p className="text-[11px] leading-4 text-muted-foreground">HIGH · switch on · lamp glowing</p>
              </div>
            </div>
            {selectedNode && !["INPUT", "OUTPUT"].includes(selectedNode.kind) ? (
              <div className="mt-3 border-t border-border/70 pt-3">
                <p className="mb-2 text-xs font-semibold">
                  {GATE_SPECS[selectedNode.kind].name} · every combination
                </p>
                <table className="w-full border-collapse text-center font-mono text-[11px]">
                  <thead>
                    <tr className="text-muted-foreground">
                      {Array.from({ length: GATE_SPECS[selectedNode.kind].inputs }, (_, i) => (
                        <th key={i} className="border-b border-border px-2 py-1">{"ABC"[i]}</th>
                      ))}
                      <th className="border-b border-border px-2 py-1 text-cyan-300">OUT</th>
                    </tr>
                  </thead>
                  <tbody>
                    {gateTruthTable(selectedNode.kind).map((row, i) => (
                      <tr key={i}>
                        {row.map((bit, j) => (
                          <td key={j} className={cn("border-b border-border/40 px-2 py-1 font-bold", bit ? "text-cyan-300" : "text-slate-500")}>
                            {bit}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="mt-3 border-t border-border/70 pt-3 text-[11px] leading-4 text-muted-foreground">
                Select a logic gate on the board to see its own 0 / 1 truth table.
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-card/60 p-4">
            <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><Lightbulb className="h-4 w-4 text-amber-300" /> Quick check</p>
            <p className="text-xs leading-5 text-foreground/90">{lesson.quiz.prompt}</p>
            <div className="mt-3 grid gap-2">
              {lesson.quiz.choices.map((choice, i) => {
                const chosen = answer === i;
                const correct = i === lesson.quiz.answer;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => { setAnswer(i); if (correct) markDone(lesson.id); }}
                    className={cn(
                      "rounded-xl border px-3 py-2 text-left text-xs transition-colors",
                      answer === null
                        ? "border-border bg-background/50 hover:border-primary/50"
                        : correct
                          ? "border-emerald-400/60 bg-emerald-400/10 text-emerald-200"
                          : chosen
                            ? "border-red-400/60 bg-red-400/10 text-red-200"
                            : "border-border bg-background/40 text-muted-foreground",
                    )}
                  >
                    <span className="mr-2 font-mono text-[10px] opacity-70">{String.fromCharCode(65 + i)}</span>{choice}
                  </button>
                );
              })}
            </div>
            {answer !== null && (
              <p className={cn("mt-3 rounded-xl border px-3 py-2 text-[11px] leading-5",
                answer === lesson.quiz.answer
                  ? "border-emerald-400/30 bg-emerald-400/[0.07] text-emerald-200"
                  : "border-amber-400/30 bg-amber-400/[0.07] text-amber-200")}>
                {answer === lesson.quiz.answer ? "Correct. " : "Not quite. "}{lesson.quiz.why}
              </p>
            )}
          </section>

          <div className="flex items-center justify-between gap-2 pb-4">
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              disabled={index === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Previous
            </button>
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              disabled={index === LESSONS.length - 1}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-primary to-indigo-500 px-3 py-2 text-xs font-semibold text-white transition hover:brightness-110 disabled:opacity-40"
            >
              Next lesson <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
