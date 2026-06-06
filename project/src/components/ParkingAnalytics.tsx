import { BarChart3 } from 'lucide-react';
import { ParkingSlot } from '../lib/parkingEngine';

interface ParkingAnalyticsProps {
  slots: Map<string, ParkingSlot>;
}

export default function ParkingAnalytics({ slots }: ParkingAnalyticsProps) {
  const totalSlots = slots.size;
  const occupiedSlots = Array.from(slots.values()).filter(
    (s) => s.status === 'occupied'
  ).length;
  const occupancyRate = totalSlots > 0
    ? Math.round((occupiedSlots / totalSlots) * 100)
    : 0;

  const rowData = Array.from(slots.values()).reduce(
    (acc, slot) => {
      const row = slot.row;
      acc[row] = acc[row] || { total: 0, occupied: 0 };
      acc[row].total++;
      if (slot.status === 'occupied') acc[row].occupied++;
      return acc;
    },
    [] as { total: number; occupied: number }[]
  );

  return (
    <div className="flex gap-4 mt-5 pt-4 border-t border-slate-700/50">
      {/* Occupancy bar */}
      <div className="flex-1 bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-slate-400 uppercase tracking-wider">
            Occupancy
          </span>
          <span className="text-sm font-bold text-cyan-300 tabular-nums">
            {occupancyRate}%
          </span>
        </div>
        <div className="w-full h-3 bg-slate-700/50 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700 ease-out"
            style={{
              width: `${occupancyRate}%`,
              background:
                occupancyRate > 80
                  ? 'linear-gradient(90deg, #ef4444, #dc2626)'
                  : occupancyRate > 50
                  ? 'linear-gradient(90deg, #f59e0b, #d97706)'
                  : 'linear-gradient(90deg, #10b981, #059669)',
              boxShadow:
                occupancyRate > 80
                  ? '0 0 10px rgba(239,68,68,0.4)'
                  : occupancyRate > 50
                  ? '0 0 10px rgba(245,158,11,0.4)'
                  : '0 0 10px rgba(16,185,129,0.4)',
            }}
          />
        </div>
        <div className="flex justify-between mt-1.5">
          <span className="text-[10px] text-slate-500">0%</span>
          <span className="text-[10px] text-slate-500">100%</span>
        </div>
      </div>

      {/* Slot distribution chart */}
      <div className="flex-1 bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
        <div className="flex items-center gap-2 mb-3">
          <BarChart3 size={16} className="text-cyan-400" />
          <span className="text-xs text-slate-400 uppercase tracking-wider">
            Slot Distribution
          </span>
        </div>
        <div className="flex items-end gap-1.5 h-14">
          {rowData.map((row, i) => {
            const pct = row.total > 0 ? (row.occupied / row.total) * 100 : 0;
            return (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full h-10 bg-slate-700/30 rounded-sm overflow-hidden flex flex-col-reverse">
                  <div
                    className="w-full rounded-sm transition-all duration-500"
                    style={{
                      height: `${pct}%`,
                      background:
                        pct > 80
                          ? 'linear-gradient(0deg, #ef4444, #f87171)'
                          : pct > 50
                          ? 'linear-gradient(0deg, #f59e0b, #fbbf24)'
                          : 'linear-gradient(0deg, #10b981, #34d399)',
                    }}
                  />
                </div>
                <span className="text-[9px] text-slate-500 font-mono">R{i + 1}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
