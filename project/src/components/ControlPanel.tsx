import { LogIn, LogOut, Route, X } from 'lucide-react';
import { ParkingSlot, VehicleType, dijkstra, findNearestFreeSlot, getEntranceForZone } from '../lib/parkingEngine';
import { ParkingSession } from '../contexts/DashboardContext';

interface ControlPanelProps {
  slots: Map<string, ParkingSlot>;
  graph: ReturnType<typeof import('../lib/parkingEngine').buildGraph>;
  queue: ParkingSession[];
  selectedSlot: string | null;
  highlightedPath: string[];
  onOpenEntryModal: () => void;
  onOpenExitModal: () => void;
  onSelectSlot: (slotId: string | null) => void;
  onHighlightPath: (path: string[]) => void;
  onNotification: (msg: string) => void;
}

export default function ControlPanel({
  slots,
  graph,
  queue,
  selectedSlot,
  highlightedPath,
  onOpenEntryModal,
  onOpenExitModal,
  onSelectSlot,
  onHighlightPath,
  onNotification,
}: ControlPanelProps) {
  const twoWheelerFree = Array.from(slots.values()).filter(
    (s) => s.zone === 'two-wheeler' && s.status === 'free'
  ).length;

  const fourWheelerFree = Array.from(slots.values()).filter(
    (s) => s.zone === 'four-wheeler' && s.status === 'free'
  ).length;

  const handleEntry = () => {
    onOpenEntryModal();
  };

  const handleExit = () => {
    if (!selectedSlot) {
      onNotification('Select an occupied slot to exit a vehicle');
      return;
    }
    const slot = slots.get(selectedSlot);
    if (!slot || slot.status !== 'occupied') {
      onNotification('Selected slot is not occupied');
      return;
    }
    onOpenExitModal();
  };

  const handleFindPath = () => {
    if (!selectedSlot) {
      onNotification('Select a slot first to find the path');
      return;
    }
    const slot = slots.get(selectedSlot);
    if (!slot) return;
    const entrance = getEntranceForZone(slot.zone);
    const result = dijkstra(graph, entrance, selectedSlot);
    if (result.path.length === 0) {
      onNotification('No path found to selected slot');
    } else {
      onHighlightPath(result.path);
      onNotification(`Path found: ${result.distance} units from ${slot.zone === 'two-wheeler' ? '2W' : '4W'} entrance`);
    }
  };

  const handleClearSelection = () => {
    onSelectSlot(null);
    onHighlightPath([]);
  };

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-lg font-semibold text-cyan-300 tracking-wide">
        Control Panel
      </h2>

      {/* Quick stats */}
      <div className="grid grid-cols-2 gap-2">
        <div className="bg-orange-500/10 border border-orange-500/20 rounded-lg p-3.5">
          <div className="text-[10px] text-orange-400 uppercase tracking-wider mb-1">
            2-Wheeler Free
          </div>
          <div className="text-xl font-bold text-orange-300 tabular-nums">
            {twoWheelerFree}
          </div>
        </div>
        <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3.5">
          <div className="text-[10px] text-blue-400 uppercase tracking-wider mb-1">
            4-Wheeler Free
          </div>
          <div className="text-xl font-bold text-blue-300 tabular-nums">
            {fourWheelerFree}
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex flex-col gap-4">
        <button
          onClick={handleEntry}
          className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium text-sm tracking-wide transition-all duration-200 bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/25 shadow-[0_0_12px_rgba(16,185,129,0.15)]"
        >
          <LogIn size={18} />
          Vehicle Entry
        </button>

        <button
          onClick={handleExit}
          disabled={!selectedSlot}
          className={`
            flex items-center justify-center gap-2 px-4 py-3 rounded-lg
            font-medium text-sm tracking-wide transition-all duration-200
            ${
              selectedSlot
                ? 'bg-red-500/15 border border-red-400/40 text-red-300 hover:bg-red-500/25 shadow-[0_0_12px_rgba(239,68,68,0.15)]'
                : 'bg-slate-700/30 border border-slate-600/30 text-slate-500 cursor-not-allowed'
            }
          `}
        >
          <LogOut size={18} />
          Vehicle Exit
        </button>

        <button
          onClick={handleFindPath}
          disabled={!selectedSlot}
          className={`
            flex items-center justify-center gap-2 px-4 py-3 rounded-lg
            font-medium text-sm tracking-wide transition-all duration-200
            ${
              selectedSlot
                ? 'bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 hover:bg-cyan-500/25 shadow-[0_0_12px_rgba(34,211,238,0.15)]'
                : 'bg-slate-700/30 border border-slate-600/30 text-slate-500 cursor-not-allowed'
            }
          `}
        >
          <Route size={18} />
          Find Path
        </button>
      </div>

      {/* Selected slot info */}
      {selectedSlot && (
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400 uppercase tracking-wider">
              Selected
            </span>
            <button
              onClick={handleClearSelection}
              className="text-slate-500 hover:text-slate-300 transition-colors"
            >
              <X size={14} />
            </button>
          </div>
          <div className="text-sm font-mono text-cyan-300">
            {selectedSlot.replace('slot-', 'Row ').replace('-', ', Col ')}
          </div>
          {slots.get(selectedSlot) && (
            <div className="text-xs text-slate-400 mt-1">
              {slots.get(selectedSlot)!.status === 'occupied'
                ? `${slots.get(selectedSlot)!.vehicleMetadata?.licensePlate}`
                : `${slots.get(selectedSlot)!.zone === 'two-wheeler' ? '2-Wheeler' : '4-Wheeler'}`}
            </div>
          )}
        </div>
      )}

      {/* Waiting Queue */}
      {queue.length > 0 && (
        <div className="bg-slate-800/50 border border-amber-400/20 rounded-lg p-3">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-amber-400 uppercase tracking-wider font-medium">
              Waiting Queue
            </span>
            <span className="text-xs bg-amber-400/15 text-amber-300 px-2 py-0.5 rounded-full border border-amber-400/30">
              {queue.length}
            </span>
          </div>
          <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto custom-scrollbar">
            {queue.map((session, i) => (
              <div
                key={session.id}
                className="flex items-center gap-2 px-2 py-1.5 rounded bg-amber-500/5 border border-amber-500/10"
              >
                <span className="text-[10px] font-mono text-amber-400/60 w-5">
                  #{i + 1}
                </span>
                <span className="text-[11px] font-mono text-amber-200 truncate">
                  {session.vehicleMetadata.licensePlate}
                </span>
                <span className="text-[9px] text-amber-400/50 capitalize">
                  {session.vehicleMetadata.type === 'two-wheeler' ? '2W' : '4W'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
