import { useState } from 'react';
import { Download, Smartphone } from 'lucide-react';
import { usePWAInstall } from '@/src/hooks/usePWAInstall';
import { Modal } from '@/src/components/ui/Modal';
import { Button } from '@/src/components/ui/Button';
import { useToast } from '@/src/contexts/ToastContext';

interface PWAInstallButtonProps {
  variant?: 'header' | 'card';
}

export function PWAInstallButton({ variant = 'header' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const { showToast } = useToast();

  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        showToast({
          type: 'success',
          title: 'Planify terpasang',
          description: 'Aplikasi sekarang dapat diakses langsung dari layar utama perangkat Anda.',
        });
      }
      return;
    }
    setShowGuideModal(true);
  };

  if (variant === 'card') {
    return (
      <>
        <Button variant="primary" onClick={handleInstallClick}>
          <Download className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
          {isInstallable ? 'Pasang Planify' : 'Cara Pasang Aplikasi'}
        </Button>

        <InstallGuideModal
          open={showGuideModal}
          onClose={() => setShowGuideModal(false)}
          isIOS={isIOS}
        />
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#783B4B]/30 dark:border-[#783B4B]/70 bg-[#783B4B]/8 dark:bg-[#783B4B]/30 px-3.5 py-2 text-xs font-medium text-[#783B4B] dark:text-[#F7F3EF] hover:bg-[#783B4B] hover:text-[#F7F3EF] transition-colors whitespace-nowrap shrink-0"
      >
        <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{isInstallable ? 'Pasang App' : 'Pasang PWA'}</span>
      </button>

      <InstallGuideModal
        open={showGuideModal}
        onClose={() => setShowGuideModal(false)}
        isIOS={isIOS}
      />
    </>
  );
}

function InstallGuideModal({
  open,
  onClose,
  isIOS,
}: {
  open: boolean;
  onClose: () => void;
  isIOS: boolean;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Pasang Planify di Perangkat"
      description="Gunakan Planify layaknya aplikasi native Android atau Desktop."
    >
      <div className="space-y-4 text-sm text-[#29242A]/85 dark:text-[#F7F3EF]/85">
        <div className="flex items-start gap-3 rounded-xl border border-[#29242A]/12 dark:border-[#F7F3EF]/14 bg-white dark:bg-[#221D23] p-4">
          <Smartphone className="h-5 w-5 text-[#783B4B] dark:text-[#F7F3EF] shrink-0 mt-0.5" aria-hidden="true" />
          {isIOS ? (
            <ol className="list-decimal pl-4 space-y-1.5 leading-relaxed">
              <li>Ketuk tombol <strong>Bagikan (Share)</strong> pada bilah Safari.</li>
              <li>Gulir ke bawah dan pilih <strong>Tambahkan ke Layar Utama</strong>.</li>
              <li>Ketuk <strong>Tambah</strong> untuk meluncurkan Planify dalam mode layar penuh.</li>
            </ol>
          ) : (
            <ol className="list-decimal pl-4 space-y-1.5 leading-relaxed">
              <li>Buka menu peramban (ikon tiga titik di Chrome Android / Desktop).</li>
              <li>Pilih <strong>Tambahkan ke layar utama</strong> atau <strong>Instal Planify</strong>.</li>
              <li>Konfirmasi pemasangan untuk membuka Planify dari app drawer Anda.</li>
            </ol>
          )}
        </div>

        <Button variant="secondary" fullWidth onClick={onClose}>
          Mengerti
        </Button>
      </div>
    </Modal>
  );
}
