import React, { useEffect, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  Flame,
  Plus,
  ShoppingCart,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { MigajaUiState } from '../context/MigajaContext';
import { CurrencyFormatter } from '../domain/currencyFormatter';
import { UnitConverter } from '../domain/unitConverter';
import {
  Ingredient,
  IngredientKind,
  MOVEMENT_TYPE_LABELS,
  MovementType,
  PantryInputUnit,
} from '../types/migaja';
import {
  CookieEmptyState,
  DualCurrencyAmount,
  MigajaCard,
} from './MigajaPrimitives';
import { NewIngredientQuickDialog } from './RecipesScreens';

type PantrySubTab = 'STOCK' | 'HISTORY';
type StockFilter = 'ACTIVE' | 'ARCHIVED';

interface PantryScreenProps {
  uiState: MigajaUiState;
  onCreateIngredient: (params: {
    name: string;
    kind: IngredientKind;
    initialStockBase: number;
    minStockBase: number;
    packagePriceUsd: number;
    packageQuantityBase: number;
    recordCash: boolean;
  }) => void;
  onRestockIngredient: (ing: Ingredient) => void;
  onAdjustIngredient: (ing: Ingredient) => void;
  onArchiveIngredient: (ingredientId: string, isArchived: boolean) => void;
  onDeleteIngredient: (ingredientId: string) => void;
}

export const PantryScreen: React.FC<PantryScreenProps> = ({
  uiState,
  onCreateIngredient,
  onRestockIngredient,
  onAdjustIngredient,
  onArchiveIngredient,
  onDeleteIngredient,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<PantrySubTab>('STOCK');
  const [stockFilter, setStockFilter] = useState<StockFilter>('ACTIVE');
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [manageTarget, setManageTarget] = useState<Ingredient | null>(null);
  const bcvRate = uiState.prefs.bcvRate;

  const activeIngredients = uiState.ingredients.filter((i) => !i.isArchived);
  const archivedIngredients = uiState.ingredients.filter((i) => Boolean(i.isArchived));

  useEffect(() => {
    if (stockFilter === 'ARCHIVED' && archivedIngredients.length === 0) {
      setStockFilter('ACTIVE');
    }
  }, [stockFilter, archivedIngredients.length]);

  const displayedIngredients =
    stockFilter === 'ARCHIVED' ? archivedIngredients : activeIngredients;

  const getRecipesUsingIngredient = (ingredientId: string) =>
    uiState.rawRecipes.filter((r) =>
      r.items.some((it) => it.ingredient.id === ingredientId)
    );

  const manageTargetRecipes = manageTarget
    ? getRecipesUsingIngredient(manageTarget.id)
    : [];

  return (
    <div className="px-4 pt-4 pb-28 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold text-[#4A2511]">
            Almacén e Historial
          </h1>
          <p className="text-[13px] text-[#7A523B] mt-0.5">
            Registra por g, kg, ml o litros y controla salidas
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNewDialog(true)}
          data-testid="pantry_new_ingredient_button"
          className="inline-flex items-center gap-1 px-3.5 py-2.5 min-h-[44px] rounded-2xl bg-[#4A2511] text-white text-sm font-bold hover:bg-[#3A1C0D] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Plus className="w-[18px] h-[18px]" />
          <span>Insumo</span>
        </button>
      </div>

      {/* Interruptor superior Stock actual / Historial */}
      <div className="rounded-2xl bg-[#F5EDE0] border-[1.5px] border-[#4A2511] p-1 grid grid-cols-2 gap-1">
        {(
          [
            { key: 'STOCK', label: 'Stock actual' },
            { key: 'HISTORY', label: 'Historial' },
          ] as const
        ).map((tab) => {
          const selected = activeSubTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveSubTab(tab.key)}
              data-testid={`pantry_toggle_${tab.key.toLowerCase()}`}
              className={`py-2.5 min-h-[40px] rounded-xl text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                selected
                  ? 'bg-[#4A2511] text-white'
                  : 'text-[#4A2511] hover:bg-white/50'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeSubTab === 'STOCK' ? (
        <>
          <MigajaCard containerColor="#F5EDE0">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-[#7A523B]">
                  Valor total del almacén
                </div>
                <div className="text-xs text-[#C67D3B] mt-0.5 tabular-nums">
                  {activeIngredients.length} insumos activos
                  {archivedIngredients.length > 0
                    ? ` · ${archivedIngredients.length} archivado(s)`
                    : ''}
                </div>
              </div>
              <DualCurrencyAmount
                amountUsd={uiState.totalInventoryValueUsd}
                bcvRate={bcvRate}
                usdClassName="text-[22px] text-[#4A2511]"
                bsClassName="text-xs text-[#7A523B]"
                align="right"
              />
            </div>
          </MigajaCard>

          {archivedIngredients.length > 0 && (
            <div className="flex items-center gap-1.5 bg-[#F5EDE0] rounded-xl p-1 border border-[#4A2511]/25">
              <button
                type="button"
                onClick={() => setStockFilter('ACTIVE')}
                data-testid="pantry_filter_active"
                className={`flex-1 py-2 min-h-[40px] rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  stockFilter === 'ACTIVE'
                    ? 'bg-white text-[#4A2511] shadow-sm'
                    : 'text-[#7A523B] hover:text-[#4A2511]'
                }`}
              >
                Activos ({activeIngredients.length})
              </button>
              <button
                type="button"
                onClick={() => setStockFilter('ARCHIVED')}
                data-testid="pantry_filter_archived"
                className={`flex-1 py-2 min-h-[40px] rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  stockFilter === 'ARCHIVED'
                    ? 'bg-white text-[#4A2511] shadow-sm'
                    : 'text-[#7A523B] hover:text-[#4A2511]'
                }`}
              >
                Archivados ({archivedIngredients.length})
              </button>
            </div>
          )}

          {displayedIngredients.length === 0 ? (
            <CookieEmptyState
              title={
                stockFilter === 'ARCHIVED'
                  ? 'Sin insumos archivados'
                  : 'Almacén vacío'
              }
              subtitle={
                stockFilter === 'ARCHIVED'
                  ? 'Aquí aparecerán los insumos que decidas ocultar.'
                  : 'Agrega tus harinas, mantequilla, azúcar o empaques por g, kg, ml o litros. Si usas varias marcas, inclúyela en el nombre.'
              }
              actionLabel={
                stockFilter === 'ARCHIVED' ? undefined : 'Agregar insumo'
              }
              onActionClick={
                stockFilter === 'ARCHIVED'
                  ? undefined
                  : () => setShowNewDialog(true)
              }
            />
          ) : (
            <div className="space-y-3">
              {displayedIngredients.map((ing) => {
                const maxCap = Math.max(
                  1,
                  ing.capacityBase,
                  ing.minStockBase * 2.5
                );
                const progress = Math.min(
                  100,
                  Math.max(0, (ing.currentStockBase / maxCap) * 100)
                );
                const isOut = ing.currentStockBase <= 0.001;
                const isLow = ing.currentStockBase <= ing.minStockBase;
                const levelColor = isOut
                  ? '#DC2626'
                  : isLow
                  ? '#D97706'
                  : '#16A34A';
                const stockValueUsd =
                  ing.currentStockBase * ing.costPerBaseUnitUsd;
                const usedCount = getRecipesUsingIngredient(ing.id).length;

                const largeHint =
                  ing.currentStockBase >= 1000 &&
                  (ing.kind === IngredientKind.SOLID_G ||
                    ing.kind === IngredientKind.LIQUID_ML)
                    ? ` (${(ing.currentStockBase / 1000)
                        .toFixed(2)
                        .replace(/0+$/, '')
                        .replace(/\.$/, '')} ${
                        ing.kind === IngredientKind.SOLID_G ? 'kg' : 'L'
                      })`
                    : '';

                return (
                  <MigajaCard key={ing.id} testId={`pantry_item_${ing.id}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="text-base font-bold text-[#4A2511]">
                          {ing.name}
                        </div>
                        <div
                          className={`text-xs mt-0.5 tabular-nums ${
                            isLow && !ing.isArchived
                              ? 'font-bold'
                              : 'text-[#7A523B]'
                          }`}
                          style={
                            isLow && !ing.isArchived
                              ? { color: levelColor }
                              : undefined
                          }
                        >
                          Disponible:{' '}
                          {UnitConverter.formatBaseQuantity(
                            ing.currentStockBase,
                            ing.kind
                          )}
                          {largeHint} · Mín:{' '}
                          {UnitConverter.formatBaseQuantity(
                            ing.minStockBase,
                            ing.kind
                          )}
                        </div>
                      </div>
                      <DualCurrencyAmount
                        amountUsd={stockValueUsd}
                        bcvRate={bcvRate}
                        usdClassName="text-[15px] text-[#4A2511]"
                        bsClassName="text-[11px] text-[#7A523B]"
                        align="right"
                      />
                    </div>

                    <div className="w-full h-[9px] rounded-full bg-[#E4D5C3] overflow-hidden mt-2.5">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${progress}%`,
                          backgroundColor: ing.isArchived ? '#7A523B' : levelColor,
                        }}
                      />
                    </div>

                    {ing.isArchived ? (
                      <div className="flex items-center gap-2 mt-3">
                        <button
                          type="button"
                          onClick={() => onArchiveIngredient(ing.id, false)}
                          data-testid={`restore_btn_${ing.id}`}
                          className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#4A2511] text-white text-xs font-semibold px-3 py-2 hover:bg-[#3A1C0D] cursor-pointer"
                        >
                          <ArchiveRestore className="w-4 h-4" />
                          <span>Restaurar al almacén</span>
                        </button>
                        {usedCount === 0 && (
                          <button
                            type="button"
                            onClick={() => setManageTarget(ing)}
                            aria-label="Eliminar insumo"
                            data-testid={`manage_btn_${ing.id}`}
                            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl border-[1.2px] border-[#DC2626] text-[#DC2626] hover:bg-[#FEE2E2] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 mt-3">
                        <button
                          type="button"
                          onClick={() => onRestockIngredient(ing)}
                          data-testid={`restock_btn_${ing.id}`}
                          className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#4A2511] text-white text-xs font-semibold px-3 py-2 hover:bg-[#3A1C0D] cursor-pointer whitespace-nowrap"
                        >
                          <ShoppingCart className="w-4 h-4" />
                          <span>+ Reponer</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onAdjustIngredient(ing)}
                          data-testid={`adjust_btn_${ing.id}`}
                          className="min-h-[44px] inline-flex items-center justify-center gap-1 rounded-xl border-[1.2px] border-[#4A2511] text-[#4A2511] text-xs font-semibold px-3 py-2 hover:bg-[#F5EDE0] cursor-pointer whitespace-nowrap"
                        >
                          <SlidersHorizontal className="w-4 h-4" />
                          <span>Ajustar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setManageTarget(ing)}
                          aria-label={
                            usedCount > 0 ? 'Archivar insumo' : 'Eliminar insumo'
                          }
                          data-testid={`manage_btn_${ing.id}`}
                          className={`min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl border-[1.2px] cursor-pointer transition-colors ${
                            usedCount > 0
                              ? 'border-[#7A523B]/50 text-[#7A523B] hover:bg-[#F5EDE0]'
                              : 'border-[#DC2626]/60 text-[#DC2626] hover:bg-[#FEE2E2]'
                          }`}
                        >
                          {usedCount > 0 ? (
                            <Archive className="w-4 h-4" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    )}
                  </MigajaCard>
                );
              })}
            </div>
          )}
        </>
      ) : uiState.movements.length === 0 ? (
        <CookieEmptyState
          title="Sin movimientos todavía"
          subtitle="Cuando compres insumos u hornees una tanda, verás aquí cada entrada y salida con su tasa del día."
        />
      ) : (
        <div className="space-y-3">
          {uiState.movements.map((mov) => {
            const isIn = mov.quantityDeltaBase >= 0;
            const tint =
              mov.type === MovementType.PURCHASE
                ? '#16A34A'
                : mov.type === MovementType.BAKE
                ? '#C67D3B'
                : '#7A523B';
            const Icon =
              mov.type === MovementType.PURCHASE
                ? ArrowUp
                : mov.type === MovementType.BAKE
                ? Flame
                : ArrowDown;
            const sign = isIn ? '+' : '';

            return (
              <MigajaCard key={mov.id}>
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center border shrink-0"
                    style={{
                      backgroundColor: `${tint}22`,
                      borderColor: tint,
                    }}
                  >
                    <Icon className="w-5 h-5" style={{ color: tint }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-[#4A2511]">
                      {MOVEMENT_TYPE_LABELS[mov.type]}: {mov.ingredientNameSnapshot}
                    </div>
                    <div className="text-xs text-[#7A523B]">
                      {sign}
                      {Math.round(mov.quantityDeltaBase)} {mov.unitLabel} ·{' '}
                      {mov.note}
                    </div>
                    <div className="text-[11px] text-[#7A523B] mt-0.5 tabular-nums">
                      {CurrencyFormatter.formatDateTime(mov.timestamp)} · Tasa BCV:
                      Bs. {mov.bcvRateSnapshot.toFixed(2)}
                    </div>
                  </div>
                  <DualCurrencyAmount
                    amountUsd={mov.amountUsd}
                    bcvRate={mov.bcvRateSnapshot}
                    usdClassName="text-[15px] text-[#4A2511]"
                    bsClassName="text-[11px] text-[#7A523B]"
                    align="right"
                  />
                </div>
              </MigajaCard>
            );
          })}
        </div>
      )}

      <NewIngredientQuickDialog
        open={showNewDialog}
        onDismiss={() => setShowNewDialog(false)}
        onConfirm={(params) => {
          setShowNewDialog(false);
          onCreateIngredient({ ...params, recordCash: true });
        }}
      />

      {/* Confirmación de Eliminar o Archivar insumo */}
      {manageTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setManageTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#FFFFFF] border-[1.5px] border-[#4A2511] p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {manageTargetRecipes.length > 0 ? (
              <>
                <div className="flex items-center gap-2 mb-2">
                  <Archive className="w-5 h-5 text-[#C67D3B]" />
                  <h2 className="font-display text-lg font-semibold text-[#4A2511]">
                    Archivar insumo
                  </h2>
                </div>
                <p className="text-sm text-[#7A523B] leading-relaxed">
                  <strong className="text-[#4A2511]">{manageTarget.name}</strong> se usa en{' '}
                  {manageTargetRecipes.length} receta(s) (
                  {manageTargetRecipes.map((r) => r.recipe.name).join(', ')}). Para no
                  alterar sus costos no se puede eliminar, pero puedes archivarlo para
                  ocultarlo del almacén y restaurarlo cuando quieras.
                </p>
                <div className="flex items-center justify-end gap-2 mt-5">
                  <button
                    type="button"
                    onClick={() => setManageTarget(null)}
                    className="px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold text-[#7A523B] hover:bg-[#F5EDE0] cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const id = manageTarget.id;
                      setManageTarget(null);
                      onArchiveIngredient(id, true);
                    }}
                    data-testid="confirm_archive_ingredient_button"
                    className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#4A2511] text-white text-sm font-bold cursor-pointer"
                  >
                    Archivar insumo
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 mb-2">
                  <Trash2 className="w-5 h-5 text-[#DC2626]" />
                  <h2 className="font-display text-lg font-semibold text-[#4A2511]">
                    Eliminar insumo
                  </h2>
                </div>
                <p className="text-sm text-[#7A523B] leading-relaxed">
                  ¿Seguro que deseas eliminar{' '}
                  <strong className="text-[#4A2511]">{manageTarget.name}</strong>? No se usa
                  en ninguna receta y desaparecerá del almacén (el historial pasado se
                  conserva).
                </p>
                <div className="flex items-center justify-end gap-2 mt-5">
                  <button
                    type="button"
                    onClick={() => setManageTarget(null)}
                    className="px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold text-[#7A523B] hover:bg-[#F5EDE0] cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const id = manageTarget.id;
                      setManageTarget(null);
                      onDeleteIngredient(id);
                    }}
                    data-testid="confirm_delete_ingredient_button"
                    className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#DC2626] text-white text-sm font-bold cursor-pointer"
                  >
                    Eliminar
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------------------- Restock Ingredient Dialog ---------------------- */

interface RestockIngredientDialogProps {
  open: boolean;
  ingredients: Ingredient[];
  initialIngredient: Ingredient | null;
  bcvRate: number;
  onDismiss: () => void;
  onConfirm: (params: {
    ingredientId: string;
    addedQuantityBase: number;
    totalPurchaseUsd: number;
    recordCashExpense: boolean;
  }) => void;
}

export const RestockIngredientDialog: React.FC<RestockIngredientDialogProps> = ({
  open,
  ingredients,
  initialIngredient,
  bcvRate,
  onDismiss,
  onConfirm,
}) => {
  const selectableIngredients = ingredients.filter((i) => !i.isArchived);
  const [selectedId, setSelectedId] = useState('');
  const [qtyText, setQtyText] = useState('1');
  const [qtyUnit, setQtyUnit] = useState<PantryInputUnit>('kg');
  const [amountText, setAmountText] = useState('2.50');
  const [inputInBs, setInputInBs] = useState(false);
  const [recordCash, setRecordCash] = useState(true);

  const applyDefaultsForIngredient = (ing: Ingredient | undefined) => {
    if (!ing) return;
    if (ing.kind === IngredientKind.SOLID_G) {
      setQtyUnit('kg');
      setQtyText('1');
    } else if (ing.kind === IngredientKind.LIQUID_ML) {
      setQtyUnit('L');
      setQtyText('1');
    } else {
      setQtyUnit('und');
      setQtyText('12');
    }
  };

  useEffect(() => {
    if (open) {
      const def = initialIngredient ?? selectableIngredients[0];
      setSelectedId(def?.id ?? '');
      applyDefaultsForIngredient(def);
      setAmountText('2.50');
      setInputInBs(false);
      setRecordCash(true);
    }
  }, [open, initialIngredient]);

  if (!open) return null;

  const selectedIng =
    selectableIngredients.find((i) => i.id === selectedId) ??
    initialIngredient ??
    selectableIngredients[0];

  const availableUnits = selectedIng
    ? UnitConverter.pantryUnitsFor(selectedIng.kind)
    : (['g'] as PantryInputUnit[]);
  const activeUnit: PantryInputUnit = availableUnits.includes(qtyUnit)
    ? qtyUnit
    : availableUnits[0];

  const rawQtyVal = Number(qtyText.replace(',', '.')) || 0;
  const qtyBaseVal = UnitConverter.pantryUnitToBase(rawQtyVal, activeUnit);
  const rawMoney = Number(amountText.replace(',', '.')) || 0;
  const usdValue = inputInBs ? rawMoney / Math.max(1, bcvRate) : rawMoney;
  const isValid = Boolean(selectedIng && qtyBaseVal > 0 && usdValue >= 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#FFFFFF] border-[1.5px] border-[#4A2511] p-5 shadow-xl">
        <h2 className="font-display text-lg font-semibold text-[#4A2511] mb-3">
          Reponer compra
        </h2>

        {!selectedIng ? (
          <p className="text-sm text-[#7A523B]">
            Primero crea un insumo activo en tu almacén.
          </p>
        ) : (
          <div className="space-y-3">
            {!initialIngredient && selectableIngredients.length > 1 ? (
              <div>
                <label className="block text-xs font-semibold text-[#7A523B] mb-1">
                  Insumo
                </label>
                <select
                  value={selectedIng.id}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSelectedId(nextId);
                    const nextIng = selectableIngredients.find((i) => i.id === nextId);
                    applyDefaultsForIngredient(nextIng);
                  }}
                  className="w-full rounded-xl border-[1.5px] border-[#4A2511]/40 bg-white px-3 py-2.5 text-sm font-semibold text-[#4A2511] outline-none"
                >
                  {selectableIngredients.map((ing) => (
                    <option key={ing.id} value={ing.id}>
                      {ing.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="text-base font-bold text-[#C67D3B]">
                {selectedIng.name}
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-[#7A523B]">
                  Cantidad comprada ({activeUnit})
                </label>
                {availableUnits.length > 1 && (
                  <div className="flex items-center gap-1 bg-[#F5EDE0] rounded-lg p-0.5 border border-[#4A2511]/25">
                    {availableUnits.map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => {
                          if (u === activeUnit) return;
                          const converted = UnitConverter.baseToPantryUnit(
                            qtyBaseVal,
                            u
                          );
                          setQtyUnit(u);
                          if (qtyBaseVal > 0) {
                            setQtyText(
                              String(Math.round(converted * 1000) / 1000)
                            );
                          }
                        }}
                        className={`px-2.5 py-1 min-h-[28px] rounded-md text-xs font-bold cursor-pointer ${
                          activeUnit === u
                            ? 'bg-[#4A2511] text-white'
                            : 'text-[#4A2511]'
                        }`}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <input
                type="text"
                inputMode="decimal"
                value={qtyText}
                onChange={(e) => setQtyText(e.target.value)}
                data-testid="restock_qty_input"
                className="w-full rounded-xl border-[1.5px] border-[#4A2511]/40 px-3 py-2.5 text-sm font-medium text-[#4A2511] outline-none tabular-nums"
              />
              {(activeUnit === 'kg' || activeUnit === 'L') && qtyBaseVal > 0 && (
                <p className="text-xs text-[#7A523B] mt-1 tabular-nums">
                  Se sumarán{' '}
                  {UnitConverter.formatBaseQuantity(qtyBaseVal, selectedIng.kind)} al
                  almacén
                </p>
              )}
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
                Pagué en $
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
                Pagué en Bs.
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#7A523B] mb-1">
                {inputInBs ? 'Total pagado (Bs.)' : 'Total pagado ($)'}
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
              <p className="text-xs text-[#7A523B] mt-1 tabular-nums">
                {inputInBs
                  ? `Equivale a ${CurrencyFormatter.formatUsd(usdValue)}`
                  : `Equivale a ${CurrencyFormatter.formatBs(usdValue, bcvRate)}`}
              </p>
            </div>

            <label className="flex items-center gap-2 text-sm text-[#4A2511] cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                checked={recordCash}
                onChange={(e) => setRecordCash(e.target.checked)}
                className="w-4 h-4 accent-[#4A2511]"
              />
              <span>Registrar gasto en Caja</span>
            </label>
          </div>
        )}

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
            onClick={() => {
              if (selectedIng) {
                onConfirm({
                  ingredientId: selectedIng.id,
                  addedQuantityBase: qtyBaseVal,
                  totalPurchaseUsd: usdValue,
                  recordCashExpense: recordCash,
                });
              }
            }}
            data-testid="confirm_restock_button"
            className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#4A2511] text-white text-sm font-bold disabled:opacity-50 cursor-pointer"
          >
            Guardar compra
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------------- Adjust Stock Dialog ---------------------- */

interface AdjustStockDialogProps {
  ingredient: Ingredient | null;
  onDismiss: () => void;
  onConfirm: (newStockBase: number, note: string) => void;
}

export const AdjustStockDialog: React.FC<AdjustStockDialogProps> = ({
  ingredient,
  onDismiss,
  onConfirm,
}) => {
  const [stockText, setStockText] = useState('');
  const [stockUnit, setStockUnit] = useState<PantryInputUnit>('g');
  const [noteText, setNoteText] = useState('Conteo físico en cocina');

  useEffect(() => {
    if (ingredient) {
      const units = UnitConverter.pantryUnitsFor(ingredient.kind);
      const preferLarge =
        ingredient.currentStockBase >= 1000 && units.length > 1;
      const chosenUnit = preferLarge ? units[1] : units[0];
      setStockUnit(chosenUnit);
      const val = UnitConverter.baseToPantryUnit(
        ingredient.currentStockBase,
        chosenUnit
      );
      setStockText(String(Math.round(val * 1000) / 1000));
      setNoteText('Conteo físico en cocina');
    }
  }, [ingredient]);

  if (!ingredient) return null;

  const availableUnits = UnitConverter.pantryUnitsFor(ingredient.kind);
  const activeUnit = availableUnits.includes(stockUnit)
    ? stockUnit
    : availableUnits[0];
  const parsedRaw = Number(stockText.replace(',', '.'));
  const parsedBase =
    !Number.isNaN(parsedRaw) && parsedRaw >= 0
      ? activeUnit === 'kg' || activeUnit === 'L'
        ? parsedRaw * 1000.0
        : parsedRaw
      : -1;
  const valid = !Number.isNaN(parsedRaw) && parsedRaw >= 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#FFFFFF] border-[1.5px] border-[#4A2511] p-5 shadow-xl">
        <h2 className="font-display text-lg font-semibold text-[#4A2511] mb-2">
          Ajustar stock
        </h2>
        <div className="text-base font-bold text-[#C67D3B] mb-3">
          {ingredient.name}
        </div>
        <div className="space-y-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-[#7A523B]">
                Cantidad real ({activeUnit})
              </label>
              {availableUnits.length > 1 && (
                <div className="flex items-center gap-1 bg-[#F5EDE0] rounded-lg p-0.5 border border-[#4A2511]/25">
                  {availableUnits.map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => {
                        if (u === activeUnit) return;
                        setStockUnit(u);
                        if (parsedBase >= 0) {
                          const nextVal = UnitConverter.baseToPantryUnit(
                            parsedBase,
                            u
                          );
                          setStockText(
                            String(Math.round(nextVal * 1000) / 1000)
                          );
                        }
                      }}
                      className={`px-2.5 py-1 min-h-[28px] rounded-md text-xs font-bold cursor-pointer ${
                        activeUnit === u
                          ? 'bg-[#4A2511] text-white'
                          : 'text-[#4A2511]'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <input
              type="text"
              inputMode="decimal"
              value={stockText}
              onChange={(e) => setStockText(e.target.value)}
              className="w-full rounded-xl border-[1.5px] border-[#4A2511]/40 px-3 py-2.5 text-sm text-[#4A2511] outline-none tabular-nums"
            />
            {(activeUnit === 'kg' || activeUnit === 'L') && valid && (
              <p className="text-xs text-[#7A523B] mt-1 tabular-nums">
                Equivale a{' '}
                {UnitConverter.formatBaseQuantity(parsedBase, ingredient.kind)}
              </p>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#7A523B] mb-1">
              Motivo del ajuste
            </label>
            <input
              type="text"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              className="w-full rounded-xl border-[1.5px] border-[#4A2511]/40 px-3 py-2.5 text-sm text-[#4A2511] outline-none"
            />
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
            disabled={!valid}
            onClick={() => valid && onConfirm(parsedBase, noteText)}
            className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#4A2511] text-white text-sm font-bold disabled:opacity-50 cursor-pointer"
          >
            Guardar ajuste
          </button>
        </div>
      </div>
    </div>
  );
};
