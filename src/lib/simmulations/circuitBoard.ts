/**
 * Geometry shared by the guided Logic Gates lab and the free-build workbooks.
 * Keeping it here means a gate placed by dragging in one view lands on exactly
 * the same grid cell and its wires attach to the same sockets in the other.
 */
import { nextFreeSlot, type Circuit, type LogicNode } from "@/lib/simmulations/logicGates";

export const BOARD_W = 1120;
export const BOARD_H = 560;
export const NODE_W = 116;
export const CELL_X = 140;
export const CELL_Y = 100;

export function center(node: LogicNode) {
  return { x: 60 + node.x * CELL_X, y: 55 + node.y * CELL_Y };
}

export function inputPort(node: LogicNode, index: number, count: number) {
  const c = center(node);
  return { x: c.x - NODE_W / 2, y: c.y + (index - (count - 1) / 2) * 24 };
}

export function outputPort(node: LogicNode) {
  const c = center(node);
  return { x: c.x + NODE_W / 2, y: c.y };
}

export function wirePath(from: { x: number; y: number }, to: { x: number; y: number }) {
  const bend = Math.max(45, Math.abs(to.x - from.x) * 0.45);
  return `M ${from.x} ${from.y} C ${from.x + bend} ${from.y}, ${to.x - bend} ${to.y}, ${to.x} ${to.y}`;
}

/** A dropped gate snaps to the nearest free grid cell. */
export function slotFromPoint(circuit: Circuit, point: { x: number; y: number }) {
  const x = Math.max(0, Math.min(7, Math.round((point.x - 60) / CELL_X)));
  const y = Math.max(0, Math.min(4, Math.round((point.y - 55) / CELL_Y)));
  if (!circuit.nodes.some((node) => node.x === x && node.y === y)) return { x, y };
  return nextFreeSlot(circuit);
}
