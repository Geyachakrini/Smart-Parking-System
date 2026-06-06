import { X, Clock, MapPin, DollarSign, Check } from 'lucide-react';
import { VehicleMetadata, calculateFare } from '../lib/parkingEngine';

interface VehicleExitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  vehicleMetadata: VehicleMetadata | null;
  slotId: string | null;
}

export default function VehicleExitModal({
  isOpen,
  onClose,
  onConfirm,
  vehicleMetadata,
  slotId,
}: VehicleExitModalProps) {
  if (!isOpen || !vehicleMetadata || !slotId) return null;

  const now = new Date().toISOString();
  const { duration, fare } = calculateFare(vehicleMetadata.entryTime, now, vehicleMetadata.type);

  const entryDate = new Date(vehicleMetadata.entryTime);
  const exitDate = new Date(now);

  const formatTime = (date: Date) => {
    return date.toLocaleString('en-IN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-slate-900/95 border border-slate-800/60 rounded-xl shadow-2xl max-w-md w-full">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/40">
          <h2 className="text-lg font-semibold text-emerald-300 tracking-wide">
            Parking Invoice
          </h2>
          <button
            onClick={onClose}
            className="text-slate-500 hover:text-slate-300 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* Vehicle Info Card */}
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4 space-y-2">
            <div className="flex justify-between items-start">
              <span className="text-xs text-slate-400 uppercase tracking-wider">
                Vehicle No.
              </span>
              <span className="text-sm font-mono font-bold text-cyan-300">
                {vehicleMetadata.licensePlate}
              </span>
            </div>
            <div className="flex justify-between items-start">
              <span className="text-xs text-slate-400 uppercase tracking-wider">
                Category
              </span>
              <span className="text-sm font-medium text-emerald-300 capitalize">
                {vehicleMetadata.type === 'two-wheeler' ? '2-Wheeler' : '4-Wheeler'}
              </span>
            </div>
            <div className="flex justify-between items-start">
              <span className="text-xs text-slate-400 uppercase tracking-wider">
                Vehicle
              </span>
              <span className="text-sm text-slate-300">
                {vehicleMetadata.company} {vehicleMetadata.model}
              </span>
            </div>
          </div>

          {/* Timeline Card */}
          <div className="space-y-2.5">
            <div className="flex gap-3">
              <div className="flex flex-col items-center">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/50 border border-emerald-400/50" />
                <div className="w-0.5 h-8 bg-slate-700/50" />
              </div>
              <div className="flex-1 pt-0.5">
                <span className="text-xs text-slate-400 uppercase tracking-wider">Entry Time</span>
                <p className="text-sm text-slate-300 font-mono">{formatTime(entryDate)}</p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="flex flex-col items-center">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500/50 border border-red-400/50" />
              </div>
              <div className="flex-1 pt-0.5">
                <span className="text-xs text-slate-400 uppercase tracking-wider">Exit Time</span>
                <p className="text-sm text-slate-300 font-mono">{formatTime(exitDate)}</p>
              </div>
            </div>
          </div>

          {/* Duration & Fare */}
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-400">
                <Clock size={14} />
                <span className="text-xs uppercase tracking-wider">Duration</span>
              </div>
              <span className="text-sm font-mono font-bold text-cyan-300">
                {duration} {duration === 1 ? 'hour' : 'hours'}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-400">
                <MapPin size={14} />
                <span className="text-xs uppercase tracking-wider">Slot</span>
              </div>
              <span className="text-sm font-mono text-slate-300">
                {slotId.replace('slot-', 'R').replace('-', 'C')}
              </span>
            </div>

            <div className="border-t border-slate-700/50 pt-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-400">
                <DollarSign size={14} />
                <span className="text-xs uppercase tracking-wider font-medium">Total Fare</span>
              </div>
              <span className="text-lg font-bold text-emerald-300">₹{fare}</span>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex gap-3 pt-2">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-lg border border-slate-700/50 text-slate-300 hover:bg-slate-800/50 transition-colors font-medium text-sm"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 hover:bg-emerald-500/30 transition-colors font-medium text-sm"
            >
              <Check size={16} />
              Confirm & Release
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
