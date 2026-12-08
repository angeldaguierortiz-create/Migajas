import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { CurrencyFormatter } from '../domain/currencyFormatter';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface DualCurrencyAmountProps {
  amountUsd: number;
  bcvRate: number;
  usdClassName?: string;
  bsClassName?: string;
  align?: 'left' | 'center' | 'right';
  className?: string;
}

export const DualCurrencyAmount: React.FC<DualCurrencyAmountProps> = ({
  amountUsd,
  bcvRate,
  usdClassName = 'text-xl text-[#4A2511]',
  bsClassName = 'text-xs text-[#7A523B]',
  align = 'left',
  className = '',
}) => {
  const alignClass =
    align === 'right'
      ? 'items-end text-right'
      : align === 'center'
      ? 'items-center text-center'
      : 'items-start text-left';

  return (
    <div className={`flex flex-col tabular-nums ${alignClass} ${className}`}>
      <span className={`font-bold leading-tight truncate ${usdClassName}`}>
        {CurrencyFormatter.formatUsd(amountUsd)}
      </span>
      <span className={`font-medium leading-tight truncate mt-0.5 ${bsClassName}`}>
        {CurrencyFormatter.formatBs(amountUsd, bcvRate)}
      </span>
    </div>
  );
};

interface MigajaCardProps {
  children: React.ReactNode;
  className?: string;
  containerColor?: string;
  borderColor?: string;
  onClick?: () => void;
  testId?: string;
}

export const MigajaCard: React.FC<MigajaCardProps> = ({
  children,
  className = '',
  containerColor = '#FFFFFF',
  borderColor = '#4A2511',
  onClick,
  testId,
}) => {
  const interactiveClasses = onClick
    ? 'cursor-pointer active:scale-[0.99] transition-transform duration-150 hover:shadow-md text-left w-full'
    : 'w-full';

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        data-testid={testId}
        style={{ backgroundColor: containerColor, borderColor }}
        className={`rounded-2xl border-[1.5px] p-4 shadow-[0_2px_6px_rgba(74,37,17,0.06)] ${interactiveClasses} ${className}`}
      >
        {children}
      </button>
    );
  }

  return (
    <div
      data-testid={testId}
      style={{ backgroundColor: containerColor, borderColor }}
      className={`rounded-2xl border-[1.5px] p-4 shadow-[0_2px_6px_rgba(74,37,17,0.06)] ${interactiveClasses} ${className}`}
    >
      {children}
    </div>
  );
};

interface CookieEmptyStateProps {
  title: string;
  subtitle: string;
  actionLabel?: string;
  onActionClick?: () => void;
}

export const CookieEmptyState: React.FC<CookieEmptyStateProps> = ({
  title,
  subtitle,
  actionLabel,
  onActionClick,
}) => {
  return (
    <MigajaCard borderColor="rgba(74,37,17,0.4)" containerColor="#FFFFFF">
      <div className="flex flex-col items-center text-center py-3 gap-2.5">
        <img
          src="/assets/aistudio/migaja_ico__1__45850884.png"
          alt="Galleta Migaja"
          className="w-16 h-16 object-contain"
        />
        <h3 className="font-display text-lg font-semibold text-[#4A2511]">
          {title}
        </h3>
        <p className="text-sm text-[#7A523B] max-w-sm leading-relaxed">
          {subtitle}
        </p>
        {actionLabel && onActionClick && (
          <button
            type="button"
            onClick={onActionClick}
            className="mt-1 px-4 py-2.5 min-h-[44px] rounded-xl border-[1.5px] border-[#4A2511] text-[#4A2511] text-sm font-semibold hover:bg-[#F5EDE0] transition-colors cursor-pointer"
          >
            {actionLabel}
          </button>
        )}
      </div>
    </MigajaCard>
  );
};

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({
  compact = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={
          compact
            ? 'inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-full bg-[#4A2511] text-white text-xs font-bold hover:bg-[#3A1C0D] transition-colors cursor-pointer whitespace-nowrap shrink-0'
            : 'w-full inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] rounded-2xl bg-[#4A2511] text-white text-sm font-bold hover:bg-[#3A1C0D] transition-colors cursor-pointer'
        }
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{compact ? 'Instalar' : 'Instalar Migaja en este dispositivo'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            compact
              ? 'inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-full bg-[#F5EDE0] border-[1.5px] border-[#4A2511] text-[#4A2511] text-xs font-bold hover:bg-[#E5A96F]/25 transition-colors cursor-pointer whitespace-nowrap shrink-0'
              : 'w-full inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] rounded-2xl bg-[#F5EDE0] border-[1.5px] border-[#4A2511] text-[#4A2511] text-sm font-bold hover:bg-[#E5A96F]/25 transition-colors cursor-pointer'
          }
        >
          <Share className="w-4 h-4 shrink-0" />
          <span>{compact ? 'Instalar' : 'Cómo instalar en iPhone / iPad'}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-[#FFFFFF] border-[1.5px] border-[#4A2511] p-5 shadow-xl">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-display text-lg font-bold text-[#4A2511]">
                  Instalar en iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Cerrar"
                  className="w-9 h-9 flex items-center justify-center rounded-full text-[#7A523B] hover:bg-[#F5EDE0] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="text-sm text-[#7A523B] space-y-2 my-3 list-decimal list-inside">
                <li>
                  Toca el botón <strong className="text-[#4A2511]">Compartir</strong> en la barra de Safari.
                </li>
                <li>
                  Desliza y selecciona <strong className="text-[#4A2511]">Agregar a inicio</strong>.
                </li>
                <li>
                  Confirma con <strong className="text-[#4A2511]">Agregar</strong> para usar Migaja en pantalla completa.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2.5 min-h-[44px] rounded-xl bg-[#4A2511] text-white text-sm font-bold cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-[#FEF3C7] border border-[#D97706] px-3.5 py-1.5 text-xs font-semibold text-[#4A2511] shadow-md">
      <span>Sin conexión — usando datos guardados</span>
    </div>
  );
};
