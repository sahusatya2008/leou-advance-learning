import Link from "next/link";
import { ArrowRight, CircuitBoard, Cpu, Layers3, Sparkles } from "lucide-react";
import { requireRole } from "@/lib/panels";
import { LESSONS, SIMMULATION_STATS } from "@/lib/simmulations/logicGateCatalog";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Simmulations · Leou",
  description: "Interactive student simulations: build and understand real circuits.",
};

export default async function SimmulationsPage() {
  await requireRole("STUDENT");

  const beginner = LESSONS.filter((lesson) => lesson.level === "Beginner").length;
  const intermediate = LESSONS.filter((lesson) => lesson.level === "Intermediate").length;
  const advanced = LESSONS.filter((lesson) => lesson.level === "Advanced").length;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <header className="mb-8">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs font-medium text-muted-foreground">
          <CircuitBoard className="h-3.5 w-3.5 text-primary" />
          Learn by building
        </div>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          <span className="bg-gradient-to-r from-cyan-300 via-indigo-300 to-fuchsia-300 bg-clip-text text-transparent">
            Simmulations
          </span>
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
          Not slides, not videos — real interactive models. Start with a single bit and finish by designing adders,
          decoders and parity circuits. Every simulation explains itself in a rotating 3D signal map and a
          step-by-step story of exactly what happened.
        </p>
      </header>

      <div className="grid gap-6 sm:grid-cols-3">
        <Stat icon={<Layers3 className="h-4 w-4 text-primary" />} label="Lessons" value={`${beginner} · ${intermediate} · ${advanced}`} sub="Beginner → Advanced" />
        <Stat icon={<Cpu className="h-4 w-4 text-accent" />} label="Gate types" value={String(SIMMULATION_STATS.gates)} sub="AND to XNOR" />
        <Stat icon={<Sparkles className="h-4 w-4 text-emerald-400" />} label="Access" value="Every student" sub="No extra plan needed" />
      </div>

      <div className="mt-8">
        <h2 className="mb-4 text-lg font-semibold tracking-tight">Available simulations</h2>
        <Link
          href="/dashboard/simmulations/logic-gates"
          className="group relative block overflow-hidden rounded-2xl border border-border bg-card/60 shadow-xl shadow-black/20"
        >
          <div className="pointer-events-none absolute inset-0 opacity-25 transition-opacity group-hover:opacity-40"
            style={{ background: "radial-gradient(120% 140% at 100% 0%, #22d3ee66, transparent 55%), radial-gradient(120% 140% at 0% 100%, #a78bfa66, transparent 55%)" }} />
          <div className="relative grid gap-6 p-6 sm:grid-cols-[1fr_auto] sm:items-center">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <CircuitBoard className="h-5 w-5 text-cyan-300" />
                <h3 className="text-xl font-bold tracking-tight">Logic Gates</h3>
                <span className="rounded-full border border-emerald-400/40 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">Open to all</span>
              </div>
              <p className="mt-1 text-sm font-medium text-cyan-300">
                Build a circuit. Run it. Understand every signal.
              </p>
              <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
                {SIMMULATION_STATS.lessons} guided lessons take you from HIGH and LOW to full adders, 2-to-4 decoders,
                majority voters and parity trees. Drag gates onto the board, wire them together, flip input switches,
                then replay the animated explanation that shows which gate made each decision and why.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {SIMMULATION_STATS.levels.map((level) => (
                  <span key={level} className="rounded-full border border-border bg-background/60 px-3 py-1 text-xs text-muted-foreground">
                    {level}
                  </span>
                ))}
                <span className="rounded-full border border-border bg-background/60 px-3 py-1 text-xs text-muted-foreground">
                  3D animated explanation
                </span>
                <span className="rounded-full border border-border bg-background/60 px-3 py-1 text-xs text-muted-foreground">
                  Truth tables + challenges
                </span>
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-stretch gap-3 sm:w-52">
              <CircuitPreview />
              <span className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-4 py-3 text-sm font-semibold text-white transition group-hover:brightness-110">
                Enter lab <ArrowRight className="h-4 w-4" />
              </span>
            </div>
          </div>
        </Link>
      </div>

      <div className="mt-6 rounded-2xl border border-dashed border-border bg-card/30 p-5">
        <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <Sparkles className="h-4 w-4 text-primary" /> More worlds are being prepared
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          The same engine that powers Logic Gates will host more simulations. Every lesson stays free for every
          signed-in student and needs no paid plan, database change or extra setup.
        </p>
      </div>
    </div>
  );
}

function Stat({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card/60 p-4">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">{icon}{label}</div>
      <div className="mt-2 text-lg font-bold tracking-tight">{value}</div>
      <div className="mt-0.5 text-[11px] text-muted-foreground">{sub}</div>
    </div>
  );
}

/** Pure CSS circuit preview: no image or animation library needed. */
function CircuitPreview() {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-background/70 p-3">
      <svg viewBox="0 0 180 110" className="w-full" aria-label="Preview of a logic gate circuit">
        <defs>
          <filter id="hub-glow" x="-70%" y="-70%" width="240%" height="240%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        <g stroke="rgba(99,102,241,0.2)" strokeWidth="1">
          <path d="M0 27 H180 M0 55 H180 M0 83 H180 M45 0 V110 M90 0 V110 M135 0 V110" />
        </g>
        <path d="M22 30 H64 M22 80 H64 M112 55 H158" fill="none" stroke="#22d3ee" strokeWidth="2.5" className="sim-wire-flow" />
        <rect x="64" y="34" width="48" height="42" rx="10" fill="#0b1426" stroke="#22d3ee" strokeWidth="2" />
        <text x="88" y="61" textAnchor="middle" fontSize="17" fontWeight="800" fill="#a5f3fc">XOR</text>
        <circle cx="22" cy="30" r="4" fill="#22d3ee" filter="url(#hub-glow)" />
        <circle cx="22" cy="80" r="4" fill="#818cf8" />
        <circle cx="158" cy="55" r="5" fill="#22d3ee" filter="url(#hub-glow)" />
        <text x="88" y="104" textAnchor="middle" fontSize="9" fill="#64748b">BUILD · RUN · EXPLAIN</text>
      </svg>
    </div>
  );
}
