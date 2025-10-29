

import { GoogleGenAI, Type } from "@google/genai";
import { InventoryItem, Sale } from '../types';

// Define the structure of the AI's response
export interface SalesInsights {
  salesTrends: string[];
  inventoryAnalysis: {
    fastMovers: {
      itemName: string;
      reasoning: string;
      itemSku?: string;
    }[];
    slowMovers: {
      itemName: string;
      reasoning: string;
      itemSku?: string;
    }[];
  };
  actionableRecommendations: {
    recommendation: string;
    reasoning: string;
    itemSku?: string;
  }[];
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    salesTrends: {
      type: Type.ARRAY,
      description: "A list of 2-3 key observations and trends from the sales data provided. Each trend should be a concise sentence.",
      items: { type: Type.STRING }
    },
    inventoryAnalysis: {
        type: Type.OBJECT,
        description: "Analysis of the current inventory's performance.",
        properties: {
            fastMovers: {
                type: Type.ARRAY,
                description: "List of 1-2 items or categories that are selling quickly. Identify them based on low 'daysInStock' from sales data.",
                items: {
                    type: Type.OBJECT,
                    properties: {
                        itemName: { type: Type.STRING, description: "Name of the fast-selling item or category." },
                        reasoning: { type: Type.STRING, description: "Briefly explain why it's considered fast-moving (e.g., average sale time)." },
                        itemSku: { type: Type.STRING, description: "Optional SKU of a specific fast-moving item." }
                    },
                    required: ["itemName", "reasoning"]
                }
            },
            slowMovers: {
                type: Type.ARRAY,
                description: "List of 1-2 items or categories that are slow-moving. Identify them based on high 'daysInStock' from the current inventory.",
                items: {
                    type: Type.OBJECT,
                    properties: {
                        itemName: { type: Type.STRING, description: "Name of the slow-moving item or category." },
                        reasoning: { type: Type.STRING, description: "Briefly explain why it's considered slow-moving (e.g., days in stock)." },
                        itemSku: { type: Type.STRING, description: "Optional SKU of a specific slow-moving item." }
                    },
                    required: ["itemName", "reasoning"]
                }
            }
        },
        required: ["fastMovers", "slowMovers"]
    },
    actionableRecommendations: {
      type: Type.ARRAY,
      description: "A list of 2-3 specific, actionable recommendations based on all the data. This must include pricing or promotion strategies for underperforming/slow-moving items.",
      items: {
        type: Type.OBJECT,
        properties: {
           recommendation: { type: Type.STRING, description: "The core suggestion. (e.g., 'Consider a 10% discount on item Y')." },
           reasoning: { type: Type.STRING, description: "Why this suggestion is being made, based on the data." },
           itemSku: { type: Type.STRING, description: "Optional SKU of the item this recommendation applies to." }
        },
        required: ["recommendation", "reasoning"]
      }
    }
  },
  required: ["salesTrends", "inventoryAnalysis", "actionableRecommendations"]
};


export async function getSalesInsights(sales: Sale[], inventory: InventoryItem[]): Promise<SalesInsights> {
    // To keep the prompt concise and relevant, we'll only use recent sales data.
    const recentSales = sales
        .sort((a, b) => new Date(b.saleDate).getTime() - new Date(a.saleDate).getTime())
        .slice(0, 100);

    const inventorySummary = inventory.slice(0, 100).map(item => ({
        name: item.name,
        type: item.type,
        sku: item.sku,
        purchasePrice: item.purchasePrice,
        daysInStock: Math.round((new Date().getTime() - new Date(item.purchaseDate).getTime()) / (1000 * 60 * 60 * 24)),
    }));

    const salesSummary = recentSales.map(sale => ({
        itemName: sale.itemName,
        itemType: sale.itemType,
        sku: sale.sku,
        purchasePrice: sale.purchasePrice,
        salePrice: sale.salePrice,
        profit: sale.profit,
        daysInStock: sale.daysInStock,
    }));
    
    // Check if there's enough data to analyze
    if (sales.length < 3 && inventory.length < 5) {
        throw new Error("Not enough data for a meaningful analysis. Please record at least 3 sales or have 5 items in inventory.");
    }

    const prompt = `
        As an expert e-commerce analyst for a sneaker and streetwear reseller, analyze the following data and provide insights in the specified JSON format.

        **Current Inventory Summary (sample of items currently in stock):**
        ${JSON.stringify(inventorySummary, null, 2)}

        **Recent Sales Data (last 100 sales):**
        ${JSON.stringify(salesSummary, null, 2)}
        
        **Analysis Tasks:**
        1.  **Sales Trends:** Identify high-level trends from the recent sales data. What's selling well in terms of profit and volume?
        2.  **Inventory Analysis:**
            -   **Fast Movers:** Based on sales data, identify items that sell quickly (low 'daysInStock').
            -   **Slow Movers:** Based on current inventory data, identify items that have been in stock for a long time (high 'daysInStock').
        3.  **Actionable Recommendations:** Based on your analysis, provide concrete recommendations. Crucially, you **must** suggest specific pricing or promotion strategies for the identified slow-moving items (e.g., 'Offer a 15% discount on [Slow Mover Name]' or 'Bundle [Slow Mover Name] with a popular item.'). Also include restocking advice for fast movers.
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: responseSchema,
            },
        });

        // FIX: Access the .text property directly for the response content instead of calling a function.
        const jsonText = response.text.trim();
        const parsedJson = JSON.parse(jsonText);
        return parsedJson as SalesInsights;
        
    } catch (error) {
        console.error("Gemini API Error:", error);
        throw new Error("Failed to generate AI insights. The model may be overloaded or the request could not be processed. Please try again later.");
    }
}