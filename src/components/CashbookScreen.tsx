import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  ChefHat,
  Package,
  Plus,
  ReceiptText,
  Star,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { MigajaUiState } from '../context/MigajaContext';
import { CurrencyFormatter } from '../domain/currencyFormatter';
import { RecipeCostBreakdown } from '../domain/recipeCostCalculator';
import { CashEntryType } from '../types/migaja';
import {
  CookieEmptyState,
  DualCurrencyAmount,
  MigajaCard,
} from './MigajaPrimitives';

interface CashbookScreenProps {
  uiState: MigajaUiState;
  onOpenRecordSale: () => void;
  onOpenRecordExpense: () => void;
  onDeleteEntry: (id: string) => void;
}

export const CashbookScreen: React.FC<CashbookScreenProps> = ({
  uiState,
  onOpenRecordSale,
  onOpenRecordExpense,
  onDeleteEntry,
}) => {
  const bcvRate = uiState.prefs.bcvRate;

  return (
    <div className="px-4 pt-4 pb-28 space-y-3.5">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#4A2511]">
          Caja y Métricas
        </h1>
        <p className="text-[13px] text-[#7A523B] mt-0.5">
          Separa lo que gana tu negocio de tu pago por trabajo
        </p>
      </div>

      {/* Balance claro: Ventas vs Gastos = Ganancia neta */}
      <MigajaCard>
        <h2 className="text-base font-bold text-[#4A2511]">
          Balance de tu negocio
        </h2>

        <div className="flex items-start justify-between gap-2 mt-3">
          <div>
            <span className="text-[11px] font-medium text-[#7A523B]">
              Ventas totales
            </span>
            <DualCurrencyAmount
              amountUsd={uiState.totalSalesUsd}
              bcvRate={bcvRate}
              usdClassName="text-lg text-[#16A34A]"
              bsClassName="text-[11px] text-[#7A523B]"
            />
          </div>
          <div className="text-right">
            <span className="text-[11px] font-medium text-[#7A523B]">
              Gastos (Insumos + Extras)
            </span>
            <DualCurrencyAmount
              amountUsd={uiState.totalExpensesUsd}
              bcvRate={bcvRate}
              usdClassName="text-lg text-[#DC2626]"
              bsClassName="text-[11px] text-[#7A523B]"
              align="right"
            />
          </div>
        </div>

        <div className="my-3 border-t border-[#E4D5C3]" />

        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-base font-bold text-[#4A2511]">
              Ganancia neta
            </div>
            <div className="text-xs text-[#7A523B]">
              Ventas menos compras y gastos
            </div>
          </div>
          <DualCurrencyAmount
            amountUsd={uiState.netCashProfitUsd}
            bcvRate={bcvRate}
            usdClassName={`text-2xl ${
              uiState.netCashProfitUsd >= 0
                ? 'text-[#16A34A]'
                : 'text-[#DC2626]'
            }`}
            bsClassName="text-xs text-[#7A523B]"
            align="right"
          />
        </div>
      </MigajaCard>

      {/* Mano de obra acumulada separada */}
      <MigajaCard containerColor="#F5EDE0" borderColor="#C67D3B">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <div className="w-[42px] h-[42px] rounded-full bg-[#E5A96F]/40 border border-[#4A2511] flex items-center justify-center shrink-0">
              <ChefHat className="w-5 h-5 text-[#4A2511]" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#4A2511]">
                Mano de obra acumulada
              </div>
              <div className="text-xs text-[#7A523B] leading-snug">
                Pago por tu trabajo al hornear (aparte de la ganancia)
              </div>
            </div>
          </div>
          <DualCurrencyAmount
            amountUsd={uiState.accumulatedLaborUsd}
            bcvRate={bcvRate}
            usdClassName="text-[19px] text-[#C67D3B]"
            bsClassName="text-[11px] text-[#7A523B]"
            align="right"
          />
        </div>
      </MigajaCard>

      {/* Botones rápidos */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onOpenRecordSale}
          data-testid="cash_add_sale_button"
          className="h-12 rounded-2xl bg-[#16A34A] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#15803D] cursor-pointer"
        >
          <Banknote className="w-[18px] h-[18px]" />
          <span>Registrar venta</span>
        </button>
        <button
          type="button"
          onClick={onOpenRecordExpense}
          data-testid="cash_add_expense_button"
          className="h-12 rounded-2xl bg-[#4A2511] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#3A1C0D] cursor-pointer"
        >
          <Plus className="w-[18px] h-[18px]" />
          <span>Gasto extra</span>
        </button>
      </div>

      {/* 3 métricas clave visuales */}
      <h2 className="text-base font-bold text-[#4A2511] pt-1">
        3 métricas clave
      </h2>

      <div className="space-y-2.5">
        {/* 1. Receta más rentable */}
        <MigajaCard containerColor="#DCFCE7" borderColor="#16A34A">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <Star className="w-5 h-5 text-[#16A34A] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#7A523B]">
                  Receta más rentable
                </div>
                <div className="text-sm font-semibold text-[#4A2511] truncate">
                  {uiState.mostProfitableRecipe?.recipeName ??
                    'Crea una receta para medir'}
                </div>
              </div>
            </div>
            {uiState.mostProfitableRecipe && (
              <DualCurrencyAmount
                amountUsd={uiState.mostProfitableRecipe.estimatedProfitUsd}
                bcvRate={bcvRate}
                usdClassName="text-base text-[#16A34A]"
                bsClassName="text-[11px] text-[#7A523B]"
                align="right"
              />
            )}
          </div>
        </MigajaCard>

        {/* 2. Ingrediente en el que más gastas */}
        <MigajaCard>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <Package className="w-5 h-5 text-[#C67D3B] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#7A523B]">
                  {uiState.topSpentIngredient?.isEstimatedFromInventory
                    ? 'Insumo de mayor valor actual'
                    : 'Ingrediente en el que más gastas'}
                </div>
                <div className="text-sm font-semibold text-[#4A2511] truncate">
                  {uiState.topSpentIngredient?.ingredientName ??
                    'Sin compras registradas'}
                </div>
              </div>
            </div>
            {uiState.topSpentIngredient && (
              <DualCurrencyAmount
                amountUsd={uiState.topSpentIngredient.totalSpentUsd}
                bcvRate={bcvRate}
                usdClassName="text-base text-[#4A2511]"
                bsClassName="text-[11px] text-[#7A523B]"
                align="right"
              />
            )}
          </div>
        </MigajaCard>

        {/* 3. Alerta de margen por inflación */}
        <MigajaCard
          containerColor={uiState.priceIncreaseMetric ? '#FEF3C7' : '#FFFFFF'}
          borderColor={uiState.priceIncreaseMetric ? '#D97706' : '#16A34A'}
        >
          <div className="flex items-center gap-2.5">
            {uiState.priceIncreaseMetric ? (
              <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0" />
            ) : (
              <TrendingUp className="w-5 h-5 text-[#16A34A] shrink-0" />
            )}
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-[#7A523B]">
                Alerta de margen por inflación
              </div>
              <div className="text-sm font-semibold text-[#4A2511]">
                {uiState.priceIncreaseMetric
                  ? `${uiState.priceIncreaseMetric.ingredientName} subió +${Math.trunc(
                      uiState.priceIncreaseMetric.increasePercent
                    )}%${
                      uiState.priceIncreaseMetric.affectedRecipeName
                        ? ` (revisa ${uiState.priceIncreaseMetric.affectedRecipeName})`
                        : ''
                    }`
                  : 'Tus márgenes están saludables. Ningún insumo ha subido de precio.'}
              </div>
            </div>
          </div>
        </MigajaCard>
      </div>

      {/* Movimientos recientes */}
      <h2 className="text-base font-bold text-[#4A2511] pt-1">
        Movimientos recientes ({uiState.cashEntries.length})
      </h2>

      {uiState.cashEntries.length === 0 ? (
        <CookieEmptyState
          title="Tu caja está en blanco"
          subtitle="Registra tu primera venta de galletas o un gasto de empaques/gas usando los botones de arriba."
        />
      ) : (
        <div className="space-y-3">
          {uiState.cashEntries.map((entry) => {
            const color =
              entry.type === CashEntryType.SALE
                ? '#16A34A'
                : entry.type === CashEntryType.LABOR_ACCRUAL
                ? '#C67D3B'
                : '#DC2626';

            return (
              <MigajaCard key={entry.id}>
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-[38px] h-[38px] rounded-full flex items-center justify-center border shrink-0"
                    style={{
                      backgroundColor: `${color}22`,
                      borderColor: color,
                    }}
                  >
                    <ReceiptText className="w-[18px] h-[18px]" style={{ color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-[#4A2511] truncate">
                      {entry.title}
                    </div>
                    <div className="text-xs text-[#7A523B] truncate">
                      {entry.categoryLabel} ·{' '}
                      {CurrencyFormatter.formatDateTime(entry.timestamp)}
                    </div>
                    <div className="text-[11px] text-[#7A523B]">
                      BCV guardado: Bs. {entry.bcvRateSnapshot.toFixed(2)}
                    </div>
                  </div>
                  <DualCurrencyAmount
                    amountUsd={entry.amountUsd}
                    bcvRate={entry.bcvRateSnapshot}
                    usdClassName="text-base"
                    bsClassName="text-[11px] text-[#7A523B]"
                    align="right"
                  />
                  <button
                    type="button"
                    onClick={() => onDeleteEntry(entry.id)}
                    aria-label="Eliminar movimiento"
                    className="w-9 h-9 rounded-full flex items-center justify-center text-[#7A523B] hover:bg-[#FEE2E2] hover:text-[#DC2626] shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-[18px] h-[18px]" />
                  </button>
                </div>
              </MigajaCard>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ---------------------- Record Cash Dialog ---------------------- */

interface RecordCashDialogProps {
  open: boolean;
  initialIsSale: boolean;
  recipes: RecipeCostBreakdown[];
  bcvRate: number;
  onDismiss: () => void;
  onConfirm: (params: {
    type: CashEntryType;
    title: string;
    categoryLabel: string;
    amountUsd: number;
    recipeId: string | null;
    recipeNameSnapshot: string | null;
  }) => void;
}

export const RecordCashDialog: React.FC<RecordCashDialogProps> = ({
  open,
  initialIsSale,
  recipes,
  bcvRate,
  onDismiss,
  onConfirm,
}) => {
  const [isSale, setIsSale] = useState(initialIsSale);
  const [selectedRecipe, setSelectedRecipe] = useState<RecipeCostBreakdown | null>(
    recipes[0] ?? null
  );
  const [selectedExpenseCat, setSelectedExpenseCat] = useState('Empaques');
  const [titleText, setTitleText] = useState('');
  const [amountText, setAmountText] = useState('');
  const [inputInBs, setInputInBs] = useState(false);

  useEffect(() => {
    if (open) {
      setIsSale(initialIsSale);
      const firstRec = recipes[0] ?? null;
      setSelectedRecipe(firstRec);
      setSelectedExpenseCat('Empaques');
      setInputInBs(false);
      if (initialIsSale && firstRec) {
        setTitleText(`Venta: ${firstRec.recipeName}`);
        setAmountText(firstRec.suggestedBatchPriceUsd.toFixed(2));
      } else if (initialIsSale) {
        setTitleText('Venta de postres');
        setAmountText('5.00');
      } else {
        setTitleText('Compra de empaques');
        setAmountText('5.00');
      }
    }
  }, [open, initialIsSale, recipes]);

  if (!open) return null;

  const rawVal = Number(amountText.replace(',', '.')) || 0;
  const usdAmount = inputInBs ? rawVal / Math.max(1, bcvRate) : rawVal;
  const isValid = titleText.trim().length > 0 && usdAmount > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#FFFFFF] border-[1.5px] border-[#4A2511] p-5 shadow-xl">
        <h2 className="font-display text-lg font-semibold text-[#4A2511] mb-3">
          {isSale ? 'Registrar venta' : 'Registrar gasto extra'}
        </h2>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setIsSale(true);
                if (selectedRecipe) {
                  setTitleText(`Venta: ${selectedRecipe.recipeName}`);
                  setAmountText(
                    selectedRecipe.suggestedBatchPriceUsd.toFixed(2)
                  );
                  setInputInBs(false);
                } else {
                  setTitleText('Venta de postres');
                }
              }}
              className={`py-2 min-h-[40px] rounded-xl text-xs font-bold border-[1.5px] cursor-pointer ${
                isSale
                  ? 'border-[#16A34A] text-[#16A34A] bg-[#DCFCE7]/50'
                  : 'border-[#E4D5C3] text-[#7A523B]'
              }`}
            >
              Venta (+)
            </button>
            <button
              type="button"
              onClick={() => {
                setIsSale(false);
                setTitleText(`Gasto: ${selectedExpenseCat}`);
              }}
              className={`py-2 min-h-[40px] rounded-xl text-xs font-bold border-[1.5px] cursor-pointer ${
                !isSale
                  ? 'border-[#DC2626] text-[#DC2626] bg-[#FEE2E2]/50'
                  : 'border-[#E4D5C3] text-[#7A523B]'
              }`}
            >
              Gasto (-)
            </button>
          </div>

          {isSale && recipes.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {recipes.slice(0, 4).map((r) => {
                const active = selectedRecipe?.recipeId === r.recipeId;
                return (
                  <button
                    key={r.recipeId}
                    type="button"
                    onClick={() => {
                      setSelectedRecipe(r);
                      setTitleText(`Venta: ${r.recipeName}`);
                      const val = inputInBs
                        ? r.suggestedBatchPriceUsd * bcvRate
                        : r.suggestedBatchPriceUsd;
                      setAmountText(val.toFixed(2));
                    }}
                    className={`px-3 py-1.5 min-h-[34px] rounded-xl text-xs font-semibold border cursor-pointer max-w-full truncate ${
                      active
                        ? 'bg-[#4A2511] text-white border-[#4A2511]'
                        : 'bg-[#F5EDE0] text-[#4A2511] border-[#4A2511]/25'
                    }`}
                  >
                    {r.recipeName}
                  </button>
                );
              })}
            </div>
          ) : !isSale ? (
            <div className="flex flex-wrap gap-1.5">
              {['Empaques', 'Gas', 'Delivery', 'Electricidad', 'Otro'].map(
                (cat) => {
                  const active = selectedExpenseCat === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setSelectedExpenseCat(cat);
                        setTitleText(`Gasto: ${cat}`);
                      }}
                      className={`px-3 py-1.5 min-h-[34px] rounded-xl text-xs font-semibold border cursor-pointer ${
                        active
                          ? 'bg-[#4A2511] text-white border-[#4A2511]'
                          : 'bg-[#F5EDE0] text-[#4A2511] border-[#4A2511]/25'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                }
              )}
            </div>
          ) : null}

          <div>
            <label className="block text-xs font-semibold text-[#7A523B] mb-1">
              Descripción
            </label>
            <input
              type="text"
              value={titleText}
              onChange={(e) => setTitleText(e.target.value)}
              className="w-full rounded-xl border-[1.5px] border-[#4A2511]/40 px-3 py-2.5 text-sm text-[#4A2511] outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setInputInBs(false)}
              className={`py-2 min-h-[40px] rounded-xl text-xs font-bold border-[1.5px] cursor-pointer ${
                !inputInBs
                  ? 'border-[#4A2511] bg-[#F5EDE0] text-[#4A2511]'
                  : 'border-[#E4D5C3] text-[#7A523B]'
              }`}
            >
              Monto en $
            </button>
            <button
              type="button"
              onClick={() => setInputInBs(true)}
              className={`py-2 min-h-[40px] rounded-xl text-xs font-bold border-[1.5px] cursor-pointer ${
                inputInBs
                  ? 'border-[#4A2511] bg-[#F5EDE0] text-[#4A2511]'
                  : 'border-[#E4D5C3] text-[#7A523B]'
              }`}
            >
              Monto en Bs.
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#7A523B] mb-1">
              {inputInBs ? 'Monto en Bolívares' : 'Monto en Dólares'}
            </label>
            <div className="flex items-center rounded-xl border-[1.5px] border-[#4A2511]/40 px-3 py-2.5">
              <span className="text-sm font-semibold text-[#7A523B] mr-1.5">
                {inputInBs ? 'Bs.' : '$'}
              </span>
              <input
                type="text"
                inputMode="decimal"
                value={amountText}
                onChange={(e) => setAmountText(e.target.value)}
                className="w-full text-sm font-medium text-[#4A2511] outline-none tabular-nums"
              />
            </div>
            <p className="text-xs text-[#7A523B] mt-1">
              {inputInBs
                ? `Se guardará como ${CurrencyFormatter.formatUsd(
                    usdAmount
                  )} (BCV: Bs. ${bcvRate.toFixed(2)})`
                : `Equivale hoy a ${CurrencyFormatter.formatBs(
                    usdAmount,
                    bcvRate
                  )}`}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 mt-5">
          <button
            type="button"
            onClick={onDismiss}
            className="px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold text-[#7A523B] hover:bg-[#F5EDE0] cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={!isValid}
            onClick={() =>
              onConfirm({
                type: isSale ? CashEntryType.SALE : CashEntryType.EXTRA_EXPENSE,
                title: titleText,
                categoryLabel: isSale ? 'Venta' : selectedExpenseCat,
                amountUsd: usdAmount,
                recipeId: isSale ? selectedRecipe?.recipeId ?? null : null,
                recipeNameSnapshot: isSale
                  ? selectedRecipe?.recipeName ?? null
                  : null,
              })
            }
            data-testid="confirm_cash_entry_button"
            className="px-4 py-2.5 min-h-[44px] rounded-xl text-white text-sm font-bold disabled:opacity-50 cursor-pointer"
            style={{ backgroundColor: isSale ? '#16A34A' : '#4A2511' }}
          >
            Guardar
          </button>
        </div>
      </div>
    </div>
  );
};
