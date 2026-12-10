import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Cookie,
  Copy,
  Flame,
  Pencil,
  Plus,
  Scale,
  Trash2,
} from 'lucide-react';
import { MigajaUiState } from '../context/MigajaContext';
import { CurrencyFormatter } from '../domain/currencyFormatter';
import { RecipeCostCalculator } from '../domain/recipeCostCalculator';
import { UnitConverter } from '../domain/unitConverter';
import {
  HOUSEHOLD_UNIT_META,
  HouseholdUnit,
  INGREDIENT_KIND_META,
  Ingredient,
  IngredientKind,
  PantryInputUnit,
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
  onGoToPantry?: () => void;
}

export const RecipesListScreen: React.FC<RecipesListScreenProps> = ({
  uiState,
  onOpenRecipe,
  onCreateRecipe,
  onGoToPantry,
}) => {
  const bcvRate = uiState.prefs.bcvRate;
  const hasActiveIngredients = uiState.ingredients.some((i) => !i.isArchived);

  return (
    <div className="px-4 pt-4 pb-28 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold text-[#4A2511]">
            Recetas y Escalador
          </h1>
          <p className="text-[13px] text-[#7A523B] mt-0.5">
            Toca una receta para escalar unidades o peso y hornear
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
        <div className="space-y-3">
          <CookieEmptyState
            title="Tu recetario está vacío"
            subtitle={
              hasActiveIngredients
                ? 'Paso 2: Ya tienes insumos en tu almacén. Crea tu primera receta usando tazas, cucharadas o gramos.'
                : 'Paso 1: Registra primero tus insumos en Almacén (harina, azúcar, huevos). Paso 2: Crea tu primera receta para calcular costos y peso por unidad.'
            }
            actionLabel="Crear primera receta"
            onActionClick={onCreateRecipe}
          />
          {!hasActiveIngredients && onGoToPantry && (
            <button
              type="button"
              onClick={onGoToPantry}
              data-testid="recipes_empty_go_pantry_button"
              className="w-full min-h-[46px] rounded-2xl bg-[#4A2511] text-white text-sm font-bold hover:bg-[#3A1C0D] transition-colors cursor-pointer"
            >
              Paso 1: Ir a Almacén a registrar insumos
            </button>
          )}
        </div>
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
                    <div className="text-xs text-[#7A523B] tabular-nums">
                      Tanda base: {bd.baseYield} {bd.yieldUnitName} · ~
                      {UnitConverter.formatPortionWeightShort(bd.basePortionWeightGrams)}{' '}
                      c/u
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
  onBakeBatch: (
    targetUnits: number,
    laborPercent: number,
    targetPortionWeightGrams: number
  ) => void;
  onNotify?: (msg: string) => void;
}

export const RecipeScalerScreen: React.FC<RecipeScalerScreenProps> = ({
  recipeWithIngredients,
  bcvRate,
  onBack,
  onEditRecipe,
  onUpdatePricing,
  onBakeBatch,
  onNotify,
}) => {
  const baseYield = Math.max(1, recipeWithIngredients.recipe.baseYield);

  const baseBreakdown = useMemo(
    () => RecipeCostCalculator.calculate(recipeWithIngredients),
    [recipeWithIngredients]
  );
  const basePortionGrams = baseBreakdown.basePortionWeightGrams;
  const formatPortionNum = (g: number) => {
    const rounded = Math.round(g * 10) / 10;
    return rounded % 1 === 0 ? String(Math.trunc(rounded)) : rounded.toFixed(1);
  };

  const [targetUnitsText, setTargetUnitsText] = useState(String(baseYield));
  const [targetPortionWeightText, setTargetPortionWeightText] = useState(
    formatPortionNum(basePortionGrams)
  );
  const [laborPercentText, setLaborPercentText] = useState(
    String(Math.round(recipeWithIngredients.recipe.laborPercent))
  );
  const [marginPercentText, setMarginPercentText] = useState(
    String(Math.round(recipeWithIngredients.recipe.profitMarginPercent))
  );
  const [showMissingStockDialog, setShowMissingStockDialog] = useState(false);
  const [copiedMode, setCopiedMode] = useState<'ALL' | 'MISSING' | null>(null);

  useEffect(() => {
    setTargetUnitsText(String(Math.max(1, recipeWithIngredients.recipe.baseYield)));
    setTargetPortionWeightText(formatPortionNum(basePortionGrams));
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
    basePortionGrams,
  ]);

  const parsedTarget = Number.parseInt(targetUnitsText, 10);
  const targetUnits = Math.min(
    5000,
    Math.max(1, Number.isNaN(parsedTarget) ? baseYield : parsedTarget)
  );
  const parsedPortionWeight = Number(targetPortionWeightText.replace(',', '.'));
  const targetPortionWeightGrams =
    !Number.isNaN(parsedPortionWeight) && parsedPortionWeight > 0
      ? Math.min(5000, Math.max(1, parsedPortionWeight))
      : basePortionGrams;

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
        marginPct,
        targetPortionWeightGrams
      ),
    [
      recipeWithIngredients,
      targetUnits,
      laborPct,
      marginPct,
      targetPortionWeightGrams,
    ]
  );

  const scalePresets = [
    { label: 'x0.5', units: Math.max(1, Math.round(baseYield * 0.5)) },
    { label: 'x1', units: baseYield },
    { label: 'x2', units: baseYield * 2 },
    { label: 'x3', units: baseYield * 3 },
  ];

  const quickPortionWeights = Array.from(
    new Set([Math.round(basePortionGrams * 10) / 10, 20, 30, 50, 80])
  ).sort((a, b) => a - b);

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
            <p className="text-xs text-[#7A523B] tabular-nums">
              Receta base: {baseYield} {breakdown.yieldUnitName} · ~
              {UnitConverter.formatPortionWeightShort(basePortionGrams)} c/u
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

        <div className="grid grid-cols-2 gap-2.5 mt-3">
          <div>
            <label className="block text-xs font-semibold text-[#7A523B] mb-1">
              Cantidad ({breakdown.yieldUnitName})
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

          <div>
            <label className="block text-xs font-semibold text-[#7A523B] mb-1">
              Peso por unidad (g)
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={targetPortionWeightText}
              onChange={(e) => {
                const v = e.target.value;
                if (/^\d*[.,]?\d*$/.test(v) && v.length <= 6) {
                  setTargetPortionWeightText(v);
                }
              }}
              data-testid="scaler_portion_weight_input"
              className="w-full rounded-xl border-[1.5px] border-[#4A2511]/40 focus:border-[#4A2511] bg-white px-3 py-2.5 text-sm font-bold text-[#4A2511] outline-none tabular-nums"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
          {quickPortionWeights.map((w) => {
            const isBase = Math.abs(w - basePortionGrams) < 0.05;
            const selected = Math.abs(targetPortionWeightGrams - w) < 0.05;
            return (
              <button
                key={w}
                type="button"
                onClick={() => setTargetPortionWeightText(formatPortionNum(w))}
                className={`px-2.5 py-1.5 min-h-[34px] rounded-xl text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                  selected
                    ? 'bg-[#4A2511] text-white border-[#4A2511]'
                    : 'bg-white text-[#4A2511] border-[#4A2511]/30 hover:bg-[#E5A96F]/20'
                }`}
              >
                {isBase
                  ? `Base (${UnitConverter.formatPortionWeightShort(w)})`
                  : `${w} g`}
              </button>
            );
          })}
        </div>

      </MigajaCard>

      {/* Tarjeta destacada: Peso total de la mezcla */}
      <MigajaCard
        containerColor="#FFFFFF"
        borderColor="#C67D3B"
        testId="scaler_total_weight_card"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#F5EDE0] border border-[#4A2511]/40 flex items-center justify-center shrink-0">
              <Scale className="w-5 h-5 text-[#C67D3B]" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#7A523B]">
                Peso total de la mezcla
              </div>
              <div className="text-xs text-[#7A523B] tabular-nums truncate">
                {targetUnits} {breakdown.yieldUnitName} ×{' '}
                {UnitConverter.formatPortionWeightShort(
                  breakdown.targetPortionWeightGrams
                )}{' '}
                c/u
              </div>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div
              data-testid="scaler_total_weight_value"
              className="font-display text-lg font-bold text-[#4A2511] tabular-nums"
            >
              {UnitConverter.formatWeightGrams(breakdown.targetBatchWeightGrams)}
            </div>
          </div>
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

      {/* Ingredientes necesarios y botón copiar lista */}
      <div className="space-y-2.5 pt-1">
        <h2 className="text-base font-bold text-[#4A2511]">
          Ingredientes necesarios ({breakdown.lines.length})
        </h2>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={async () => {
              const linesText = breakdown.lines.map((line) => {
                const householdText = UnitConverter.formatInputQuantity(
                  line.inputQuantityScaled,
                  line.inputUnit
                );
                const baseText = UnitConverter.formatBaseWithLargeUnit(
                  line.requiredBaseQuantity,
                  line.ingredient.kind
                );
                const isDirectBaseUnit =
                  (line.ingredient.kind === IngredientKind.SOLID_G &&
                    line.inputUnit === HouseholdUnit.GRAMS) ||
                  (line.ingredient.kind === IngredientKind.LIQUID_ML &&
                    line.inputUnit === HouseholdUnit.MILLILITERS) ||
                  (line.ingredient.kind === IngredientKind.UNIT &&
                    line.inputUnit === HouseholdUnit.UNIT);
                const qtyText = isDirectBaseUnit
                  ? baseText
                  : `${householdText} · ${baseText}`;
                return `• ${line.ingredient.name}: ${qtyText}`;
              });

              const summary = [
                `*${breakdown.recipeName}*`,
                `Pedido: ${targetUnits} ${breakdown.yieldUnitName} × ${UnitConverter.formatPortionWeightShort(
                  breakdown.targetPortionWeightGrams
                )} c/u`,
                `Peso total de la mezcla: ${UnitConverter.formatWeightGrams(
                  breakdown.targetBatchWeightGrams
                )}`,
                '',
                '*Ingredientes necesarios:*',
                ...linesText,
                '',
                `*Costo estimado:* ${CurrencyFormatter.formatUsd(
                  breakdown.totalProductionCostUsd
                )} (${CurrencyFormatter.formatBs(
                  breakdown.totalProductionCostUsd,
                  bcvRate
                )})`,
                `Precio sugerido tanda: ${CurrencyFormatter.formatUsd(
                  breakdown.suggestedBatchPriceUsd
                )} (${CurrencyFormatter.formatBs(
                  breakdown.suggestedBatchPriceUsd,
                  bcvRate
                )})`,
              ].join('\n');

              try {
                if (navigator.clipboard?.writeText) {
                  await navigator.clipboard.writeText(summary);
                } else {
                  const ta = document.createElement('textarea');
                  ta.value = summary;
                  ta.style.position = 'fixed';
                  ta.style.opacity = '0';
                  document.body.appendChild(ta);
                  ta.select();
                  document.execCommand('copy');
                  document.body.removeChild(ta);
                }
                setCopiedMode('ALL');
                onNotify?.('Lista copiada');
                window.setTimeout(() => setCopiedMode(null), 2500);
              } catch {
                onNotify?.('No se pudo copiar la lista');
              }
            }}
            data-testid="copy_ingredients_list_button"
            className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F5EDE0] border-[1.5px] border-[#4A2511] text-sm font-bold text-[#4A2511] hover:bg-[#E5A96F]/30 transition-colors cursor-pointer whitespace-nowrap"
          >
            {copiedMode === 'ALL' ? (
              <Check className="w-4 h-4 text-[#16A34A] shrink-0" />
            ) : (
              <Copy className="w-4 h-4 shrink-0" />
            )}
            <span>
              {copiedMode === 'ALL'
                ? 'Lista copiada'
                : 'Copiar lista para comprar / pesar'}
            </span>
          </button>

          {breakdown.missingLines.length > 0 && (
            <button
              type="button"
              onClick={async () => {
                const missingText = breakdown.missingLines.map(
                  (line) =>
                    `• ${line.ingredient.name}: falta ${UnitConverter.formatBaseWithLargeUnit(
                      line.missingBaseQuantity,
                      line.ingredient.kind
                    )}`
                );
                const summary = [
                  `*Faltantes para ${breakdown.recipeName}*`,
                  `Pedido: ${targetUnits} ${breakdown.yieldUnitName} × ${UnitConverter.formatPortionWeightShort(
                    breakdown.targetPortionWeightGrams
                  )} c/u`,
                  '',
                  '*Por comprar:*',
                  ...missingText,
                ].join('\n');

                try {
                  if (navigator.clipboard?.writeText) {
                    await navigator.clipboard.writeText(summary);
                  } else {
                    const ta = document.createElement('textarea');
                    ta.value = summary;
                    ta.style.position = 'fixed';
                    ta.style.opacity = '0';
                    document.body.appendChild(ta);
                    ta.select();
                    document.execCommand('copy');
                    document.body.removeChild(ta);
                  }
                  setCopiedMode('MISSING');
                  onNotify?.('Lista copiada');
                  window.setTimeout(() => setCopiedMode(null), 2500);
                } catch {
                  onNotify?.('No se pudo copiar la lista');
                }
              }}
              data-testid="copy_missing_ingredients_button"
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#FEF3C7] border border-[#D97706] text-xs font-bold text-[#4A2511] hover:bg-[#FDE68A] transition-colors cursor-pointer whitespace-nowrap"
            >
              {copiedMode === 'MISSING' ? (
                <Check className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
              ) : (
                <Copy className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>
                {copiedMode === 'MISSING' ? 'Copiado' : 'Solo faltantes'}
              </span>
            </button>
          )}
        </div>
      </div>

      <div className="space-y-2.5">
        {breakdown.lines.map((line) => {
          const missing = line.missingBaseQuantity > 0.001;
          const householdText = UnitConverter.formatInputQuantity(
            line.inputQuantityScaled,
            line.inputUnit
          );
          const baseText = UnitConverter.formatBaseWithLargeUnit(
            line.requiredBaseQuantity,
            line.ingredient.kind
          );
          const isDirectBaseUnit =
            (line.ingredient.kind === IngredientKind.SOLID_G &&
              line.inputUnit === HouseholdUnit.GRAMS) ||
            (line.ingredient.kind === IngredientKind.LIQUID_ML &&
              line.inputUnit === HouseholdUnit.MILLILITERS) ||
            (line.ingredient.kind === IngredientKind.UNIT &&
              line.inputUnit === HouseholdUnit.UNIT);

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
                  <div className="text-sm font-bold text-[#4A2511] tabular-nums">
                    {isDirectBaseUnit ? baseText : `${householdText} · ${baseText}`}
                  </div>
                  <div className="flex items-center gap-1 mt-0.5">
                    {missing ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-[#DC2626] shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                    )}
                    <span
                      className={`text-xs tabular-nums ${
                        missing ? 'text-[#DC2626] font-medium' : 'text-[#16A34A]'
                      }`}
                    >
                      {missing
                        ? `Faltan ${UnitConverter.formatBaseWithLargeUnit(
                            line.missingBaseQuantity,
                            line.ingredient.kind
                          )} en almacén`
                        : `En almacén: ${UnitConverter.formatBaseWithLargeUnit(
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
            onBakeBatch(targetUnits, laborPct, targetPortionWeightGrams);
          }
        }}
        data-testid="bake_batch_button"
        className="w-full h-[54px] rounded-2xl bg-[#4A2511] text-white font-bold text-base inline-flex items-center justify-center gap-2 hover:bg-[#3A1C0D] active:scale-[0.99] transition-all cursor-pointer"
      >
        <Flame className="w-5 h-5" />
        <span>
          Hornear esta tanda ({targetUnits} {breakdown.yieldUnitName} ·{' '}
          {UnitConverter.formatPortionWeightShort(
            breakdown.targetPortionWeightGrams
          )}{' '}
          c/u)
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
                  onBakeBatch(targetUnits, laborPct, targetPortionWeightGrams);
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
    portionWeightGrams?: number | null;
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
  const selectableIngredients = useMemo(
    () =>
      allIngredients.filter(
        (i) =>
          !i.isArchived ||
          existingRecipe?.items.some((it) => it.ingredient.id === i.id)
      ),
    [allIngredients, existingRecipe]
  );

  const [name, setName] = useState(existingRecipe?.recipe.name ?? '');
  const [baseYieldText, setBaseYieldText] = useState(
    String(existingRecipe?.recipe.baseYield ?? 12)
  );
  const [yieldUnitName, setYieldUnitName] = useState(
    existingRecipe?.recipe.yieldUnitName ?? 'galletas'
  );
  const [portionWeightText, setPortionWeightText] = useState(
    existingRecipe?.recipe.portionWeightGrams
      ? String(existingRecipe.recipe.portionWeightGrams)
      : ''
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
    if (selectableIngredients.length > 0) {
      const first = selectableIngredients[0];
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

  const estimatedTotalWeightGrams = rows.reduce((sum, row) => {
    const ing = allIngredients.find((i) => i.id === row.ingredientId);
    if (!ing) return sum;
    const qtyVal = Number(row.quantityText.replace(',', '.')) || 0;
    if (qtyVal <= 0) return sum;
    const baseQty = UnitConverter.convertToBase(qtyVal, row.unit, ing);
    return sum + (ing.kind === IngredientKind.UNIT ? baseQty * 50.0 : baseQty);
  }, 0);

  const autoPortionGrams =
    parsedYield > 0 && estimatedTotalWeightGrams > 0
      ? Math.max(
          1,
          Math.round((estimatedTotalWeightGrams / parsedYield) * 10) / 10
        )
      : 50;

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

          <div>
            <label className="block text-xs font-semibold text-[#7A523B] mb-1">
              Peso por unidad (g) (opcional)
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={portionWeightText}
              placeholder={`Auto (~${UnitConverter.formatPortionWeightShort(
                autoPortionGrams
              )})`}
              onChange={(e) => {
                if (/^\d*[.,]?\d*$/.test(e.target.value)) {
                  setPortionWeightText(e.target.value);
                }
              }}
              className="w-full rounded-xl border-[1.5px] border-[#4A2511]/40 focus:border-[#4A2511] px-3 py-2.5 text-sm font-medium text-[#4A2511] outline-none tabular-nums"
            />
            <p className="text-[11px] text-[#7A523B] mt-1 tabular-nums">
              Masa total estimada: {UnitConverter.formatWeightGrams(estimatedTotalWeightGrams)} · Si lo dejas vacío se calcula automático
            </p>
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
              {selectableIngredients.length === 0
                ? 'Tu almacén activo está vacío. Crea tu primer insumo para agregarlo a esta receta.'
                : 'Aún no has agregado ingredientes a esta receta.'}
            </p>
          </MigajaCard>
        )}

        {rows.map((row, idx) => {
          const selectedIngredient =
            selectableIngredients.find((i) => i.id === row.ingredientId) ??
            allIngredients.find((i) => i.id === row.ingredientId) ??
            selectableIngredients[0];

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
                  const ing = selectableIngredients.find((i) => i.id === val);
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
                {selectableIngredients.map((ing) => (
                  <option key={ing.id} value={ing.id}>
                    {ing.name} ({INGREDIENT_KIND_META[ing.kind].baseUnitShort})
                    {ing.isArchived ? ' · Archivado' : ''}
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
          const def = selectableIngredients[0];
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
          {selectableIngredients.length === 0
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
            const parsedPortion = Number(portionWeightText.replace(',', '.'));
            const portionWeightGrams =
              portionWeightText.trim() !== '' &&
              !Number.isNaN(parsedPortion) &&
              parsedPortion > 0
                ? parsedPortion
                : null;
            await onSaveRecipe({
              recipeId: existingRecipe?.recipe.id ?? null,
              name,
              baseYield: parsedYield,
              yieldUnitName,
              laborPercent: Number(laborPercentText) || 30,
              profitMarginPercent: Number(marginPercentText) || 45,
              portionWeightGrams,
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
  const [packageQty, setPackageQty] = useState('1');
  const [packageUnit, setPackageUnit] = useState<PantryInputUnit>('kg');
  const [packagePriceUsd, setPackagePriceUsd] = useState('2.50');
  const [initialStock, setInitialStock] = useState('1');
  const [stockUnit, setStockUnit] = useState<PantryInputUnit>('kg');
  const [minStock, setMinStock] = useState('200');
  const [minUnit, setMinUnit] = useState<PantryInputUnit>('g');

  useEffect(() => {
    if (open) {
      setIngName('');
      setKind(IngredientKind.SOLID_G);
      setPackageQty('1');
      setPackageUnit('kg');
      setPackagePriceUsd('2.50');
      setInitialStock('1');
      setStockUnit('kg');
      setMinStock('200');
      setMinUnit('g');
    }
  }, [open]);

  if (!open) return null;

  const availableUnits = UnitConverter.pantryUnitsFor(kind);
  const activePkgUnit = availableUnits.includes(packageUnit)
    ? packageUnit
    : availableUnits[0];
  const activeStockUnit = availableUnits.includes(stockUnit)
    ? stockUnit
    : availableUnits[0];
  const activeMinUnit = availableUnits.includes(minUnit)
    ? minUnit
    : availableUnits[0];

  const qtyRaw = Number(packageQty.replace(',', '.')) || 0;
  const stockRaw = Number(initialStock.replace(',', '.')) || 0;
  const minRaw = Number(minStock.replace(',', '.')) || 0;
  const priceNum = Number(packagePriceUsd.replace(',', '.')) || 0;

  const qtyBase = UnitConverter.pantryUnitToBase(qtyRaw, activePkgUnit);
  const stockBase = UnitConverter.pantryUnitToBase(stockRaw, activeStockUnit);
  const minBase = UnitConverter.pantryUnitToBase(minRaw, activeMinUnit);
  const isValid = ingName.trim().length > 0 && qtyBase > 0;

  const formatConvertedVal = (baseVal: number, targetUnit: PantryInputUnit) => {
    const val = UnitConverter.baseToPantryUnit(baseVal, targetUnit);
    return String(Math.round(val * 1000) / 1000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
      <div className="w-full max-w-md rounded-2xl bg-[#FFFFFF] border-[1.5px] border-[#4A2511] p-5 shadow-xl my-auto">
        <h2 className="font-display text-lg font-semibold text-[#4A2511] mb-3">
          Nuevo insumo
        </h2>

        <div className="space-y-2.5">
          <div>
            <label className="block text-xs font-semibold text-[#7A523B] mb-1">
              Nombre (si usas varias marcas, agrégala aquí)
            </label>
            <input
              type="text"
              value={ingName}
              placeholder="Ej. Harina PAN o Mantequilla Mavesa"
              onChange={(e) => setIngName(e.target.value)}
              data-testid="new_ingredient_name_input"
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
                      setPackageUnit('und');
                      setStockUnit('und');
                      setMinUnit('und');
                      setPackageQty('12');
                      setInitialStock('12');
                      setMinStock('4');
                    } else if (k === IngredientKind.LIQUID_ML) {
                      setPackageUnit('L');
                      setStockUnit('L');
                      setMinUnit('ml');
                      setPackageQty('1');
                      setInitialStock('1');
                      setMinStock('200');
                    } else {
                      setPackageUnit('kg');
                      setStockUnit('kg');
                      setMinUnit('g');
                      setPackageQty('1');
                      setInitialStock('1');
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
              <div className="flex items-center justify-between mb-1 gap-1">
                <label className="block text-xs font-semibold text-[#7A523B]">
                  Presentación ({activePkgUnit})
                </label>
                {availableUnits.length > 1 && (
                  <div className="flex items-center gap-0.5 bg-[#F5EDE0] rounded-lg p-0.5 border border-[#4A2511]/25">
                    {availableUnits.map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => {
                          if (u === activePkgUnit) return;
                          setPackageUnit(u);
                          if (qtyBase > 0) {
                            setPackageQty(formatConvertedVal(qtyBase, u));
                          }
                        }}
                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold cursor-pointer ${
                          activePkgUnit === u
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
                value={packageQty}
                onChange={(e) => setPackageQty(e.target.value)}
                className="w-full rounded-xl border-[1.5px] border-[#4A2511]/40 px-3 py-2 text-sm text-[#4A2511] outline-none tabular-nums"
              />
              {(activePkgUnit === 'kg' || activePkgUnit === 'L') && qtyBase > 0 && (
                <p className="text-[11px] text-[#7A523B] mt-0.5 tabular-nums">
                  = {UnitConverter.formatBaseQuantity(qtyBase, kind)}
                </p>
              )}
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
              <div className="flex items-center justify-between mb-1 gap-1">
                <label className="block text-xs font-semibold text-[#7A523B]">
                  Stock actual ({activeStockUnit})
                </label>
                {availableUnits.length > 1 && (
                  <div className="flex items-center gap-0.5 bg-[#F5EDE0] rounded-lg p-0.5 border border-[#4A2511]/25">
                    {availableUnits.map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => {
                          if (u === activeStockUnit) return;
                          setStockUnit(u);
                          if (stockBase >= 0) {
                            setInitialStock(formatConvertedVal(stockBase, u));
                          }
                        }}
                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold cursor-pointer ${
                          activeStockUnit === u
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
                value={initialStock}
                onChange={(e) => setInitialStock(e.target.value)}
                className="w-full rounded-xl border-[1.5px] border-[#4A2511]/40 px-3 py-2 text-sm text-[#4A2511] outline-none tabular-nums"
              />
              {(activeStockUnit === 'kg' || activeStockUnit === 'L') && stockBase > 0 && (
                <p className="text-[11px] text-[#7A523B] mt-0.5 tabular-nums">
                  = {UnitConverter.formatBaseQuantity(stockBase, kind)}
                </p>
              )}
            </div>
            <div>
              <div className="flex items-center justify-between mb-1 gap-1">
                <label className="block text-xs font-semibold text-[#7A523B]">
                  Mínimo alerta ({activeMinUnit})
                </label>
                {availableUnits.length > 1 && (
                  <div className="flex items-center gap-0.5 bg-[#F5EDE0] rounded-lg p-0.5 border border-[#4A2511]/25">
                    {availableUnits.map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => {
                          if (u === activeMinUnit) return;
                          setMinUnit(u);
                          if (minBase >= 0) {
                            setMinStock(formatConvertedVal(minBase, u));
                          }
                        }}
                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold cursor-pointer ${
                          activeMinUnit === u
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
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="w-full rounded-xl border-[1.5px] border-[#4A2511]/40 px-3 py-2 text-sm text-[#4A2511] outline-none tabular-nums"
              />
              {(activeMinUnit === 'kg' || activeMinUnit === 'L') && minBase > 0 && (
                <p className="text-[11px] text-[#7A523B] mt-0.5 tabular-nums">
                  = {UnitConverter.formatBaseQuantity(minBase, kind)}
                </p>
              )}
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
                initialStockBase: stockBase,
                minStockBase: minBase,
                packagePriceUsd: priceNum,
                packageQuantityBase: qtyBase,
              })
            }
            data-testid="confirm_create_ingredient_button"
            className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#4A2511] text-white text-sm font-bold disabled:opacity-50 cursor-pointer"
          >
            Crear insumo
          </button>
        </div>
      </div>
    </div>
  );
};
