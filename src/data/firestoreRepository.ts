import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../firebase';
import { RecipeCostCalculator } from '../domain/recipeCostCalculator';
import { UnitConverter } from '../domain/unitConverter';
import {
  AppPreferencesState,
  CashEntry,
  CashEntryType,
  DEFAULT_PREFS,
  INGREDIENT_KIND_META,
  Ingredient,
  IngredientKind,
  InventoryMovement,
  MovementType,
  Recipe,
  RecipeIngredientDraft,
  RecipeIngredientItem,
} from '../types/migaja';
import { resolveRecipesWithIngredients } from './seedData';

function userDocRef(uid: string) {
  if (!db) throw new Error('Firestore not initialized');
  return doc(db, 'users', uid);
}

function userColRef(uid: string, sub: 'ingredients' | 'recipes' | 'movements' | 'cashEntries') {
  if (!db) throw new Error('Firestore not initialized');
  return collection(db, 'users', uid, sub);
}

function sanitizeId(prefix: string): string {
  const rand = Math.random().toString(36).replace(/[^a-zA-Z0-9]/g, '').slice(0, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export async function ensureFirestoreSeeded(uid: string): Promise<void> {
  if (!db) return;
  const userPath = `users/${uid}`;
  try {
    const userRef = userDocRef(uid);
    const snap = await getDoc(userRef);
    if (snap.exists() && snap.data()?.hasSeededInitialData === true) {
      return;
    }

    const batch = writeBatch(db);

    if (!snap.exists()) {
      batch.set(userRef, {
        ownerId: uid,
        bcvRate: DEFAULT_PREFS.bcvRate,
        isManualRateOverride: false,
        onboardingCompleted: true,
        backupBannerDismissed: false,
        hasSeededInitialData: true,
        hasUserActivity: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(userRef, {
        hasSeededInitialData: true,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export function subscribeFirestoreUser(
  uid: string,
  callbacks: {
    onPrefs: (prefs: AppPreferencesState) => void;
    onIngredients: (items: Ingredient[]) => void;
    onRecipes: (items: Recipe[]) => void;
    onMovements: (items: InventoryMovement[]) => void;
    onCashEntries: (items: CashEntry[]) => void;
    onError: (err: Error) => void;
  }
): () => void {
  if (!db) return () => {};

  const unsubPrefs = onSnapshot(
    userDocRef(uid),
    (snap) => {
      if (!snap.exists()) return;
      const d = snap.data();
      callbacks.onPrefs({
        bcvRate: typeof d.bcvRate === 'number' ? d.bcvRate : DEFAULT_PREFS.bcvRate,
        isManualRateOverride: Boolean(d.isManualRateOverride),
        lastBcvSyncTimestamp:
          typeof d.lastBcvSyncTimestamp === 'number' ? d.lastBcvSyncTimestamp : null,
        lastBcvOfficialSourceDate:
          typeof d.lastBcvOfficialSourceDate === 'string'
            ? d.lastBcvOfficialSourceDate
            : null,
        onboardingCompleted: Boolean(d.onboardingCompleted ?? true),
        backupBannerDismissed: Boolean(d.backupBannerDismissed),
        hasSeededInitialData: Boolean(d.hasSeededInitialData),
        hasUserActivity: Boolean(d.hasUserActivity),
      });
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      } catch (wrapped) {
        callbacks.onError(wrapped as Error);
      }
    }
  );

  const unsubIngredients = onSnapshot(
    query(userColRef(uid, 'ingredients'), where('ownerId', '==', uid), limit(200)),
    (snap) => {
      const items: Ingredient[] = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            name: String(d.name ?? ''),
            kind: (d.kind as IngredientKind) ?? IngredientKind.SOLID_G,
            currentStockBase: Number(d.currentStockBase ?? 0),
            minStockBase: Number(d.minStockBase ?? 0),
            capacityBase: Number(d.capacityBase ?? 1),
            costPerBaseUnitUsd: Number(d.costPerBaseUnitUsd ?? 0),
            previousCostPerBaseUnitUsd:
              typeof d.previousCostPerBaseUnitUsd === 'number'
                ? d.previousCostPerBaseUnitUsd
                : null,
            gramsPerCup: Number(d.gramsPerCup ?? 140),
            updatedAt: Number(d.updatedAtMs ?? Date.now()),
            isArchived: Boolean(d.isArchived ?? false),
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name, 'es'));
      callbacks.onIngredients(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/ingredients`);
      } catch (wrapped) {
        callbacks.onError(wrapped as Error);
      }
    }
  );

  const unsubRecipes = onSnapshot(
    query(userColRef(uid, 'recipes'), where('ownerId', '==', uid), limit(150)),
    (snap) => {
      const items: Recipe[] = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            name: String(d.name ?? ''),
            baseYield: Number(d.baseYield ?? 1),
            yieldUnitName: String(d.yieldUnitName ?? 'unidades'),
            laborPercent: Number(d.laborPercent ?? 30),
            profitMarginPercent: Number(d.profitMarginPercent ?? 45),
            customSellingPriceUsd:
              typeof d.customSellingPriceUsd === 'number' ? d.customSellingPriceUsd : null,
            createdAt: Number(d.createdAtMs ?? Date.now()),
            lastBakedAt: typeof d.lastBakedAtMs === 'number' ? d.lastBakedAtMs : null,
            portionWeightGrams:
              typeof d.portionWeightGrams === 'number' && d.portionWeightGrams > 0
                ? d.portionWeightGrams
                : null,
            items: Array.isArray(d.items) ? (d.items as RecipeIngredientItem[]) : [],
          };
        })
        .sort((a, b) => b.createdAt - a.createdAt);
      callbacks.onRecipes(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/recipes`);
      } catch (wrapped) {
        callbacks.onError(wrapped as Error);
      }
    }
  );

  const unsubMovements = onSnapshot(
    query(userColRef(uid, 'movements'), where('ownerId', '==', uid), limit(200)),
    (snap) => {
      const items: InventoryMovement[] = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            ingredientId: typeof d.ingredientId === 'string' ? d.ingredientId : null,
            ingredientNameSnapshot: String(d.ingredientNameSnapshot ?? ''),
            recipeId: typeof d.recipeId === 'string' ? d.recipeId : null,
            recipeNameSnapshot:
              typeof d.recipeNameSnapshot === 'string' ? d.recipeNameSnapshot : null,
            type: (d.type as MovementType) ?? MovementType.ADJUSTMENT,
            quantityDeltaBase: Number(d.quantityDeltaBase ?? 0),
            unitLabel: String(d.unitLabel ?? 'g'),
            amountUsd: Number(d.amountUsd ?? 0),
            bcvRateSnapshot: Number(d.bcvRateSnapshot ?? DEFAULT_PREFS.bcvRate),
            note: String(d.note ?? ''),
            timestamp: Number(d.timestamp ?? Date.now()),
          };
        })
        .sort((a, b) => b.timestamp - a.timestamp);
      callbacks.onMovements(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/movements`);
      } catch (wrapped) {
        callbacks.onError(wrapped as Error);
      }
    }
  );

  const unsubCash = onSnapshot(
    query(userColRef(uid, 'cashEntries'), where('ownerId', '==', uid), limit(200)),
    (snap) => {
      const items: CashEntry[] = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            type: (d.type as CashEntryType) ?? CashEntryType.SALE,
            title: String(d.title ?? ''),
            categoryLabel: String(d.categoryLabel ?? ''),
            amountUsd: Number(d.amountUsd ?? 0),
            bcvRateSnapshot: Number(d.bcvRateSnapshot ?? DEFAULT_PREFS.bcvRate),
            recipeId: typeof d.recipeId === 'string' ? d.recipeId : null,
            recipeNameSnapshot:
              typeof d.recipeNameSnapshot === 'string' ? d.recipeNameSnapshot : null,
            ingredientId: typeof d.ingredientId === 'string' ? d.ingredientId : null,
            timestamp: Number(d.timestamp ?? Date.now()),
          };
        })
        .sort((a, b) => b.timestamp - a.timestamp);
      callbacks.onCashEntries(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/cashEntries`);
      } catch (wrapped) {
        callbacks.onError(wrapped as Error);
      }
    }
  );

  return () => {
    unsubPrefs();
    unsubIngredients();
    unsubRecipes();
    unsubMovements();
    unsubCash();
  };
}

export const FirestoreActions = {
  async updateBcvRateManual(uid: string, rate: number): Promise<void> {
    if (!db || rate <= 0) return;
    try {
      await updateDoc(userDocRef(uid), {
        bcvRate: rate,
        isManualRateOverride: true,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  },

  async applyOfficialBcvRate(
    uid: string,
    rate: number,
    sourceDateIso: string | null
  ): Promise<void> {
    if (!db || rate <= 0) return;
    try {
      const payload: Record<string, unknown> = {
        bcvRate: rate,
        isManualRateOverride: false,
        lastBcvSyncTimestamp: Date.now(),
        updatedAt: serverTimestamp(),
      };
      if (sourceDateIso) {
        payload.lastBcvOfficialSourceDate = sourceDateIso.slice(0, 64);
      }
      await updateDoc(userDocRef(uid), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  },

  async completeOnboarding(uid: string): Promise<void> {
    if (!db) return;
    try {
      await updateDoc(userDocRef(uid), {
        onboardingCompleted: true,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  },

  async dismissBackupBanner(uid: string): Promise<void> {
    if (!db) return;
    try {
      await updateDoc(userDocRef(uid), {
        backupBannerDismissed: true,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  },

  async createIngredient(
    uid: string,
    bcvRate: number,
    params: {
      name: string;
      kind: IngredientKind;
      initialStockBase: number;
      minStockBase: number;
      packagePriceUsd: number;
      packageQuantityBase: number;
      recordCash: boolean;
    }
  ): Promise<string> {
    if (!db) throw new Error('Firestore not initialized');
    const safeQty = Math.max(1.0, params.packageQuantityBase);
    const unitCost = params.packagePriceUsd > 0 ? params.packagePriceUsd / safeQty : 0;
    const now = Date.now();
    const capacity = Math.max(
      Math.max(params.initialStockBase, params.minStockBase * 3.0),
      safeQty
    );
    const ingId = sanitizeId('ing');
    const cleanName = params.name.trim().slice(0, 120);

    try {
      const batch = writeBatch(db);
      batch.set(doc(userColRef(uid, 'ingredients'), ingId), {
        ownerId: uid,
        name: cleanName,
        kind: params.kind,
        currentStockBase: Math.max(0.0, params.initialStockBase),
        minStockBase: Math.max(0.0, params.minStockBase),
        capacityBase: capacity,
        costPerBaseUnitUsd: unitCost,
        gramsPerCup: UnitConverter.defaultGramsPerCup(cleanName, params.kind),
        isArchived: false,
        updatedAtMs: now,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (params.initialStockBase > 0) {
        const valueUsd = params.initialStockBase * unitCost;
        const movId = sanitizeId('mov');
        batch.set(doc(userColRef(uid, 'movements'), movId), {
          ownerId: uid,
          ingredientId: ingId,
          ingredientNameSnapshot: cleanName,
          type: MovementType.PURCHASE,
          quantityDeltaBase: params.initialStockBase,
          unitLabel: INGREDIENT_KIND_META[params.kind].baseUnitShort,
          amountUsd: valueUsd,
          bcvRateSnapshot: bcvRate,
          note: 'Stock inicial de insumo',
          timestamp: now,
          createdAt: serverTimestamp(),
        });

        if (params.recordCash && valueUsd > 0) {
          const cashId = sanitizeId('cash');
          batch.set(doc(userColRef(uid, 'cashEntries'), cashId), {
            ownerId: uid,
            type: CashEntryType.INGREDIENT_PURCHASE,
            title: `Compra: ${cleanName}`.slice(0, 160),
            categoryLabel: 'Insumos',
            amountUsd: valueUsd,
            bcvRateSnapshot: bcvRate,
            ingredientId: ingId,
            timestamp: now,
            createdAt: serverTimestamp(),
          });
        }
      }

      batch.update(userDocRef(uid), {
        hasUserActivity: true,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      return ingId;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}/ingredients/${ingId}`);
    }
  },

  async restockIngredient(
    uid: string,
    bcvRate: number,
    ingredient: Ingredient,
    params: {
      addedQuantityBase: number;
      totalPurchaseUsd: number;
      recordCashExpense: boolean;
    }
  ): Promise<void> {
    if (!db || params.addedQuantityBase <= 0) return;
    const now = Date.now();
    const newUnitCost =
      params.totalPurchaseUsd > 0
        ? params.totalPurchaseUsd / params.addedQuantityBase
        : ingredient.costPerBaseUnitUsd;
    const newStock = ingredient.currentStockBase + params.addedQuantityBase;

    try {
      const batch = writeBatch(db);
      const ingUpdate: Record<string, unknown> = {
        currentStockBase: newStock,
        capacityBase: Math.max(ingredient.capacityBase, newStock),
        costPerBaseUnitUsd: newUnitCost,
        updatedAtMs: now,
        updatedAt: serverTimestamp(),
      };
      if (params.totalPurchaseUsd > 0) {
        ingUpdate.previousCostPerBaseUnitUsd = ingredient.costPerBaseUnitUsd;
      }
      batch.update(doc(userColRef(uid, 'ingredients'), ingredient.id), ingUpdate);

      const movId = sanitizeId('mov');
      batch.set(doc(userColRef(uid, 'movements'), movId), {
        ownerId: uid,
        ingredientId: ingredient.id,
        ingredientNameSnapshot: ingredient.name.slice(0, 120),
        type: MovementType.PURCHASE,
        quantityDeltaBase: params.addedQuantityBase,
        unitLabel: INGREDIENT_KIND_META[ingredient.kind].baseUnitShort,
        amountUsd: params.totalPurchaseUsd,
        bcvRateSnapshot: bcvRate,
        note: 'Reposición de almacén',
        timestamp: now,
        createdAt: serverTimestamp(),
      });

      if (params.recordCashExpense && params.totalPurchaseUsd > 0) {
        const cashId = sanitizeId('cash');
        batch.set(doc(userColRef(uid, 'cashEntries'), cashId), {
          ownerId: uid,
          type: CashEntryType.INGREDIENT_PURCHASE,
          title: `Compra: ${ingredient.name}`.slice(0, 160),
          categoryLabel: 'Insumos',
          amountUsd: params.totalPurchaseUsd,
          bcvRateSnapshot: bcvRate,
          ingredientId: ingredient.id,
          timestamp: now,
          createdAt: serverTimestamp(),
        });
      }

      batch.update(userDocRef(uid), {
        hasUserActivity: true,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}/ingredients/${ingredient.id}`);
    }
  },

  async adjustIngredientStock(
    uid: string,
    bcvRate: number,
    ingredient: Ingredient,
    newStockBase: number,
    note: string
  ): Promise<void> {
    if (!db) return;
    const now = Date.now();
    const safeStock = Math.max(0.0, newStockBase);
    const delta = safeStock - ingredient.currentStockBase;

    try {
      const batch = writeBatch(db);
      batch.update(doc(userColRef(uid, 'ingredients'), ingredient.id), {
        currentStockBase: safeStock,
        capacityBase: Math.max(ingredient.capacityBase, safeStock),
        updatedAtMs: now,
        updatedAt: serverTimestamp(),
      });

      const movId = sanitizeId('mov');
      batch.set(doc(userColRef(uid, 'movements'), movId), {
        ownerId: uid,
        ingredientId: ingredient.id,
        ingredientNameSnapshot: ingredient.name.slice(0, 120),
        type: MovementType.ADJUSTMENT,
        quantityDeltaBase: delta,
        unitLabel: INGREDIENT_KIND_META[ingredient.kind].baseUnitShort,
        amountUsd: Math.abs(delta) * ingredient.costPerBaseUnitUsd,
        bcvRateSnapshot: bcvRate,
        note: (note.trim() || 'Ajuste manual de stock').slice(0, 200),
        timestamp: now,
        createdAt: serverTimestamp(),
      });

      batch.update(userDocRef(uid), {
        hasUserActivity: true,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}/ingredients/${ingredient.id}`);
    }
  },

  async archiveIngredient(
    uid: string,
    ingredientId: string,
    isArchived: boolean
  ): Promise<void> {
    if (!db) return;
    const now = Date.now();
    try {
      await updateDoc(doc(userColRef(uid, 'ingredients'), ingredientId), {
        isArchived,
        updatedAtMs: now,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/ingredients/${ingredientId}`);
    }
  },

  async deleteIngredient(
    uid: string,
    ingredientId: string,
    recipes: Recipe[]
  ): Promise<boolean> {
    if (!db) return false;
    const isUsed = recipes.some((r) =>
      r.items.some((it) => it.ingredientId === ingredientId)
    );
    if (isUsed) return false;
    try {
      await deleteDoc(doc(userColRef(uid, 'ingredients'), ingredientId));
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}/ingredients/${ingredientId}`);
    }
  },

  async saveRecipe(
    uid: string,
    ingredients: Ingredient[],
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
  ): Promise<string> {
    if (!db) throw new Error('Firestore not initialized');
    const ingMap = new Map(ingredients.map((i) => [i.id, i]));
    const items: RecipeIngredientItem[] = params.drafts
      .slice(0, 50)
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

    const recId = params.recipeId || sanitizeId('rec');
    const cleanName = params.name.trim().slice(0, 140);
    const cleanYieldUnit = (params.yieldUnitName.trim() || 'unidades').slice(0, 40);
    const hasCustomWeight =
      typeof params.portionWeightGrams === 'number' && params.portionWeightGrams > 0;

    try {
      const batch = writeBatch(db);
      if (params.recipeId) {
        batch.update(doc(userColRef(uid, 'recipes'), recId), {
          name: cleanName,
          baseYield: Math.max(1, params.baseYield),
          yieldUnitName: cleanYieldUnit,
          laborPercent: Math.max(0.0, params.laborPercent),
          profitMarginPercent: Math.max(0.0, params.profitMarginPercent),
          portionWeightGrams: hasCustomWeight
            ? params.portionWeightGrams
            : deleteField(),
          items,
          updatedAt: serverTimestamp(),
        });
      } else {
        const payload: Record<string, unknown> = {
          ownerId: uid,
          name: cleanName,
          baseYield: Math.max(1, params.baseYield),
          yieldUnitName: cleanYieldUnit,
          laborPercent: Math.max(0.0, params.laborPercent),
          profitMarginPercent: Math.max(0.0, params.profitMarginPercent),
          createdAtMs: Date.now(),
          items,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (hasCustomWeight) {
          payload.portionWeightGrams = params.portionWeightGrams;
        }
        batch.set(doc(userColRef(uid, 'recipes'), recId), payload);
      }

      batch.update(userDocRef(uid), {
        hasUserActivity: true,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      return recId;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}/recipes/${recId}`);
    }
  },

  async updateRecipePricing(
    uid: string,
    recipeId: string,
    laborPercent: number,
    marginPercent: number
  ): Promise<void> {
    if (!db) return;
    try {
      await updateDoc(doc(userColRef(uid, 'recipes'), recipeId), {
        laborPercent: Math.max(0.0, laborPercent),
        profitMarginPercent: Math.max(0.0, marginPercent),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/recipes/${recipeId}`);
    }
  },

  async bakeBatch(
    uid: string,
    bcvRate: number,
    recipes: Recipe[],
    ingredients: Ingredient[],
    recipeId: string,
    targetUnits: number,
    laborPercentOverride?: number,
    targetPortionWeightGrams?: number
  ): Promise<void> {
    if (!db) return;
    const now = Date.now();
    const resolved = resolveRecipesWithIngredients(recipes, ingredients).find(
      (r) => r.recipe.id === recipeId
    );
    if (!resolved) return;

    const breakdown = RecipeCostCalculator.calculate(
      resolved,
      targetUnits,
      laborPercentOverride,
      undefined,
      targetPortionWeightGrams
    );
    const portionSuffix = ` (${UnitConverter.formatPortionWeightShort(
      breakdown.targetPortionWeightGrams
    )} c/u)`;

    try {
      const batch = writeBatch(db);

      breakdown.lines.forEach((line) => {
        const ing = line.ingredient;
        const deducted = Math.min(ing.currentStockBase, line.requiredBaseQuantity);
        const remaining = Math.max(0.0, ing.currentStockBase - line.requiredBaseQuantity);

        batch.update(doc(userColRef(uid, 'ingredients'), ing.id), {
          currentStockBase: remaining,
          updatedAtMs: now,
          updatedAt: serverTimestamp(),
        });

        const movId = sanitizeId('mov');
        batch.set(doc(userColRef(uid, 'movements'), movId), {
          ownerId: uid,
          ingredientId: ing.id,
          ingredientNameSnapshot: ing.name.slice(0, 120),
          recipeId: resolved.recipe.id,
          recipeNameSnapshot: resolved.recipe.name.slice(0, 140),
          type: MovementType.BAKE,
          quantityDeltaBase: -deducted,
          unitLabel: INGREDIENT_KIND_META[ing.kind].baseUnitShort,
          amountUsd: line.lineCostUsd,
          bcvRateSnapshot: bcvRate,
          note: `Horneado: ${breakdown.targetUnits} ${breakdown.yieldUnitName}${portionSuffix}`.slice(
            0,
            200
          ),
          timestamp: now,
          createdAt: serverTimestamp(),
        });
      });

      if (breakdown.laborCostUsd > 0) {
        const cashId = sanitizeId('cash');
        batch.set(doc(userColRef(uid, 'cashEntries'), cashId), {
          ownerId: uid,
          type: CashEntryType.LABOR_ACCRUAL,
          title: `Mano de obra: ${resolved.recipe.name}`.slice(0, 160),
          categoryLabel: `Mano de obra (${breakdown.targetUnits} ${breakdown.yieldUnitName})`.slice(0, 80),
          amountUsd: breakdown.laborCostUsd,
          bcvRateSnapshot: bcvRate,
          recipeId: resolved.recipe.id,
          recipeNameSnapshot: resolved.recipe.name.slice(0, 140),
          timestamp: now,
          createdAt: serverTimestamp(),
        });
      }

      batch.update(doc(userColRef(uid, 'recipes'), recipeId), {
        lastBakedAtMs: now,
        updatedAt: serverTimestamp(),
      });

      batch.update(userDocRef(uid), {
        hasUserActivity: true,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}/recipes/${recipeId}`);
    }
  },

  async recordCashEntry(
    uid: string,
    bcvRate: number,
    params: {
      type: CashEntryType;
      title: string;
      categoryLabel: string;
      amountUsd: number;
      recipeId?: string | null;
      recipeNameSnapshot?: string | null;
    }
  ): Promise<void> {
    if (!db || params.amountUsd <= 0) return;
    const now = Date.now();
    const cashId = sanitizeId('cash');

    try {
      const batch = writeBatch(db);
      const docPayload: Record<string, unknown> = {
        ownerId: uid,
        type: params.type,
        title: params.title.trim().slice(0, 160),
        categoryLabel: params.categoryLabel.trim().slice(0, 80),
        amountUsd: params.amountUsd,
        bcvRateSnapshot: bcvRate,
        timestamp: now,
        createdAt: serverTimestamp(),
      };
      if (params.recipeId) docPayload.recipeId = params.recipeId;
      if (params.recipeNameSnapshot) {
        docPayload.recipeNameSnapshot = params.recipeNameSnapshot.slice(0, 140);
      }

      batch.set(doc(userColRef(uid, 'cashEntries'), cashId), docPayload);
      batch.update(userDocRef(uid), {
        hasUserActivity: true,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${uid}/cashEntries/${cashId}`);
    }
  },

  async deleteCashEntry(uid: string, id: string): Promise<void> {
    if (!db) return;
    try {
      await deleteDoc(doc(userColRef(uid, 'cashEntries'), id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}/cashEntries/${id}`);
    }
  },
};
