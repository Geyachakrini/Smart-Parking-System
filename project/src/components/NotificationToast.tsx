import { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';

interface NotificationToastProps {
  message: string | null;
  onDone: () => void;
}

export default function NotificationToast({
  message,
  onDone,
}: NotificationToastProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (message) {
      setVisible(true);
      const timer = setTimeout(() => {
        setVisible(false);
        setTimeout(onDone, 300);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [message, onDone]);

  if (!message) return null;

  return (
    <div
      className={`
        fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-lg
        bg-slate-800/95 border border-cyan-400/30 backdrop-blur-sm
        shadow-[0_0_20px_rgba(34,211,238,0.15)]
        transition-all duration-300
        ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'}
      `}
    >
      <Bell size={16} className="text-cyan-400" />
      <span className="text-sm text-slate-200">{message}</span>
    </div>
  );
}
