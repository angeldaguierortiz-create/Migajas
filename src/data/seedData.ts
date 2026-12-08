import { RecipeCostCalculator } from '../domain/recipeCostCalculator';
import { UnitConverter } from '../domain/unitConverter';
import {
  CASH_ENTRY_TYPE_LABELS,
  CashEntry,
  HouseholdUnit,
  Ingredient,
  IngredientKind,
  Recipe,
  RecipeWithIngredients,
} from '../types/migaja';

export function buildSeedData(now = Date.now()): {
  ingredients: Ingredient[];
  recipes: Recipe[];
} {
  const ingredients: Ingredient[] = [
    {
      id: 'ing_harina',
      name: 'Harina todo uso',
      kind: IngredientKind.SOLID_G,
      currentStockBase: 1000.0,
      minStockBase: 300.0,
      capacityBase: 1500.0,
      costPerBaseUnitUsd: 0.0018, // $1.80 / kg
      previousCostPerBaseUnitUsd: null,
      gramsPerCup: 125.0,
      updatedAt: now,
    },
    {
      id: 'ing_mantequilla',
      name: 'Mantequilla',
      kind: IngredientKind.SOLID_G,
      currentStockBase: 500.0,
      minStockBase: 150.0,
      capacityBase: 1000.0,
      costPerBaseUnitUsd: 0.0085, // $4.25 / 500g
      previousCostPerBaseUnitUsd: null,
      gramsPerCup: 225.0,
      updatedAt: now,
    },
    {
      id: 'ing_azucar',
      name: 'Azúcar',
      kind: IngredientKind.SOLID_G,
      currentStockBase: 1000.0,
      minStockBase: 250.0,
      capacityBase: 1500.0,
      costPerBaseUnitUsd: 0.0016, // $1.60 / kg
      previousCostPerBaseUnitUsd: null,
      gramsPerCup: 200.0,
      updatedAt: now,
    },
    {
      id: 'ing_chispas',
      name: 'Chispas de chocolate',
      kind: IngredientKind.SOLID_G,
      currentStockBase: 400.0,
      minStockBase: 150.0,
      capacityBase: 800.0,
      costPerBaseUnitUsd: 0.012, // $6.00 / 500g
      previousCostPerBaseUnitUsd: null,
      gramsPerCup: 170.0,
      updatedAt: now,
    },
    {
      id: 'ing_vainilla',
      name: 'Esencia de vainilla',
      kind: IngredientKind.LIQUID_ML,
      currentStockBase: 120.0,
      minStockBase: 30.0,
      capacityBase: 250.0,
      costPerBaseUnitUsd: 0.015, // $3.75 / 250ml
      previousCostPerBaseUnitUsd: null,
      gramsPerCup: 240.0,
      updatedAt: now,
    },
  ];

  const recipes: Recipe[] = [
    {
      id: 'rec_galletas_chispas',
      name: 'Galletas con chispas de chocolate',
      baseYield: 12,
      yieldUnitName: 'galletas',
      laborPercent: 30.0,
      profitMarginPercent: 45.0,
      customSellingPriceUsd: null,
      createdAt: now,
      lastBakedAt: null,
      items: [
        {
          ingredientId: 'ing_harina',
          inputQuantity: 2.0,
          inputUnit: HouseholdUnit.CUP,
          baseQuantity: 250.0,
        },
        {
          ingredientId: 'ing_mantequilla',
          inputQuantity: 115.0,
          inputUnit: HouseholdUnit.GRAMS,
          baseQuantity: 115.0,
        },
        {
          ingredientId: 'ing_azucar',
          inputQuantity: 0.75,
          inputUnit: HouseholdUnit.CUP,
          baseQuantity: 150.0,
        },
        {
          ingredientId: 'ing_chispas',
          inputQuantity: 1.0,
          inputUnit: HouseholdUnit.CUP,
          baseQuantity: 170.0,
        },
        {
          ingredientId: 'ing_vainilla',
          inputQuantity: 1.0,
          inputUnit: HouseholdUnit.TEASPOON,
          baseQuantity: 5.0,
        },
      ],
    },
  ];

  return { ingredients, recipes };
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
      `- ${r.recipe.name} (${r.recipe.baseYield} ${r.recipe.yieldUnitName}) | Costo: $${bd.totalProductionCostUsd.toFixed(2)} | Sugerido: $${bd.suggestedBatchPriceUsd.toFixed(2)}`
    );
  });

  lines.push('', `ALMACÉN (${ingredients.length} insumos):`);
  ingredients.forEach((i) => {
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
