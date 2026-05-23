/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface MacroNutrients {
  protein: number; // in grams
  carbs: number;   // in grams
  fat: number;     // in grams
  fiber?: number;  // in grams
}

export interface MicroNutrient {
  name: string;
  amount: string;     // e.g., "400mg", "15mcg"
  percentDV?: number; // % Daily Value
  type: 'vitamin' | 'mineral' | 'electrolyte' | 'other';
}

export interface IngredientBreakdown {
  name: string;
  portion: string; // e.g. "1 medium", "100g"
  calories: number;
}

export interface DietaryFlags {
  isVegan: boolean;
  isVegetarian: boolean;
  isGlutenFree: boolean;
  isKeto: boolean;
  isHalal: boolean;
  isKosher: boolean;
}

export interface MealAnalysis {
  mealName: string;
  description: string;
  confidenceScore: number; // 0 to 100
  calories: number;
  macros: MacroNutrients;
  micronutrients: MicroNutrient[];
  ingredients: IngredientBreakdown[];
  dietaryFlags: DietaryFlags;
  allergens: string[];
  portionEstimate: string;
  healthScore: number; // 1 to 10 (10 being healthiest)
  healthRationale: string;
  improvementSuggestions: string[];
}

export interface ScannedMeal {
  id: string;
  timestamp: string; // ISO string
  tempMimeType?: string;
  imageData?: string; // base64 string
  analysis: MealAnalysis;
}
