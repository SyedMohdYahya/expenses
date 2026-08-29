import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;

// Middleware for JSON payloads up to 20MB for receipt images
app.use(express.json({ limit: "20mb" }));

// Enable CORS for external applications, websites, and mobile apps
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept, Authorization");
  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }
  next();
});

// Lazy initialization for Google Gen AI
let aiClient: GoogleGenAI | null = null;
function getAIClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY || "AQ.Ab8RN6KX5wxq23ZdbL8-v_NJ-E50_gmUFz7qry_Kkm4DIl4kwg";
    aiClient = new GoogleGenAI({
      apiKey: apiKey || "",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Supported modern Gemini models optimized for ultra-fast latency
const VALID_GEMINI_MODELS = [
  "gemini-3.1-flash-lite",
  "gemini-flash-latest",
  "gemini-3.7-flash",
  "gemini-3.1-pro-preview",
];

// In-memory fast cache for instant repeated lookups
const memoryCache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL_MS = 1000 * 60 * 60; // 1 hour

function getFromCache(key: string): any | null {
  const cached = memoryCache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data;
  }
  return null;
}

function setInCache(key: string, data: any): void {
  // Prevent unbounded memory growth
  if (memoryCache.size > 200) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey) memoryCache.delete(oldestKey);
  }
  memoryCache.set(key, { data, timestamp: Date.now() });
}

async function generateWithFallback(params: {
  contents: any;
  config?: any;
}) {
  const ai = getAIClient();
  let lastError: any = null;

  // Optimize config: explicitly disable thinking budget for sub-second structured JSON output
  const fastConfig = {
    ...params.config,
    thinkingConfig: {
      thinkingBudget: 0,
    },
  };

  for (const model of VALID_GEMINI_MODELS) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: params.contents,
        config: fastConfig,
      });
      return response;
    } catch (err: any) {
      console.warn(`Model ${model} attempt failed: ${err?.message || err}. Trying next model...`);
      lastError = err;
      // Ultra-short backoff
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  throw lastError || new Error("Unable to complete AI parsing. Please try again.");
}

// Helper to sanitize base64 data
function cleanBase64(dataUrl: string): { base64Data: string; mimeType: string } {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (match) {
    return { mimeType: match[1], base64Data: match[2] };
  }
  return { mimeType: "image/jpeg", base64Data: dataUrl };
}

// Endpoint: Scan Receipt by parsing OCR text with AI (no image processing by AI)
app.post("/api/scan-receipt", async (req, res) => {
  try {
    const { ocrText, imageBase64, mimeType: providedMimeType } = req.body;
    
    if (!ocrText && !imageBase64) {
      return res.status(400).json({ error: "No receipt OCR text or image provided" });
    }

    // Fast cache check by input signature
    const cacheKey = ocrText 
      ? `text:${ocrText.slice(0, 150)}_${ocrText.length}` 
      : `img:${imageBase64?.slice(0, 80)}_${imageBase64?.length}`;
    
    const cachedResult = getFromCache(cacheKey);
    if (cachedResult) {
      return res.json({
        ...cachedResult,
        id: `rcpt-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        createdAt: Date.now(),
      });
    }

    const prompt = ocrText
      ? `You are an expert AI Receipt OCR & Spend Optimizer.
Analyze this raw OCR receipt text:
---
${ocrText}
---
Extract structured JSON with shopName, shopCategory, date, currency, totalAmount, subtotal, taxAmount, paymentMethod, items list (name, quantity, unitPrice, totalPrice, isAvoidable, avoidableReason, avoidableSavings, categoryTag), and avoidableSummary (totalAvoidable, avoidableItemsCount, advice, keySuggestions).`
      : `You are an expert AI Receipt OCR & Spend Optimizer.
Scan and analyze this receipt image carefully.
Extract structured JSON with:
1. shopName, shopCategory ("Groceries"|"Subscriptions"|"Necessities"|"Travel expenses"|"Entertainment"|"Dining & Food"|"Utilities"|"Shopping"|"Other"), date (YYYY-MM-DD), currency, totalAmount, subtotal, taxAmount, paymentMethod.
2. items: list of products/services with name, quantity (default 1), unitPrice, totalPrice, isAvoidable (true for impulse snacks, soda/drinks, overpriced extras, unused subscriptions), avoidableReason, avoidableSavings, categoryTag.
3. avoidableSummary: totalAvoidable, avoidableItemsCount, advice, keySuggestions.`;

    const contentsPayload = ocrText
      ? prompt
      : {
          parts: [
            {
              inlineData: {
                data: cleanBase64(imageBase64).base64Data,
                mimeType: providedMimeType || "image/jpeg",
              },
            },
            { text: prompt },
          ],
        };

    const response = await generateWithFallback({
      contents: contentsPayload,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            shopName: { type: Type.STRING, description: "Name of the shop or service provider" },
            shopCategory: {
              type: Type.STRING,
              enum: [
                "Groceries",
                "Subscriptions",
                "Necessities",
                "Travel expenses",
                "Entertainment",
                "Dining & Food",
                "Utilities",
                "Shopping",
                "Other",
              ],
            },
            date: { type: Type.STRING, description: "Date in YYYY-MM-DD format" },
            time: { type: Type.STRING, description: "Time of purchase if available" },
            currency: { type: Type.STRING, description: "Currency symbol like $, €, £" },
            totalAmount: { type: Type.NUMBER, description: "Total amount on receipt" },
            subtotal: { type: Type.NUMBER, description: "Subtotal before tax" },
            taxAmount: { type: Type.NUMBER, description: "Tax amount" },
            paymentMethod: { type: Type.STRING, description: "Payment method if found e.g. Visa, Cash" },
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING, description: "Product name e.g. eggs x12, gym subscription" },
                  quantity: { type: Type.NUMBER, description: "Quantity of items (default 1)" },
                  unitPrice: { type: Type.NUMBER, description: "Unit price" },
                  totalPrice: { type: Type.NUMBER, description: "Total price for this line" },
                  isAvoidable: { type: Type.BOOLEAN, description: "Whether this expense can be avoided" },
                  avoidableReason: { type: Type.STRING, description: "Reason why it can be avoided" },
                  avoidableSavings: { type: Type.NUMBER, description: "Estimated potential savings" },
                  categoryTag: { type: Type.STRING, description: "Short category tag e.g. Impulse Snack" },
                },
                required: ["name", "quantity", "unitPrice", "totalPrice", "isAvoidable"],
              },
            },
            avoidableSummary: {
              type: Type.OBJECT,
              properties: {
                totalAvoidable: { type: Type.NUMBER },
                avoidableItemsCount: { type: Type.INTEGER },
                advice: { type: Type.STRING },
                keySuggestions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ["totalAvoidable", "avoidableItemsCount", "advice", "keySuggestions"],
            },
          },
          required: ["shopName", "shopCategory", "date", "currency", "totalAmount", "items", "avoidableSummary"],
        },
      },
    });

    let text = response.text?.trim() || "";
    if (!text) {
      throw new Error("Empty response received from AI model");
    }

    // Clean markdown code blocks if present
    const cleanedJson = text.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/\s*```$/i, "").trim();
    const parsed = JSON.parse(cleanedJson);
    
    // Add unique IDs to items
    const itemsWithIds = (parsed.items || []).map((item: any, idx: number) => ({
      id: `item-${Date.now()}-${idx}`,
      name: item.name || "Item",
      quantity: typeof item.quantity === "number" && item.quantity > 0 ? item.quantity : 1,
      unitPrice: typeof item.unitPrice === "number" ? item.unitPrice : (item.totalPrice || 0),
      totalPrice: typeof item.totalPrice === "number" ? item.totalPrice : 0,
      isAvoidable: Boolean(item.isAvoidable),
      avoidableReason: item.avoidableReason || "",
      avoidableSavings: item.avoidableSavings || 0,
      categoryTag: item.categoryTag || "Standard",
    }));

    const result = {
      id: `rcpt-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      shopName: parsed.shopName || "Unknown Merchant",
      shopCategory: parsed.shopCategory || "Other",
      date: parsed.date || new Date().toISOString().split("T")[0],
      time: parsed.time || "",
      currency: parsed.currency || "€",
      totalAmount: typeof parsed.totalAmount === "number" ? parsed.totalAmount : itemsWithIds.reduce((sum: number, it: any) => sum + it.totalPrice, 0),
      subtotal: parsed.subtotal,
      taxAmount: parsed.taxAmount,
      paymentMethod: parsed.paymentMethod,
      items: itemsWithIds,
      avoidableSummary: parsed.avoidableSummary || {
        totalAvoidable: itemsWithIds.filter((i: any) => i.isAvoidable).reduce((sum: number, i: any) => sum + i.totalPrice, 0),
        avoidableItemsCount: itemsWithIds.filter((i: any) => i.isAvoidable).length,
        advice: "Review non-essential items to optimize spending.",
        keySuggestions: [],
      },
      rawOcrText: ocrText || "",
      createdAt: Date.now(),
    };

    setInCache(cacheKey, result);
    res.json(result);
  } catch (error: any) {
    console.error("OCR scanning error:", error);
    res.status(500).json({
      error: "Failed to scan receipt",
      message: error.message || "An unexpected error occurred during receipt parsing",
    });
  }
});

// Endpoint: Deep Cross-Receipt Spending & Trend Analysis
app.post("/api/analyze-trends", async (req, res) => {
  try {
    const { receipts } = req.body;
    if (!receipts || !Array.isArray(receipts) || receipts.length === 0) {
      return res.status(400).json({ error: "No receipt database records provided" });
    }

    const cacheKey = `trends:${receipts.length}_${receipts.map((r: any) => r.id).sort().join("_")}`;
    const cached = getFromCache(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const prompt = `Analyze this spending database consisting of ${receipts.length} receipts.
Here is the JSON data of all receipts and their items:
${JSON.stringify(
  receipts.map((r) => ({
    shop: r.shopName,
    category: r.shopCategory,
    date: r.date,
    total: r.totalAmount,
    currency: r.currency,
    items: r.items.map((it: any) => ({
      name: it.name,
      qty: it.quantity,
      price: it.totalPrice,
      isAvoidable: it.isAvoidable,
      isOneTimePurchase: it.isOneTimePurchase,
    })),
  })),
  null,
  2
)}

Compute and generate:
1. monthlyJustificationReason: A clear, definitive monthly verdict in plain capital/bold English explaining WHY expenses were high/low or if they are justified (e.g. "THIS MONTH THE EXPENSES CAN BE JUSTIFIED AS YOU BOUGHT A LAPTOP / ONE-TIME DURABLE INVESTMENTS" or "THIS MONTH THE EXPENSES WERE UNNECESSARILY HIGH BECAUSE OF TOO MANY OUTINGS & RESTAURANT LEAKS" or "EXPENSES ARE BALANCED & HEALTHY WITHIN RECURRING ESSENTIAL BASELINE").
2. overallVerdict: Comprehensive executive summary.
3. Top avoidable expense patterns (e.g. frequent takeout coffee, duplicate grocery items, recurring subscription creep, impulse snacks).
4. Actionable, mathematically grounded savings tips.
5. High-impact optimization strategies.`;

    const response = await generateWithFallback({
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            monthlyJustificationReason: { type: Type.STRING, description: "Capitalized clear diagnosis like THIS MONTH THE EXPENSES CAN BE JUSTIFIED AS YOU BOUGHT A LAPTOP" },
            overallVerdict: { type: Type.STRING, description: "Brief executive summary of spending trends" },
            estimatedMonthlyAvoidableSavings: { type: Type.NUMBER, description: "Estimated total avoidable spend across database" },
            insights: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  category: { type: Type.STRING },
                  description: { type: Type.STRING },
                  frequency: { type: Type.STRING, description: "e.g. Weekly, Recurring, Daily" },
                  totalPotentialSavings: { type: Type.NUMBER },
                  actionableTip: { type: Type.STRING },
                },
                required: ["title", "category", "description", "totalPotentialSavings", "actionableTip"],
              },
            },
            smartBudgetRecommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ["monthlyJustificationReason", "overallVerdict", "estimatedMonthlyAvoidableSavings", "insights", "smartBudgetRecommendations"],
        },
      },
    });

    let text = response.text?.trim() || "";
    if (!text) {
      throw new Error("Empty response from trend analyzer");
    }

    const cleanedJson = text.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/\s*```$/i, "").trim();
    const parsedData = JSON.parse(cleanedJson);
    setInCache(cacheKey, parsedData);
    res.json(parsedData);
  } catch (error: any) {
    console.error("Trend analysis error:", error);
    res.status(500).json({
      error: "Failed to analyze trends",
      message: error.message || "An error occurred during trend analysis",
    });
  }
});

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: Date.now() });
});

// Vite middleware / static files setup
async function start() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Receipt OCR & Spend Optimizer running on http://0.0.0.0:${PORT}`);
  });
}

// Only start the listening server when not running in Vercel serverless mode
if (!process.env.VERCEL) {
  start();
}

export default app;
