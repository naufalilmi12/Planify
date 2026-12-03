import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '@/src/hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 lg:bottom-5 left-4 z-40 flex items-center gap-2.5 rounded-xl bg-[#29242A] px-3.5 py-2.5 text-xs font-medium text-[#F7F3EF] border border-[#F7F3EF]/15"
    >
      <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>Mode Offline · Sinkronisasi tertunda hingga terhubung</span>
    </div>
  );
}
