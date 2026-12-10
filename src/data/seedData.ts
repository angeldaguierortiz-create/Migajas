import { RecipeCostCalculator } from '../domain/recipeCostCalculator';
import { UnitConverter } from '../domain/unitConverter';
import {
  CASH_ENTRY_TYPE_LABELS,
  CashEntry,
  Ingredient,
  Recipe,
  RecipeWithIngredients,
} from '../types/migaja';

export const LEGACY_SEED_INGREDIENT_IDS = new Set([
  'ing_harina',
  'ing_mantequilla',
  'ing_azucar',
  'ing_chispas',
  'ing_vainilla',
]);

export const LEGACY_SEED_RECIPE_IDS = new Set(['rec_galletas_chispas']);

export function buildSeedData(): {
  ingredients: Ingredient[];
  recipes: Recipe[];
} {
  return {
    ingredients: [],
    recipes: [],
  };
}

export function resolveRecipesWithIngredients(
  recipes: Recipe[],
  ingredients: Ingredient[]
): RecipeWithIngredients[] {
  const ingMap = new Map(ingredients.map((i) => [i.id, i]));
  return [...recipes]
    .sort((a, b) => (b.lastBakedAt ?? b.createdAt) - (a.lastBakedAt ?? a.createdAt))
    .map((recipe) => ({
      recipe,
      items: recipe.items
        .map((ri) => {
          const ing = ingMap.get(ri.ingredientId);
          if (!ing) return null;
          return { recipeIngredient: ri, ingredient: ing };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null),
    }));
}

export function buildShareableBackupSummary(params: {
  recipesWithIngredients: RecipeWithIngredients[];
  ingredients: Ingredient[];
  cashEntries: CashEntry[];
  bcvRate: number;
}): string {
  const { recipesWithIngredients, ingredients, cashEntries, bcvRate } = params;
  const lines: string[] = [
    '=== RESPALDO MIGAJA (Desserts Factory) ===',
    `Tasa BCV actual: Bs. ${bcvRate.toFixed(2)}`,
    '',
    `RECETAS (${recipesWithIngredients.length}):`,
  ];

  recipesWithIngredients.forEach((r) => {
    const bd = RecipeCostCalculator.calculate(r);
    lines.push(
      `- ${r.recipe.name} (${r.recipe.baseYield} ${r.recipe.yieldUnitName} · ~${UnitConverter.formatPortionWeightShort(
        bd.basePortionWeightGrams
      )} c/u) | Costo: $${bd.totalProductionCostUsd.toFixed(2)} | Sugerido: $${bd.suggestedBatchPriceUsd.toFixed(2)}`
    );
  });

  const activeIngredients = ingredients.filter((i) => !i.isArchived);
  lines.push('', `ALMACÉN (${activeIngredients.length} insumos):`);
  activeIngredients.forEach((i) => {
    lines.push(`- ${i.name}: ${UnitConverter.formatBaseQuantity(i.currentStockBase, i.kind)}`);
  });

  lines.push('', `MOVIMIENTOS DE CAJA (${cashEntries.length}):`);
  cashEntries.slice(0, 20).forEach((c) => {
    lines.push(
      `- [${CASH_ENTRY_TYPE_LABELS[c.type]}] ${c.title}: $${c.amountUsd.toFixed(2)} (BCV ${c.bcvRateSnapshot.toFixed(2)})`
    );
  });

  return lines.join('\n');
}
