export type SlotStatus = 'free' | 'occupied';
export type VehicleType = 'two-wheeler' | 'four-wheeler';

export interface VehicleMetadata {
  vehicleId: string;
  type: VehicleType;
  company: string;
  model: string;
  licensePlate: string;
  entryTime: string;
  exitTime: string | null;
}

export interface ParkingSlot {
  id: string;
  row: number;    // 0-based internal grid row
  col: number;    // 0-based internal grid col
  zoneRow: number; // 1-based display row (independent per zone)
  zoneCol: number; // 1-based display col (independent per zone)
  status: SlotStatus;
  zone: 'two-wheeler' | 'four-wheeler';
  vehicleMetadata: VehicleMetadata | null;
  distance: number; // true Dijkstra distance from zone entrance (col 0, row 0)
}

export interface GraphEdge {
  to: string;
  weight: number;
}

export type Graph = Map<string, GraphEdge[]>;

const ROWS = 5;
// Layout: cols 0-3 = 2-wheeler (4 cols), cols 4-5 = gap, cols 6-9 = 4-wheeler (4 cols)
const TOTAL_COLS = 10;
const TWO_WHEELER_COLS = [0, 1, 2, 3];
const FOUR_WHEELER_COLS = [6, 7, 8, 9];
const GAP_COLS = [4, 5];

const ENTRANCE_2W = 'entrance-2w';
const ENTRANCE_4W = 'entrance-4w';

// Entrance sits directly above col 0 of each zone (the leftmost column)
// 2W entrance → connects to slot-0-0
// 4W entrance → connects to slot-0-6
const ENTRANCE_2W_ENTRY_COL = 0;  // 2W zone leftmost col
const ENTRANCE_4W_ENTRY_COL = 6;  // 4W zone leftmost col

export function createSlotId(row: number, col: number): string {
  return `slot-${row}-${col}`;
}

export function getZoneForCol(col: number): 'two-wheeler' | 'four-wheeler' | null {
  if (TWO_WHEELER_COLS.includes(col)) return 'two-wheeler';
  if (FOUR_WHEELER_COLS.includes(col)) return 'four-wheeler';
  return null;
}

export function initializeSlots(): Map<string, ParkingSlot> {
  const slots = new Map<string, ParkingSlot>();

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < TOTAL_COLS; c++) {
      if (GAP_COLS.includes(c)) continue;

      const zone = getZoneForCol(c);
      if (!zone) continue;

      const id = createSlotId(r, c);

      // 1-based zone-local column: 2W cols 0-3 → 1-4, 4W cols 6-9 → 1-4
      const zoneCol = zone === 'two-wheeler' ? c + 1 : c - 5;
      const zoneRow = r + 1;

      // Manhattan distance from the entrance node which sits above col 0 / col 6 at row -1.
      // entrance is 1 step above row 0, so row distance = r + 1.
      // col distance = absolute diff from zone's leftmost col.
      const entryCol = zone === 'two-wheeler' ? ENTRANCE_2W_ENTRY_COL : ENTRANCE_4W_ENTRY_COL;
      const distance = (r + 1) + Math.abs(c - entryCol);

      slots.set(id, {
        id,
        row: r,
        col: c,
        zoneRow,
        zoneCol,
        status: 'free',
        zone,
        vehicleMetadata: null,
        distance,
      });
    }
  }

  return slots;
}

export function buildGraph(slots: Map<string, ParkingSlot>): Graph {
  const graph: Graph = new Map();

  graph.set(ENTRANCE_2W, []);
  graph.set(ENTRANCE_4W, []);

  // Each entrance connects ONLY to the single slot directly below it (row 0, entry col).
  // Weight = 1 (one step down). Dijkstra then explores freely from there.
  const entry2wId = createSlotId(0, ENTRANCE_2W_ENTRY_COL);
  const entry4wId = createSlotId(0, ENTRANCE_4W_ENTRY_COL);
  graph.get(ENTRANCE_2W)!.push({ to: entry2wId, weight: 1 });
  graph.get(ENTRANCE_4W)!.push({ to: entry4wId, weight: 1 });

  // Bidirectional adjacency strictly within each zone — weight 1 per cell step
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < TOTAL_COLS; c++) {
      if (GAP_COLS.includes(c)) continue;
      const zone = getZoneForCol(c);
      if (!zone) continue;

      const id = createSlotId(r, c);
      if (!graph.has(id)) graph.set(id, []);

      const neighbors: [number, number][] = [
        [r, c - 1],
        [r, c + 1],
        [r - 1, c],
        [r + 1, c],
      ];

      for (const [nr, nc] of neighbors) {
        if (nr < 0 || nr >= ROWS || nc < 0 || nc >= TOTAL_COLS) continue;
        if (GAP_COLS.includes(nc)) continue;
        const neighborZone = getZoneForCol(nc);
        if (neighborZone !== zone) continue;
        graph.get(id)!.push({ to: createSlotId(nr, nc), weight: 1 });
      }
    }
  }

  return graph;
}

export function dijkstra(
  graph: Graph,
  start: string,
  end: string
): { path: string[]; distance: number } {
  const dist = new Map<string, number>();
  const prev = new Map<string, string | null>();
  const visited = new Set<string>();

  for (const key of graph.keys()) {
    dist.set(key, Infinity);
    prev.set(key, null);
  }
  dist.set(start, 0);

  while (true) {
    let u: string | null = null;
    let minDist = Infinity;
    for (const [node, d] of dist) {
      if (!visited.has(node) && d < minDist) {
        minDist = d;
        u = node;
      }
    }
    if (u === null || u === end) break;
    visited.add(u);

    for (const edge of graph.get(u) ?? []) {
      const alt = dist.get(u)! + edge.weight;
      if (alt < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, alt);
        prev.set(edge.to, u);
      }
    }
  }

  const path: string[] = [];
  let current: string | null = end;
  while (current !== null) {
    path.unshift(current);
    current = prev.get(current) ?? null;
  }

  if (path[0] !== start) return { path: [], distance: Infinity };
  return { path, distance: dist.get(end) ?? Infinity };
}

export function getEntranceForZone(zone: VehicleType): string {
  return zone === 'two-wheeler' ? ENTRANCE_2W : ENTRANCE_4W;
}

export function findNearestFreeSlot(
  slots: Map<string, ParkingSlot>,
  vehicleType: VehicleType
): ParkingSlot | null {
  let nearest: ParkingSlot | null = null;
  let minDist = Infinity;

  for (const slot of slots.values()) {
    if (slot.status === 'free' && slot.zone === vehicleType && slot.distance < minDist) {
      minDist = slot.distance;
      nearest = slot;
    }
  }

  return nearest;
}

export function generateVehicleId(): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const l1 = letters[Math.floor(Math.random() * letters.length)];
  const l2 = letters[Math.floor(Math.random() * letters.length)];
  const nums = String(Math.floor(Math.random() * 9000) + 1000);
  return `${l1}${l2}-${nums}`;
}

export function getBaseRate(vehicleType: VehicleType): number {
  return vehicleType === 'two-wheeler' ? 20 : 50;
}

export function calculateFare(
  entryTime: string,
  exitTime: string,
  vehicleType: VehicleType
): { duration: number; fare: number } {
  const entry = new Date(entryTime).getTime();
  const exit = new Date(exitTime).getTime();
  const durationMs = exit - entry;
  const durationHours = Math.max(0.5, Math.ceil(durationMs / (1000 * 60 * 60)));
  const baseRate = getBaseRate(vehicleType);
  const fare = durationHours * baseRate;
  return { duration: durationHours, fare };
}

export {
  ROWS,
  TOTAL_COLS,
  TWO_WHEELER_COLS,
  FOUR_WHEELER_COLS,
  GAP_COLS,
  ENTRANCE_2W,
  ENTRANCE_4W,
  ENTRANCE_2W_ENTRY_COL,
  ENTRANCE_4W_ENTRY_COL,
};
