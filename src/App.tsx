/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { ScannedMeal, MealAnalysis } from "./types";
import { CameraScanner } from "./components/CameraScanner";
import { NutritionDashboard } from "./components/NutritionDashboard";
import { HistoryList } from "./components/HistoryList";
import { 
  Camera, 
  Upload, 
  ChefHat, 
  Flame, 
  Sparkles, 
  AlertCircle,
  HelpCircle,
  BookOpen,
  ArrowRight,
  TrendingUp,
  Heart,
  FileText,
  RefreshCw
} from "lucide-react";

export default function App() {
  // Application UI flow states
  const [history, setHistory] = useState<ScannedMeal[]>([]);
  const [activeAnalysis, setActiveAnalysis] = useState<ScannedMeal | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Backend environment info
  const [isApiKeySet, setIsApiKeySet] = useState<boolean | null>(null);

  // Temp buffer of captured Base64 data if showing non-saved results
  const [tempCapturedImage, setTempCapturedImage] = useState<{ base64: string, mimeType: string } | null>(null);

  // Load history from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem("meal_nutrition_scans_history");
      if (saved) {
        setHistory(JSON.parse(saved));
      }
    } catch (err) {
      console.error("Failed to load historical scan logs:", err);
    }

    // Ping check server health/keys
    fetch("/api/health")
      .then((res) => res.json())
      .then((data) => {
        setIsApiKeySet(data.geminiKeyAvailable);
      })
      .catch((err) => {
        console.error("Failed to fetch backend health status:", err);
      });
  }, []);

  // Save history to localStorage
  const saveToHistory = (newHistory: ScannedMeal[]) => {
    setHistory(newHistory);
    try {
      localStorage.setItem("meal_nutrition_scans_history", JSON.stringify(newHistory));
    } catch (err) {
      console.error("LocalStorage write failure:", err);
    }
  };

  // Trigger analysis POST call towards our custom Express server.ts
  const triggerMealAnalysis = async (base64Data: string, mimeType: string) => {
    setIsAnalyzing(true);
    setError(null);
    setShowCamera(false);
    
    // Store temporarily in case they view without saving
    setTempCapturedImage({ base64: base64Data, mimeType });

    try {
      const response = await fetch("/api/analyze-meal", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          imageBase64: base64Data,
          mimeType: mimeType,
        }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Server was unable to complete nutrition analysis.");
      }

      const analysisResult: MealAnalysis = await response.json();

      const newScan: ScannedMeal = {
        id: `scan_${Date.now()}`,
        timestamp: new Date().toISOString(),
        tempMimeType: mimeType,
        imageData: base64Data,
        analysis: analysisResult,
      };

      // Set active preview immediately
      setActiveAnalysis(newScan);
    } catch (err: any) {
      console.error("Analysis trigger failure:", err);
      setError(err.message || "Failed to analyze meal. Please try uploading a different clear photo.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Save active analysis to state history logs and localStorage persistency
  const handleSaveActive = () => {
    if (!activeAnalysis) return;
    const updated = [activeAnalysis, ...history];
    saveToHistory(updated);
    
    // Update local state to flags saved view
    setActiveAnalysis({
      ...activeAnalysis,
    });
  };

  // Check if activeAnalysis is already present/saved inside history lists
  const isCurrentlySaved = activeAnalysis 
    ? history.some((item) => item.id === activeAnalysis.id || (item.analysis.mealName === activeAnalysis.analysis.mealName && item.timestamp === activeAnalysis.timestamp))
    : false;

  // Global Delete a specific log item
  const handleDeleteLogItem = (id: string) => {
    const updated = history.filter((item) => item.id !== id);
    saveToHistory(updated);
    if (activeAnalysis?.id === id) {
      setActiveAnalysis(null);
    }
  };

  // Handle clearing all logs
  const handleClearAllLogs = () => {
    saveToHistory([]);
    setActiveAnalysis(null);
  };

  // Select historical item to view
  const handleSelectHistoryItem = (meal: ScannedMeal) => {
    setActiveAnalysis(meal);
    if (meal.imageData && meal.tempMimeType) {
      setTempCapturedImage({ base64: meal.imageData, mimeType: meal.tempMimeType });
    } else {
      setTempCapturedImage(null);
    }
    // Scroll smoothly to dashboard trigger coordinates
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // File drop area handlers (Usability Pattern support)
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (file.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onloadend = () => {
          const resultStr = reader.result as string;
          const base64Data = resultStr.split(",")[1];
          triggerMealAnalysis(base64Data, file.type || "image/jpeg");
        };
        reader.readAsDataURL(file);
      } else {
        setError("Please drop a valid image file (PNG, JPG, HEIC, JPEG).");
      }
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const file = files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        const resultStr = reader.result as string;
        const base64Data = resultStr.split(",")[1];
        triggerMealAnalysis(base64Data, file.type || "image/jpeg");
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div id="full_page_body_container" className="min-h-screen bg-neutral-50/50 pb-20 font-sans text-neutral-800 antialiased selection:bg-emerald-500 selection:text-white">
      
      {/* Top Navigation Branding Header */}
      <nav id="navbar" className="bg-white border-b border-neutral-100 py-4.5 px-6 md:px-8 sticky top-0 z-40 backdrop-blur-md bg-white/90">
        <div className="max-w-5xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-emerald-950/10">
              <ChefHat className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold tracking-tight font-sans text-neutral-900 text-lg block leading-none">Meal Nutrition</span>
              <span className="text-[10px] uppercase font-mono font-bold tracking-widest text-emerald-600 block mt-0.5">CAMERA SCANNER</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {isApiKeySet === false && (
              <div className="bg-amber-50 text-amber-800 text-[10px] font-mono font-bold px-2.5 py-1 rounded-md flex items-center gap-1 border border-amber-100">
                <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                KEY MISSED
              </div>
            )}
            <div className="text-[10px] text-neutral-400 font-mono text-right hidden sm:block">
              <span>SCANNER FEED: ACTIVE • v3.5-FLASH</span>
            </div>
          </div>
        </div>
      </nav>

      {/* API Key warnings alert */}
      {isApiKeySet === false && (
        <div className="max-w-4xl mx-auto mt-6 px-4">
          <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex gap-3 text-sm text-amber-800 shadow-sm leading-relaxed">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold flex items-center gap-1 text-amber-900 block mb-0.5">Gemini API Key Needed</span>
              To analyze real food plates, please bind a valid <code className="font-mono bg-amber-150 px-1 rounded text-neutral-900">GEMINI_API_KEY</code> inside the <strong>Settings &gt; Secrets</strong> panel in Google AI Studio. The server will dynamically configure itself upon key registration.
            </div>
          </div>
        </div>
      )}

      {/* Main Container Core Feed */}
      <main className="max-w-5xl mx-auto mt-6 px-4">

        {/* Global Error Banner */}
        {error && (
          <div className="mb-6 bg-rose-50 border border-rose-200 p-4 rounded-3xl flex gap-3 text-sm text-rose-800 leading-relaxed shadow-sm animate-fade-in">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="font-bold text-rose-900 block mb-0.5">Scanned Analyzer Error</span>
              {error}
            </div>
            <button 
              onClick={() => setError(null)} 
              className="text-rose-500 hover:text-rose-700 text-xs font-bold px-2 py-1 hover:bg-rose-100 rounded-lg cursor-pointer transition"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* LOADING ANIMATED HUD IF ANALYZING MEAL */}
        {isAnalyzing && (
          <div id="loading_hud" className="bg-white p-8 md:p-12 rounded-3xl border border-neutral-100 shadow-sm text-center max-w-lg mx-auto my-12 space-y-6 animate-pulse">
            <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-500 mx-auto relative border border-emerald-100">
              <RefreshCw className="w-8 h-8 animate-spin text-emerald-600" />
              <div className="absolute inset-0 rounded-full border-4 border-emerald-500/20 border-t-emerald-600 animate-spin"></div>
            </div>
            
            <div className="space-y-2">
              <h3 className="font-sans font-bold text-lg text-neutral-800 tracking-tight">Consulting Dietitian Model...</h3>
              <p className="text-xs text-neutral-400 max-w-xs mx-auto leading-relaxed">
                We are visually segmenting identified ingredients, indexing micronutrients, and compiling macronutrient structures.
              </p>
            </div>

            <div className="border-t border-neutral-50 pt-4 max-w-xs mx-auto">
              <span className="font-mono text-[9px] text-neutral-400 uppercase tracking-widest block mb-1">PROMPT STATUS</span>
              <div className="h-1 bg-neutral-100 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 transition-all duration-[6000ms] w-4/5 rounded-full"></div>
              </div>
            </div>
          </div>
        )}

        {/* ACTIVE BREAKDOWN RESULTS VIEW */}
        {!isAnalyzing && activeAnalysis && (
          <div className="space-y-6">
            
            {/* Header Controller link back */}
            <div className="flex justify-between items-center px-2">
              <button
                id="back_to_dashboard_btn"
                onClick={() => {
                  setActiveAnalysis(null);
                  setTempCapturedImage(null);
                }}
                className="text-neutral-500 hover:text-neutral-800 font-semibold text-xs transition flex items-center gap-1 py-1.5 px-3 rounded-lg hover:bg-neutral-100 cursor-pointer"
              >
                ← Back to Dashboard Home
              </button>
              
              <span className="text-[10px] text-neutral-400 font-mono">
                ID: {activeAnalysis.id}
              </span>
            </div>

            <NutritionDashboard 
              analysis={activeAnalysis.analysis}
              imageUrl={tempCapturedImage ? `data:${tempCapturedImage.mimeType};base64,${tempCapturedImage.base64}` : undefined}
              onSave={handleSaveActive}
              onDiscard={() => {
                setActiveAnalysis(null);
                setTempCapturedImage(null);
                setShowCamera(true);
              }}
              isSaved={isCurrentlySaved}
            />
          </div>
        )}

        {/* PRIMARY ONBOARDING HOME / SCAN START VIEW */}
        {!isAnalyzing && !activeAnalysis && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start my-4 md:my-8">
            
            {/* Onboarding Interactive Triggers Area (Lefthand column) */}
            <div className="lg:col-span-7 space-y-6">
              
              {/* Giant Launch Panel Header */}
              <div className="bg-white p-6 md:p-8 rounded-3xl border border-neutral-100 shadow-sm space-y-4">
                <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600 border border-emerald-100">
                  <Flame className="w-6 h-6 fill-emerald-500/10" />
                </div>
                
                <div className="space-y-1.5">
                  <h1 className="font-sans font-black text-2xl md:text-3.5xl text-neutral-900 tracking-tight leading-tight">
                    Instant Meal <span className="text-emerald-700">Nutrition Scanner</span>
                  </h1>
                  <p className="text-neutral-500 text-sm leading-relaxed">
                    Capture or upload photos of your breakfast, lunch, dinner, or snacks. Our dietitian model identifies layout portions to calculate accurate calories, macros, and full micronutrient profiles.
                  </p>
                </div>
              </div>

              {/* Interaction Call-To-Action Zone: Camera Trigger & Drag & Drop Zone */}
              <div 
                id="drag_drop_zone"
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-3xl p-6 md:p-10 text-center transition-all duration-300 flex flex-col items-center justify-center ${
                  isDragging 
                    ? "border-emerald-500 bg-emerald-50/50 scale-[1.01]" 
                    : "border-neutral-200 bg-white hover:border-emerald-300"
                }`}
              >
                <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mb-6 border border-emerald-100 shadow-sm relative group-hover:scale-105 transition">
                  <Camera className="w-7 h-7" />
                  <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500"></span>
                  </span>
                </div>

                <div className="max-w-xs space-y-4">
                  <button
                    id="open_camera_home_btn"
                    onClick={() => setShowCamera(true)}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm px-6 py-3.5 rounded-2xl cursor-pointer transition shadow hover:shadow-emerald-950/20 active:scale-95 flex items-center justify-center gap-2"
                  >
                    <Camera className="w-4.5 h-4.5" />
                    Scan Meal with Camera
                  </button>

                  <div className="flex items-center justify-center gap-2 text-neutral-300 my-1 font-mono text-[10px] uppercase">
                    <span className="h-px bg-neutral-300 w-10"></span>
                    <span>or drop file</span>
                    <span className="h-px bg-neutral-300 w-10"></span>
                  </div>

                  {/* Drag-Drop / Manual selection upload buttons */}
                  <label className="w-full bg-neutral-50 hover:bg-neutral-100 text-neutral-700 font-semibold text-xs px-6 py-3 rounded-2xl cursor-pointer transition flex items-center justify-center gap-2 border border-neutral-100">
                    <Upload className="w-3.5 h-3.5 text-neutral-400" />
                    Browse Photo File
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileInputChange}
                      className="hidden"
                    />
                  </label>
                </div>

                <p className="text-[10px] text-neutral-400 mt-6 leading-relaxed">
                  Supports high-resolution PNG, JPG, or HEIC food photos up to 15MB.<br/>
                  Keep plates centered inside good, bright ambient lighting for crisp results.
                </p>
              </div>

              {/* Bento guides or features checklist (Usability reassurance) */}
              <div className="bg-white p-5 rounded-3xl border border-neutral-100 space-y-3">
                <h4 className="text-xs font-bold text-neutral-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-emerald-500" />
                  Scanner Highlights
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-neutral-500 leading-relaxed font-sans">
                  <div className="flex gap-2 items-start p-2 hover:bg-neutral-50 rounded-xl transition">
                    <div className="text-emerald-600 mt-0.5">🥑</div>
                    <div>
                      <strong className="text-neutral-700 block">Macrons / Calories Balance</strong>
                      Estimated breakdowns aligned to registered dietitian equations.
                    </div>
                  </div>
                  <div className="flex gap-2 items-start p-2 hover:bg-neutral-50 rounded-xl transition">
                    <div className="text-emerald-600 mt-0.5">🍊</div>
                    <div>
                      <strong className="text-neutral-700 block">Micronutrient Audit</strong>
                      Index of essential Vitamins, Calcium, Iron, Sodium, and Electrolytes.
                    </div>
                  </div>
                  <div className="flex gap-2 items-start p-2 hover:bg-neutral-50 rounded-xl transition">
                    <div className="text-emerald-600 mt-0.5">🥗</div>
                    <div>
                      <strong className="text-neutral-700 block">Dietary Assessment</strong>
                      Flags vegetarian, vegan, keto compatibility and potential allergens.
                    </div>
                  </div>
                  <div className="flex gap-2 items-start p-2 hover:bg-neutral-50 rounded-xl transition">
                    <div className="text-emerald-600 mt-0.5">💡</div>
                    <div>
                      <strong className="text-neutral-700 block">Professional Suggestions</strong>
                      Actionable tips regarding fiber, sauces, and ingredient pairings.
                    </div>
                  </div>
                </div>
              </div>

            </div>

            {/* Past Meal Logs Lists (Righthand column) */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-white p-6 rounded-3xl border border-neutral-100 shadow-sm space-y-4">
                <div className="flex justify-between items-center border-b border-neutral-50 pb-2">
                  <h3 className="font-sans font-bold text-sm text-neutral-800 uppercase tracking-tight flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-emerald-600" />
                    Meal Logging Journal
                  </h3>
                  <span className="bg-neutral-100 text-neutral-600 text-[10px] font-mono font-bold px-2 py-0.5 rounded-md">
                    PERSISTENT
                  </span>
                </div>

                <HistoryList 
                  history={history}
                  onSelect={handleSelectHistoryItem}
                  onDelete={handleDeleteLogItem}
                  onClearAll={handleClearAllLogs}
                />
              </div>
            </div>

          </div>
        )}

      </main>

      {/* FULL SCREEN DYNAMIC CAMERA OVERLAY SCREEN */}
      {showCamera && (
        <CameraScanner 
          onCapture={triggerMealAnalysis}
          onClose={() => setShowCamera(false)}
        />
      )}

    </div>
  );
}
