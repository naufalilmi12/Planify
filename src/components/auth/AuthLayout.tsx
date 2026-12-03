import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { AlertCircle, Check } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { PWAInstallButton } from '@/src/components/pwa/PWAInstallButton';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  const prefersReducedMotion = useReducedMotion();
  const { connectionStatus, configError, retryConnection } = useAuth();

  return (
    <div className="min-h-dvh bg-[#F7F3EF] text-[#29242A] flex flex-col lg:grid lg:grid-cols-12">
      {/* Desktop Editorial Brand Panel */}
      <aside className="hidden lg:flex lg:col-span-5 xl:col-span-5 bg-[#29242A] text-[#F7F3EF] p-12 flex-col justify-between">
        <div className="flex items-center justify-between">
          <Link
            to="/onboarding"
            className="inline-flex items-center gap-3 text-[#F7F3EF] hover:opacity-90 transition-opacity"
          >
            <PlanifyMark />
            <span className="text-xl font-semibold tracking-tight">Planify</span>
          </Link>
        </div>

        <div className="space-y-8 max-w-md">
          <div className="space-y-4">
            <p className="text-xs font-medium tracking-wider uppercase text-[#F7F3EF]/60">
              All-in-One Life Management
            </p>
            <h2 className="text-4xl font-semibold tracking-tight leading-tight text-balance">
              Plan your life. Own your time.
            </h2>
            <p className="text-sm leading-relaxed text-[#F7F3EF]/75">
              Satu ruang kerja yang tenang untuk merancang hari, merawat kebiasaan, memantau
              kesehatan, menata catatan, dan mengevaluasi kemajuan pribadi Anda.
            </p>
          </div>

          <ul className="space-y-3 border-t border-[#F7F3EF]/12 pt-6 text-sm text-[#F7F3EF]/85">
            <li className="flex items-center gap-3">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#783B4B] text-[#F7F3EF] shrink-0">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span>Autentikasi terisolasi &amp; sinkronisasi Cloud Firestore</span>
            </li>
            <li className="flex items-center gap-3">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#783B4B] text-[#F7F3EF] shrink-0">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span>Responsif untuk Desktop dan Android melalui PWA</span>
            </li>
            <li className="flex items-center gap-3">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#783B4B] text-[#F7F3EF] shrink-0">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span>Desain terfokus tanpa gangguan visual</span>
            </li>
          </ul>
        </div>

        <p className="text-xs text-[#F7F3EF]/50">
          Planify Workspace · Plan your life. Own your time.
        </p>
      </aside>

      {/* Main Auth Column */}
      <main className="flex-1 lg:col-span-7 flex flex-col justify-between p-5 sm:p-8 lg:p-12">
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/onboarding"
            className="inline-flex lg:hidden items-center gap-2.5 text-[#29242A]"
          >
            <PlanifyMark />
            <span className="text-lg font-semibold tracking-tight">Planify</span>
          </Link>
          <div className="ml-auto">
            <PWAInstallButton variant="header" />
          </div>
        </div>

        <div className="my-auto py-6 flex justify-center">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-md space-y-6"
          >
            {(connectionStatus === 'unconfigured' || connectionStatus === 'offline') && (
              <div
                role="alert"
                className="rounded-xl border border-[#783B4B]/30 bg-[#783B4B]/8 p-4 text-xs text-[#29242A] space-y-2"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="h-4 w-4 text-[#783B4B] shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="font-semibold text-[#783B4B]">
                      {connectionStatus === 'unconfigured'
                        ? 'Konfigurasi Firebase Belum Lengkap'
                        : 'Koneksi Firestore Sedang Offline'}
                    </p>
                    <p className="leading-relaxed text-[#29242A]/80">
                      {connectionStatus === 'unconfigured'
                        ? configError ??
                          'Isi firebase-applet-config.json atau variabel VITE_FIREBASE_* di .env untuk mengaktifkan autentikasi.'
                        : 'Server Firestore tidak terjangkau saat ini. Periksa koneksi internet Anda lalu coba muat ulang koneksi.'}
                    </p>
                  </div>
                </div>
                {connectionStatus === 'offline' && (
                  <button
                    type="button"
                    onClick={retryConnection}
                    className="text-xs font-medium text-[#783B4B] underline underline-offset-4 hover:opacity-80"
                  >
                    Coba sambungkan ulang
                  </button>
                )}
              </div>
            )}

            <div className="rounded-2xl border border-[#29242A]/12 bg-white p-6 sm:p-8 space-y-6">
              <div className="space-y-1.5">
                <h1 className="text-2xl font-semibold tracking-tight text-[#29242A] text-balance">
                  {title}
                </h1>
                <p className="text-sm text-[#29242A]/68 leading-relaxed">{subtitle}</p>
              </div>

              {children}
            </div>

            {footer && <div className="text-center text-sm text-[#29242A]/72">{footer}</div>}
          </motion.div>
        </div>

        <p className="text-center lg:text-left text-xs text-[#29242A]/50">
          Plan your life. Own your time.
        </p>
      </main>
    </div>
  );
}

export function PlanifyMark({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="512" height="512" rx="128" fill="#783B4B" />
      <rect x="136" y="128" width="48" height="256" rx="16" fill="#F7F3EF" />
      <path
        d="M184 128H296C349.019 128 392 170.981 392 224C392 277.019 349.019 320 296 320H184V272H296C322.51 272 344 250.51 344 224C344 197.49 322.51 176 296 176H184V128Z"
        fill="#F7F3EF"
      />
      <circle cx="348" cy="364" r="24" fill="#F7F3EF" />
    </svg>
  );
}
