import { useState, useEffect } from 'react';
import { X, Bike, Car, AlertCircle } from 'lucide-react';
import { VehicleType } from '../lib/parkingEngine';

interface VehicleEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    vehicleType: VehicleType;
    company: string;
    model: string;
    licensePlate: string;
  }) => void;
  preselectedType?: VehicleType | null;
}

export default function VehicleEntryModal({
  isOpen,
  onClose,
  onSubmit,
  preselectedType,
}: VehicleEntryModalProps) {
  const [vehicleType, setVehicleType] = useState<VehicleType>(
    preselectedType ?? 'four-wheeler'
  );
  const [company, setCompany] = useState('');
  const [model, setModel] = useState('');
  const [licensePlate, setLicensePlate] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Sync vehicle type whenever the preselected type changes (e.g. user clicks a different zone slot)
  useEffect(() => {
    if (preselectedType) {
      setVehicleType(preselectedType);
    }
  }, [preselectedType, isOpen]);

  const isTypeLocked = Boolean(preselectedType);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!company.trim()) { setError('Please enter vehicle company'); return; }
    if (!model.trim()) { setError('Please enter vehicle model'); return; }
    if (!licensePlate.trim()) { setError('Please enter license plate number'); return; }

    onSubmit({
      vehicleType,
      company: company.trim(),
      model: model.trim(),
      licensePlate: licensePlate.trim().toUpperCase(),
    });

    setCompany('');
    setModel('');
    setLicensePlate('');
    setError(null);
  };

  if (!isOpen) return null;

  const isTwoWheeler = vehicleType === 'two-wheeler';

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-slate-900/95 border border-slate-800/60 rounded-xl shadow-2xl max-w-md w-full">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/40">
          <div className="flex items-center gap-2">
            {isTwoWheeler ? (
              <Bike size={18} className="text-orange-400" />
            ) : (
              <Car size={18} className="text-blue-400" />
            )}
            <h2 className="text-lg font-semibold text-cyan-300 tracking-wide">
              Vehicle Entry
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-slate-500 hover:text-slate-300 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Vehicle Type — locked to the clicked zone, with a visual indicator */}
          <div>
            <label className="block text-xs text-slate-400 uppercase tracking-wider mb-3">
              Vehicle Type
              {isTypeLocked && (
                <span className="ml-2 text-[10px] text-emerald-400/80 normal-case tracking-normal">
                  (auto-detected from selected zone)
                </span>
              )}
            </label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => !isTypeLocked && setVehicleType('two-wheeler')}
                disabled={isTypeLocked && vehicleType !== 'two-wheeler'}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 transition-all ${
                  vehicleType === 'two-wheeler'
                    ? 'bg-orange-500/20 border-orange-400/60 text-orange-300 shadow-[0_0_12px_rgba(249,115,22,0.2)]'
                    : isTypeLocked
                    ? 'bg-slate-800/20 border-slate-700/30 text-slate-600 cursor-not-allowed opacity-40'
                    : 'bg-slate-800/50 border-slate-700/50 text-slate-400 hover:border-slate-600/50 cursor-pointer'
                }`}
              >
                <Bike size={18} />
                <span className="text-sm font-medium">Two-Wheeler</span>
              </button>
              <button
                type="button"
                onClick={() => !isTypeLocked && setVehicleType('four-wheeler')}
                disabled={isTypeLocked && vehicleType !== 'four-wheeler'}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 transition-all ${
                  vehicleType === 'four-wheeler'
                    ? 'bg-blue-500/20 border-blue-400/60 text-blue-300 shadow-[0_0_12px_rgba(59,130,246,0.2)]'
                    : isTypeLocked
                    ? 'bg-slate-800/20 border-slate-700/30 text-slate-600 cursor-not-allowed opacity-40'
                    : 'bg-slate-800/50 border-slate-700/50 text-slate-400 hover:border-slate-600/50 cursor-pointer'
                }`}
              >
                <Car size={18} />
                <span className="text-sm font-medium">Four-Wheeler</span>
              </button>
            </div>
          </div>

          {/* Company */}
          <div>
            <label className="block text-xs text-slate-400 uppercase tracking-wider mb-2">
              Company
            </label>
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder={isTwoWheeler ? 'e.g., Royal Enfield, Honda' : 'e.g., Tata, Maruti, Hyundai'}
              className="w-full bg-slate-800/50 border border-slate-700/50 rounded-lg px-4 py-2.5 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400/50 focus:ring-1 focus:ring-cyan-400/30 transition-all"
            />
          </div>

          {/* Model */}
          <div>
            <label className="block text-xs text-slate-400 uppercase tracking-wider mb-2">
              Model
            </label>
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder={isTwoWheeler ? 'e.g., Bullet, Splendor, Activa' : 'e.g., Nexon, Baleno, Creta'}
              className="w-full bg-slate-800/50 border border-slate-700/50 rounded-lg px-4 py-2.5 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400/50 focus:ring-1 focus:ring-cyan-400/30 transition-all"
            />
          </div>

          {/* License Plate */}
          <div>
            <label className="block text-xs text-slate-400 uppercase tracking-wider mb-2">
              License Plate Number
            </label>
            <input
              type="text"
              value={licensePlate}
              onChange={(e) => setLicensePlate(e.target.value)}
              placeholder="e.g., MH-01-AB-1234"
              className="w-full bg-slate-800/50 border border-slate-700/50 rounded-lg px-4 py-2.5 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400/50 focus:ring-1 focus:ring-cyan-400/30 transition-all font-mono uppercase"
            />
          </div>

          {/* Error */}
          {error && (
            <div className="flex gap-2 px-3 py-2.5 rounded-lg bg-red-500/10 border border-red-500/30">
              <AlertCircle size={16} className="text-red-400 flex-shrink-0 mt-0.5" />
              <span className="text-sm text-red-200">{error}</span>
            </div>
          )}

          {/* Buttons */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-lg border border-slate-700/50 text-slate-300 hover:bg-slate-800/50 transition-colors font-medium text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2.5 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 hover:bg-cyan-500/30 transition-colors font-medium text-sm"
            >
              Confirm Entry
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
