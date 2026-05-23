/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { ScannedMeal } from "../types";
import { BookOpen, Flame, Trash2, Search, Heart, RefreshCw, ChevronRight } from "lucide-react";

interface HistoryListProps {
  history: ScannedMeal[];
  onSelect: (meal: ScannedMeal) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

export function HistoryList({ history, onSelect, onDelete, onClearAll }: HistoryListProps) {
  const [searchTerm, setSearchTerm] = useState("");

  // Filter history by search terms
  const filteredHistory = useMemo(() => {
    return history.filter((item) =>
      item.analysis.mealName.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [history, searchTerm]);

  // Compute stats
  const stats = useMemo(() => {
    let totalCalories = 0;
    let avgHealthScore = 0;
    let count = history.length;

    history.forEach((h) => {
      totalCalories += h.analysis.calories;
      avgHealthScore += h.analysis.healthScore;
    });

    return {
      totalCalories,
      avgHealthScore: count > 0 ? (avgHealthScore / count).toFixed(1) : "0",
      count,
    };
  }, [history]);

  return (
    <div id="history_list_component" className="space-y-6">
      
      {/* Historical Statistics Overview Cards */}
      {stats.count > 0 && (
        <div id="history_stats_cards" className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="bg-emerald-50/50 p-4 rounded-2xl border border-emerald-100 flex flex-col justify-between">
            <span className="text-[10px] text-emerald-800 uppercase tracking-widest font-mono font-bold">Total Logged</span>
            <span className="font-mono text-2xl font-black text-neutral-800 tracking-tight mt-1">
              {stats.count} {stats.count === 1 ? "Meal" : "Meals"}
            </span>
          </div>
          
          <div className="bg-amber-50/50 p-4 rounded-2xl border border-amber-100 flex flex-col justify-between">
            <span className="text-[10px] text-amber-800 uppercase tracking-widest font-mono font-bold">Total Energy</span>
            <span className="font-mono text-2xl font-black text-neutral-800 tracking-tight mt-1 flex items-baseline gap-1">
              {stats.totalCalories} <span className="text-xs font-mono text-amber-600 font-semibold uppercase">kcal</span>
            </span>
          </div>

          <div className="col-span-2 sm:col-span-1 bg-purple-50/50 p-4 rounded-2xl border border-purple-100 flex flex-col justify-between">
            <span className="text-[10px] text-purple-800 uppercase tracking-widest font-mono font-bold">Avg Quality</span>
            <span className="font-mono text-2xl font-black text-neutral-800 tracking-tight mt-1">
              {stats.avgHealthScore} <span className="text-xs text-purple-400">/ 10</span>
            </span>
          </div>
        </div>
      )}

      {/* Filter and clear controllers */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
          <input
            id="meal_search"
            type="text"
            placeholder="Search logged meals..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-neutral-50 hover:bg-neutral-100/50 focus:bg-white text-xs border border-neutral-100 rounded-xl transition outline-none text-neutral-800"
          />
        </div>

        {history.length > 0 && (
          <button
            id="clear_all_logs_btn"
            onClick={() => {
              if (window.confirm("Are you sure you want to delete all meal logs? This is irreversible.")) {
                onClearAll();
              }
            }}
            className="text-rose-600 hover:text-rose-700 font-semibold text-xs transition flex items-center gap-1 cursor-pointer py-1.5 px-3 rounded-lg hover:bg-rose-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete All Logs
          </button>
        )}
      </div>

      {/* Historical logs display lists */}
      <div id="history_scroll_area" className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
        {filteredHistory.length > 0 ? (
          filteredHistory.map((item) => {
            const date = new Date(item.timestamp);
            const formattedDate = date.toLocaleDateString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

            return (
              <div 
                id={`history_item_${item.id}`}
                key={item.id}
                className="group flex items-center justify-between gap-4 p-3 bg-white hover:bg-neutral-50/50 rounded-2xl border border-neutral-100 shadow-sm transition duration-200 cursor-pointer"
                onClick={() => onSelect(item)}
              >
                <div className="flex items-center gap-3">
                  {item.imageData ? (
                    <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-neutral-100 bg-neutral-50">
                      <img 
                        src={`data:${item.tempMimeType || 'image/jpeg'};base64,${item.imageData}`} 
                        alt={item.analysis.mealName} 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-emerald-50/50 border border-emerald-100 flex items-center justify-center shrink-0">
                      <BookOpen className="w-5 h-5 text-emerald-600" />
                    </div>
                  )}

                  <div className="min-w-0">
                    <span className="font-bold text-xs text-neutral-800 block truncate group-hover:text-emerald-700 transition">
                      {item.analysis.mealName}
                    </span>
                    <span className="text-[10px] text-neutral-400 block font-mono">
                      {formattedDate} • Est: {item.analysis.portionEstimate}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0 font-sans">
                  <div className="text-right">
                    <span className="font-mono text-xs font-bold text-neutral-700 block leading-tight">
                      {item.analysis.calories} kcal
                    </span>
                    <span className="text-[9px] text-neutral-400 font-mono">
                      P: {item.analysis.macros.protein}g | C: {item.analysis.macros.carbs}g | F: {item.analysis.macros.fat}g
                    </span>
                  </div>

                  <button
                    id={`delete_log_btn_${item.id}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (window.confirm(`Remove ${item.analysis.mealName} scan log?`)) {
                        onDelete(item.id);
                      }
                    }}
                    className="p-2 rounded-xl text-neutral-300 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                    title="Delete meal log"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  <ChevronRight className="w-4 h-4 text-neutral-300 group-hover:text-neutral-500 transition group-hover:translate-x-0.5" />
                </div>
              </div>
            );
          })
        ) : (
          <div className="py-12 text-center rounded-2xl border border-dashed border-neutral-100 bg-neutral-50/30">
            <BookOpen className="w-8 h-8 text-neutral-300 mx-auto mb-2" />
            <p className="text-xs text-neutral-400 font-medium">
              {searchTerm ? "No meals matching your search query." : "No saved meal scans found."}
            </p>
            {!searchTerm && (
              <p className="text-[10px] text-neutral-400 mt-1">Scan a meal using the camera to start compiling your logging logs.</p>
            )}
          </div>
        )}
      </div>

    </div>
  );
}
