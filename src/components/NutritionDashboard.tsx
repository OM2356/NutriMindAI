/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { MealAnalysis } from "../types";
import { 
  Heart, 
  Flame, 
  AlertTriangle, 
  TrendingUp, 
  CheckCircle, 
  ChevronRight, 
  Calendar,
  Sparkles,
  ShieldCheck,
  RotateCcw,
  Plus
} from "lucide-react";

interface NutritionDashboardProps {
  analysis: MealAnalysis;
  imageUrl?: string;
  onSave?: () => void;
  onDiscard?: () => void;
  isSaved?: boolean;
}

export function NutritionDashboard({ 
  analysis, 
  imageUrl, 
  onSave, 
  onDiscard,
  isSaved = false 
}: NutritionDashboardProps) {
  
  const {
    mealName,
    description,
    confidenceScore,
    calories,
    macros,
    micronutrients,
    ingredients,
    dietaryFlags,
    allergens,
    portionEstimate,
    healthScore,
    healthRationale,
    improvementSuggestions
  } = analysis;

  // Calculate generic daily value recommendation percentages for standard adult (approx 2000 kcal)
  // Protein ~ 56g, Carbs ~ 275g, Fat ~ 78g, Fiber ~ 28g
  const proteinPercent = Math.min(100, Math.round((macros.protein / 56) * 100));
  const carbsPercent = Math.min(100, Math.round((macros.carbs / 275) * 100));
  const fatPercent = Math.min(100, Math.round((macros.fat / 78) * 100));
  const fiberPercent = macros.fiber ? Math.min(100, Math.round((macros.fiber / 28) * 100)) : 0;

  // Macro calorie distributions
  const proteinCals = macros.protein * 4;
  const carbsCals = macros.carbs * 4;
  const fatCals = macros.fat * 9;
  const calculatedSum = proteinCals + carbsCals + fatCals;
  const proteinCalRatio = calculatedSum > 0 ? Math.round((proteinCals / calculatedSum) * 100) : 0;
  const carbsCalRatio = calculatedSum > 0 ? Math.round((carbsCals / calculatedSum) * 100) : 0;
  const fatCalRatio = calculatedSum > 0 ? Math.round((fatCals / calculatedSum) * 100) : 0;

  // Health Score Style & Color Helpers
  const getHealthScoreColor = (score: number) => {
    if (score >= 8) return { bg: "bg-emerald-50 text-emerald-700 border-emerald-150", bar: "bg-emerald-500", text: "text-emerald-600" };
    if (score >= 5) return { bg: "bg-amber-50 text-amber-700 border-amber-150", bar: "bg-amber-500", text: "text-amber-600" };
    return { bg: "bg-rose-50 text-rose-700 border-rose-150", bar: "bg-rose-500", text: "text-rose-600" };
  };

  const scoreStyle = getHealthScoreColor(healthScore);

  return (
    <div id="nutrition_dashboard" className="w-full max-w-4xl mx-auto px-4 py-6 md:py-10 space-y-8 animate-fade-in">
      
      {/* Visual Identity Title & Summary Panel */}
      <div className="flex flex-col md:flex-row gap-6 items-start bg-white p-6 md:p-8 rounded-3xl border border-neutral-100 shadow-sm">
        
        {/* Scanned Meal base64 Image Display if present */}
        {imageUrl && (
          <div className="w-full md:w-44 h-44 rounded-2xl overflow-hidden shrink-0 border border-neutral-100 shadow-inner bg-neutral-50 relative group">
            <img 
              src={imageUrl} 
              alt={mealName} 
              className="w-full h-full object-cover transition duration-300 group-hover:scale-105"
              referrerPolicy="no-referrer"
            />
            <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-md text-white text-[10px] font-mono font-medium px-2 py-0.5 rounded-lg">
              {confidenceScore}% MATCH
            </div>
          </div>
        )}

        <div className="flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-emerald-50 text-emerald-700 font-mono text-[10px] font-semibold tracking-wider uppercase px-2.5 py-1 rounded-md">
              AI SCAN ANALYZER
            </span>
            <div className="flex items-center gap-1.5 text-neutral-400 text-xs">
              <Calendar className="w-3.5 h-3.5" />
              <span>Today, {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          </div>

          <h2 className="font-sans font-bold text-2xl md:text-3xl text-neutral-900 tracking-tight leading-tight">
            {mealName}
          </h2>
          
          <p className="text-neutral-500 text-sm leading-relaxed">
            {description}
          </p>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-neutral-50 rounded-xl text-neutral-600 text-xs border border-neutral-100 font-medium">
            <span className="text-neutral-400">Portion Estimate:</span>
            <span>{portionEstimate}</span>
          </div>
        </div>

        {/* Dashboard CTA Controls */}
        <div className="flex flex-row md:flex-col gap-2.5 w-full md:w-auto shrink-0 md:pt-2 border-t md:border-t-0 md:border-l border-neutral-100 pt-4 md:pl-6">
          {!isSaved && onSave && (
            <button
              id="save_dashboard_scan_btn"
              onClick={onSave}
              className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs px-5 py-3 rounded-2xl cursor-pointer transition shadow shadow-emerald-950/20 active:scale-95"
            >
              <Plus className="w-4 h-4" />
              Save to Logs
            </button>
          )}
          {isSaved && (
            <div className="flex-1 md:flex-initial text-center py-2 px-3 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-xl font-medium text-xs flex items-center justify-center gap-1.5">
              <CheckCircle className="w-4 h-4" />
              Saved inside Logs
            </div>
          )}
          {onDiscard && (
            <button
              id="discard_dashboard_btn"
              onClick={onDiscard}
              className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 bg-neutral-150 hover:bg-neutral-200 text-neutral-700 font-semibold text-xs px-5 py-3 rounded-2xl cursor-pointer transition active:scale-95"
            >
              <RotateCcw className="w-4 h-4" />
              Scan Another
            </button>
          )}
        </div>
      </div>

      {/* Grid: Core Calories & Macronutrient Breakdown in Modern Bento Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Bento Cell 1: Energy & Calorie Ring */}
        <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-neutral-100 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-center mb-4">
            <h4 className="font-sans font-bold text-sm text-neutral-800 uppercase tracking-wider">Total Energy</h4>
            <Flame className="w-5 h-5 text-amber-500 fill-amber-500/20" />
          </div>

          <div id="calorie_meter" className="flex flex-col items-center justify-center py-4">
            <div className="relative w-36 h-36 flex items-center justify-center bg-amber-50/50 rounded-full border border-amber-100 shadow-inner">
              <div className="text-center">
                <span className="font-mono text-4xl font-extrabold text-neutral-900 tracking-tight">{calories}</span>
                <p className="text-[10px] text-amber-600 font-mono font-bold uppercase tracking-wider">kcal</p>
              </div>
            </div>
          </div>

          <div className="space-y-2 mt-4 pt-4 border-t border-neutral-50 text-center">
            <p className="text-xs text-neutral-400">Energy distribution of macronutrients:</p>
            <div className="flex items-center justify-center gap-4 text-[11px] font-mono font-bold mt-1">
              <span className="text-rose-500">PRO {proteinCalRatio}%</span>
              <span className="text-amber-500">CARB {carbsCalRatio}%</span>
              <span className="text-emerald-500">FAT {fatCalRatio}%</span>
            </div>
          </div>
        </div>

        {/* Bento Cell 2: Core Macronutrient Meters */}
        <div className="lg:col-span-7 bg-white p-6 rounded-3xl border border-neutral-100 shadow-sm flex flex-col justify-between">
          <div>
            <h4 className="font-sans font-bold text-sm text-neutral-800 uppercase tracking-wider mb-6">Macronutrient Profile</h4>
            
            <div className="space-y-4">
              
              {/* Protein Meter */}
              <div id="macro_protein_meter" className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-rose-600 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                    Protein
                  </span>
                  <span className="text-neutral-500 font-mono">{macros.protein}g / <span className="text-neutral-300">56g DV</span></span>
                </div>
                <div className="h-3 w-full bg-neutral-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-rose-500 rounded-full transition-all duration-1000"
                    style={{ width: `${proteinPercent}%` }}
                  ></div>
                </div>
              </div>

              {/* Carbohydrates Meter */}
              <div id="macro_carbs_meter" className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-amber-600 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                    Carbohydrates
                  </span>
                  <span className="text-neutral-500 font-mono">{macros.carbs}g / <span className="text-neutral-300">275g DV</span></span>
                </div>
                <div className="h-3 w-full bg-neutral-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-amber-400 rounded-full transition-all duration-1000"
                    style={{ width: `${carbsPercent}%` }}
                  ></div>
                </div>
              </div>

              {/* Fat Meter */}
              <div id="macro_fat_meter" className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-emerald-600 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                    Fats
                  </span>
                  <span className="text-neutral-500 font-mono">{macros.fat}g / <span className="text-neutral-300">78g DV</span></span>
                </div>
                <div className="h-3 w-full bg-neutral-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-emerald-500 rounded-full transition-all duration-1000"
                    style={{ width: `${fatPercent}%` }}
                  ></div>
                </div>
              </div>

              {/* Fiber Meter */}
              <div id="macro_fiber_meter" className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-emerald-700 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-850"></span>
                    Dietary Fiber
                  </span>
                  <span className="text-neutral-500 font-mono">{macros.fiber || 0}g / <span className="text-neutral-300">28g DV</span></span>
                </div>
                <div className="h-3 w-full bg-neutral-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-emerald-700 rounded-full transition-all duration-1000"
                    style={{ width: `${fiberPercent}%` }}
                  ></div>
                </div>
              </div>

            </div>
          </div>

          <p className="text-[11px] text-neutral-400 mt-6 leading-normal font-sans pt-3 border-t border-neutral-50">
            *Percent Daily Values (%DV) are calculated using general guidelines of a 2,000 calorie daily diet for adults.
          </p>
        </div>

      </div>

      {/* Grid: Health Score Visualizer & Ingredients lists */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Score & Nutritionist Rationale */}
        <div id="health_score_panel" className="bg-white p-6 rounded-3xl border border-neutral-100 shadow-sm flex flex-col justify-between space-y-4">
          <div className="flex justify-between items-center bg-neutral-50 -mx-6 -mt-6 p-6 rounded-t-3xl border-b border-neutral-100">
            <h4 className="font-sans font-bold text-sm text-neutral-800 uppercase tracking-wider">Health Assessment</h4>
            <span className="bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold px-2 py-0.5 rounded-md uppercase tracking-wide">
              Dietetic Approved
            </span>
          </div>

          <div className="flex items-center gap-4 py-2">
            <div className={`w-20 h-20 rounded-2xl ${scoreStyle.bg} border-2 border-neutral-100 flex flex-col items-center justify-center shrink-0`}>
              <span className="font-mono text-3xl font-black">{healthScore}</span>
              <span className="text-[10px] font-mono font-bold text-neutral-400">/ 10</span>
            </div>
            <div>
              <h5 className="font-sans font-bold text-neutral-900 text-base">
                {healthScore >= 8 ? "Highly Wholesome" : healthScore >= 5 ? "Balanced Choice" : "Processed / Heavy"}
              </h5>
              <p className="text-xs text-neutral-400">Calculated nutrient-to-calorie density score</p>
            </div>
          </div>

          <div className="text-xs text-neutral-600 leading-relaxed bg-neutral-50 py-3 px-4 rounded-2xl border border-neutral-100/50">
            <span className="font-semibold block text-neutral-800 mb-1">Nutritionist Rationale:</span>
            {healthRationale}
          </div>
        </div>

        {/* Estimated Ingredients Breakdown */}
        <div id="ingredients_card" className="bg-white p-6 rounded-3xl border border-neutral-100 shadow-sm flex flex-col justify-between space-y-4">
          <div className="flex justify-between items-center mb-1">
            <h4 className="font-sans font-bold text-sm text-neutral-800 uppercase tracking-wider">Visual Ingredient Estimate</h4>
            <Sparkles className="w-4 h-4 text-emerald-500" />
          </div>

          <div className="flex-1 overflow-y-auto max-h-[190px] pr-1 space-y-2.5">
            {ingredients && ingredients.length > 0 ? (
              ingredients.map((ing, idx) => (
                <div key={idx} className="flex justify-between items-center rounded-xl bg-neutral-50/55 p-3 border border-neutral-100">
                  <div>
                    <span className="font-semibold text-xs text-neutral-800 block leading-tight">{ing.name}</span>
                    <span className="text-[10px] text-neutral-400">Est. portion: {ing.portion}</span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono text-xs font-bold text-neutral-700 block leading-tight">+{ing.calories}</span>
                    <span className="text-[9px] text-neutral-400 font-mono uppercase">KCAL</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-xs text-neutral-400">No estimated ingredients lists available.</div>
            )}
          </div>
        </div>

      </div>

      {/* Grid: Micronutrients & Dietary badging/allergens */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Bento Cell 3: Micronutrient profile */}
        <div className="lg:col-span-8 bg-white p-6 rounded-3xl border border-neutral-100 shadow-sm">
          <h4 className="font-sans font-bold text-sm text-neutral-800 uppercase tracking-wider mb-4 flex items-center gap-2">
            Micronutrients Breakdown
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
          </h4>

          <div id="micronutrients_table_wrapper" className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[300px] overflow-y-auto pr-2">
            {micronutrients && micronutrients.length > 0 ? (
              micronutrients.map((micro, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 rounded-2xl bg-neutral-50/60 border border-neutral-100/60 text-xs">
                  <div>
                    <span className="font-semibold text-neutral-800 block">{micro.name}</span>
                    <span className="text-[10px] text-neutral-400 uppercase font-mono">{micro.type}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-bold text-neutral-700">{micro.amount}</span>
                    {micro.percentDV !== undefined && (
                      <span className="font-mono text-[10px] text-neutral-400 block">{micro.percentDV}% DV</span>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-2 py-8 text-center text-xs text-neutral-400">No major micronutrients detected.</div>
            )}
          </div>
        </div>

        {/* Bento Cell 4: Dietary Badging, Allergens, and Warnings */}
        <div className="lg:col-span-4 bg-white p-6 rounded-3xl border border-neutral-100 shadow-sm flex flex-col justify-between gap-6">
          
          {/* Dietary Badges */}
          <div>
            <h4 className="font-sans font-bold text-sm text-neutral-800 uppercase tracking-wider mb-4">Dietary Attributes</h4>
            <div className="flex flex-wrap gap-1.5">
              <span className={`px-2.5 py-1 rounded-xl text-xs font-semibold ${dietaryFlags.isVegan ? 'bg-emerald-50 text-emerald-700 border border-emerald-150' : 'bg-neutral-50 text-neutral-400 border border-neutral-100'}`}>
                🌱 Vegan: {dietaryFlags.isVegan ? 'Yes' : 'No'}
              </span>
              <span className={`px-2.5 py-1 rounded-xl text-xs font-semibold ${dietaryFlags.isVegetarian ? 'bg-emerald-50 text-emerald-700 border border-emerald-150' : 'bg-neutral-50 text-neutral-400 border border-neutral-100'}`}>
                🥗 Vegetarian: {dietaryFlags.isVegetarian ? 'Yes' : 'No'}
              </span>
              <span className={`px-2.5 py-1 rounded-xl text-xs font-semibold ${dietaryFlags.isGlutenFree ? 'bg-indigo-50 text-indigo-700 border border-indigo-150' : 'bg-neutral-50 text-neutral-400 border border-neutral-100'}`}>
                🌾 Gluten-Free: {dietaryFlags.isGlutenFree ? 'Yes' : 'No'}
              </span>
              <span className={`px-2.5 py-1 rounded-xl text-xs font-semibold ${dietaryFlags.isKeto ? 'bg-purple-50 text-purple-700 border border-purple-150' : 'bg-neutral-50 text-neutral-400 border border-neutral-100'}`}>
                🥩 Keto-Friendly: {dietaryFlags.isKeto ? 'Yes' : 'No'}
              </span>
              <span className={`px-2.5 py-1 rounded-xl text-xs font-semibold ${dietaryFlags.isHalal ? 'bg-blue-50 text-blue-700 border border-blue-150' : 'bg-neutral-50 text-neutral-400 border border-neutral-100'}`}>
                🕌 Halal: {dietaryFlags.isHalal ? 'Yes' : 'No'}
              </span>
              <span className={`px-2.5 py-1 rounded-xl text-xs font-semibold ${dietaryFlags.isKosher ? 'bg-orange-50 text-orange-700 border border-orange-150' : 'bg-neutral-50 text-neutral-400 border border-neutral-100'}`}>
                ✡️ Kosher: {dietaryFlags.isKosher ? 'Yes' : 'No'}
              </span>
            </div>
          </div>

          {/* Allergens Warn Box */}
          <div className="bg-amber-50/50 p-4 rounded-2xl border border-amber-100 space-y-2">
            <h5 className="text-xs font-bold text-amber-800 uppercase tracking-widest flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              Allergen Check
            </h5>
            
            {allergens && allergens.length > 0 ? (
              <div className="flex flex-wrap gap-1">
                {allergens.map((all, idx) => (
                  <span key={idx} className="bg-amber-100/70 border border-amber-200 text-amber-800 text-[10px] font-mono font-bold px-2 py-0.5 rounded-md">
                    ⚠️ {all}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-amber-700 font-medium"> No common allergens identified visually. Double check ingredients if you have severe sensitivity.</p>
            )}
          </div>

        </div>

      </div>

      {/* Actionable Suggestions Section */}
      <div id="suggestions_panel" className="bg-emerald-850 text-white p-6 md:p-8 rounded-3xl shadow-sm space-y-4">
        <h4 className="font-sans font-extrabold text-base flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-emerald-400" />
          Dietitian's Improvement Plan
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {improvementSuggestions && improvementSuggestions.length > 0 ? (
            improvementSuggestions.map((sug, idx) => (
              <div key={idx} className="bg-white/10 p-4 rounded-2xl border border-white/10 flex gap-2.5 items-start">
                <div className="bg-emerald-500/30 text-emerald-300 font-mono text-xs w-6 h-6 rounded-lg flex items-center justify-center shrink-0 font-bold">
                  {idx + 1}
                </div>
                <p className="text-xs text-emerald-50 leading-relaxed font-sans">{sug}</p>
              </div>
            ))
          ) : (
            <p className="text-xs text-emerald-100 col-span-3">Meal is fully balanced! Keep up the brilliant nutritional patterns.</p>
          )}
        </div>
      </div>

    </div>
  );
}
