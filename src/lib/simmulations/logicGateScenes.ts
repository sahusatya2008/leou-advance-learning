/**
 * Turns a running circuit into the dependency-free 3D scene consumed by
 * `Scene3D`. Gates become glowing slabs on a floor grid and wires become
 * signal paths with travelling packets, so the explanation is a model the
 * student can orbit rather than a flat diagram.
 */
import { box, COLORS, disc, line, text, type SceneSpec } from "@/lib/learning3d/scene";
import { GATE_SPECS, nodeLabel, type Bit, type Circuit } from "@/lib/simmulations/logicGates";

const wx = (x: number) => (x - 3.5) * 1.45;
const wz = (y: number) => (y - 2) * 1.35;
const HEIGHT = 0.28;

export function buildLogicScene(
  circuit: Circuit,
  values: Record<string, Bit>,
  activeNodeId?: string | null,
): SceneSpec {
  const objects: SceneSpec["objects"] = [];
  const byId = new Map(circuit.nodes.map((node) => [node.id, node]));

  for (const wire of circuit.wires) {
    const from = byId.get(wire.from);
    const to = byId.get(wire.to);
    if (!from || !to) continue;
    const id = `wire-${wire.id}`;
    const high = values[wire.from] === 1;
    const a: [number, number, number] = [wx(from.x), HEIGHT, wz(from.y)];
    const b: [number, number, number] = [wx(to.x), HEIGHT, wz(to.y)];
    objects.push(
      line(id, a, b, {
        color: high ? "rgba(34,211,238,0.85)" : "rgba(100,116,139,0.45)",
        width: high ? 2.6 : 1.4,
      }),
    );
    if (high) {
      for (const [i, t] of [0.34, 0.68].entries()) {
        objects.push(
          disc(`${id}-packet-${i}`, [
            a[0] + (b[0] - a[0]) * t,
            HEIGHT,
            a[2] + (b[2] - a[2]) * t,
          ], 0.11, COLORS.onTop, 0.9),
        );
      }
    }
  }

  for (const node of circuit.nodes) {
    const value = values[node.id] ?? 0;
    const high = value === 1;
    const active = node.id === activeNodeId;
    const color = high ? COLORS.on : node.kind === "INPUT" ? COLORS.digit : COLORS.off;
    const top = high ? COLORS.onTop : node.kind === "INPUT" ? COLORS.digitTop : COLORS.offTop;
    const x = wx(node.x);
    const z = wz(node.y);

    objects.push(
      disc(`halo-${node.id}`, [x, 0.02, z], active ? 0.86 : high ? 0.7 : 0.5,
        active ? COLORS.warm : high ? COLORS.on : COLORS.guide,
        active ? 0.42 : high ? 0.26 : 0.14),
    );
    objects.push(
      box(`gate-${node.id}`, [x, HEIGHT + 0.24, z], [1.05, 0.42, 0.76], color, {
        top,
        glow: active ? 1 : high ? 0.6 : 0,
        face: node.kind === "INPUT" || node.kind === "OUTPUT" ? String(value) : GATE_SPECS[node.kind].short,
      }),
    );
    objects.push(
      text(`label-${node.id}`, [x, 1.12, z], `${nodeLabel(node)} = ${value}`, {
        color: high ? COLORS.onTop : COLORS.faint,
        size: 0.32,
        bold: true,
      }),
    );
  }

  objects.push(
    text("stage-title", [0, 2.85, -2.4], "LIVE CIRCUIT · 3D SIGNAL MAP", {
      color: COLORS.ok,
      size: 0.38,
      bold: true,
    }),
  );

  return {
    objects,
    floor: true,
    caption:
      "Drag to orbit the circuit. Glowing cyan gates carry HIGH (1); dark gates carry LOW (0). Bright packets show signals moving along each wire.",
  };
}
