import { useState, useCallback, useMemo } from 'react';
import { ParkingCircle, Cpu, LogOut } from 'lucide-react';
import { useAuth } from './contexts/AuthContext';
import { DashboardProvider, useDashboard, ParkingSession } from './contexts/DashboardContext';
import LandingPage from './pages/LandingPage';
import ParkingMap from './components/ParkingMap';
import ControlPanel from './components/ControlPanel';
import StatsSidebar from './components/StatsSidebar';
import NotificationToast from './components/NotificationToast';
import VehicleEntryModal from './components/VehicleEntryModal';
import VehicleExitModal from './components/VehicleExitModal';
import {
  ParkingSlot,
  Graph,
  initializeSlots,
  buildGraph,
  findNearestFreeSlot,
  getEntranceForZone,
  dijkstra,
  VehicleType,
  generateVehicleId,
} from './lib/parkingEngine';

function DashboardContent() {
  const { userProfile, signOut } = useAuth();
  const {
    slots,
    queue,
    selectedSlot,
    highlightedPath,
    updateSlot,
    addToQueue,
    removeFromQueue,
    setSelectedSlot,
    setHighlightedPath,
    addActiveSession,
    removeActiveSession,
  } = useDashboard();

  const [notification, setNotification] = useState<string | null>(null);
  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [exitModalOpen, setExitModalOpen] = useState(false);

  const graph = useMemo(() => buildGraph(slots), [slots]);

  // Derive the zone of the currently selected slot for modal pre-fill
  const selectedSlotZone = useMemo((): VehicleType | null => {
    if (!selectedSlot) return null;
    const slot = slots.get(selectedSlot);
    return slot?.zone ?? null;
  }, [selectedSlot, slots]);

  const handleSlotClick = useCallback(
    (slotId: string) => {
      setSelectedSlot(slotId);
      const slot = slots.get(slotId);
      if (!slot) return;
      const entrance = getEntranceForZone(slot.zone);
      const result = dijkstra(graph, entrance, slotId);
      setHighlightedPath(result.path);
    },
    [graph, slots, setSelectedSlot, setHighlightedPath]
  );

  const handleDeselect = useCallback(() => {
    setSelectedSlot(null);
    setHighlightedPath([]);
  }, [setSelectedSlot, setHighlightedPath]);

  const handleVehicleEntry = useCallback(
    (data: {
      vehicleType: VehicleType;
      company: string;
      model: string;
      licensePlate: string;
    }) => {
      const nearest = findNearestFreeSlot(slots, data.vehicleType);

      if (!nearest) {
        const session: ParkingSession = {
          id: generateVehicleId(),
          vehicleId: generateVehicleId(),
          slotId: '',
          vehicleMetadata: {
            vehicleId: generateVehicleId(),
            type: data.vehicleType,
            company: data.company,
            model: data.model,
            licensePlate: data.licensePlate,
            entryTime: new Date().toISOString(),
            exitTime: null,
          },
          status: 'active',
        };
        addToQueue(session);
        setNotification(
          `${data.licensePlate} added to queue — no ${data.vehicleType === 'two-wheeler' ? '2-wheeler' : '4-wheeler'} slots available`
        );
        setEntryModalOpen(false);
        return;
      }

      const vehicleId = generateVehicleId();
      const session: ParkingSession = {
        id: vehicleId,
        vehicleId,
        slotId: nearest.id,
        vehicleMetadata: {
          vehicleId,
          type: data.vehicleType,
          company: data.company,
          model: data.model,
          licensePlate: data.licensePlate,
          entryTime: new Date().toISOString(),
          exitTime: null,
        },
        status: 'active',
      };

      updateSlot(nearest.id, { status: 'occupied', vehicleMetadata: session.vehicleMetadata });
      addActiveSession(session);

      const entrance = getEntranceForZone(data.vehicleType);
      const result = dijkstra(graph, entrance, nearest.id);
      setHighlightedPath(result.path);
      setSelectedSlot(nearest.id);

      setNotification(
        `${data.licensePlate} → ${data.vehicleType === 'two-wheeler' ? '2W' : '4W'} slot ${nearest.zoneRow}-${nearest.zoneCol} (dist: ${result.distance})`
      );
      setEntryModalOpen(false);
    },
    [slots, graph, updateSlot, addActiveSession, addToQueue, setHighlightedPath, setSelectedSlot]
  );

  const handleVehicleExit = useCallback(
    (session: ParkingSession) => {
      if (!selectedSlot) return;

      updateSlot(selectedSlot, { status: 'free', vehicleMetadata: null });
      removeActiveSession(session.id);
      setHighlightedPath([]);
      setSelectedSlot(null);
      setExitModalOpen(false);

      setNotification(`${session.vehicleMetadata.licensePlate} exited — slot released`);

      // Auto-assign from queue for the same vehicle type
      const queueForType = queue.filter(
        (q) => q.vehicleMetadata.type === session.vehicleMetadata.type
      );
      if (queueForType.length > 0) {
        const nextSession = queueForType[0];
        // Re-read latest slots state — find fresh nearest after the slot was freed
        const nearest = findNearestFreeSlot(slots, nextSession.vehicleMetadata.type);
        if (nearest) {
          removeFromQueue(nextSession.id);
          const updatedSession: ParkingSession = {
            ...nextSession,
            slotId: nearest.id,
            vehicleMetadata: {
              ...nextSession.vehicleMetadata,
              entryTime: new Date().toISOString(),
            },
          };
          updateSlot(nearest.id, { status: 'occupied', vehicleMetadata: updatedSession.vehicleMetadata });
          addActiveSession(updatedSession);
          setNotification(`${updatedSession.vehicleMetadata.licensePlate} auto-assigned from queue`);
        }
      }
    },
    [selectedSlot, slots, queue, updateSlot, removeActiveSession, removeFromQueue, addActiveSession, setHighlightedPath, setSelectedSlot]
  );

  const clearNotification = useCallback(() => setNotification(null), []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-slate-800/80 bg-slate-900/50 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-400/30 shadow-[0_0_12px_rgba(34,211,238,0.15)]">
            <ParkingCircle size={24} className="text-cyan-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-100">SmartPark</h1>
            <p className="text-[11px] text-slate-500 tracking-wider uppercase">
              Parking Management System
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-sm font-medium text-slate-200">{userProfile?.full_name}</p>
            <p className="text-xs text-slate-500">{userProfile?.email}</p>
          </div>
          <button
            onClick={signOut}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-500/15 border border-red-400/40 text-red-300 hover:bg-red-500/25 transition-colors text-sm font-medium"
          >
            <LogOut size={16} />
            Sign Out
          </button>
        </div>
      </header>

      {/* Main */}
      <div className="flex-1 flex overflow-hidden">
        <main className="flex-1 p-5 overflow-auto">
          <div className="bg-slate-900/40 border border-slate-800/60 rounded-xl p-5 h-full shadow-xl">
            <ParkingMap
              slots={slots}
              graph={graph}
              selectedSlot={selectedSlot}
              highlightedPath={highlightedPath}
              onSlotClick={handleSlotClick}
              onDeselect={handleDeselect}
            />
          </div>
        </main>

        <aside className="w-96 border-l border-slate-800/60 bg-slate-900/30 flex flex-col overflow-y-auto">
          <div className="p-6 border-b border-slate-800/40">
            <ControlPanel
              slots={slots}
              graph={graph}
              queue={queue}
              selectedSlot={selectedSlot}
              highlightedPath={highlightedPath}
              onOpenEntryModal={() => setEntryModalOpen(true)}
              onOpenExitModal={() => setExitModalOpen(true)}
              onSelectSlot={setSelectedSlot}
              onHighlightPath={setHighlightedPath}
              onNotification={setNotification}
            />
          </div>
          <div className="p-6 flex-1">
            <StatsSidebar slots={slots} queue={queue} />
          </div>
        </aside>
      </div>

      {/* Footer */}
      <footer className="flex items-center justify-center gap-2 px-6 py-3 border-t border-slate-800/60 bg-slate-900/30">
        <Cpu size={14} className="text-cyan-500/50" />
        <span className="text-[11px] text-slate-600 tracking-wider">
          Dijkstra Zone-Routing &bull; Dual Entrance &bull; FIFO Queue &bull; Dynamic Fare
        </span>
      </footer>

      {/* Modals */}
      <VehicleEntryModal
        isOpen={entryModalOpen}
        onClose={() => setEntryModalOpen(false)}
        onSubmit={handleVehicleEntry}
        preselectedType={selectedSlotZone}
      />

      {selectedSlot && (
        <VehicleExitModal
          isOpen={exitModalOpen}
          onClose={() => setExitModalOpen(false)}
          onConfirm={() => {
            const slot = slots.get(selectedSlot);
            if (slot?.vehicleMetadata) {
              handleVehicleExit({
                id: slot.vehicleMetadata.vehicleId,
                vehicleId: slot.vehicleMetadata.vehicleId,
                slotId: selectedSlot,
                vehicleMetadata: slot.vehicleMetadata,
                status: 'active',
              });
            }
          }}
          vehicleMetadata={slots.get(selectedSlot)?.vehicleMetadata ?? null}
          slotId={selectedSlot}
        />
      )}

      <NotificationToast message={notification} onDone={clearNotification} />
    </div>
  );
}

export default function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 rounded-lg bg-cyan-500/20 border border-cyan-400/30 mx-auto mb-4 animate-pulse" />
          <p className="text-slate-400">Loading SmartPark...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LandingPage />;
  }

  return <Dashboard />;
}

// Stable wrapper — slots/graph are created once via useState lazy initializer
function Dashboard() {
  const [initialSlots] = useState(initializeSlots);
  const [initialGraph] = useState(() => buildGraph(initialSlots));
  return (
    <DashboardProvider initialSlots={initialSlots} initialGraph={initialGraph}>
      <DashboardContent />
    </DashboardProvider>
  );
}
