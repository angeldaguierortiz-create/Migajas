import React, { useState } from 'react';
import { ArrowRight, Calculator, Cookie, PiggyBank } from 'lucide-react';
import { MigajaCard } from './MigajaPrimitives';

interface OnboardingPage {
  stepTitle: string;
  description: string;
  highlightPill: string;
  icon: React.FC<{ className?: string }>;
  showFullLogo?: boolean;
}

const PAGES: OnboardingPage[] = [
  {
    stepTitle: '1. Qué cuesta',
    description:
      'Escribe tus recetas con tazas o cucharadas. Migaja calcula el costo exacto en $ y Bs. según la tasa BCV del día.',
    highlightPill: 'Tasa BCV siempre al día',
    icon: Calculator,
    showFullLogo: true,
  },
  {
    stepTitle: '2. Cuánto rinde',
    description:
      '¿Te pidieron el doble de galletas? Escala cualquier tanda en un toque y descuenta los ingredientes de tu almacén.',
    highlightPill: 'Escalador x0.5 · x1 · x2 · x3',
    icon: Cookie,
  },
  {
    stepTitle: '3. Cuánto ganas',
    description:
      'Separa el pago por tu mano de obra de la ganancia real de tu negocio. Agrega tus insumos y crea tu primera receta.',
    highlightPill: '¡Todo listo en 30 segundos!',
    icon: PiggyBank,
  },
];

interface OnboardingScreenProps {
  onFinish: () => void;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  onFinish,
}) => {
  const [pageIndex, setPageIndex] = useState(0);
  const page = PAGES[pageIndex];
  const Icon = page.icon;
  const isLastPage = pageIndex === PAGES.length - 1;

  return (
    <div className="min-h-screen bg-[#FBF8F3] flex justify-center pt-safe pb-safe">
      <div className="w-full max-w-[560px] min-h-screen flex flex-col justify-between px-5 py-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img
              src="/assets/aistudio/migaja_ico__1__45850884.png"
              alt="Galleta Migaja"
              className="w-8 h-8 object-contain"
            />
            <span className="font-display text-lg font-semibold text-[#4A2511]">
              Bienvenido a Migaja
            </span>
          </div>
          <button
            type="button"
            onClick={onFinish}
            data-testid="onboarding_skip_button"
            className="px-3 py-2 min-h-[44px] text-sm font-bold text-[#7A523B] hover:text-[#4A2511] cursor-pointer"
          >
            Saltar
          </button>
        </div>

        {/* Center Card */}
        <div className="my-auto py-4">
          <MigajaCard containerColor="#FFFFFF">
            <div className="flex flex-col items-center text-center py-4 px-2 gap-4">
              {page.showFullLogo ? (
                <img
                  src="/assets/aistudio/migaja_logo_8a0a2b89.png"
                  alt="Migaja Desserts Factory"
                  className="w-40 h-40 rounded-2xl object-contain"
                />
              ) : (
                <div className="w-28 h-28 rounded-full bg-[#F5EDE0] border-2 border-[#4A2511] flex items-center justify-center">
                  <img
                    src="/assets/aistudio/migaja_ico__1__45850884.png"
                    alt="Galleta Migaja"
                    className="w-[72px] h-[72px] object-contain"
                  />
                </div>
              )}

              <div
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#4A2511]/30 ${
                  pageIndex === 2
                    ? 'bg-[#16A34A]/15'
                    : 'bg-[#E5A96F]/35'
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${
                    pageIndex === 2 ? 'text-[#16A34A]' : 'text-[#C67D3B]'
                  }`}
                />
                <span className="text-xs font-semibold text-[#4A2511]">
                  {page.highlightPill}
                </span>
              </div>

              <h1 className="font-display text-2xl font-bold text-[#4A2511]">
                {page.stepTitle}
              </h1>

              <p className="text-[15px] text-[#7A523B] leading-relaxed">
                {page.description}
              </p>
            </div>
          </MigajaCard>
        </div>

        {/* Indicators + CTA */}
        <div className="flex flex-col items-center gap-4 pb-2">
          <div className="flex items-center gap-2">
            {PAGES.map((_, idx) => {
              const active = idx === pageIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Paso ${idx + 1}`}
                  onClick={() => setPageIndex(idx)}
                  className={`h-2.5 rounded-full transition-all duration-200 cursor-pointer ${
                    active ? 'w-6.5 bg-[#4A2511]' : 'w-2.5 bg-[#E5A96F]'
                  }`}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              if (isLastPage) {
                onFinish();
              } else {
                setPageIndex((p) => p + 1);
              }
            }}
            data-testid={
              isLastPage ? 'onboarding_start_button' : 'onboarding_next_button'
            }
            className="w-full h-[54px] rounded-2xl bg-[#4A2511] text-white font-bold text-base inline-flex items-center justify-center gap-2 hover:bg-[#3A1C0D] active:scale-[0.99] transition-all cursor-pointer"
          >
            <span>{isLastPage ? 'Empezar a hornear' : 'Siguiente'}</span>
            {isLastPage ? (
              <Cookie className="w-5 h-5" />
            ) : (
              <ArrowRight className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
