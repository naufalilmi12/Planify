import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, CalendarCheck2, Compass, HeartPulse } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { Button } from '@/src/components/ui/Button';
import { PlanifyMark } from '@/src/components/auth/AuthLayout';
import { PWAInstallButton } from '@/src/components/pwa/PWAInstallButton';

interface OnboardingStep {
  index: string;
  title: string;
  headline: string;
  description: string;
  highlights: string[];
  icon: typeof CalendarCheck2;
}

const ONBOARDING_STEPS: OnboardingStep[] = [
  {
    index: '01',
    title: 'Planner & Ritme Harian',
    headline: 'Rancang hari tanpa kebisingan visual.',
    description:
      'Satukan daftar tugas, kalender, blok jadwal, dan pengingat penting dalam alur yang tenang serta mudah dipindai.',
    highlights: ['Tasks & Schedule', 'Calendar Overview', 'Smart Reminders'],
    icon: CalendarCheck2,
  },
  {
    index: '02',
    title: 'Kebiasaan & Tujuan Pribadi',
    headline: 'Bangun konsistensi langkah demi langkah.',
    description:
      'Pantau kebiasaan harian, tetapkan target bermakna dengan milestone terukur, dan tulis refleksi pribadi setiap hari.',
    highlights: ['Habit Tracker', 'Goals & Milestones', 'Private Journal'],
    icon: Compass,
  },
  {
    index: '03',
    title: 'Kesehatan, Arsip & Ulasan',
    headline: 'Satu ruang untuk tubuh, pikiran, dan evaluasi.',
    description:
      'Catat aktivitas fisik, jadwal latihan, pola tidur, catatan penting, serta ulasan mingguan dalam akun pribadi Anda.',
    highlights: ['Workout & Sleep', 'Notes & Checklists', 'Weekly & Monthly Review'],
    icon: HeartPulse,
  },
];

export function OnboardingPage() {
  const [stepIndex, setStepIndex] = useState(0);
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { user, authReady, completeOnboardingSession } = useAuth();

  if (authReady && user) {
    return <Navigate to={user.emailVerified ? '/dashboard' : '/verify-email'} replace />;
  }

  const currentStep = ONBOARDING_STEPS[stepIndex];
  const isLastStep = stepIndex === ONBOARDING_STEPS.length - 1;
  const StepIcon = currentStep.icon;

  const handleFinish = (target: '/login' | '/register') => {
    completeOnboardingSession();
    navigate(target);
  };

  const handleNext = () => {
    if (isLastStep) {
      handleFinish('/register');
      return;
    }
    setStepIndex((prev) => prev + 1);
  };

  return (
    <div className="min-h-dvh bg-[#F7F3EF] text-[#29242A] flex flex-col lg:grid lg:grid-cols-12">
      {/* Left Desktop Charcoal Showcase */}
      <div className="hidden lg:flex lg:col-span-6 bg-[#29242A] text-[#F7F3EF] p-12 flex-col justify-between">
        <div className="flex items-center gap-3">
          <PlanifyMark size={36} />
          <span className="text-xl font-semibold tracking-tight">Planify</span>
        </div>

        <div className="max-w-lg space-y-6">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#783B4B] text-[#F7F3EF]">
            <StepIcon className="h-7 w-7" aria-hidden="true" />
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep.index}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-4"
            >
              <p className="text-xs font-medium tracking-wider uppercase text-[#F7F3EF]/55 tabular-nums">
                {currentStep.index} / 03 — {currentStep.title}
              </p>
              <h2 className="text-4xl font-semibold tracking-tight leading-tight text-balance">
                {currentStep.headline}
              </h2>
              <p className="text-base leading-relaxed text-[#F7F3EF]/75">
                {currentStep.description}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        <p className="text-xs text-[#F7F3EF]/50">
          Plan your life. Own your time.
        </p>
      </div>

      {/* Right Interactive Onboarding Flow */}
      <div className="flex-1 lg:col-span-6 flex flex-col justify-between p-5 sm:p-8 lg:p-12">
        <header className="flex items-center justify-between gap-4">
          <div className="flex lg:hidden items-center gap-2.5">
            <PlanifyMark size={32} />
            <span className="text-lg font-semibold tracking-tight">Planify</span>
          </div>

          <div className="flex items-center gap-3 ml-auto">
            <PWAInstallButton variant="header" />
            <button
              type="button"
              onClick={() => handleFinish('/login')}
              className="min-h-[40px] px-3 text-sm font-medium text-[#29242A]/72 hover:text-[#29242A] transition-colors whitespace-nowrap shrink-0"
            >
              Lewati
            </button>
          </div>
        </header>

        <main className="my-auto py-8 mx-auto w-full max-w-md space-y-8">
          {/* Progress indicator bars */}
          <div className="flex items-center gap-2" role="tablist" aria-label="Tahap pengenalan">
            {ONBOARDING_STEPS.map((step, idx) => (
              <button
                key={step.index}
                type="button"
                role="tab"
                aria-selected={idx === stepIndex}
                aria-label={`Langkah ${idx + 1}: ${step.title}`}
                onClick={() => setStepIndex(idx)}
                className="flex-1 py-2 flex items-center"
              >
                <span
                  className={[
                    'block h-1.5 w-full rounded-full transition-colors duration-200',
                    idx === stepIndex
                      ? 'bg-[#783B4B]'
                      : idx < stepIndex
                        ? 'bg-[#29242A]/45'
                        : 'bg-[#29242A]/12',
                  ].join(' ')}
                />
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep.index}
              initial={prefersReducedMotion ? false : { opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, x: -14 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-2xl border border-[#29242A]/12 bg-white p-6 sm:p-8 space-y-6"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wide text-[#783B4B] tabular-nums">
                  {currentStep.index} · {currentStep.title}
                </span>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#783B4B]/10 text-[#783B4B] lg:hidden">
                  <StepIcon className="h-5 w-5" aria-hidden="true" />
                </div>
              </div>

              <div className="space-y-3">
                <h1 className="text-2xl font-semibold tracking-tight text-[#29242A] text-balance">
                  {currentStep.headline}
                </h1>
                <p className="text-sm leading-relaxed text-[#29242A]/72">
                  {currentStep.description}
                </p>
              </div>

              <div className="border-t border-[#29242A]/10 pt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#29242A]/70">
                {currentStep.highlights.map((item, idx) => (
                  <span key={item} className="inline-flex items-center gap-2">
                    <span>{item}</span>
                    {idx < currentStep.highlights.length - 1 && (
                      <span aria-hidden="true" className="text-[#29242A]/30">
                        ·
                      </span>
                    )}
                  </span>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="space-y-3">
            <Button variant="primary" fullWidth onClick={handleNext}>
              <span>{isLastStep ? 'Buat Akun Planify' : 'Lanjutkan'}</span>
              <ArrowRight className="h-4 w-4 inline ml-1.5" aria-hidden="true" />
            </Button>

            <Button variant="outline" fullWidth onClick={() => handleFinish('/login')}>
              Sudah punya akun? Masuk
            </Button>
          </div>
        </main>

        <footer className="text-center lg:text-left text-xs text-[#29242A]/50">
          Planify · Ruang terpadu untuk produktivitas, kebiasaan, kesehatan, dan refleksi pribadi.
        </footer>
      </div>
    </div>
  );
}
