import {
  HOUSEHOLD_UNIT_META,
  HouseholdUnit,
  INGREDIENT_KIND_META,
  Ingredient,
  IngredientKind,
} from '../types/migaja';

export const UnitConverter = {
  defaultGramsPerCup(name: string, kind: IngredientKind): number {
    if (kind === IngredientKind.LIQUID_ML) return 240.0;
    if (kind === IngredientKind.UNIT) return 1.0;
    const lower = name.toLowerCase();
    if (lower.includes('harina') || lower.includes('maicena')) return 125.0;
    if (lower.includes('cacao') || lower.includes('cocoa')) return 100.0;
    if (lower.includes('azúcar') || lower.includes('azucar')) return 200.0;
    if (lower.includes('mantequilla') || lower.includes('margarina')) return 225.0;
    if (lower.includes('chispa') || lower.includes('chocolate')) return 170.0;
    if (lower.includes('avena')) return 90.0;
    return 150.0;
  },

  convertToBase(
    quantity: number,
    unit: HouseholdUnit,
    kindOrIngredient: IngredientKind | Ingredient,
    gramsPerCupArg?: number
  ): number {
    if (quantity <= 0 || Number.isNaN(quantity)) return 0.0;
    const kind =
      typeof kindOrIngredient === 'string'
        ? kindOrIngredient
        : kindOrIngredient.kind;
    const gramsPerCup =
      typeof kindOrIngredient === 'string'
        ? gramsPerCupArg ?? 140.0
        : kindOrIngredient.gramsPerCup;

    if (kind === IngredientKind.SOLID_G) {
      switch (unit) {
        case HouseholdUnit.GRAMS:
          return quantity;
        case HouseholdUnit.CUP:
          return quantity * gramsPerCup;
        case HouseholdUnit.TABLESPOON:
          return quantity * (gramsPerCup / 16.0);
        case HouseholdUnit.TEASPOON:
          return quantity * (gramsPerCup / 48.0);
        case HouseholdUnit.MILLILITERS:
          return quantity;
        case HouseholdUnit.UNIT:
          return quantity * 50.0;
      }
    }

    if (kind === IngredientKind.LIQUID_ML) {
      switch (unit) {
        case HouseholdUnit.MILLILITERS:
          return quantity;
        case HouseholdUnit.CUP:
          return quantity * 240.0;
        case HouseholdUnit.TABLESPOON:
          return quantity * 15.0;
        case HouseholdUnit.TEASPOON:
          return quantity * 5.0;
        case HouseholdUnit.GRAMS:
          return quantity;
        case HouseholdUnit.UNIT:
          return quantity * 15.0;
      }
    }

    return quantity;
  },

  availableUnitsFor(kind: IngredientKind): HouseholdUnit[] {
    switch (kind) {
      case IngredientKind.SOLID_G:
        return [
          HouseholdUnit.GRAMS,
          HouseholdUnit.CUP,
          HouseholdUnit.TABLESPOON,
          HouseholdUnit.TEASPOON,
        ];
      case IngredientKind.LIQUID_ML:
        return [
          HouseholdUnit.MILLILITERS,
          HouseholdUnit.CUP,
          HouseholdUnit.TABLESPOON,
          HouseholdUnit.TEASPOON,
        ];
      case IngredientKind.UNIT:
        return [HouseholdUnit.UNIT];
    }
  },

  pantryUnitsFor(kind: IngredientKind): ('g' | 'kg' | 'ml' | 'L' | 'und')[] {
    switch (kind) {
      case IngredientKind.SOLID_G:
        return ['g', 'kg'];
      case IngredientKind.LIQUID_ML:
        return ['ml', 'L'];
      case IngredientKind.UNIT:
        return ['und'];
    }
  },

  pantryUnitToBase(value: number, unit: 'g' | 'kg' | 'ml' | 'L' | 'und'): number {
    if (value <= 0 || Number.isNaN(value)) return 0;
    return unit === 'kg' || unit === 'L' ? value * 1000.0 : value;
  },

  baseToPantryUnit(baseValue: number, unit: 'g' | 'kg' | 'ml' | 'L' | 'und'): number {
    if (Number.isNaN(baseValue)) return 0;
    return unit === 'kg' || unit === 'L' ? baseValue / 1000.0 : baseValue;
  },

  formatWeightGrams(grams: number): string {
    if (Number.isNaN(grams) || grams <= 0) return '0 g';
    if (grams >= 1000) {
      const gStr = Math.round(grams).toLocaleString('es-VE');
      const kgRounded = Math.round((grams / 1000) * 100) / 100;
      const kgStr =
        (kgRounded * 10) % 1 === 0
          ? kgRounded.toFixed(1)
          : kgRounded.toFixed(2);
      return `${gStr} g (${kgStr} kg)`;
    }
    if (grams >= 100) {
      return `${Math.round(grams)} g`;
    }
    const rounded = Math.round(grams * 10) / 10;
    return `${rounded % 1 === 0 ? Math.trunc(rounded) : rounded.toFixed(1)} g`;
  },

  formatBaseWithLargeUnit(qty: number, kind: IngredientKind): string {
    if (
      (kind === IngredientKind.SOLID_G || kind === IngredientKind.LIQUID_ML) &&
      qty >= 1000
    ) {
      const baseStr = Math.round(qty).toLocaleString('es-VE');
      const largeRounded = Math.round((qty / 1000) * 100) / 100;
      const largeStr =
        (largeRounded * 10) % 1 === 0
          ? largeRounded.toFixed(1)
          : largeRounded.toFixed(2);
      const smallUnit = kind === IngredientKind.SOLID_G ? 'g' : 'ml';
      const largeUnit = kind === IngredientKind.SOLID_G ? 'kg' : 'L';
      return `${baseStr} ${smallUnit} (${largeStr} ${largeUnit})`;
    }
    return this.formatBaseQuantity(qty, kind);
  },

  formatPortionWeightShort(grams: number): string {
    if (Number.isNaN(grams) || grams <= 0) return '0 g';
    const rounded = Math.round(grams * 10) / 10;
    return `${rounded % 1 === 0 ? Math.trunc(rounded) : rounded.toFixed(1)} g`;
  },

  formatBaseQuantity(qty: number, kind: IngredientKind): string {
    const clean =
      qty >= 100.0
        ? String(Math.round(qty))
        : (() => {
            const rounded = Math.round(qty * 10.0) / 10.0;
            return rounded % 1.0 === 0.0
              ? String(Math.trunc(rounded))
              : rounded.toFixed(1);
          })();
    return `${clean} ${INGREDIENT_KIND_META[kind].baseUnitShort}`;
  },

  formatInputQuantity(qty: number, unit: HouseholdUnit): string {
    const rounded = Math.round(qty * 100.0) / 100.0;
    const numStr =
      rounded % 1.0 === 0.0
        ? String(Math.trunc(rounded))
        : rounded.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
    return `${numStr} ${HOUSEHOLD_UNIT_META[unit].shortLabel}`;
  },
};
