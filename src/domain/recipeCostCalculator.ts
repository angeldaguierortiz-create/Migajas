import {
  HOUSEHOLD_UNIT_META,
  HouseholdUnit,
  Ingredient,
  RecipeWithIngredients,
} from '../types/migaja';

export interface ScaledIngredientLine {
  ingredient: Ingredient;
  inputQuantityScaled: number;
  inputUnit: HouseholdUnit;
  inputUnitLabel: string;
  requiredBaseQuantity: number;
  availableBaseQuantity: number;
  missingBaseQuantity: number;
  lineCostUsd: number;
  hasPriceIncrease: boolean;
}

export interface RecipeCostBreakdown {
  recipeId: string;
  recipeName: string;
  baseYield: number;
  targetUnits: number;
  scaleFactor: number;
  yieldUnitName: string;
  lines: ScaledIngredientLine[];
  ingredientsCostUsd: number;
  laborPercent: number;
  laborCostUsd: number;
  totalProductionCostUsd: number;
  profitMarginPercent: number;
  suggestedBatchPriceUsd: number;
  suggestedUnitPriceUsd: number;
  effectiveBatchPriceUsd: number;
  effectiveUnitPriceUsd: number;
  estimatedProfitUsd: number;
  profitShareOfPricePercent: number;
  costPerUnitUsd: number;
  missingLines: ScaledIngredientLine[];
  hasLowMarginAlert: boolean;
  hasIngredientPriceIncrease: boolean;
}

export const RecipeCostCalculator = {
  calculate(
    recipeWithIngredients: RecipeWithIngredients,
    targetUnitsArg?: number,
    overrideLaborPercent?: number,
    overrideMarginPercent?: number
  ): RecipeCostBreakdown {
    const { recipe, items } = recipeWithIngredients;
    const safeBaseYield = Math.max(1, recipe.baseYield);
    const safeTargetUnits = Math.max(1, targetUnitsArg ?? recipe.baseYield);
    const scaleFactor = safeTargetUnits / safeBaseYield;

    const laborPct = Math.max(0.0, overrideLaborPercent ?? recipe.laborPercent);
    const marginPct = Math.max(0.0, overrideMarginPercent ?? recipe.profitMarginPercent);

    const lines: ScaledIngredientLine[] = items.map((item) => {
      const ing = item.ingredient;
      const reqBase = item.recipeIngredient.baseQuantity * scaleFactor;
      const avail = Math.max(0.0, ing.currentStockBase);
      const missing = Math.max(0.0, reqBase - avail);
      const lineCost = reqBase * ing.costPerBaseUnitUsd;
      const increased =
        ing.previousCostPerBaseUnitUsd !== null &&
        ing.costPerBaseUnitUsd > ing.previousCostPerBaseUnitUsd * 1.01;

      return {
        ingredient: ing,
        inputQuantityScaled: item.recipeIngredient.inputQuantity * scaleFactor,
        inputUnit: item.recipeIngredient.inputUnit,
        inputUnitLabel: HOUSEHOLD_UNIT_META[item.recipeIngredient.inputUnit].shortLabel,
        requiredBaseQuantity: reqBase,
        availableBaseQuantity: avail,
        missingBaseQuantity: missing,
        lineCostUsd: lineCost,
        hasPriceIncrease: increased,
      };
    });

    const ingredientsCost = lines.reduce((sum, l) => sum + l.lineCostUsd, 0);
    const laborCost = ingredientsCost * (laborPct / 100.0);
    const totalProductionCost = ingredientsCost + laborCost;
    const suggestedBatchPrice = totalProductionCost * (1.0 + marginPct / 100.0);
    const suggestedUnitPrice = suggestedBatchPrice / safeTargetUnits;

    const effectiveBatchPrice =
      recipe.customSellingPriceUsd !== null
        ? recipe.customSellingPriceUsd * scaleFactor
        : suggestedBatchPrice;
    const effectiveUnitPrice = effectiveBatchPrice / safeTargetUnits;
    const estimatedProfit = effectiveBatchPrice - totalProductionCost;
    const profitSharePercent =
      effectiveBatchPrice > 0.0 ? (estimatedProfit / effectiveBatchPrice) * 100.0 : 0.0;

    const costPerUnit = totalProductionCost / safeTargetUnits;
    const missingLines = lines.filter((l) => l.missingBaseQuantity > 0.001);
    const hasPriceIncrease = lines.some((l) => l.hasPriceIncrease);
    const lowMargin = profitSharePercent < 15.0 || hasPriceIncrease;

    return {
      recipeId: recipe.id,
      recipeName: recipe.name,
      baseYield: safeBaseYield,
      targetUnits: safeTargetUnits,
      scaleFactor,
      yieldUnitName: recipe.yieldUnitName,
      lines,
      ingredientsCostUsd: ingredientsCost,
      laborPercent: laborPct,
      laborCostUsd: laborCost,
      totalProductionCostUsd: totalProductionCost,
      profitMarginPercent: marginPct,
      suggestedBatchPriceUsd: suggestedBatchPrice,
      suggestedUnitPriceUsd: suggestedUnitPrice,
      effectiveBatchPriceUsd: effectiveBatchPrice,
      effectiveUnitPriceUsd: effectiveUnitPrice,
      estimatedProfitUsd: estimatedProfit,
      profitShareOfPricePercent: profitSharePercent,
      costPerUnitUsd: costPerUnit,
      missingLines,
      hasLowMarginAlert: lowMargin,
      hasIngredientPriceIncrease: hasPriceIncrease,
    };
  },
};
