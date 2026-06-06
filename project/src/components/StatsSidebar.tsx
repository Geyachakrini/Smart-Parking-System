import { Car, Layers, Users, Activity } from 'lucide-react';
import { ParkingSlot } from '../lib/parkingEngine';

interface StatsSidebarProps {
  slots: Map<string, ParkingSlot>;
  queue: string[];
}

export default function StatsSidebar({ slots, queue }: StatsSidebarProps) {
  const totalSlots = slots.size;
  const occupiedSlots = Array.from(slots.values()).filter(
    (s) => s.status === 'occupied'
  ).length;
  const freeSlots = totalSlots - occupiedSlots;
  const queueLength = queue.length;

  const stats = [
    {
      label: 'Total Slots',
      value: totalSlots,
      icon: Layers,
      color: 'text-cyan-400',
      bgColor: 'bg-cyan-500/10',
      borderColor: 'border-cyan-500/20',
    },
    {
      label: 'Occupied',
      value: occupiedSlots,
      icon: Car,
      color: 'text-red-400',
      bgColor: 'bg-red-500/10',
      borderColor: 'border-red-500/20',
    },
    {
      label: 'Available',
      value: freeSlots,
      icon: Activity,
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10',
      borderColor: 'border-emerald-500/20',
    },
    {
      label: 'In Queue',
      value: queueLength,
      icon: Users,
      color: 'text-amber-400',
      bgColor: 'bg-amber-500/10',
      borderColor: 'border-amber-500/20',
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-lg font-semibold text-cyan-300 tracking-wide">
        Live Stats
      </h2>

      <div className="flex flex-col gap-4">
        {stats.map((stat, i) => (
          <div
            key={stat.label}
            className={`
              flex items-center gap-3 px-4 rounded-lg
              ${stat.bgColor} border ${stat.borderColor}
              transition-all duration-300
              ${i === stats.length - 1 ? 'py-5' : 'py-3'}
            `}
          >
            <stat.icon size={20} className={stat.color} />
            <div className="flex-1">
              <div className="text-[11px] text-slate-400 uppercase tracking-wider">
                {stat.label}
              </div>
              <div className={`text-xl font-bold ${stat.color} tabular-nums`}>
                {stat.value}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
