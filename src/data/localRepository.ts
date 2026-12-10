import { RecipeCostCalculator } from '../domain/recipeCostCalculator';
import { UnitConverter } from '../domain/unitConverter';
import {
  AppPreferencesState,
  CashEntry,
  CashEntryType,
  DEFAULT_PREFS,
  Ingredient,
  IngredientKind,
  InventoryMovement,
  MovementType,
  Recipe,
  RecipeIngredientDraft,
  RecipeIngredientItem,
} from '../types/migaja';
import {
  LEGACY_SEED_INGREDIENT_IDS,
  LEGACY_SEED_RECIPE_IDS,
  resolveRecipesWithIngredients,
} from './seedData';

const STORAGE_KEY = 'migaja_local_store_v1';

export interface LocalStoreSnapshot {
  prefs: AppPreferencesState;
  ingredients: Ingredient[];
  recipes: Recipe[];
  movements: InventoryMovement[];
  cashEntries: CashEntry[];
}

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function loadLocalSnapshot(): LocalStoreSnapshot {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalStoreSnapshot>;
      const prefs: AppPreferencesState = {
        ...DEFAULT_PREFS,
        ...(parsed.prefs ?? {}),
      };
      let ingredients = Array.isArray(parsed.ingredients) ? parsed.ingredients : [];
      let recipes = Array.isArray(parsed.recipes) ? parsed.recipes : [];
      const movements = Array.isArray(parsed.movements) ? parsed.movements : [];
      const cashEntries = Array.isArray(parsed.cashEntries) ? parsed.cashEntries : [];

      const hasOnlyUntouchedLegacySeed =
        !prefs.hasUserActivity &&
        movements.length === 0 &&
        cashEntries.length === 0 &&
        ingredients.every((i) => LEGACY_SEED_INGREDIENT_IDS.has(i.id)) &&
        recipes.every((r) => LEGACY_SEED_RECIPE_IDS.has(r.id));

      if (hasOnlyUntouchedLegacySeed && (ingredients.length > 0 || recipes.length > 0)) {
        ingredients = [];
        recipes = [];
        const cleaned: LocalStoreSnapshot = {
          prefs: { ...prefs, hasSeededInitialData: true },
          ingredients,
          recipes,
          movements,
          cashEntries,
        };
        saveLocalSnapshot(cleaned);
        return cleaned;
      }

      return {
        prefs: { ...prefs, hasSeededInitialData: true },
        ingredients,
        recipes,
        movements,
        cashEntries,
      };
    }
  } catch {
    // Fallback cleanly if storage is corrupted
  }

  const initial: LocalStoreSnapshot = {
    prefs: { ...DEFAULT_PREFS, hasSeededInitialData: true },
    ingredients: [],
    recipes: [],
    movements: [],
    cashEntries: [],
  };
  saveLocalSnapshot(initial);
  return initial;
}

export function saveLocalSnapshot(snapshot: LocalStoreSnapshot): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore quota errors gracefully
  }
}

export const LocalActions = {
  updateBcvRateManual(snapshot: LocalStoreSnapshot, newRate: number): LocalStoreSnapshot {
    if (newRate <= 0) return snapshot;
    const next: LocalStoreSnapshot = {
      ...snapshot,
      prefs: {
        ...snapshot.prefs,
        bcvRate: newRate,
        isManualRateOverride: true,
      },
    };
    saveLocalSnapshot(next);
    return next;
  },

  applyOfficialBcvRate(
    snapshot: LocalStoreSnapshot,
    newRate: number,
    sourceDateIso: string | null
  ): LocalStoreSnapshot {
    if (newRate <= 0) return snapshot;
    const next: LocalStoreSnapshot = {
      ...snapshot,
      prefs: {
        ...snapshot.prefs,
        bcvRate: newRate,
        isManualRateOverride: false,
        lastBcvSyncTimestamp: Date.now(),
        lastBcvOfficialSourceDate: sourceDateIso ?? snapshot.prefs.lastBcvOfficialSourceDate,
      },
    };
    saveLocalSnapshot(next);
    return next;
  },

  completeOnboarding(snapshot: LocalStoreSnapshot): LocalStoreSnapshot {
    const next = {
      ...snapshot,
      prefs: { ...snapshot.prefs, onboardingCompleted: true },
    };
    saveLocalSnapshot(next);
    return next;
  },

  dismissBackupBanner(snapshot: LocalStoreSnapshot): LocalStoreSnapshot {
    const next = {
      ...snapshot,
      prefs: { ...snapshot.prefs, backupBannerDismissed: true },
    };
    saveLocalSnapshot(next);
    return next;
  },

  createIngredient(
    snapshot: LocalStoreSnapshot,
    params: {
      name: string;
      kind: IngredientKind;
      initialStockBase: number;
      minStockBase: number;
      packagePriceUsd: number;
      packageQuantityBase: number;
      recordCash: boolean;
    }
  ): { snapshot: LocalStoreSnapshot; createdId: string } {
    const safeQty = Math.max(1.0, params.packageQuantityBase);
    const unitCost = params.packagePriceUsd > 0 ? params.packagePriceUsd / safeQty : 0;
    const now = Date.now();
    const rate = snapshot.prefs.bcvRate;
    const capacity = Math.max(
      Math.max(params.initialStockBase, params.minStockBase * 3.0),
      safeQty
    );
    const newId = generateId('ing');

    const newIng: Ingredient = {
      id: newId,
      name: params.name.trim(),
      kind: params.kind,
      currentStockBase: Math.max(0.0, params.initialStockBase),
      minStockBase: Math.max(0.0, params.minStockBase),
      capacityBase: capacity,
      costPerBaseUnitUsd: unitCost,
      previousCostPerBaseUnitUsd: null,
      gramsPerCup: UnitConverter.defaultGramsPerCup(params.name, params.kind),
      updatedAt: now,
      isArchived: false,
    };

    const movements = [...snapshot.movements];
    const cashEntries = [...snapshot.cashEntries];

    if (params.initialStockBase > 0) {
      const valueUsd = params.initialStockBase * unitCost;
      movements.unshift({
        id: generateId('mov'),
        ingredientId: newId,
        ingredientNameSnapshot: newIng.name,
        recipeId: null,
        recipeNameSnapshot: null,
        type: MovementType.PURCHASE,
        quantityDeltaBase: params.initialStockBase,
        unitLabel: params.kind === IngredientKind.SOLID_G ? 'g' : params.kind === IngredientKind.LIQUID_ML ? 'ml' : 'und',
        amountUsd: valueUsd,
        bcvRateSnapshot: rate,
        note: 'Stock inicial de insumo',
        timestamp: now,
      });

      if (params.recordCash && valueUsd > 0) {
        cashEntries.unshift({
          id: generateId('cash'),
          type: CashEntryType.INGREDIENT_PURCHASE,
          title: `Compra: ${newIng.name}`,
          categoryLabel: 'Insumos',
          amountUsd: valueUsd,
          bcvRateSnapshot: rate,
          recipeId: null,
          recipeNameSnapshot: null,
          ingredientId: newId,
          timestamp: now,
        });
      }
    }

    const next: LocalStoreSnapshot = {
      ...snapshot,
      prefs: { ...snapshot.prefs, hasUserActivity: true },
      ingredients: [...snapshot.ingredients, newIng].sort((a, b) =>
        a.name.localeCompare(b.name, 'es')
      ),
      movements,
      cashEntries,
    };
    saveLocalSnapshot(next);
    return { snapshot: next, createdId: newId };
  },

  restockIngredient(
    snapshot: LocalStoreSnapshot,
    params: {
      ingredientId: string;
      addedQuantityBase: number;
      totalPurchaseUsd: number;
      recordCashExpense: boolean;
    }
  ): LocalStoreSnapshot {
    if (params.addedQuantityBase <= 0) return snapshot;
    const now = Date.now();
    const rate = snapshot.prefs.bcvRate;
    const target = snapshot.ingredients.find((i) => i.id === params.ingredientId);
    if (!target) return snapshot;

    const newUnitCost =
      params.totalPurchaseUsd > 0
        ? params.totalPurchaseUsd / params.addedQuantityBase
        : target.costPerBaseUnitUsd;
    const newStock = target.currentStockBase + params.addedQuantityBase;

    const updatedIng: Ingredient = {
      ...target,
      currentStockBase: newStock,
      capacityBase: Math.max(target.capacityBase, newStock),
      previousCostPerBaseUnitUsd:
        params.totalPurchaseUsd > 0 ? target.costPerBaseUnitUsd : target.previousCostPerBaseUnitUsd,
      costPerBaseUnitUsd: newUnitCost,
      updatedAt: now,
    };

    const unitLabel =
      target.kind === IngredientKind.SOLID_G ? 'g' : target.kind === IngredientKind.LIQUID_ML ? 'ml' : 'und';

    const movements: InventoryMovement[] = [
      {
        id: generateId('mov'),
        ingredientId: target.id,
        ingredientNameSnapshot: target.name,
        recipeId: null,
        recipeNameSnapshot: null,
        type: MovementType.PURCHASE,
        quantityDeltaBase: params.addedQuantityBase,
        unitLabel,
        amountUsd: params.totalPurchaseUsd,
        bcvRateSnapshot: rate,
        note: 'Reposición de almacén',
        timestamp: now,
      },
      ...snapshot.movements,
    ];

    const cashEntries =
      params.recordCashExpense && params.totalPurchaseUsd > 0
        ? [
            {
              id: generateId('cash'),
              type: CashEntryType.INGREDIENT_PURCHASE,
              title: `Compra: ${target.name}`,
              categoryLabel: 'Insumos',
              amountUsd: params.totalPurchaseUsd,
              bcvRateSnapshot: rate,
              recipeId: null,
              recipeNameSnapshot: null,
              ingredientId: target.id,
              timestamp: now,
            },
            ...snapshot.cashEntries,
          ]
        : snapshot.cashEntries;

    const next: LocalStoreSnapshot = {
      ...snapshot,
      prefs: { ...snapshot.prefs, hasUserActivity: true },
      ingredients: snapshot.ingredients.map((i) => (i.id === target.id ? updatedIng : i)),
      movements,
      cashEntries,
    };
    saveLocalSnapshot(next);
    return next;
  },

  adjustIngredientStock(
    snapshot: LocalStoreSnapshot,
    ingredientId: string,
    newStockBase: number,
    note: string
  ): LocalStoreSnapshot {
    const now = Date.now();
    const rate = snapshot.prefs.bcvRate;
    const safeStock = Math.max(0.0, newStockBase);
    const target = snapshot.ingredients.find((i) => i.id === ingredientId);
    if (!target) return snapshot;

    const delta = safeStock - target.currentStockBase;
    const updatedIng: Ingredient = {
      ...target,
      currentStockBase: safeStock,
      capacityBase: Math.max(target.capacityBase, safeStock),
      updatedAt: now,
    };

    const unitLabel =
      target.kind === IngredientKind.SOLID_G ? 'g' : target.kind === IngredientKind.LIQUID_ML ? 'ml' : 'und';

    const next: LocalStoreSnapshot = {
      ...snapshot,
      prefs: { ...snapshot.prefs, hasUserActivity: true },
      ingredients: snapshot.ingredients.map((i) => (i.id === target.id ? updatedIng : i)),
      movements: [
        {
          id: generateId('mov'),
          ingredientId: target.id,
          ingredientNameSnapshot: target.name,
          recipeId: null,
          recipeNameSnapshot: null,
          type: MovementType.ADJUSTMENT,
          quantityDeltaBase: delta,
          unitLabel,
          amountUsd: Math.abs(delta) * target.costPerBaseUnitUsd,
          bcvRateSnapshot: rate,
          note: note.trim() || 'Ajuste manual de stock',
          timestamp: now,
        },
        ...snapshot.movements,
      ],
    };
    saveLocalSnapshot(next);
    return next;
  },

  archiveIngredient(
    snapshot: LocalStoreSnapshot,
    ingredientId: string,
    isArchived: boolean
  ): LocalStoreSnapshot {
    const now = Date.now();
    const next: LocalStoreSnapshot = {
      ...snapshot,
      prefs: { ...snapshot.prefs, hasUserActivity: true },
      ingredients: snapshot.ingredients.map((i) =>
        i.id === ingredientId ? { ...i, isArchived, updatedAt: now } : i
      ),
    };
    saveLocalSnapshot(next);
    return next;
  },

  deleteIngredient(
    snapshot: LocalStoreSnapshot,
    ingredientId: string
  ): { snapshot: LocalStoreSnapshot; deleted: boolean } {
    const isUsedInRecipe = snapshot.recipes.some((r) =>
      r.items.some((it) => it.ingredientId === ingredientId)
    );
    if (isUsedInRecipe) {
      return { snapshot, deleted: false };
    }
    const next: LocalStoreSnapshot = {
      ...snapshot,
      prefs: { ...snapshot.prefs, hasUserActivity: true },
      ingredients: snapshot.ingredients.filter((i) => i.id !== ingredientId),
    };
    saveLocalSnapshot(next);
    return { snapshot: next, deleted: true };
  },

  saveRecipe(
    snapshot: LocalStoreSnapshot,
    params: {
      recipeId: string | null;
      name: string;
      baseYield: number;
      yieldUnitName: string;
      laborPercent: number;
      profitMarginPercent: number;
      portionWeightGrams?: number | null;
      drafts: RecipeIngredientDraft[];
    }
  ): { snapshot: LocalStoreSnapshot; savedId: string } {
    const now = Date.now();
    const ingMap = new Map(snapshot.ingredients.map((i) => [i.id, i]));
    const items: RecipeIngredientItem[] = params.drafts
      .map((d) => {
        const ing = ingMap.get(d.ingredientId);
        if (!ing) return null;
        return {
          ingredientId: ing.id,
          inputQuantity: d.inputQuantity,
          inputUnit: d.inputUnit,
          baseQuantity: UnitConverter.convertToBase(d.inputQuantity, d.inputUnit, ing),
        };
      })
      .filter((x): x is RecipeIngredientItem => x !== null);

    const existing = params.recipeId
      ? snapshot.recipes.find((r) => r.id === params.recipeId)
      : undefined;

    const savedId = existing?.id ?? generateId('rec');
    const recipeObj: Recipe = {
      id: savedId,
      name: params.name.trim(),
      baseYield: Math.max(1, params.baseYield),
      yieldUnitName: params.yieldUnitName.trim() || 'unidades',
      laborPercent: Math.max(0.0, params.laborPercent),
      profitMarginPercent: Math.max(0.0, params.profitMarginPercent),
      customSellingPriceUsd: existing?.customSellingPriceUsd ?? null,
      createdAt: existing?.createdAt ?? now,
      lastBakedAt: existing?.lastBakedAt ?? null,
      portionWeightGrams:
        typeof params.portionWeightGrams === 'number' && params.portionWeightGrams > 0
          ? params.portionWeightGrams
          : null,
      items,
    };

    const recipes = existing
      ? snapshot.recipes.map((r) => (r.id === savedId ? recipeObj : r))
      : [recipeObj, ...snapshot.recipes];

    const next: LocalStoreSnapshot = {
      ...snapshot,
      prefs: { ...snapshot.prefs, hasUserActivity: true },
      recipes,
    };
    saveLocalSnapshot(next);
    return { snapshot: next, savedId };
  },

  updateRecipePricing(
    snapshot: LocalStoreSnapshot,
    recipeId: string,
    laborPercent: number,
    marginPercent: number
  ): LocalStoreSnapshot {
    const next: LocalStoreSnapshot = {
      ...snapshot,
      recipes: snapshot.recipes.map((r) =>
        r.id === recipeId
          ? {
              ...r,
              laborPercent: Math.max(0.0, laborPercent),
              profitMarginPercent: Math.max(0.0, marginPercent),
            }
          : r
      ),
    };
    saveLocalSnapshot(next);
    return next;
  },

  bakeBatch(
    snapshot: LocalStoreSnapshot,
    recipeId: string,
    targetUnits: number,
    laborPercentOverride?: number,
    targetPortionWeightGrams?: number
  ): LocalStoreSnapshot {
    const now = Date.now();
    const rate = snapshot.prefs.bcvRate;
    const resolved = resolveRecipesWithIngredients(snapshot.recipes, snapshot.ingredients).find(
      (r) => r.recipe.id === recipeId
    );
    if (!resolved) return snapshot;

    const breakdown = RecipeCostCalculator.calculate(
      resolved,
      targetUnits,
      laborPercentOverride,
      undefined,
      targetPortionWeightGrams
    );

    const ingMap = new Map(snapshot.ingredients.map((i) => [i.id, i]));
    const newMovements: InventoryMovement[] = [];
    const portionSuffix = ` (${UnitConverter.formatPortionWeightShort(
      breakdown.targetPortionWeightGrams
    )} c/u)`;

    breakdown.lines.forEach((line) => {
      const ing = ingMap.get(line.ingredient.id);
      if (!ing) return;
      const deducted = Math.min(ing.currentStockBase, line.requiredBaseQuantity);
      const remaining = Math.max(0.0, ing.currentStockBase - line.requiredBaseQuantity);
      ingMap.set(ing.id, {
        ...ing,
        currentStockBase: remaining,
        updatedAt: now,
      });

      const unitLabel =
        ing.kind === IngredientKind.SOLID_G ? 'g' : ing.kind === IngredientKind.LIQUID_ML ? 'ml' : 'und';

      newMovements.push({
        id: generateId('mov'),
        ingredientId: ing.id,
        ingredientNameSnapshot: ing.name,
        recipeId: resolved.recipe.id,
        recipeNameSnapshot: resolved.recipe.name,
        type: MovementType.BAKE,
        quantityDeltaBase: -deducted,
        unitLabel,
        amountUsd: line.lineCostUsd,
        bcvRateSnapshot: rate,
        note: `Horneado: ${breakdown.targetUnits} ${breakdown.yieldUnitName}${portionSuffix}`,
        timestamp: now,
      });
    });

    const newCashEntries =
      breakdown.laborCostUsd > 0
        ? [
            {
              id: generateId('cash'),
              type: CashEntryType.LABOR_ACCRUAL,
              title: `Mano de obra: ${resolved.recipe.name}`,
              categoryLabel: `Mano de obra (${breakdown.targetUnits} ${breakdown.yieldUnitName})`,
              amountUsd: breakdown.laborCostUsd,
              bcvRateSnapshot: rate,
              recipeId: resolved.recipe.id,
              recipeNameSnapshot: resolved.recipe.name,
              ingredientId: null,
              timestamp: now,
            },
            ...snapshot.cashEntries,
          ]
        : snapshot.cashEntries;

    const next: LocalStoreSnapshot = {
      ...snapshot,
      prefs: { ...snapshot.prefs, hasUserActivity: true },
      ingredients: Array.from(ingMap.values()).sort((a, b) =>
        a.name.localeCompare(b.name, 'es')
      ),
      recipes: snapshot.recipes.map((r) =>
        r.id === recipeId ? { ...r, lastBakedAt: now } : r
      ),
      movements: [...newMovements, ...snapshot.movements],
      cashEntries: newCashEntries,
    };
    saveLocalSnapshot(next);
    return next;
  },

  recordCashEntry(
    snapshot: LocalStoreSnapshot,
    params: {
      type: CashEntryType;
      title: string;
      categoryLabel: string;
      amountUsd: number;
      recipeId?: string | null;
      recipeNameSnapshot?: string | null;
    }
  ): LocalStoreSnapshot {
    if (params.amountUsd <= 0) return snapshot;
    const now = Date.now();
    const rate = snapshot.prefs.bcvRate;
    const entry: CashEntry = {
      id: generateId('cash'),
      type: params.type,
      title: params.title.trim(),
      categoryLabel: params.categoryLabel.trim(),
      amountUsd: params.amountUsd,
      bcvRateSnapshot: rate,
      recipeId: params.recipeId ?? null,
      recipeNameSnapshot: params.recipeNameSnapshot ?? null,
      ingredientId: null,
      timestamp: now,
    };

    const next: LocalStoreSnapshot = {
      ...snapshot,
      prefs: { ...snapshot.prefs, hasUserActivity: true },
      cashEntries: [entry, ...snapshot.cashEntries],
    };
    saveLocalSnapshot(next);
    return next;
  },

  deleteCashEntry(snapshot: LocalStoreSnapshot, id: string): LocalStoreSnapshot {
    const next: LocalStoreSnapshot = {
      ...snapshot,
      cashEntries: snapshot.cashEntries.filter((c) => c.id !== id),
    };
    saveLocalSnapshot(next);
    return next;
  },
};
