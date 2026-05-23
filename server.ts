/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Set up larger JSON payload limits to accommodate high-res base64 images from webcams
app.use(express.json({ limit: "15mb" }));

// Dynamic reference to Gemini client to implement Lazy Initialization ensuring compliance
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not defined. Please configure your API key in settings or `.env`.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Health status endpoint
app.get("/api/health", (req, res) => {
  const hasApiKey = !!process.env.GEMINI_API_KEY;
  res.json({ status: "ok", geminiKeyAvailable: hasApiKey });
});

// Meal Nutrition Analyzer backend endpoint
app.post("/api/analyze-meal", async (req, res) => {
  try {
    const { imageBase64, mimeType } = req.body;

    if (!imageBase64 || !mimeType) {
      return res.status(400).json({ error: "Missing required 'imageBase64' or 'mimeType' parameters." });
    }

    // Step 1: Initialize Gemini safely
    const ai = getGeminiClient();

    // Step 2: Prepare the prompt and the base64 media part
    const imagePart = {
      inlineData: {
        mimeType: mimeType,
        data: imageBase64,
      },
    };

    const promptText = `
You are an expert registered dietitian and nutrition visual recognition model.
Analyze the provided image of a meal or food item.
Based on visual estimation, identify the food, portion size, and perform a detailed nutritional analysis.

Provide a complete, realistic, and consistent breakdown including:
1. Estimate ingredients and portion sizes.
2. Approximate calories and macro nutrients (protein, carbs, fat, fiber). Ensure total calories match typical macros closely (Protein: 4kcal/g, Carbs: 4kcal/g, Fat: 9kcal/g, Fiber: 0-2kcal/g).
3. Estimate details for vitamins, minerals, key electrolytes, etc.
4. Assess dietary flags (vegan, vegetarian, gluten-free, keto, etc.) and potential allergens.
5. Provide a constructive Health Score (1 to 10) with nutrition rationale.
6. Give 2-3 specific dietetic suggestions for making the meal even more balanced or wholesome.

Always make realistic estimations rather than returning empty values. Be helpful and professional. If the image is not food, make a reasonable guess or analyze ingredients if any visual cues are there; if completely unrecognizable, estimate based on what looks closest or warn user in rationale, but still satisfy the schema structure.
`;

    // Define the rigid response schema using the GenAI Type enum
    const mealAnalysisSchema = {
      type: Type.OBJECT,
      properties: {
        mealName: { type: Type.STRING, description: "Highly specific name of the identified dish, food item, or combination of foods scanned. Be descriptive." },
        description: { type: Type.STRING, description: "A brief visual description of the food detected, noting the components, quality, and relative distribution." },
        confidenceScore: { type: Type.INTEGER, description: "An estimated percentage (0 to 100) of how confident you are in this food identification based on visual appearance." },
        calories: { type: Type.INTEGER, description: "Estimated total calories for this portion." },
        macros: {
          type: Type.OBJECT,
          properties: {
            protein: { type: Type.INTEGER, description: "Estimated protein content in grams." },
            carbs: { type: Type.INTEGER, description: "Estimated carbohydrate content in grams." },
            fat: { type: Type.INTEGER, description: "Estimated fat content in grams." },
            fiber: { type: Type.INTEGER, description: "Estimated dietary fiber content in grams (use 0 if none)." }
          },
          required: ["protein", "carbs", "fat", "fiber"]
        },
        micronutrients: {
          type: Type.ARRAY,
          description: "Breakdown of the major vitamins, minerals, and electrolytes present in this meal.",
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING, description: "Name of the nutrient, e.g., Vitamin C, Calcium, Iron, Sodium, Potassium." },
              amount: { type: Type.STRING, description: "Estimated amount with units (e.g., '15mg', '120mcg')." },
              percentDV: { type: Type.INTEGER, description: "Estimated Percent Daily Value based on a standard 2000 calorie diet." },
              type: { type: Type.STRING, description: "Category of the nutrient.", enum: ["vitamin", "mineral", "electrolyte", "other"] }
            },
            required: ["name", "amount", "percentDV", "type"]
          }
        },
        ingredients: {
          type: Type.ARRAY,
          description: "Individual ingredients identified or estimated in this meal with estimated portion sizes and individual calories.",
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING, description: "Name of the ingredient, e.g., 'Cooked white rice', 'Grilled chicken breast'." },
              portion: { type: Type.STRING, description: "Estimated portion/weight of this specific ingredient, e.g., '150g', '1 tablespoon'." },
              calories: { type: Type.INTEGER, description: "Estimated calories for this ingredient portion." }
            },
            required: ["name", "portion", "calories"]
          }
        },
        dietaryFlags: {
          type: Type.OBJECT,
          properties: {
            isVegan: { type: Type.BOOLEAN, description: "Strictly contains only plant-based products." },
            isVegetarian: { type: Type.BOOLEAN, description: "No meat or fish." },
            isGlutenFree: { type: Type.BOOLEAN, description: "Contains no gluten." },
            isKeto: { type: Type.BOOLEAN, description: "High fat, extremely low carb." },
            isHalal: { type: Type.BOOLEAN },
            isKosher: { type: Type.BOOLEAN }
          },
          required: ["isVegan", "isVegetarian", "isGlutenFree", "isKeto", "isHalal", "isKosher"]
        },
        allergens: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "Any common allergen contents likely present, e.g., 'Nuts', 'Dairy', 'Soy', 'Gluten', 'Eggs'."
        },
        portionEstimate: { type: Type.STRING, description: "Human descriptive estimate of the portion size, e.g., '1 plate (approx. 350g) of meal'." },
        healthScore: { type: Type.INTEGER, description: "Overall nutritional health score from 1 (least healthy/highly processed) to 10 (most wholesome/nutrient-dense)." },
        healthRationale: { type: Type.STRING, description: "Nutritionist-style rationale for why this food received this score, highlighting its nutritional benefits and/or drawbacks." },
        improvementSuggestions: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "Provide 2 to 3 actionable, professional recommendations to make this meal healthier or round it out."
        }
      },
      required: [
        "mealName",
        "description",
        "confidenceScore",
        "calories",
        "macros",
        "micronutrients",
        "ingredients",
        "dietaryFlags",
        "allergens",
        "portionEstimate",
        "healthScore",
        "healthRationale",
        "improvementSuggestions"
      ]
    };

    // Step 3: Run the multimodal call
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: {
        parts: [
          { text: promptText },
          imagePart
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: mealAnalysisSchema,
      },
    });

    const parsedText = response.text;
    if (!parsedText) {
      return res.status(500).json({ error: "Failed to collect response from nutrition analysis model." });
    }

    const data = JSON.parse(parsedText);
    res.json(data);

  } catch (error: any) {
    console.error("Analysis Endpoint Error:", error);
    res.status(500).json({
      error: error.message || "An unexpected error occurred during meal analysis.",
      details: error.stack
    });
  }
});

// Configure Vite middleware in development or serve static build files in production
async function configureApp() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting backend in Local Development Mode with Vite Middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting backend in Production Mode serving static output files...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Meal Nutrition Scanner server running at http://0.0.0.0:${PORT}`);
  });
}

configureApp().catch((err) => {
  console.error("Critical server configuration failure:", err);
  process.exit(1);
});
