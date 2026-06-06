import { useMemo } from 'react';
import { Car, Bike } from 'lucide-react';
import {
  ParkingSlot,
  Graph,
  ROWS,
  TWO_WHEELER_COLS,
  FOUR_WHEELER_COLS,
  ENTRANCE_2W,
  ENTRANCE_4W,
  ENTRANCE_2W_ENTRY_COL,
  ENTRANCE_4W_ENTRY_COL,
  createSlotId,
  dijkstra,
} from '../lib/parkingEngine';
import ParkingAnalytics from './ParkingAnalytics';

interface ParkingMapProps {
  slots: Map<string, ParkingSlot>;
  graph: Graph;
  selectedSlot: string | null;
  highlightedPath: string[];
  onSlotClick: (slotId: string) => void;
  onDeselect: () => void;
}

// Slot width (w-16 = 64px) + gap (gap-2 = 8px) — kept for reference

export default function ParkingMap({
  slots,
  graph,
  selectedSlot,
  highlightedPath,
  onSlotClick,
  onDeselect,
}: ParkingMapProps) {
  const pathSet = useMemo(() => new Set(highlightedPath), [highlightedPath]);

  const selectedZone = useMemo(() => {
    if (!selectedSlot) return null;
    return slots.get(selectedSlot)?.zone ?? null;
  }, [selectedSlot, slots]);

  const pathDistance = useMemo(() => {
    if (highlightedPath.length < 2) return null;
    const last = highlightedPath[highlightedPath.length - 1];
    const zone = slots.get(last)?.zone;
    if (!zone) return null;
    const entrance = zone === 'two-wheeler' ? ENTRANCE_2W : ENTRANCE_4W;
    return dijkstra(graph, entrance, last).distance;
  }, [highlightedPath, graph, slots]);

  const renderSlot = (slot: ParkingSlot) => {
    const isOnPath = pathSet.has(slot.id);
    const isRelevantPath = isOnPath && slot.zone === selectedZone;
    const isSelected = selectedSlot === slot.id;
    const isOccupied = slot.status === 'occupied';

    let bgColor: string;
    let borderColor: string;
    let shadow: string;

    if (isRelevantPath) {
      bgColor = 'bg-cyan-500/25';
      borderColor = 'border-cyan-400';
      shadow = 'shadow-[0_0_16px_rgba(34,211,238,0.35)]';
    } else if (isSelected) {
      bgColor = 'bg-amber-500/20';
      borderColor = 'border-amber-400';
      shadow = 'shadow-[0_0_14px_rgba(251,191,36,0.3)]';
    } else if (isOccupied) {
      bgColor = 'bg-red-500/15';
      borderColor = 'border-red-500/50';
      shadow = '';
    } else {
      bgColor = slot.zone === 'two-wheeler' ? 'bg-orange-500/10' : 'bg-blue-500/10';
      borderColor = slot.zone === 'two-wheeler' ? 'border-orange-500/35' : 'border-blue-500/35';
      shadow = '';
    }

    return (
      <button
        key={slot.id}
        onClick={(e) => { e.stopPropagation(); onSlotClick(slot.id); }}
        className={`
          relative w-16 h-16 rounded-lg border-2
          transition-all duration-300 ease-out
          hover:scale-105 hover:brightness-125
          focus:outline-none focus:ring-2 focus:ring-cyan-400/50
          ${bgColor} ${borderColor} ${shadow}
          group cursor-pointer flex-shrink-0
        `}
        title={
          isOccupied
            ? `${slot.vehicleMetadata?.licensePlate} — ${slot.vehicleMetadata?.company} ${slot.vehicleMetadata?.model}`
            : `${slot.zone === 'two-wheeler' ? '2-Wheeler' : '4-Wheeler'} slot R${slot.zoneRow}-C${slot.zoneCol} — Free`
        }
      >
        <div className="absolute top-1 left-1.5 text-[9px] font-mono text-slate-400 leading-none">
          {slot.zoneRow}-{slot.zoneCol}
        </div>

        <div className="flex items-center justify-center h-full">
          {isOccupied ? (
            slot.zone === 'two-wheeler' ? (
              <Bike size={20} className="text-orange-400 group-hover:text-orange-300 transition-colors" />
            ) : (
              <Car size={20} className="text-blue-400 group-hover:text-blue-300 transition-colors" />
            )
          ) : slot.zone === 'two-wheeler' ? (
            <Bike size={18} className="text-orange-400/45" />
          ) : (
            <Car size={18} className="text-blue-400/45" />
          )}
        </div>

        {isOccupied && slot.vehicleMetadata?.licensePlate && (
          <div className="absolute bottom-0.5 left-0 right-0 text-center text-[7px] font-mono text-slate-300/70 truncate px-0.5 bg-slate-900/40 rounded-b">
            {slot.vehicleMetadata.licensePlate}
          </div>
        )}

        {isSelected && (
          <div className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
        )}
      </button>
    );
  };

  // Connector dots — one per column. The entry column (col 0 relative to zone) gets
  // an active/highlighted line; the rest are passive guide marks.
  const renderConnectors = (cols: number[], zone: 'two-wheeler' | 'four-wheeler', entryCol: number) => (
    <div className="flex gap-2">
      {cols.map((c) => {
        const isEntryCol = c === entryCol;
        const row0SlotOnPath = pathSet.has(createSlotId(0, c)) && selectedZone === zone;
        const active = isEntryCol || row0SlotOnPath;
        return (
          <div key={c} className="w-16 flex justify-center">
            <div
              className={`w-0.5 h-4 rounded-full transition-colors duration-300 ${
                active
                  ? zone === 'two-wheeler' ? 'bg-orange-400/70' : 'bg-blue-400/70'
                  : 'bg-slate-700/30'
              }`}
            />
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="flex flex-col h-full" onClick={onDeselect}>
      {/* Top bar */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-cyan-300 tracking-wide">Parking Layout</h2>
        {pathDistance !== null && (
          <div className="text-sm text-emerald-400 bg-emerald-400/10 px-3 py-1 rounded-full border border-emerald-400/30">
            Path: {pathDistance} units
          </div>
        )}
      </div>

      {/* Zones side-by-side */}
      <div className="flex-1 flex justify-center overflow-auto">
        <div className="flex gap-10">

          {/* ── 2-Wheeler Zone ── */}
          <div className="flex flex-col items-start">
            {/* Entrance banner — left-aligned above col 0 */}
            <div className="mb-0.5">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-orange-500/15 border border-orange-400/40 shadow-[0_0_10px_rgba(249,115,22,0.15)]">
                <div className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-pulse" />
                <Bike size={13} className="text-orange-300" />
                <span className="text-orange-300 text-[11px] font-medium tracking-wider uppercase whitespace-nowrap">
                  2-Wheeler Entrance
                </span>
              </div>
            </div>

            {/* Connector lines */}
            <div className="mb-1">
              {renderConnectors(TWO_WHEELER_COLS, 'two-wheeler', ENTRANCE_2W_ENTRY_COL)}
            </div>

            {/* Zone label */}
            <div className="mb-2 w-full text-center">
              <span className="text-[11px] text-orange-400 font-semibold uppercase tracking-widest">
                2-Wheeler Zone
              </span>
            </div>

            {/* Slot grid */}
            <div className="flex flex-col gap-2">
              {Array.from({ length: ROWS }, (_, r) => (
                <div key={r} className="flex gap-2">
                  {TWO_WHEELER_COLS.map((c) => {
                    const slot = slots.get(createSlotId(r, c));
                    return slot ? renderSlot(slot) : null;
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* Center separator */}
          <div className="w-px self-stretch bg-gradient-to-b from-slate-700/0 via-slate-600/40 to-slate-700/0 rounded-full" />

          {/* ── 4-Wheeler Zone ── */}
          <div className="flex flex-col items-start">
            {/* Entrance banner — left-aligned above col 6 (zone col 1) */}
            <div className="mb-0.5">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-500/15 border border-blue-400/40 shadow-[0_0_10px_rgba(59,130,246,0.15)]">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                <Car size={13} className="text-blue-300" />
                <span className="text-blue-300 text-[11px] font-medium tracking-wider uppercase whitespace-nowrap">
                  4-Wheeler Entrance
                </span>
              </div>
            </div>

            {/* Connector lines */}
            <div className="mb-1">
              {renderConnectors(FOUR_WHEELER_COLS, 'four-wheeler', ENTRANCE_4W_ENTRY_COL)}
            </div>

            {/* Zone label */}
            <div className="mb-2 w-full text-center">
              <span className="text-[11px] text-blue-400 font-semibold uppercase tracking-widest">
                4-Wheeler Zone
              </span>
            </div>

            {/* Slot grid */}
            <div className="flex flex-col gap-2">
              {Array.from({ length: ROWS }, (_, r) => (
                <div key={r} className="flex gap-2">
                  {FOUR_WHEELER_COLS.map((c) => {
                    const slot = slots.get(createSlotId(r, c));
                    return slot ? renderSlot(slot) : null;
                  })}
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-5 mt-5 pt-4 border-t border-slate-700/50 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-sm bg-orange-500/40 border border-orange-500/60" />
          <span className="text-xs text-slate-400">2-Wheeler Free</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-sm bg-blue-500/40 border border-blue-500/60" />
          <span className="text-xs text-slate-400">4-Wheeler Free</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-sm bg-red-500/30 border border-red-500/50" />
          <span className="text-xs text-slate-400">Occupied</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-sm bg-cyan-500/30 border border-cyan-400" />
          <span className="text-xs text-slate-400">Dijkstra Path</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-sm bg-amber-500/25 border border-amber-400" />
          <span className="text-xs text-slate-400">Selected</span>
        </div>
      </div>

      {/* Analytics row — sits below the grid, uses the natural empty canvas space */}
      <ParkingAnalytics slots={slots} />
    </div>
  );
}
