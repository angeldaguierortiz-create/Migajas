import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '../firebase';
import {
  FirestoreActions,
  ensureFirestoreSeeded,
  subscribeFirestoreUser,
} from '../data/firestoreRepository';
import {
  LocalActions,
  LocalStoreSnapshot,
  loadLocalSnapshot,
} from '../data/localRepository';
import {
  buildShareableBackupSummary,
  resolveRecipesWithIngredients,
} from '../data/seedData';
import {
  RecipeCostBreakdown,
  RecipeCostCalculator,
} from '../domain/recipeCostCalculator';
import { UnitConverter } from '../domain/unitConverter';
import { fetchOfficialBcvRate } from '../services/bcvRateClient';
import {
  AppPreferencesState,
  BcvSyncResult,
  CashEntry,
  CashEntryType,
  DEFAULT_PREFS,
  Ingredient,
  IngredientKind,
  InventoryMovement,
  KitchenAlert,
  MovementType,
  PriceIncreaseMetric,
  Recipe,
  RecipeIngredientDraft,
  RecipeWithIngredients,
  TopIngredientMetric,
} from '../types/migaja';

export interface MigajaUiState {
  isReady: boolean;
  prefs: AppPreferencesState;
  isSyncingBcv: boolean;
  bcvSyncError: string | null;
  ingredients: Ingredient[];
  rawRecipes: RecipeWithIngredients[];
  recipeBreakdowns: RecipeCostBreakdown[];
  movements: InventoryMovement[];
  cashEntries: CashEntry[];
  monthlyProfitUsd: number;
  monthlyIngredientSpendUsd: number;
  totalInventoryValueUsd: number;
  totalSalesUsd: number;
  totalExpensesUsd: number;
  totalIngredientCashUsd: number;
  totalExtraExpensesUsd: number;
  netCashProfitUsd: number;
  accumulatedLaborUsd: number;
  homeAlerts: KitchenAlert[];
  mostProfitableRecipe: RecipeCostBreakdown | null;
  topSpentIngredient: TopIngredientMetric | null;
  priceIncreaseMetric: PriceIncreaseMetric | null;
}

interface MigajaContextValue {
  uiState: MigajaUiState;
  user: User | null;
  authReady: boolean;
  isCloudMode: boolean;
  isFirebaseAvailable: boolean;
  authError: string | null;
  isSigningIn: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
  updateBcvRateManual: (newRate: number) => Promise<void>;
  syncOfficialBcvRate: (force?: boolean) => Promise<BcvSyncResult | null>;
  clearBcvSyncError: () => void;
  completeOnboarding: () => Promise<void>;
  dismissBackupBanner: () => Promise<void>;
  createIngredient: (params: {
    name: string;
    kind: IngredientKind;
    initialStockBase: number;
    minStockBase: number;
    packagePriceUsd: number;
    packageQuantityBase: number;
    recordCash: boolean;
  }) => Promise<string>;
  restockIngredient: (params: {
    ingredientId: string;
    addedQuantityBase: number;
    totalPurchaseUsd: number;
    recordCashExpense: boolean;
  }) => Promise<void>;
  adjustIngredientStock: (
    ingredientId: string,
    newStockBase: number,
    note: string
  ) => Promise<void>;
  archiveIngredient: (ingredientId: string, isArchived: boolean) => Promise<void>;
  deleteIngredient: (ingredientId: string) => Promise<boolean>;
  saveRecipe: (params: {
    recipeId: string | null;
    name: string;
    baseYield: number;
    yieldUnitName: string;
    laborPercent: number;
    profitMarginPercent: number;
    portionWeightGrams?: number | null;
    drafts: RecipeIngredientDraft[];
  }) => Promise<string>;
  updateRecipePricing: (
    recipeId: string,
    laborPercent: number,
    marginPercent: number
  ) => Promise<void>;
  bakeBatch: (
    recipeId: string,
    targetUnits: number,
    laborPercentOverride?: number,
    targetPortionWeightGrams?: number
  ) => Promise<void>;
  recordCashEntry: (params: {
    type: CashEntryType;
    title: string;
    categoryLabel: string;
    amountUsd: number;
    recipeId?: string | null;
    recipeNameSnapshot?: string | null;
  }) => Promise<void>;
  deleteCashEntry: (id: string) => Promise<void>;
  generateBackupText: () => string;
}

const MigajaContext = createContext<MigajaContextValue | null>(null);

export const MigajaProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [localSnapshot, setLocalSnapshot] = useState<LocalStoreSnapshot>(() =>
    loadLocalSnapshot()
  );

  // Cloud state
  const [cloudReady, setCloudReady] = useState(false);
  const [cloudPrefs, setCloudPrefs] = useState<AppPreferencesState>(DEFAULT_PREFS);
  const [cloudIngredients, setCloudIngredients] = useState<Ingredient[]>([]);
  const [cloudRecipes, setCloudRecipes] = useState<Recipe[]>([]);
  const [cloudMovements, setCloudMovements] = useState<InventoryMovement[]>([]);
  const [cloudCashEntries, setCloudCashEntries] = useState<CashEntry[]>([]);
  const [cloudError, setCloudError] = useState<Error | null>(null);

  const [isSyncingBcv, setIsSyncingBcv] = useState(false);
  const [bcvSyncError, setBcvSyncError] = useState<string | null>(null);
  const initialSyncTriggeredRef = useRef(false);

  if (cloudError) {
    throw cloudError;
  }

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthReady(true);
      return;
    }
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const isCloudMode = Boolean(isFirebaseConfigured && user);

  useEffect(() => {
    if (!isCloudMode || !user) {
      setCloudReady(false);
      return;
    }

    let cancelled = false;
    let unsubscribe = () => {};

    (async () => {
      try {
        await ensureFirestoreSeeded(user.uid);
        if (cancelled) return;
        unsubscribe = subscribeFirestoreUser(user.uid, {
          onPrefs: (p) => {
            setCloudPrefs(p);
            setCloudReady(true);
          },
          onIngredients: setCloudIngredients,
          onRecipes: setCloudRecipes,
          onMovements: setCloudMovements,
          onCashEntries: setCloudCashEntries,
          onError: (err) => setCloudError(err),
        });
      } catch (err) {
        if (!cancelled) {
          setCloudError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    })();

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [isCloudMode, user]);

  const activePrefs = isCloudMode ? cloudPrefs : localSnapshot.prefs;
  const activeIngredients = isCloudMode ? cloudIngredients : localSnapshot.ingredients;
  const activeRecipes = isCloudMode ? cloudRecipes : localSnapshot.recipes;
  const activeMovements = isCloudMode ? cloudMovements : localSnapshot.movements;
  const activeCashEntries = isCloudMode ? cloudCashEntries : localSnapshot.cashEntries;
  const isReady = authReady && (!isCloudMode || cloudReady);

  const syncOfficialBcvRate = useCallback(
    async (force = true): Promise<BcvSyncResult | null> => {
      if (!force && activePrefs.isManualRateOverride) {
        return null;
      }
      setIsSyncingBcv(true);
      setBcvSyncError(null);
      const result = await fetchOfficialBcvRate();
      setIsSyncingBcv(false);

      if (result.ok) {
        if (isCloudMode && user) {
          await FirestoreActions.applyOfficialBcvRate(
            user.uid,
            result.rate,
            result.sourceDateIso
          );
        } else {
          setLocalSnapshot((prev) =>
            LocalActions.applyOfficialBcvRate(prev, result.rate, result.sourceDateIso)
          );
        }
      } else {
        setBcvSyncError(result.message);
      }
      return result;
    },
    [activePrefs.isManualRateOverride, isCloudMode, user]
  );

  useEffect(() => {
    if (!isReady) return;
    if (initialSyncTriggeredRef.current) return;
    initialSyncTriggeredRef.current = true;
    void syncOfficialBcvRate(false);
  }, [isReady, syncOfficialBcvRate]);

  const signInWithGoogle = useCallback(async () => {
    if (!auth || !googleProvider) return;
    setIsSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      initialSyncTriggeredRef.current = false;
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('popup-closed-by-user')
          ? 'Inicio de sesión cancelado.'
          : 'No se pudo iniciar sesión con Google. Intenta nuevamente.';
      setAuthError(msg);
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    if (!auth) return;
    await signOut(auth);
    initialSyncTriggeredRef.current = false;
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);
  const clearBcvSyncError = useCallback(() => setBcvSyncError(null), []);

  const updateBcvRateManual = useCallback(
    async (newRate: number) => {
      setBcvSyncError(null);
      if (isCloudMode && user) {
        await FirestoreActions.updateBcvRateManual(user.uid, newRate);
      } else {
        setLocalSnapshot((prev) => LocalActions.updateBcvRateManual(prev, newRate));
      }
    },
    [isCloudMode, user]
  );

  const completeOnboarding = useCallback(async () => {
    if (isCloudMode && user) {
      await FirestoreActions.completeOnboarding(user.uid);
    } else {
      setLocalSnapshot((prev) => LocalActions.completeOnboarding(prev));
    }
  }, [isCloudMode, user]);

  const dismissBackupBanner = useCallback(async () => {
    if (isCloudMode && user) {
      await FirestoreActions.dismissBackupBanner(user.uid);
    } else {
      setLocalSnapshot((prev) => LocalActions.dismissBackupBanner(prev));
    }
  }, [isCloudMode, user]);

  const createIngredient = useCallback(
    async (params: {
      name: string;
      kind: IngredientKind;
      initialStockBase: number;
      minStockBase: number;
      packagePriceUsd: number;
      packageQuantityBase: number;
      recordCash: boolean;
    }) => {
      if (isCloudMode && user) {
        return FirestoreActions.createIngredient(
          user.uid,
          activePrefs.bcvRate,
          params
        );
      }
      let createdId = '';
      setLocalSnapshot((prev) => {
        const res = LocalActions.createIngredient(prev, params);
        createdId = res.createdId;
        return res.snapshot;
      });
      return createdId;
    },
    [activePrefs.bcvRate, isCloudMode, user]
  );

  const restockIngredient = useCallback(
    async (params: {
      ingredientId: string;
      addedQuantityBase: number;
      totalPurchaseUsd: number;
      recordCashExpense: boolean;
    }) => {
      if (isCloudMode && user) {
        const ing = activeIngredients.find((i) => i.id === params.ingredientId);
        if (!ing) return;
        await FirestoreActions.restockIngredient(
          user.uid,
          activePrefs.bcvRate,
          ing,
          params
        );
      } else {
        setLocalSnapshot((prev) => LocalActions.restockIngredient(prev, params));
      }
    },
    [activeIngredients, activePrefs.bcvRate, isCloudMode, user]
  );

  const adjustIngredientStock = useCallback(
    async (ingredientId: string, newStockBase: number, note: string) => {
      if (isCloudMode && user) {
        const ing = activeIngredients.find((i) => i.id === ingredientId);
        if (!ing) return;
        await FirestoreActions.adjustIngredientStock(
          user.uid,
          activePrefs.bcvRate,
          ing,
          newStockBase,
          note
        );
      } else {
        setLocalSnapshot((prev) =>
          LocalActions.adjustIngredientStock(prev, ingredientId, newStockBase, note)
        );
      }
    },
    [activeIngredients, activePrefs.bcvRate, isCloudMode, user]
  );

  const archiveIngredient = useCallback(
    async (ingredientId: string, isArchived: boolean) => {
      if (isCloudMode && user) {
        await FirestoreActions.archiveIngredient(user.uid, ingredientId, isArchived);
      } else {
        setLocalSnapshot((prev) =>
          LocalActions.archiveIngredient(prev, ingredientId, isArchived)
        );
      }
    },
    [isCloudMode, user]
  );

  const deleteIngredient = useCallback(
    async (ingredientId: string): Promise<boolean> => {
      if (isCloudMode && user) {
        return FirestoreActions.deleteIngredient(
          user.uid,
          ingredientId,
          activeRecipes
        );
      }
      let deleted = false;
      setLocalSnapshot((prev) => {
        const res = LocalActions.deleteIngredient(prev, ingredientId);
        deleted = res.deleted;
        return res.snapshot;
      });
      return deleted;
    },
    [activeRecipes, isCloudMode, user]
  );

  const saveRecipe = useCallback(
    async (params: {
      recipeId: string | null;
      name: string;
      baseYield: number;
      yieldUnitName: string;
      laborPercent: number;
      profitMarginPercent: number;
      portionWeightGrams?: number | null;
      drafts: RecipeIngredientDraft[];
    }) => {
      if (isCloudMode && user) {
        return FirestoreActions.saveRecipe(user.uid, activeIngredients, params);
      }
      let savedId = '';
      setLocalSnapshot((prev) => {
        const res = LocalActions.saveRecipe(prev, params);
        savedId = res.savedId;
        return res.snapshot;
      });
      return savedId;
    },
    [activeIngredients, isCloudMode, user]
  );

  const updateRecipePricing = useCallback(
    async (recipeId: string, laborPercent: number, marginPercent: number) => {
      if (isCloudMode && user) {
        await FirestoreActions.updateRecipePricing(
          user.uid,
          recipeId,
          laborPercent,
          marginPercent
        );
      } else {
        setLocalSnapshot((prev) =>
          LocalActions.updateRecipePricing(prev, recipeId, laborPercent, marginPercent)
        );
      }
    },
    [isCloudMode, user]
  );

  const bakeBatch = useCallback(
    async (
      recipeId: string,
      targetUnits: number,
      laborPercentOverride?: number,
      targetPortionWeightGrams?: number
    ) => {
      if (isCloudMode && user) {
        await FirestoreActions.bakeBatch(
          user.uid,
          activePrefs.bcvRate,
          activeRecipes,
          activeIngredients,
          recipeId,
          targetUnits,
          laborPercentOverride,
          targetPortionWeightGrams
        );
      } else {
        setLocalSnapshot((prev) =>
          LocalActions.bakeBatch(
            prev,
            recipeId,
            targetUnits,
            laborPercentOverride,
            targetPortionWeightGrams
          )
        );
      }
    },
    [activeIngredients, activePrefs.bcvRate, activeRecipes, isCloudMode, user]
  );

  const recordCashEntry = useCallback(
    async (params: {
      type: CashEntryType;
      title: string;
      categoryLabel: string;
      amountUsd: number;
      recipeId?: string | null;
      recipeNameSnapshot?: string | null;
    }) => {
      if (isCloudMode && user) {
        await FirestoreActions.recordCashEntry(
          user.uid,
          activePrefs.bcvRate,
          params
        );
      } else {
        setLocalSnapshot((prev) => LocalActions.recordCashEntry(prev, params));
      }
    },
    [activePrefs.bcvRate, isCloudMode, user]
  );

  const deleteCashEntry = useCallback(
    async (id: string) => {
      if (isCloudMode && user) {
        await FirestoreActions.deleteCashEntry(user.uid, id);
      } else {
        setLocalSnapshot((prev) => LocalActions.deleteCashEntry(prev, id));
      }
    },
    [isCloudMode, user]
  );

  const uiState: MigajaUiState = useMemo(() => {
    const rawRecipes = resolveRecipesWithIngredients(
      activeRecipes,
      activeIngredients
    );
    const breakdowns = rawRecipes.map((r) => RecipeCostCalculator.calculate(r));

    const nowDate = new Date();
    const monthStart = new Date(
      nowDate.getFullYear(),
      nowDate.getMonth(),
      1,
      0,
      0,
      0,
      0
    ).getTime();

    const monthEntries = activeCashEntries.filter((c) => c.timestamp >= monthStart);
    const monthSales = monthEntries
      .filter((c) => c.type === CashEntryType.SALE)
      .reduce((s, c) => s + c.amountUsd, 0);
    const monthIngSpend = monthEntries
      .filter((c) => c.type === CashEntryType.INGREDIENT_PURCHASE)
      .reduce((s, c) => s + c.amountUsd, 0);
    const monthExtra = monthEntries
      .filter((c) => c.type === CashEntryType.EXTRA_EXPENSE)
      .reduce((s, c) => s + c.amountUsd, 0);
    const monthlyProfit = monthSales - (monthIngSpend + monthExtra);

    const unarchivedIngredients = activeIngredients.filter((i) => !i.isArchived);
    const totalInventoryValue = unarchivedIngredients.reduce(
      (s, i) => s + i.currentStockBase * i.costPerBaseUnitUsd,
      0
    );

    const totalSales = activeCashEntries
      .filter((c) => c.type === CashEntryType.SALE)
      .reduce((s, c) => s + c.amountUsd, 0);
    const totalIngCash = activeCashEntries
      .filter((c) => c.type === CashEntryType.INGREDIENT_PURCHASE)
      .reduce((s, c) => s + c.amountUsd, 0);
    const totalExtra = activeCashEntries
      .filter((c) => c.type === CashEntryType.EXTRA_EXPENSE)
      .reduce((s, c) => s + c.amountUsd, 0);
    const totalExpenses = totalIngCash + totalExtra;
    const netCashProfit = totalSales - totalExpenses;
    const accumulatedLabor = activeCashEntries
      .filter((c) => c.type === CashEntryType.LABOR_ACCRUAL)
      .reduce((s, c) => s + c.amountUsd, 0);

    const lowStockAlerts: KitchenAlert[] = unarchivedIngredients
      .filter((i) => i.currentStockBase <= i.minStockBase)
      .sort(
        (a, b) =>
          a.currentStockBase / Math.max(1, a.minStockBase) -
          b.currentStockBase / Math.max(1, b.minStockBase)
      )
      .map((ing) => {
        const isZero = ing.currentStockBase <= 0.001;
        return {
          kind: 'LOW_STOCK',
          ingredient: ing,
          title: isZero ? `Sin stock: ${ing.name}` : `Stock bajo: ${ing.name}`,
          subtitle: `Quedan ${UnitConverter.formatBaseQuantity(
            ing.currentStockBase,
            ing.kind
          )}`,
          isCritical: isZero,
        };
      });

    const marginAlerts: KitchenAlert[] = breakdowns
      .filter((bd) => bd.hasLowMarginAlert)
      .map((bd) => ({
        kind: 'MARGIN_WARNING',
        recipeId: bd.recipeId,
        title: `Margen ajustado: ${bd.recipeName}`,
        subtitle: bd.hasIngredientPriceIncrease
          ? 'Subió el costo de un insumo'
          : `Margen neto de ${Math.trunc(bd.profitShareOfPricePercent)}%`,
        isCritical: bd.profitShareOfPricePercent < 12.0,
      }));

    const homeAlerts = [...lowStockAlerts, ...marginAlerts].slice(0, 2);

    const mostProfitableRecipe =
      breakdowns.length > 0
        ? breakdowns.reduce((best, curr) =>
            curr.estimatedProfitUsd > best.estimatedProfitUsd ? curr : best
          )
        : null;

    const spendByIng = new Map<string, number>();
    activeMovements
      .filter((m) => m.type === MovementType.PURCHASE && m.amountUsd > 0)
      .forEach((m) => {
        spendByIng.set(
          m.ingredientNameSnapshot,
          (spendByIng.get(m.ingredientNameSnapshot) ?? 0) + m.amountUsd
        );
      });

    let topSpentIngredient: TopIngredientMetric | null = null;
    if (spendByIng.size > 0) {
      let bestName = '';
      let bestVal = -1;
      spendByIng.forEach((val, key) => {
        if (val > bestVal) {
          bestVal = val;
          bestName = key;
        }
      });
      topSpentIngredient = {
        ingredientName: bestName,
        totalSpentUsd: bestVal,
        isEstimatedFromInventory: false,
      };
    } else if (unarchivedIngredients.length > 0) {
      const topIng = unarchivedIngredients.reduce((best, curr) =>
        curr.currentStockBase * curr.costPerBaseUnitUsd >
        best.currentStockBase * best.costPerBaseUnitUsd
          ? curr
          : best
      );
      topSpentIngredient = {
        ingredientName: topIng.name,
        totalSpentUsd: topIng.currentStockBase * topIng.costPerBaseUnitUsd,
        isEstimatedFromInventory: true,
      };
    }

    const increasedIng = activeIngredients
      .filter(
        (i) =>
          i.previousCostPerBaseUnitUsd !== null &&
          i.costPerBaseUnitUsd > i.previousCostPerBaseUnitUsd * 1.01
      )
      .sort((a, b) => {
        const prevA = a.previousCostPerBaseUnitUsd ?? 1;
        const prevB = b.previousCostPerBaseUnitUsd ?? 1;
        return (
          (b.costPerBaseUnitUsd - prevB) / Math.max(0.0001, prevB) -
          (a.costPerBaseUnitUsd - prevA) / Math.max(0.0001, prevA)
        );
      })[0];

    const priceIncreaseMetric: PriceIncreaseMetric | null = increasedIng
      ? (() => {
          const prev =
            increasedIng.previousCostPerBaseUnitUsd ??
            increasedIng.costPerBaseUnitUsd;
          const pct =
            ((increasedIng.costPerBaseUnitUsd - prev) / Math.max(0.0001, prev)) *
            100;
          const affected =
            rawRecipes.find((r) =>
              r.items.some((it) => it.ingredient.id === increasedIng.id)
            )?.recipe.name ?? null;
          return {
            ingredientName: increasedIng.name,
            increasePercent: pct,
            affectedRecipeName: affected,
          };
        })()
      : null;

    return {
      isReady,
      prefs: activePrefs,
      isSyncingBcv,
      bcvSyncError,
      ingredients: activeIngredients,
      rawRecipes,
      recipeBreakdowns: breakdowns,
      movements: activeMovements,
      cashEntries: activeCashEntries,
      monthlyProfitUsd: monthlyProfit,
      monthlyIngredientSpendUsd: monthIngSpend,
      totalInventoryValueUsd: totalInventoryValue,
      totalSalesUsd: totalSales,
      totalExpensesUsd: totalExpenses,
      totalIngredientCashUsd: totalIngCash,
      totalExtraExpensesUsd: totalExtra,
      netCashProfitUsd: netCashProfit,
      accumulatedLaborUsd: accumulatedLabor,
      homeAlerts,
      mostProfitableRecipe,
      topSpentIngredient,
      priceIncreaseMetric,
    };
  }, [
    activeCashEntries,
    activeIngredients,
    activeMovements,
    activePrefs,
    activeRecipes,
    bcvSyncError,
    isReady,
    isSyncingBcv,
  ]);

  const generateBackupText = useCallback(() => {
    return buildShareableBackupSummary({
      recipesWithIngredients: uiState.rawRecipes,
      ingredients: uiState.ingredients,
      cashEntries: uiState.cashEntries,
      bcvRate: uiState.prefs.bcvRate,
    });
  }, [
    uiState.cashEntries,
    uiState.ingredients,
    uiState.prefs.bcvRate,
    uiState.rawRecipes,
  ]);

  return (
    <MigajaContext.Provider
      value={{
        uiState,
        user,
        authReady,
        isCloudMode,
        isFirebaseAvailable: isFirebaseConfigured,
        authError,
        isSigningIn,
        signInWithGoogle,
        signOutUser,
        clearAuthError,
        updateBcvRateManual,
        syncOfficialBcvRate,
        clearBcvSyncError,
        completeOnboarding,
        dismissBackupBanner,
        createIngredient,
        restockIngredient,
        adjustIngredientStock,
        archiveIngredient,
        deleteIngredient,
        saveRecipe,
        updateRecipePricing,
        bakeBatch,
        recordCashEntry,
        deleteCashEntry,
        generateBackupText,
      }}
    >
      {children}
    </MigajaContext.Provider>
  );
};

export function useMigaja() {
  const ctx = useContext(MigajaContext);
  if (!ctx) {
    throw new Error('useMigaja must be used within MigajaProvider');
  }
  return ctx;
}
