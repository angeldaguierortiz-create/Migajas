import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Cookie,
  Flame,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { MigajaUiState } from '../context/MigajaContext';
import { RecipeCostCalculator } from '../domain/recipeCostCalculator';
import { UnitConverter } from '../domain/unitConverter';
import {
  HOUSEHOLD_UNIT_META,
  HouseholdUnit,
  INGREDIENT_KIND_META,
  Ingredient,
  IngredientKind,
  RecipeIngredientDraft,
  RecipeWithIngredients,
} from '../types/migaja';
import {
  CookieEmptyState,
  DualCurrencyAmount,
  MigajaCard,
} from './MigajaPrimitives';

/* ---------------------- Recipes List Screen ---------------------- */

interface RecipesListScreenProps {
  uiState: MigajaUiState;
  onOpenRecipe: (id: string) => void;
  onCreateRecipe: () => void;
}

export const RecipesListScreen: React.FC<RecipesListScreenProps> = ({
  uiState,
  onOpenRecipe,
  onCreateRecipe,
}) => {
  const bcvRate = uiState.prefs.bcvRate;

  return (
    <div className="px-4 pt-4 pb-28 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold text-[#4A2511]">
            Recetas y Escalador
          </h1>
          <p className="text-[13px] text-[#7A523B] mt-0.5">
            Toca una receta para calcular tandas y hornear
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateRecipe}
          data-testid="recipes_new_button"
          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-2xl bg-[#4A2511] text-white text-sm font-bold hover:bg-[#3A1C0D] transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-[18px] h-[18px]" />
          <span>Nueva</span>
        </button>
      </div>

      {uiState.recipeBreakdowns.length === 0 ? (
        <CookieEmptyState
          title="Tu recetario está vacío"
          subtitle="Agrega tu primera receta de galletas o postres usando tazas, cucharadas o gramos."
          actionLabel="Crear primera receta"
          onActionClick={onCreateRecipe}
        />
      ) : (
        <div className="space-y-3.5">
          {uiState.recipeBreakdowns.map((bd) => (
            <MigajaCard
              key={bd.recipeId}
              onClick={() => onOpenRecipe(bd.recipeId)}
              testId={`recipe_item_${bd.recipeId}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div className="w-11 h-11 rounded-full bg-[#E5A96F]/35 border-[1.5px] border-[#4A2511] flex items-center justify-center shrink-0">
                    <Cookie className="w-5 h-5 text-[#4A2511]" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-base font-bold text-[#4A2511] leading-snug line-clamp-2">
                      {bd.recipeName}
                    </div>
                    <div className="text-xs text-[#7A523B]">
                      Tanda base: {bd.baseYield} {bd.yieldUnitName}
                    </div>
                  </div>
                </div>

                {bd.hasLowMarginAlert && (
                  <span className="px-2.5 py-1 rounded-full bg-[#FEF3C7] border border-[#D97706] text-[11px] font-semibold text-[#4A2511] shrink-0">
                    {bd.hasIngredientPriceIncrease ? 'Insumo subió' : 'Margen bajo'}
                  </span>
                )}
              </div>

              <div className="my-3.5 border-t border-[#E4D5C3]" />

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <span className="text-[11px] font-medium text-[#7A523B]">
                    Costo tanda
                  </span>
                  <DualCurrencyAmount
                    amountUsd={bd.totalProductionCostUsd}
                    bcvRate={bcvRate}
                    usdClassName="text-[15px] text-[#4A2511]"
                    bsClassName="text-[11px] text-[#7A523B]"
                  />
                </div>
                <div className="text-center">
                  <span className="text-[11px] font-medium text-[#7A523B]">
                    Costo / und
                  </span>
                  <DualCurrencyAmount
                    amountUsd={bd.costPerUnitUsd}
                    bcvRate={bcvRate}
                    usdClassName="text-[15px] text-[#4A2511]"
                    bsClassName="text-[11px] text-[#7A523B]"
                    align="center"
                  />
                </div>
                <div className="text-right">
                  <span className="text-[11px] font-bold text-[#C67D3B]">
                    Precio sug. / und
                  </span>
                  <DualCurrencyAmount
                    amountUsd={bd.suggestedUnitPriceUsd}
                    bcvRate={bcvRate}
                    usdClassName="text-base text-[#16A34A]"
                    bsClassName="text-[11px] text-[#7A523B]"
                    align="right"
                  />
                </div>
              </div>
            </MigajaCard>
          ))}
        </div>
      )}
    </div>
  );
};

/* ---------------------- Recipe Scaler Screen ---------------------- */

interface RecipeScalerScreenProps {
  recipeWithIngredients: RecipeWithIngredients;
  bcvRate: number;
  onBack: () => void;
  onEditRecipe: (id: string) => void;
  onUpdatePricing: (laborPercent: number, marginPercent: number) => void;
  onBakeBatch: (targetUnits: number, laborPercent: number) => void;
}

export const RecipeScalerScreen: React.FC<RecipeScalerScreenProps> = ({
  recipeWithIngredients,
  bcvRate,
  onBack,
  onEditRecipe,
  onUpdatePricing,
  onBakeBatch,
}) => {
  const baseYield = Math.max(1, recipeWithIngredients.recipe.baseYield);

  const [targetUnitsText, setTargetUnitsText] = useState(String(baseYield));
  const [laborPercentText, setLaborPercentText] = useState(
    String(Math.round(recipeWithIngredients.recipe.laborPercent))
  );
  const [marginPercentText, setMarginPercentText] = useState(
    String(Math.round(recipeWithIngredients.recipe.profitMarginPercent))
  );
  const [showMissingStockDialog, setShowMissingStockDialog] = useState(false);

  useEffect(() => {
    setTargetUnitsText(String(Math.max(1, recipeWithIngredients.recipe.baseYield)));
    setLaborPercentText(
      String(Math.round(recipeWithIngredients.recipe.laborPercent))
    );
    setMarginPercentText(
      String(Math.round(recipeWithIngredients.recipe.profitMarginPercent))
    );
  }, [
    recipeWithIngredients.recipe.id,
    recipeWithIngredients.recipe.baseYield,
    recipeWithIngredients.recipe.laborPercent,
    recipeWithIngredients.recipe.profitMarginPercent,
  ]);

  const parsedTarget = Number.parseInt(targetUnitsText, 10);
  const targetUnits = Math.min(
    5000,
    Math.max(1, Number.isNaN(parsedTarget) ? baseYield : parsedTarget)
  );
  const parsedLabor = Number(laborPercentText.replace(',', '.'));
  const laborPct = Math.min(
    300,
    Math.max(
      0,
      Number.isNaN(parsedLabor)
        ? recipeWithIngredients.recipe.laborPercent
        : parsedLabor
    )
  );
  const parsedMargin = Number(marginPercentText.replace(',', '.'));
  const marginPct = Math.min(
    500,
    Math.max(
      0,
      Number.isNaN(parsedMargin)
        ? recipeWithIngredients.recipe.profitMarginPercent
        : parsedMargin
    )
  );

  const breakdown = useMemo(
    () =>
      RecipeCostCalculator.calculate(
        recipeWithIngredients,
        targetUnits,
        laborPct,
        marginPct
      ),
    [recipeWithIngredients, targetUnits, laborPct, marginPct]
  );

  const scalePresets = [
    { label: 'x0.5', units: Math.max(1, Math.round(baseYield * 0.5)) },
    { label: 'x1', units: baseYield },
    { label: 'x2', units: baseYield * 2 },
    { label: 'x3', units: baseYield * 3 },
  ];

  const unitSingular =
    breakdown.yieldUnitName.replace(/s+$/, '') || 'und';

  return (
    <div className="px-4 pt-3 pb-28 space-y-3.5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 min-w-0 flex-1">
          <button
            type="button"
            onClick={onBack}
            aria-label="Volver a recetas"
            data-testid="scaler_back_button"
            className="w-11 h-11 rounded-full flex items-center justify-center text-[#4A2511] hover:bg-[#F5EDE0] shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-xl font-semibold text-[#4A2511] leading-tight line-clamp-2">
              {breakdown.recipeName}
            </h1>
            <p className="text-xs text-[#7A523B]">
              Receta base: {baseYield} {breakdown.yieldUnitName}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onEditRecipe(recipeWithIngredients.recipe.id)}
          data-testid="scaler_edit_recipe_button"
          className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border-[1.5px] border-[#4A2511] text-sm font-semibold text-[#4A2511] hover:bg-[#F5EDE0] cursor-pointer shrink-0"
        >
          <Pencil className="w-4 h-4" />
          <span>Editar</span>
        </button>
      </div>

      {/* Escalador interactivo */}
      <MigajaCard containerColor="#F5EDE0">
        <h2 className="text-base font-bold text-[#4A2511]">
          ¿Cuántas {breakdown.yieldUnitName} quieres hacer hoy?
        </h2>

        <div className="flex flex-wrap gap-2 mt-2.5">
          {scalePresets.map((preset) => {
            const selected = targetUnits === preset.units;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => setTargetUnitsText(String(preset.units))}
                data-testid={`scale_chip_${preset.label}`}
                className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#4A2511] text-white border-[#4A2511]'
                    : 'bg-white text-[#4A2511] border-[#4A2511]/30 hover:bg-[#E5A96F]/20'
                }`}
              >
                {preset.label} ({preset.units})
              </button>
            );
          })}
        </div>

        <div className="mt-3">
          <label className="block text-xs font-semibold text-[#7A523B] mb-1">
            Cantidad exacta de {breakdown.yieldUnitName}
          </label>
          <input
            type="text"
            inputMode="numeric"
            value={targetUnitsText}
            onChange={(e) => {
              const v = e.target.value;
              if (/^\d*$/.test(v) && v.length <= 4) {
                setTargetUnitsText(v);
              }
            }}
            data-testid="scaler_units_input"
            className="w-full rounded-xl border-[1.5px] border-[#4A2511]/40 focus:border-[#4A2511] bg-white px-3 py-2.5 text-sm font-bold text-[#4A2511] outline-none tabular-nums"
          />
        </div>
      </MigajaCard>

      {/* Resumen financiero en vivo */}
      <MigajaCard>
        <h2 className="text-base font-bold text-[#4A2511]">
          Costos y ganancia de esta tanda
        </h2>

        <div className="grid grid-cols-3 gap-2 mt-3">
          <div>
            <span className="text-[11px] font-medium text-[#7A523B]">
              Insumos
            </span>
            <DualCurrencyAmount
              amountUsd={breakdown.ingredientsCostUsd}
              bcvRate={bcvRate}
              usdClassName="text-[17px] text-[#4A2511]"
              bsClassName="text-[11px] text-[#7A523B]"
            />
          </div>
          <div className="text-center">
            <span className="text-[11px] font-medium text-[#C67D3B]">
              Mano obra ({Math.round(laborPct)}%)
            </span>
            <DualCurrencyAmount
              amountUsd={breakdown.laborCostUsd}
              bcvRate={bcvRate}
              usdClassName="text-[17px] text-[#C67D3B]"
              bsClassName="text-[11px] text-[#7A523B]"
              align="center"
            />
          </div>
          <div className="text-right">
            <span className="text-[11px] font-medium text-[#16A34A]">
              Ganancia est.
            </span>
            <DualCurrencyAmount
              amountUsd={breakdown.estimatedProfitUsd}
              bcvRate={bcvRate}
              usdClassName="text-[17px] text-[#16A34A]"
              bsClassName="text-[11px] text-[#7A523B]"
              align="right"
            />
          </div>
        </div>

        <div className="my-3 border-t border-[#E4D5C3]" />

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-xs font-semibold text-[#7A523B] mb-1">
              % Mano obra
            </label>
            <div className="flex items-center rounded-xl border-[1.5px] border-[#4A2511]/40 focus-within:border-[#4A2511] bg-white px-3 py-2">
              <input
                type="text"
                inputMode="numeric"
                value={laborPercentText}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v.length <= 3 && /^\d*$/.test(v)) {
                    setLaborPercentText(v);
                  }
                }}
                onBlur={() => {
                  const n = Number(laborPercentText);
                  if (!Number.isNaN(n)) {
                    onUpdatePricing(n, marginPct);
                  }
                }}
                className="w-full text-sm font-bold text-[#4A2511] outline-none bg-transparent tabular-nums"
              />
              <span className="text-sm font-semibold text-[#7A523B]">%</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#7A523B] mb-1">
              % Ganancia
            </label>
            <div className="flex items-center rounded-xl border-[1.5px] border-[#4A2511]/40 focus-within:border-[#4A2511] bg-white px-3 py-2">
              <input
                type="text"
                inputMode="numeric"
                value={marginPercentText}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v.length <= 3 && /^\d*$/.test(v)) {
                    setMarginPercentText(v);
                  }
                }}
                onBlur={() => {
                  const n = Number(marginPercentText);
                  if (!Number.isNaN(n)) {
                    onUpdatePricing(laborPct, n);
                  }
                }}
                className="w-full text-sm font-bold text-[#4A2511] outline-none bg-transparent tabular-nums"
              />
              <span className="text-sm font-semibold text-[#7A523B]">%</span>
            </div>
          </div>
        </div>

        <div className="mt-3 rounded-2xl bg-[#DCFCE7] border border-[#16A34A] p-3 flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-[#4A2511]">
              Precio sugerido tanda ({targetUnits} und)
            </div>
            <DualCurrencyAmount
              amountUsd={breakdown.suggestedBatchPriceUsd}
              bcvRate={bcvRate}
              usdClassName="text-xl text-[#16A34A]"
              bsClassName="text-xs text-[#7A523B]"
            />
          </div>
          <div className="text-right">
            <div className="text-[11px] font-medium text-[#7A523B]">
              Por cada {unitSingular}
            </div>
            <DualCurrencyAmount
              amountUsd={breakdown.suggestedUnitPriceUsd}
              bcvRate={bcvRate}
              usdClassName="text-[17px] text-[#4A2511]"
              bsClassName="text-[11px] text-[#7A523B]"
              align="right"
            />
          </div>
        </div>
      </MigajaCard>

      {/* Ingredientes necesarios */}
      <h2 className="text-base font-bold text-[#4A2511]">
        Ingredientes necesarios ({breakdown.lines.length})
      </h2>

      <div className="space-y-2.5">
        {breakdown.lines.map((line) => {
          const missing = line.missingBaseQuantity > 0.001;
          const householdText = UnitConverter.formatInputQuantity(
            line.inputQuantityScaled,
            line.inputUnit
          );
          const baseText = UnitConverter.formatBaseQuantity(
            line.requiredBaseQuantity,
            line.ingredient.kind
          );

          return (
            <MigajaCard
              key={line.ingredient.id}
              containerColor={missing ? '#FEF3C7' : '#FFFFFF'}
              borderColor={missing ? '#D97706' : 'rgba(74,37,17,0.45)'}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-[#4A2511]">
                    {line.ingredient.name}
                  </div>
                  <div className="text-sm font-bold text-[#4A2511]">
                    {householdText === baseText
                      ? baseText
                      : `${householdText} (${baseText})`}
                  </div>
                  <div className="flex items-center gap-1 mt-0.5">
                    {missing ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-[#DC2626] shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                    )}
                    <span
                      className={`text-xs ${
                        missing ? 'text-[#DC2626] font-medium' : 'text-[#16A34A]'
                      }`}
                    >
                      {missing
                        ? `Faltan ${UnitConverter.formatBaseQuantity(
                            line.missingBaseQuantity,
                            line.ingredient.kind
                          )} en almacén`
                        : `En almacén: ${UnitConverter.formatBaseQuantity(
                            line.availableBaseQuantity,
                            line.ingredient.kind
                          )}`}
                    </span>
                  </div>
                </div>
                <DualCurrencyAmount
                  amountUsd={line.lineCostUsd}
                  bcvRate={bcvRate}
                  usdClassName="text-[15px] text-[#4A2511]"
                  bsClassName="text-[11px] text-[#7A523B]"
                  align="right"
                />
              </div>
            </MigajaCard>
          );
        })}
      </div>

      {/* Botón Hornear esta tanda */}
      <button
        type="button"
        onClick={() => {
          if (breakdown.missingLines.length > 0) {
            setShowMissingStockDialog(true);
          } else {
            onBakeBatch(targetUnits, laborPct);
          }
        }}
        data-testid="bake_batch_button"
        className="w-full h-[54px] rounded-2xl bg-[#4A2511] text-white font-bold text-base inline-flex items-center justify-center gap-2 hover:bg-[#3A1C0D] active:scale-[0.99] transition-all cursor-pointer"
      >
        <Flame className="w-5 h-5" />
        <span>
          Hornear esta tanda ({targetUnits} {breakdown.yieldUnitName})
        </span>
      </button>

      {showMissingStockDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#FFFFFF] border-[1.5px] border-[#4A2511] p-5 shadow-xl">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="w-5 h-5 text-[#D97706]" />
              <h3 className="font-display text-lg font-semibold text-[#4A2511]">
                Faltan algunos insumos
              </h3>
            </div>
            <p className="text-sm text-[#7A523B] mb-3">
              No tienes suficiente stock para completar esta tanda, pero puedes hornear igual (su stock quedará en 0):
            </p>
            <div className="space-y-1.5 mb-4">
              {breakdown.missingLines.map((miss) => (
                <div
                  key={miss.ingredient.id}
                  className="text-sm font-semibold text-[#DC2626]"
                >
                  • {miss.ingredient.name}: faltan{' '}
                  {UnitConverter.formatBaseQuantity(
                    miss.missingBaseQuantity,
                    miss.ingredient.kind
                  )}
                </div>
              ))}
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowMissingStockDialog(false)}
                className="px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold text-[#7A523B] hover:bg-[#F5EDE0] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowMissingStockDialog(false);
                  onBakeBatch(targetUnits, laborPct);
                }}
                data-testid="confirm_bake_with_missing_button"
                className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#4A2511] text-white text-sm font-bold cursor-pointer"
              >
                Hornear igual
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------------------- Recipe Editor Screen ---------------------- */

interface EditableRow {
  keyId: number;
  ingredientId: string;
  quantityText: string;
  unit: HouseholdUnit;
}

interface RecipeEditorScreenProps {
  existingRecipe: RecipeWithIngredients | null;
  allIngredients: Ingredient[];
  onBack: () => void;
  onCreateIngredientOnFly: (params: {
    name: string;
    kind: IngredientKind;
    initialStockBase: number;
    minStockBase: number;
    packagePriceUsd: number;
    packageQuantityBase: number;
  }) => Promise<string>;
  onSaveRecipe: (params: {
    recipeId: string | null;
    name: string;
    baseYield: number;
    yieldUnitName: string;
    laborPercent: number;
    profitMarginPercent: number;
    drafts: RecipeIngredientDraft[];
  }) => Promise<void>;
}

export const RecipeEditorScreen: React.FC<RecipeEditorScreenProps> = ({
  existingRecipe,
  allIngredients,
  onBack,
  onCreateIngredientOnFly,
  onSaveRecipe,
}) => {
  const [name, setName] = useState(existingRecipe?.recipe.name ?? '');
  const [baseYieldText, setBaseYieldText] = useState(
    String(existingRecipe?.recipe.baseYield ?? 12)
  );
  const [yieldUnitName, setYieldUnitName] = useState(
    existingRecipe?.recipe.yieldUnitName ?? 'galletas'
  );
  const [laborPercentText, setLaborPercentText] = useState(
    String(Math.trunc(existingRecipe?.recipe.laborPercent ?? 30))
  );
  const [marginPercentText, setMarginPercentText] = useState(
    String(Math.trunc(existingRecipe?.recipe.profitMarginPercent ?? 45))
  );

  const [rowCounter, setRowCounter] = useState(100);
  const [rows, setRows] = useState<EditableRow[]>(() => {
    if (existingRecipe && existingRecipe.items.length > 0) {
      return existingRecipe.items.map((item, idx) => ({
        keyId: idx + 1,
        ingredientId: item.ingredient.id,
        quantityText: String(item.recipeIngredient.inputQuantity),
        unit: item.recipeIngredient.inputUnit,
      }));
    }
    if (allIngredients.length > 0) {
      const first = allIngredients[0];
      return [
        {
          keyId: 1,
          ingredientId: first.id,
          quantityText: '1',
          unit: UnitConverter.availableUnitsFor(first.kind)[0],
        },
      ];
    }
    return [];
  });

  const [showNewIngDialog, setShowNewIngDialog] = useState(false);
  const [targetRowKey, setTargetRowKey] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const parsedYield = Number.parseInt(baseYieldText, 10) || 0;
  const validDrafts: RecipeIngredientDraft[] = rows
    .map((row) => {
      const qty = Number(row.quantityText.replace(',', '.')) || 0;
      if (qty > 0 && allIngredients.some((i) => i.id === row.ingredientId)) {
        return {
          ingredientId: row.ingredientId,
          inputQuantity: qty,
          inputUnit: row.unit,
        };
      }
      return null;
    })
    .filter((x): x is RecipeIngredientDraft => x !== null);

  const canSave =
    name.trim().length > 0 && parsedYield > 0 && validDrafts.length > 0 && !isSaving;

  const updateRow = (keyId: number, patch: Partial<EditableRow>) => {
    setRows((prev) =>
      prev.map((r) => (r.keyId === keyId ? { ...r, ...patch } : r))
    );
  };

  return (
    <div className="px-4 pt-3 pb-28 space-y-3.5">
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onBack}
          aria-label="Cancelar edición"
          className="w-11 h-11 rounded-full flex items-center justify-center text-[#4A2511] hover:bg-[#F5EDE0] cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-display text-xl font-semibold text-[#4A2511]">
          {existingRecipe ? 'Editar receta' : 'Nueva receta'}
        </h1>
      </div>

      <MigajaCard>
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-[#7A523B] mb-1">
              Nombre de la receta (ej. Brownies)
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              data-testid="recipe_editor_name"
              className="w-full rounded-xl border-[1.5px] border-[#4A2511]/40 focus:border-[#4A2511] px-3 py-2.5 text-sm font-medium text-[#4A2511] outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-[#7A523B] mb-1">
                Rinde (unidades)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={baseYieldText}
                onChange={(e) => {
                  if (/^\d*$/.test(e.target.value)) {
                    setBaseYieldText(e.target.value);
                  }
                }}
                className="w-full rounded-xl border-[1.5px] border-[#4A2511]/40 focus:border-[#4A2511] px-3 py-2.5 text-sm font-medium text-[#4A2511] outline-none tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#7A523B] mb-1">
                Nombre unidad
              </label>
              <input
                type="text"
                value={yieldUnitName}
                placeholder="galletas"
                onChange={(e) => setYieldUnitName(e.target.value)}
                className="w-full rounded-xl border-[1.5px] border-[#4A2511]/40 focus:border-[#4A2511] px-3 py-2.5 text-sm font-medium text-[#4A2511] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-[#7A523B] mb-1">
                Mano de obra %
              </label>
              <div className="flex items-center rounded-xl border-[1.5px] border-[#4A2511]/40 focus-within:border-[#4A2511] px-3 py-2.5">
                <input
                  type="text"
                  inputMode="numeric"
                  value={laborPercentText}
                  onChange={(e) => {
                    if (/^\d*$/.test(e.target.value)) {
                      setLaborPercentText(e.target.value);
                    }
                  }}
                  className="w-full text-sm font-medium text-[#4A2511] outline-none bg-transparent tabular-nums"
                />
                <span className="text-sm text-[#7A523B]">%</span>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#7A523B] mb-1">
                Ganancia %
              </label>
              <div className="flex items-center rounded-xl border-[1.5px] border-[#4A2511]/40 focus-within:border-[#4A2511] px-3 py-2.5">
                <input
                  type="text"
                  inputMode="numeric"
                  value={marginPercentText}
                  onChange={(e) => {
                    if (/^\d*$/.test(e.target.value)) {
                      setMarginPercentText(e.target.value);
                    }
                  }}
                  className="w-full text-sm font-medium text-[#4A2511] outline-none bg-transparent tabular-nums"
                />
                <span className="text-sm text-[#7A523B]">%</span>
              </div>
            </div>
          </div>
        </div>
      </MigajaCard>

      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-[#4A2511]">
          Ingredientes ({rows.length})
        </h2>
        <button
          type="button"
          onClick={() => {
            setTargetRowKey(null);
            setShowNewIngDialog(true);
          }}
          data-testid="recipe_create_ingredient_on_fly"
          className="inline-flex items-center gap-1 px-2.5 py-2 min-h-[40px] text-xs font-bold text-[#C67D3B] hover:underline cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Crear insumo nuevo</span>
        </button>
      </div>

      <div className="space-y-3">
        {rows.length === 0 && (
          <MigajaCard containerColor="#F5EDE0">
            <p className="text-xs text-[#7A523B] leading-relaxed">
              {allIngredients.length === 0
                ? 'Tu almacén está vacío. Crea tu primer insumo para agregarlo a esta receta.'
                : 'Aún no has agregado ingredientes a esta receta.'}
            </p>
          </MigajaCard>
        )}

        {rows.map((row, idx) => {
          const selectedIngredient =
            allIngredients.find((i) => i.id === row.ingredientId) ??
            allIngredients[0];

          const qtyVal = Number(row.quantityText.replace(',', '.')) || 0;
          const converted = selectedIngredient
            ? UnitConverter.convertToBase(qtyVal, row.unit, selectedIngredient)
            : 0;

          return (
            <MigajaCard key={row.keyId} containerColor="#F5EDE0">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-[#7A523B]">
                  Ingrediente #{idx + 1}
                </span>
                {rows.length > 1 && (
                  <button
                    type="button"
                    aria-label="Quitar ingrediente"
                    onClick={() =>
                      setRows((prev) => prev.filter((r) => r.keyId !== row.keyId))
                    }
                    className="w-9 h-9 rounded-full flex items-center justify-center text-[#DC2626] hover:bg-[#FEE2E2] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <label className="block text-xs font-semibold text-[#7A523B] mb-1">
                Insumo del almacén
              </label>
              <select
                value={selectedIngredient?.id ?? ''}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '__NEW__') {
                    setTargetRowKey(row.keyId);
                    setShowNewIngDialog(true);
                    return;
                  }
                  const ing = allIngredients.find((i) => i.id === val);
                  if (ing) {
                    const validUnits = UnitConverter.availableUnitsFor(ing.kind);
                    updateRow(row.keyId, {
                      ingredientId: ing.id,
                      unit: validUnits.includes(row.unit)
                        ? row.unit
                        : validUnits[0],
                    });
                  }
                }}
                className="w-full rounded-xl border-[1.5px] border-[#4A2511]/40 focus:border-[#4A2511] bg-white px-3 py-2.5 text-sm font-medium text-[#4A2511] outline-none"
              >
                {allIngredients.map((ing) => (
                  <option key={ing.id} value={ing.id}>
                    {ing.name} ({INGREDIENT_KIND_META[ing.kind].baseUnitShort})
                  </option>
                ))}
                <option value="__NEW__">+ Crear insumo nuevo...</option>
              </select>

              <div className="mt-2.5">
                <label className="block text-xs font-semibold text-[#7A523B] mb-1">
                  Cantidad
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={row.quantityText}
                  onChange={(e) =>
                    updateRow(row.keyId, { quantityText: e.target.value })
                  }
                  className="w-full rounded-xl border-[1.5px] border-[#4A2511]/40 focus:border-[#4A2511] bg-white px-3 py-2.5 text-sm font-medium text-[#4A2511] outline-none tabular-nums"
                />
              </div>

              {selectedIngredient && (
                <>
                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    {Object.values(HouseholdUnit).map((u) => {
                      const active = row.unit === u;
                      return (
                        <button
                          key={u}
                          type="button"
                          onClick={() => updateRow(row.keyId, { unit: u })}
                          className={`px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#4A2511] text-white border-[#4A2511]'
                              : 'bg-white text-[#4A2511] border-[#4A2511]/30'
                          }`}
                        >
                          {HOUSEHOLD_UNIT_META[u].shortLabel}
                        </button>
                      );
                    })}
                  </div>

                  <p className="text-xs text-[#7A523B] mt-2">
                    Equivalencia interna en almacén:{' '}
                    {UnitConverter.formatBaseQuantity(
                      converted,
                      selectedIngredient.kind
                    )}
                  </p>
                </>
              )}
            </MigajaCard>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => {
          const def = allIngredients[0];
          if (def) {
            const nextKey = rowCounter + 1;
            setRowCounter(nextKey);
            setRows((prev) => [
              ...prev,
              {
                keyId: nextKey,
                ingredientId: def.id,
                quantityText: '1',
                unit: UnitConverter.availableUnitsFor(def.kind)[0],
              },
            ]);
          } else {
            setTargetRowKey(null);
            setShowNewIngDialog(true);
          }
        }}
        className="w-full min-h-[46px] inline-flex items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-[#4A2511] text-sm font-bold text-[#4A2511] hover:bg-[#F5EDE0] cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        <span>
          {allIngredients.length === 0
            ? 'Crear primer insumo'
            : rows.length === 0
            ? 'Agregar ingrediente'
            : 'Agregar otro ingrediente'}
        </span>
      </button>

      <button
        type="button"
        disabled={!canSave}
        onClick={async () => {
          setIsSaving(true);
          try {
            await onSaveRecipe({
              recipeId: existingRecipe?.recipe.id ?? null,
              name,
              baseYield: parsedYield,
              yieldUnitName,
              laborPercent: Number(laborPercentText) || 30,
              profitMarginPercent: Number(marginPercentText) || 45,
              drafts: validDrafts,
            });
          } finally {
            setIsSaving(false);
          }
        }}
        data-testid="save_recipe_button"
        className="w-full h-[54px] rounded-2xl bg-[#4A2511] text-white font-bold text-base inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
      >
        <Check className="w-5 h-5" />
        <span>{isSaving ? 'Guardando...' : 'Guardar receta'}</span>
      </button>

      <NewIngredientQuickDialog
        open={showNewIngDialog}
        onDismiss={() => setShowNewIngDialog(false)}
        onConfirm={async (params) => {
          setShowNewIngDialog(false);
          const createdId = await onCreateIngredientOnFly(params);
          if (targetRowKey !== null) {
            updateRow(targetRowKey, {
              ingredientId: createdId,
              unit: UnitConverter.availableUnitsFor(params.kind)[0],
            });
          } else {
            const nextKey = rowCounter + 1;
            setRowCounter(nextKey);
            setRows((prev) => [
              ...prev,
              {
                keyId: nextKey,
                ingredientId: createdId,
                quantityText: '1',
                unit: UnitConverter.availableUnitsFor(params.kind)[0],
              },
            ]);
          }
        }}
      />
    </div>
  );
};

/* ---------------------- New Ingredient Quick Dialog ---------------------- */

interface NewIngredientQuickDialogProps {
  open: boolean;
  onDismiss: () => void;
  onConfirm: (params: {
    name: string;
    kind: IngredientKind;
    initialStockBase: number;
    minStockBase: number;
    packagePriceUsd: number;
    packageQuantityBase: number;
  }) => void;
}

export const NewIngredientQuickDialog: React.FC<NewIngredientQuickDialogProps> = ({
  open,
  onDismiss,
  onConfirm,
}) => {
  const [ingName, setIngName] = useState('');
  const [kind, setKind] = useState<IngredientKind>(IngredientKind.SOLID_G);
  const [packageQty, setPackageQty] = useState('1000');
  const [packagePriceUsd, setPackagePriceUsd] = useState('2.50');
  const [initialStock, setInitialStock] = useState('1000');
  const [minStock, setMinStock] = useState('200');

  useEffect(() => {
    if (open) {
      setIngName('');
      setKind(IngredientKind.SOLID_G);
      setPackageQty('1000');
      setPackagePriceUsd('2.50');
      setInitialStock('1000');
      setMinStock('200');
    }
  }, [open]);

  if (!open) return null;

  const qtyNum = Number(packageQty.replace(',', '.')) || 0;
  const priceNum = Number(packagePriceUsd.replace(',', '.')) || 0;
  const stockNum = Number(initialStock.replace(',', '.')) || 0;
  const minNum = Number(minStock.replace(',', '.')) || 0;
  const isValid = ingName.trim().length > 0 && qtyNum > 0;
  const unitShort = INGREDIENT_KIND_META[kind].baseUnitShort;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#FFFFFF] border-[1.5px] border-[#4A2511] p-5 shadow-xl">
        <h2 className="font-display text-lg font-semibold text-[#4A2511] mb-3">
          Nuevo insumo
        </h2>

        <div className="space-y-2.5">
          <div>
            <label className="block text-xs font-semibold text-[#7A523B] mb-1">
              Nombre (ej. Harina de almendras)
            </label>
            <input
              type="text"
              value={ingName}
              onChange={(e) => setIngName(e.target.value)}
              className="w-full rounded-xl border-[1.5px] border-[#4A2511]/40 focus:border-[#4A2511] px-3 py-2 text-sm text-[#4A2511] outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {Object.values(IngredientKind).map((k) => {
              const selected = kind === k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setKind(k);
                    if (k === IngredientKind.UNIT) {
                      setPackageQty('12');
                      setInitialStock('12');
                      setMinStock('4');
                    } else {
                      setPackageQty('1000');
                      setInitialStock('1000');
                      setMinStock('200');
                    }
                  }}
                  className={`px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-semibold border cursor-pointer ${
                    selected
                      ? 'bg-[#4A2511] text-white border-[#4A2511]'
                      : 'bg-[#F5EDE0] text-[#4A2511] border-[#4A2511]/30'
                  }`}
                >
                  {INGREDIENT_KIND_META[k].labelEs}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-[#7A523B] mb-1">
                Presentación ({unitShort})
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={packageQty}
                onChange={(e) => setPackageQty(e.target.value)}
                className="w-full rounded-xl border-[1.5px] border-[#4A2511]/40 px-3 py-2 text-sm text-[#4A2511] outline-none tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#7A523B] mb-1">
                Precio ($)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={packagePriceUsd}
                onChange={(e) => setPackagePriceUsd(e.target.value)}
                className="w-full rounded-xl border-[1.5px] border-[#4A2511]/40 px-3 py-2 text-sm text-[#4A2511] outline-none tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-[#7A523B] mb-1">
                Stock actual ({unitShort})
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={initialStock}
                onChange={(e) => setInitialStock(e.target.value)}
                className="w-full rounded-xl border-[1.5px] border-[#4A2511]/40 px-3 py-2 text-sm text-[#4A2511] outline-none tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#7A523B] mb-1">
                Mínimo alerta
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="w-full rounded-xl border-[1.5px] border-[#4A2511]/40 px-3 py-2 text-sm text-[#4A2511] outline-none tabular-nums"
              />
            </div>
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
                name: ingName,
                kind,
                initialStockBase: stockNum,
                minStockBase: minNum,
                packagePriceUsd: priceNum,
                packageQuantityBase: qtyNum,
              })
            }
            className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#4A2511] text-white text-sm font-bold disabled:opacity-50 cursor-pointer"
          >
            Crear insumo
          </button>
        </div>
      </div>
    </div>
  );
};
