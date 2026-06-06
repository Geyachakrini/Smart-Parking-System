import { createContext, useContext, useState, ReactNode } from 'react';
import {
  ParkingSlot,
  Graph,
  VehicleMetadata,
  VehicleType,
} from '../lib/parkingEngine';

export interface ParkingSession {
  id: string;
  vehicleId: string;
  slotId: string;
  vehicleMetadata: VehicleMetadata;
  status: 'active' | 'completed';
}

interface DashboardContextType {
  slots: Map<string, ParkingSlot>;
  graph: Graph;
  queue: ParkingSession[];
  selectedSlot: string | null;
  highlightedPath: string[];
  activeSessions: Map<string, ParkingSession>;
  updateSlot: (slotId: string, updates: Partial<ParkingSlot>) => void;
  updateGraph: (newGraph: Graph) => void;
  addToQueue: (session: ParkingSession) => void;
  removeFromQueue: (sessionId: string) => void;
  setSelectedSlot: (slotId: string | null) => void;
  setHighlightedPath: (path: string[]) => void;
  addActiveSession: (session: ParkingSession) => void;
  removeActiveSession: (sessionId: string) => void;
  getQueueForVehicleType: (vehicleType: VehicleType) => ParkingSession[];
}

const DashboardContext = createContext<DashboardContextType | undefined>(undefined);

export function DashboardProvider({
  children,
  initialSlots,
  initialGraph,
}: {
  children: ReactNode;
  initialSlots: Map<string, ParkingSlot>;
  initialGraph: Graph;
}) {
  const [slots, setSlots] = useState(initialSlots);
  const [graph, setGraph] = useState(initialGraph);
  const [queue, setQueue] = useState<ParkingSession[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [highlightedPath, setHighlightedPath] = useState<string[]>([]);
  const [activeSessions, setActiveSessions] = useState<Map<string, ParkingSession>>(
    new Map()
  );

  const updateSlot = (slotId: string, updates: Partial<ParkingSlot>) => {
    setSlots((prev) => {
      const next = new Map(prev);
      const slot = next.get(slotId);
      if (slot) {
        next.set(slotId, { ...slot, ...updates });
      }
      return next;
    });
  };

  const updateGraph = (newGraph: Graph) => {
    setGraph(newGraph);
  };

  const addToQueue = (session: ParkingSession) => {
    setQueue((prev) => [...prev, session]);
  };

  const removeFromQueue = (sessionId: string) => {
    setQueue((prev) => prev.filter((s) => s.id !== sessionId));
  };

  const addActiveSession = (session: ParkingSession) => {
    setActiveSessions((prev) => {
      const next = new Map(prev);
      next.set(session.id, session);
      return next;
    });
  };

  const removeActiveSession = (sessionId: string) => {
    setActiveSessions((prev) => {
      const next = new Map(prev);
      next.delete(sessionId);
      return next;
    });
  };

  const getQueueForVehicleType = (vehicleType: VehicleType): ParkingSession[] => {
    return queue.filter((s) => s.vehicleMetadata.type === vehicleType);
  };

  return (
    <DashboardContext.Provider
      value={{
        slots,
        graph,
        queue,
        selectedSlot,
        highlightedPath,
        activeSessions,
        updateSlot,
        updateGraph,
        addToQueue,
        removeFromQueue,
        setSelectedSlot,
        setHighlightedPath,
        addActiveSession,
        removeActiveSession,
        getQueueForVehicleType,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const context = useContext(DashboardContext);
  if (!context) {
    throw new Error('useDashboard must be used within DashboardProvider');
  }
  return context;
}
