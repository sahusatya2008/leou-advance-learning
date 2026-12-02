"use client";

import type { GateKind } from "@/lib/simmulations/logicGates";

/**
 * Distinctive circuit symbols for every gate in the lab.
 *
 * The board used to draw every gate as the same rounded rectangle with a text
 * label. That hides the one thing a student must learn first: AND is D-shaped,
 * OR is curved, NOT is a triangle with a bubble, and every inverted gate (NAND,
 * NOR, XNOR) carries that little bubble on its output. These SVG bodies share
 * the board's port coordinates, so the wires still land on the exact sockets
 * while the block itself looks like the real component.
 */

const BODY_FILL = "#0b1426";
const HIGH_COLOR = "#22d3ee";
const SELECTED_COLOR = "#f0abfc";

const AND_BODY = "M -44 -28 L 8 -28 A 28 28 0 0 1 8 28 L -44 28 Z";
const OR_BODY = "M -38 -30 Q -16 0 -38 30 Q 8 30 46 0 Q 8 -30 -38 -30 Z";
const XOR_ARC = "M -48 -30 Q -26 0 -48 30";
const NOT_BODY = "M -38 -28 L -38 28 L 28 0 Z";

type BodyProps = {
  kind: GateKind;
  high?: boolean;
  selected?: boolean;
};

function lead(d: string, color: string) {
  return (
    <path
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={3}
      strokeLinecap="round"
    />
  );
}

function Bubble({ x, color }: { x: number; color: string }) {
  return (
    <>
      <circle cx={x} cy={0} r={7} fill={BODY_FILL} stroke={color} strokeWidth={2.5} />
      {lead(`M ${x + 7} 0 L 60 0`, color)}
    </>
  );
}

/** The gate body, drawn around the board origin with ports at x = ±60. */
export function GateBody({ kind, high = false, selected = false }: BodyProps) {
  const color = selected ? SELECTED_COLOR : high ? HIGH_COLOR : "#94a3b8";
  const outline = { fill: BODY_FILL, stroke: color, strokeWidth: 2.5, strokeLinejoin: "round" as const };

  switch (kind) {
    case "AND":
    case "NAND":
      return (
        <g>
          {lead("M -60 -24 L -44 -24", color)}
          {lead("M -60 24 L -44 24", color)}
          <path d={AND_BODY} {...outline} />
          {kind === "NAND" ? <Bubble x={43} color={color} /> : lead("M 36 0 L 60 0", color)}
        </g>
      );
    case "OR":
    case "NOR":
      return (
        <g>
          {lead("M -60 -24 L -34 -24", color)}
          {lead("M -60 24 L -34 24", color)}
          <path d={OR_BODY} {...outline} />
          {kind === "NOR" ? <Bubble x={53} color={color} /> : lead("M 46 0 L 60 0", color)}
        </g>
      );
    case "XOR":
    case "XNOR":
      return (
        <g>
          {lead("M -60 -24 L -40 -24", color)}
          {lead("M -60 24 L -40 24", color)}
          <path d={XOR_ARC} fill="none" stroke={color} strokeWidth={2.5} />
          <path d={OR_BODY} {...outline} />
          {kind === "XNOR" ? <Bubble x={53} color={color} /> : lead("M 46 0 L 60 0", color)}
        </g>
      );
    case "NOT":
      return (
        <g>
          {lead("M -60 0 L -38 0", color)}
          <path d={NOT_BODY} {...outline} />
          <Bubble x={35} color={color} />
        </g>
      );
    case "INPUT":
      return (
        <g>
          <rect x={-38} y={-20} width={76} height={40} rx={20} {...outline} />
          <rect x={-27} y={-8} width={54} height={16} rx={8} fill={high ? "rgba(34,211,238,0.28)" : "#1e293b"} />
          <circle cx={high ? 13 : -13} cy={0} r={10} fill={high ? HIGH_COLOR : "#475569"} stroke={color} strokeWidth={2} />
          {lead("M 38 0 L 60 0", color)}
        </g>
      );
    case "OUTPUT":
      return (
        <g>
          {lead("M -60 0 L -22 0", color)}
          <circle cx={0} cy={0} r={21} fill={high ? "rgba(34,211,238,0.35)" : BODY_FILL} stroke={color} strokeWidth={2.5} />
          {Array.from({ length: 8 }, (_, i) => {
            const angle = (i * Math.PI) / 4;
            return (
              <line
                key={i}
                x1={Math.cos(angle) * 26}
                y1={Math.sin(angle) * 26}
                x2={Math.cos(angle) * 31}
                y2={Math.sin(angle) * 31}
                stroke={high ? HIGH_COLOR : "#475569"}
                strokeWidth={2.5}
                strokeLinecap="round"
              />
            );
          })}
          <circle cx={0} cy={0} r={6} fill={high ? "#a5f3fc" : "#334155"} />
        </g>
      );
  }
}

/** Small palette icon using the exact same geometry as the board. */
export function GateIcon({ kind, className }: { kind: GateKind; className?: string }) {
  return (
    <svg viewBox="-62 -36 124 72" className={className} aria-hidden="true">
      <GateBody kind={kind} />
    </svg>
  );
}
