export enum IngredientKind {
  SOLID_G = 'SOLID_G',
  LIQUID_ML = 'LIQUID_ML',
  UNIT = 'UNIT',
}

export const INGREDIENT_KIND_META: Record<
  IngredientKind,
  { baseUnitShort: string; baseUnitFull: string; labelEs: string }
> = {
  [IngredientKind.SOLID_G]: {
    baseUnitShort: 'g',
    baseUnitFull: 'gramos',
    labelEs: 'Sólido (g)',
  },
  [IngredientKind.LIQUID_ML]: {
    baseUnitShort: 'ml',
    baseUnitFull: 'mililitros',
    labelEs: 'Líquido (ml)',
  },
  [IngredientKind.UNIT]: {
    baseUnitShort: 'und',
    baseUnitFull: 'unidades',
    labelEs: 'Por unidad',
  },
};

export type PantryInputUnit = 'g' | 'kg' | 'ml' | 'L' | 'und';

export enum HouseholdUnit {
  GRAMS = 'GRAMS',
  MILLILITERS = 'MILLILITERS',
  CUP = 'CUP',
  TABLESPOON = 'TABLESPOON',
  TEASPOON = 'TEASPOON',
  UNIT = 'UNIT',
}

export const HOUSEHOLD_UNIT_META: Record<
  HouseholdUnit,
  { shortLabel: string; fullLabel: string }
> = {
  [HouseholdUnit.GRAMS]: { shortLabel: 'g', fullLabel: 'Gramos (g)' },
  [HouseholdUnit.MILLILITERS]: { shortLabel: 'ml', fullLabel: 'Mililitros (ml)' },
  [HouseholdUnit.CUP]: { shortLabel: 'taza', fullLabel: 'Taza' },
  [HouseholdUnit.TABLESPOON]: { shortLabel: 'cda', fullLabel: 'Cucharada (cda)' },
  [HouseholdUnit.TEASPOON]: { shortLabel: 'cdta', fullLabel: 'Cucharadita (cdta)' },
  [HouseholdUnit.UNIT]: { shortLabel: 'und', fullLabel: 'Unidad (und)' },
};

export enum MovementType {
  PURCHASE = 'PURCHASE',
  BAKE = 'BAKE',
  ADJUSTMENT = 'ADJUSTMENT',
}

export const MOVEMENT_TYPE_LABELS: Record<MovementType, string> = {
  [MovementType.PURCHASE]: 'Compra',
  [MovementType.BAKE]: 'Horneado',
  [MovementType.ADJUSTMENT]: 'Ajuste',
};

export enum CashEntryType {
  SALE = 'SALE',
  INGREDIENT_PURCHASE = 'INGREDIENT_PURCHASE',
  EXTRA_EXPENSE = 'EXTRA_EXPENSE',
  LABOR_ACCRUAL = 'LABOR_ACCRUAL',
}

export const CASH_ENTRY_TYPE_LABELS: Record<CashEntryType, string> = {
  [CashEntryType.SALE]: 'Venta',
  [CashEntryType.INGREDIENT_PURCHASE]: 'Compra de insumo',
  [CashEntryType.EXTRA_EXPENSE]: 'Gasto extra',
  [CashEntryType.LABOR_ACCRUAL]: 'Mano de obra',
};

export interface Ingredient {
  id: string;
  name: string;
  kind: IngredientKind;
  currentStockBase: number;
  minStockBase: number;
  capacityBase: number;
  costPerBaseUnitUsd: number;
  previousCostPerBaseUnitUsd: number | null;
  gramsPerCup: number;
  updatedAt: number;
  isArchived?: boolean;
}

export interface RecipeIngredientItem {
  ingredientId: string;
  inputQuantity: number;
  inputUnit: HouseholdUnit;
  baseQuantity: number;
}

export interface Recipe {
  id: string;
  name: string;
  baseYield: number;
  yieldUnitName: string;
  laborPercent: number;
  profitMarginPercent: number;
  customSellingPriceUsd: number | null;
  createdAt: number;
  lastBakedAt: number | null;
  portionWeightGrams?: number | null;
  items: RecipeIngredientItem[];
}

export interface RecipeIngredientWithDetails {
  recipeIngredient: RecipeIngredientItem;
  ingredient: Ingredient;
}

export interface RecipeWithIngredients {
  recipe: Recipe;
  items: RecipeIngredientWithDetails[];
}

export interface RecipeIngredientDraft {
  ingredientId: string;
  inputQuantity: number;
  inputUnit: HouseholdUnit;
}

export interface InventoryMovement {
  id: string;
  ingredientId: string | null;
  ingredientNameSnapshot: string;
  recipeId: string | null;
  recipeNameSnapshot: string | null;
  type: MovementType;
  quantityDeltaBase: number;
  unitLabel: string;
  amountUsd: number;
  bcvRateSnapshot: number;
  note: string;
  timestamp: number;
}

export interface CashEntry {
  id: string;
  type: CashEntryType;
  title: string;
  categoryLabel: string;
  amountUsd: number;
  bcvRateSnapshot: number;
  recipeId: string | null;
  recipeNameSnapshot: string | null;
  ingredientId: string | null;
  timestamp: number;
}

export interface AppPreferencesState {
  bcvRate: number;
  isManualRateOverride: boolean;
  lastBcvSyncTimestamp: number | null;
  lastBcvOfficialSourceDate: string | null;
  onboardingCompleted: boolean;
  backupBannerDismissed: boolean;
  hasSeededInitialData: boolean;
  hasUserActivity: boolean;
}

export const DEFAULT_PREFS: AppPreferencesState = {
  bcvRate: 52.4,
  isManualRateOverride: false,
  lastBcvSyncTimestamp: null,
  lastBcvOfficialSourceDate: null,
  onboardingCompleted: false,
  backupBannerDismissed: false,
  hasSeededInitialData: false,
  hasUserActivity: false,
};

export enum MigajaTab {
  HOME = 'HOME',
  RECIPES = 'RECIPES',
  PANTRY = 'PANTRY',
  CASH = 'CASH',
}

export type KitchenAlert =
  | {
      kind: 'LOW_STOCK';
      ingredient: Ingredient;
      title: string;
      subtitle: string;
      isCritical: boolean;
    }
  | {
      kind: 'MARGIN_WARNING';
      recipeId: string;
      title: string;
      subtitle: string;
      isCritical: boolean;
    };

export interface TopIngredientMetric {
  ingredientName: string;
  totalSpentUsd: number;
  isEstimatedFromInventory: boolean;
}

export interface PriceIncreaseMetric {
  ingredientName: string;
  increasePercent: number;
  affectedRecipeName: string | null;
}

export type BcvSyncResult =
  | { ok: true; rate: number; sourceDateIso: string | null }
  | { ok: false; message: string };
