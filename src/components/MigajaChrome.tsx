import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Calculator,
  Cloud,
  Cookie,
  Home,
  BookOpen,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  ShoppingBag,
  Wallet,
  X,
  LogOut,
  User as UserIcon,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { CurrencyFormatter } from '../domain/currencyFormatter';
import { MigajaTab } from '../types/migaja';
import { MigajaCard, PWAInstallButton } from './MigajaPrimitives';

interface MigajaTopBarProps {
  bcvRate: number;
  isSyncingBcv: boolean;
  isManualOverride: boolean;
  user: User | null;
  isCloudMode: boolean;
  onEditBcvClick: () => void;
  onOpenAccountClick: () => void;
}

export const MigajaTopBar: React.FC<MigajaTopBarProps> = ({
  bcvRate,
  isSyncingBcv,
  isManualOverride,
  user,
  isCloudMode,
  onEditBcvClick,
  onOpenAccountClick,
}) => {
  return (
    <header className="sticky top-0 z-30 w-full bg-[#FBF8F3] border-b border-[#4A2511]/15 pt-safe">
      <div className="flex items-center justify-between gap-2 px-4 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/assets/aistudio/migaja_ico__1__45850884.png"
            alt="Logo de galleta Migaja"
            className="w-9 h-9 object-contain shrink-0"
          />
          <div className="min-w-0">
            <div className="font-display text-xl font-semibold text-[#4A2511] leading-none truncate">
              Migaja
            </div>
            <div className="text-[10px] font-semibold tracking-[1.2px] text-[#C67D3B] uppercase mt-0.5 truncate">
              DESSERTS FACTORY
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onEditBcvClick}
            data-testid="bcv_rate_pill"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] rounded-full border-[1.5px] border-[#4A2511] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isManualOverride
                ? 'bg-[#FEF3C7]'
                : 'bg-[#F5EDE0] hover:bg-[#E5A96F]/25'
            }`}
          >
            {isSyncingBcv ? (
              <RefreshCw className="w-3.5 h-3.5 text-[#C67D3B] animate-spin shrink-0" />
            ) : (
              <ArrowLeftRight
                className={`w-3.5 h-3.5 shrink-0 ${
                  isManualOverride ? 'text-[#D97706]' : 'text-[#C67D3B]'
                }`}
              />
            )}
            <span className="text-xs font-bold text-[#4A2511] tabular-nums">
              {CurrencyFormatter.formatBcvRate(bcvRate)}
            </span>
            <Pencil className="w-3 h-3 text-[#7A523B] shrink-0" />
          </button>

          <button
            type="button"
            onClick={onOpenAccountClick}
            aria-label="Cuenta y sincronización"
            data-testid="account_button"
            className="w-10 h-10 rounded-full border-[1.5px] border-[#4A2511] bg-[#FFFFFF] flex items-center justify-center overflow-hidden hover:bg-[#F5EDE0] transition-colors cursor-pointer shrink-0"
          >
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Cuenta'}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <UserIcon
                className={`w-4 h-4 ${
                  isCloudMode ? 'text-[#16A34A]' : 'text-[#4A2511]'
                }`}
              />
            )}
          </button>
        </div>
      </div>
    </header>
  );
};

interface BcvRateEditDialogProps {
  open: boolean;
  currentRate: number;
  isManualOverride: boolean;
  lastSyncTimestamp: number | null;
  isSyncing: boolean;
  syncError: string | null;
  onSyncOfficial: () => void;
  onDismiss: () => void;
  onConfirmManual: (newRate: number) => void;
}

export const BcvRateEditDialog: React.FC<BcvRateEditDialogProps> = ({
  open,
  currentRate,
  isManualOverride,
  lastSyncTimestamp,
  isSyncing,
  syncError,
  onSyncOfficial,
  onDismiss,
  onConfirmManual,
}) => {
  const [input, setInput] = useState(currentRate.toFixed(2));

  useEffect(() => {
    if (open) {
      setInput(currentRate.toFixed(2));
    }
  }, [open, currentRate]);

  if (!open) return null;

  const parsed = Number(input.replace(',', '.'));
  const isValid = !Number.isNaN(parsed) && Number.isFinite(parsed) && parsed > 0;

  const statusText = isManualOverride
    ? 'Modo manual activo · Toca sincronizar para volver al BCV oficial'
    : lastSyncTimestamp !== null
    ? `BCV oficial · Actualizado ${CurrencyFormatter.formatDateTime(lastSyncTimestamp)}`
    : 'Sincroniza automáticamente al abrir o escribe una tasa';

  const statusStyle = isManualOverride
    ? 'bg-[#FEF3C7] border-[#D97706]'
    : lastSyncTimestamp !== null
    ? 'bg-[#DCFCE7] border-[#16A34A]'
    : 'bg-[#F5EDE0] border-[#4A2511]/35';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#FFFFFF] border-[1.5px] border-[#4A2511] p-5 shadow-xl">
        <div className="flex items-center gap-2 mb-3">
          <ArrowLeftRight className="w-5 h-5 text-[#C67D3B]" />
          <h2 className="font-display text-lg font-semibold text-[#4A2511]">
            Tasa BCV del día
          </h2>
        </div>

        <div className="space-y-3">
          <div className={`rounded-xl border px-3 py-2 text-xs font-semibold text-[#4A2511] ${statusStyle}`}>
            {statusText}
          </div>

          <button
            type="button"
            onClick={onSyncOfficial}
            disabled={isSyncing}
            data-testid="bcv_sync_official_button"
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#4A2511] px-4 py-2.5 text-sm font-bold text-[#4A2511] hover:bg-[#F5EDE0] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>
              {isSyncing ? 'Consultando BCV oficial...' : 'Sincronizar BCV oficial'}
            </span>
          </button>

          {syncError && (
            <p className="text-xs font-medium text-[#DC2626]">{syncError}</p>
          )}

          <p className="text-xs text-[#7A523B] leading-relaxed">
            También puedes escribir otra tasa manualmente. Tus movimientos ya registrados conservan su tasa original.
          </p>

          <div>
            <label className="block text-xs font-semibold text-[#7A523B] mb-1">
              Tasa manual (Bs. por 1 USD)
            </label>
            <div className="flex items-center rounded-xl border-[1.5px] border-[#4A2511]/40 focus-within:border-[#4A2511] bg-white px-3 py-2.5">
              <span className="text-sm font-semibold text-[#7A523B] mr-1.5">Bs.</span>
              <input
                type="text"
                inputMode="decimal"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                data-testid="bcv_rate_input"
                className="w-full text-sm font-semibold text-[#4A2511] outline-none bg-transparent tabular-nums"
              />
            </div>
            {!isValid && (
              <p className="text-xs text-[#DC2626] mt-1">
                Ingresa un monto válido mayor a 0.
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 mt-5">
          <button
            type="button"
            onClick={onDismiss}
            className="px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold text-[#7A523B] hover:bg-[#F5EDE0] cursor-pointer"
          >
            Cerrar
          </button>
          <button
            type="button"
            disabled={!isValid || isSyncing}
            onClick={() => isValid && onConfirmManual(parsed)}
            data-testid="bcv_save_button"
            className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#4A2511] text-white text-sm font-bold disabled:opacity-50 cursor-pointer"
          >
            Guardar manual
          </button>
        </div>
      </div>
    </div>
  );
};

interface MigajaBottomBarWithFabProps {
  currentTab: MigajaTab;
  onTabSelected: (tab: MigajaTab) => void;
  onCenterFabClick: () => void;
}

export const MigajaBottomBarWithFab: React.FC<MigajaBottomBarWithFabProps> = ({
  currentTab,
  onTabSelected,
  onCenterFabClick,
}) => {
  const navItem = (
    tab: MigajaTab,
    label: string,
    IconComponent: React.FC<{ className?: string; strokeWidth?: number }>
  ) => {
    const selected = currentTab === tab;
    return (
      <button
        type="button"
        onClick={() => onTabSelected(tab)}
        data-testid={`nav_tab_${tab.toLowerCase()}`}
        className="flex flex-col items-center justify-center min-w-[56px] min-h-[48px] px-2 py-1 rounded-xl cursor-pointer transition-colors"
      >
        <div
          className={`px-3 py-1 rounded-full transition-colors ${
            selected ? 'bg-[#E5A96F]/35' : 'bg-transparent'
          }`}
        >
          <IconComponent
            className={`w-5 h-5 ${selected ? 'text-[#4A2511]' : 'text-[#7A523B]'}`}
            strokeWidth={selected ? 2.4 : 1.9}
          />
        </div>
        <span
          className={`text-[11px] leading-tight mt-0.5 ${
            selected ? 'font-bold text-[#4A2511]' : 'font-medium text-[#7A523B]'
          }`}
        >
          {label}
        </span>
      </button>
    );
  };

  return (
    <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[560px] z-30">
      <div className="relative bg-[#FFFFFF] border-t border-[#4A2511]/20 shadow-[0_-4px_16px_rgba(74,37,17,0.08)] pb-safe">
        <div className="h-[68px] flex items-center justify-around px-1">
          {navItem(MigajaTab.HOME, 'Inicio', Home)}
          {navItem(MigajaTab.RECIPES, 'Recetas', BookOpen)}

          <div className="w-16 shrink-0" aria-hidden="true" />

          {navItem(MigajaTab.PANTRY, 'Almacén', Package)}
          {navItem(MigajaTab.CASH, 'Caja', Wallet)}
        </div>

        <button
          type="button"
          onClick={onCenterFabClick}
          aria-label="Acción rápida"
          data-testid="center_quick_action_fab"
          className="absolute left-1/2 -translate-x-1/2 -top-[22px] w-[58px] h-[58px] rounded-full bg-[#4A2511] text-white border-[3px] border-[#E5A96F] shadow-lg flex items-center justify-center hover:bg-[#3A1C0D] active:scale-95 transition-transform cursor-pointer"
        >
          <Plus className="w-7 h-7" strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
};

interface QuickActionBottomSheetProps {
  open: boolean;
  onDismiss: () => void;
  onQuoteOrder: () => void;
  onBakeBatch: () => void;
  onBuyIngredient: () => void;
  onRecordCash: () => void;
}

export const QuickActionBottomSheet: React.FC<QuickActionBottomSheetProps> = ({
  open,
  onDismiss,
  onQuoteOrder,
  onBakeBatch,
  onBuyIngredient,
  onRecordCash,
}) => {
  if (!open) return null;

  const actions = [
    {
      icon: Cookie,
      title: 'Hornear tanda',
      subtitle: 'Elige una receta, escala unidades y descuenta insumos',
      accentBg: 'bg-[#E5A96F]',
      tag: 'quick_action_bake',
      onClick: () => {
        onDismiss();
        onBakeBatch();
      },
    },
    {
      icon: ShoppingBag,
      title: 'Comprar insumo',
      subtitle: 'Repón stock en tu almacén y actualiza su costo real',
      accentBg: 'bg-[#C67D3B]/25',
      tag: 'quick_action_buy',
      onClick: () => {
        onDismiss();
        onBuyIngredient();
      },
    },
    {
      icon: Wallet,
      title: 'Registrar venta o gasto',
      subtitle: 'Suma ingresos por pedidos o gastos de empaque y gas',
      accentBg: 'bg-[#F5EDE0]',
      tag: 'quick_action_cash',
      onClick: () => {
        onDismiss();
        onRecordCash();
      },
    },
    {
      icon: Calculator,
      title: 'Cotizar o escalar pedido',
      subtitle: 'Calcula peso total, ingredientes y costo para un pedido',
      accentBg: 'bg-[#DCFCE7]',
      tag: 'quick_action_quote',
      onClick: () => {
        onDismiss();
        onQuoteOrder();
      },
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px]"
      onClick={onDismiss}
    >
      <div
        className="w-full max-w-[560px] max-h-[85vh] overflow-y-auto rounded-t-3xl bg-[#FBF8F3] border-t-[1.5px] border-x-[1.5px] border-[#4A2511] px-5 pt-3 pb-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 rounded-full bg-[#4A2511]/25 mx-auto mb-3.5" />
        <h2 className="font-display text-xl font-semibold text-[#4A2511] mb-3">
          ¿Qué vas a hacer hoy?
        </h2>

        <div className="space-y-2.5">
          {actions.map((act) => {
            const Icon = act.icon;
            return (
              <MigajaCard
                key={act.tag}
                onClick={act.onClick}
                testId={act.tag}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-11 h-11 rounded-full ${act.accentBg} border border-[#4A2511] flex items-center justify-center shrink-0`}
                  >
                    <Icon className="w-5 h-5 text-[#4A2511]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-base font-bold text-[#4A2511]">
                      {act.title}
                    </div>
                    <div className="text-xs text-[#7A523B] mt-0.5 leading-snug">
                      {act.subtitle}
                    </div>
                  </div>
                </div>
              </MigajaCard>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface AccountDialogProps {
  open: boolean;
  onDismiss: () => void;
  user: User | null;
  isCloudMode: boolean;
  isFirebaseAvailable: boolean;
  isSigningIn: boolean;
  authError: string | null;
  onSignInGoogle: () => void;
  onSignOut: () => void;
}

export const AccountDialog: React.FC<AccountDialogProps> = ({
  open,
  onDismiss,
  user,
  isCloudMode,
  isFirebaseAvailable,
  isSigningIn,
  authError,
  onSignInGoogle,
  onSignOut,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onDismiss}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[#FFFFFF] border-[1.5px] border-[#4A2511] p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Cloud className="w-5 h-5 text-[#C67D3B]" />
            <h2 className="font-display text-lg font-semibold text-[#4A2511]">
              Cuenta y Sincronización
            </h2>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Cerrar"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#7A523B] hover:bg-[#F5EDE0] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isCloudMode && user ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-[#DCFCE7] border border-[#16A34A]">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Usuario'}
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-full border border-[#4A2511] object-cover shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-full bg-white border border-[#4A2511] flex items-center justify-center shrink-0">
                  <UserIcon className="w-5 h-5 text-[#4A2511]" />
                </div>
              )}
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#4A2511] truncate">
                  {user.displayName || 'Cuenta de Google'}
                </div>
                <div className="text-xs text-[#7A523B] truncate">
                  {user.email}
                </div>
                <div className="text-[11px] font-semibold text-[#16A34A] mt-0.5">
                  Sincronizado en la nube (Firestore)
                </div>
              </div>
            </div>

            <PWAInstallButton />

            <button
              type="button"
              onClick={onSignOut}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#DC2626] text-[#DC2626] text-sm font-bold hover:bg-[#FEE2E2] transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Cerrar sesión (volver a modo local)</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#F5EDE0] border border-[#4A2511]/30 p-3 text-xs text-[#4A2511] leading-relaxed">
              <strong className="block mb-1">Modo local activo</strong>
              Tus recetas y movimientos se guardan en este navegador. Inicia sesión con Google para guardar y sincronizar tu negocio en la nube entre iPhone, Android y web.
            </div>

            {isFirebaseAvailable ? (
              <button
                type="button"
                disabled={isSigningIn}
                onClick={onSignInGoogle}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#4A2511] text-white text-sm font-bold hover:bg-[#3A1C0D] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Cloud className="w-4 h-4" />
                <span>
                  {isSigningIn
                    ? 'Conectando con Google...'
                    : 'Iniciar sesión con Google'}
                </span>
              </button>
            ) : (
              <p className="text-xs text-[#7A523B]">
                Firebase aún no está configurado en este entorno; funcionando con respaldo local automático.
              </p>
            )}

            {authError && (
              <p className="text-xs font-semibold text-[#DC2626]">{authError}</p>
            )}

            <PWAInstallButton />
          </div>
        )}

        <div className="mt-4 pt-3 border-t border-[#E4D5C3] text-center">
          <p className="text-[11px] text-[#7A523B] leading-snug">
            Migaja — Desserts Factory · © 2026 Angel D. Ortiz · Todos los derechos reservados
          </p>
        </div>
      </div>
    </div>
  );
};
