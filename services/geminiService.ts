
import { GoogleGenAI, Type } from "@google/genai";
import { StockAnalysis, MarketSummary, MarketNewsItem, ScreenerStock, CompanyOrder, IntradayRecommendation, IPOInfo, ShortTermPick } from "../types";

const API_KEY = process.env.API_KEY || "";

// Cache configuration
const CACHE_DURATION = 30 * 1000; // 30 seconds
const cache: Record<string, { data: any; timestamp: number }> = {};

function getCachedData<T>(key: string): T | null {
  const cached = cache[key];
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data;
  }
  return null;
}

function setCachedData(key: string, data: any) {
  cache[key] = { data, timestamp: Date.now() };
}

let apiLock = Promise.resolve();
async function throttle() {
  const currentLock = apiLock;
  apiLock = currentLock.then(() => new Promise(resolve => setTimeout(resolve, 2000)));
  await currentLock;
}

async function withRetry<T>(fn: () => Promise<T>, retries = 5, initialDelay = 5000): Promise<T> {
  let delay = initialDelay;
  for (let i = 0; i <= retries; i++) {
    try {
      await throttle();
      return await fn();
    } catch (error: any) {
      const isRateLimit = 
        error?.status === 429 || 
        error?.code === 429 || 
        error?.message?.includes('429') || 
        error?.message?.includes('RESOURCE_EXHAUSTED') ||
        error?.message?.includes('quota');
        
      if (i < retries && isRateLimit) {
        const jitter = Math.random() * 2000;
        const waitTime = delay + jitter;
        console.warn(`Quota hit. Retrying in ${Math.round(waitTime/1000)}s...`);
        await new Promise(resolve => setTimeout(resolve, waitTime));
        delay *= 3;
        continue;
      }
      throw error;
    }
  }
  throw new Error("AI capacity reached. Retrying automatically in 1 minute.");
}

export const analyzeStock = async (symbol: string, location?: { latitude: number; longitude: number }): Promise<StockAnalysis> => {
  const result = await withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: API_KEY });
    const prompt = `Perform a high-precision financial analysis of the Indian stock "${symbol}". 
    Focus on providing DETAILED positive growth drivers (Pros) and specific risk factors (Cons). 
    Generate a comprehensive professional narrative about its recent price action and valuation.
    Include simulated order book data based on today's trading sentiment.
    Also provide sentiment scores out of 10 for Bullish, Neutral, and Bearish outlooks based on current market data and news.
    Format the response strictly as JSON.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            symbol: { type: Type.STRING },
            companyName: { type: Type.STRING },
            currentPrice: { type: Type.STRING },
            pros: { type: Type.ARRAY, items: { type: Type.STRING } },
            cons: { type: Type.ARRAY, items: { type: Type.STRING } },
            detailedAnalysis: { type: Type.STRING },
            prediction: {
              type: Type.OBJECT,
              properties: {
                targetPrice: { type: Type.STRING },
                expectedReturn: { type: Type.STRING },
                timeframe: { type: Type.STRING },
                confidence: { type: Type.STRING },
              },
              required: ["targetPrice", "expectedReturn", "timeframe", "confidence"],
            },
            orderBookInsight: {
              type: Type.OBJECT,
              properties: {
                buyDepth: { type: Type.NUMBER },
                sellDepth: { type: Type.NUMBER },
                sentiment: { type: Type.STRING, enum: ['Bullish', 'Bearish', 'Neutral'] },
                reasoning: { type: Type.STRING },
              },
              required: ["buyDepth", "sellDepth", "sentiment", "reasoning"],
            },
            priceHistory: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  date: { type: Type.STRING },
                  price: { type: Type.NUMBER },
                },
                required: ["date", "price"],
              }
            },
            sentimentScores: {
              type: Type.OBJECT,
              properties: {
                bullish: { type: Type.NUMBER },
                neutral: { type: Type.NUMBER },
                bearish: { type: Type.NUMBER },
              },
              required: ["bullish", "neutral", "bearish"],
            }
          },
          required: ["symbol", "companyName", "currentPrice", "pros", "cons", "detailedAnalysis", "prediction", "orderBookInsight", "priceHistory", "sentimentScores"]
        },
      },
    });

    const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks?.map((chunk: any) => ({
      title: chunk.web?.title || 'Market Source',
      uri: chunk.web?.uri || '#'
    })) || [];

    return { ...JSON.parse(response.text), sources };
  });

  return result;
};

export const getMarketSummary = async (): Promise<MarketSummary> => {
  const cacheKey = 'market_summary';
  const cached = getCachedData<MarketSummary>(cacheKey);
  if (cached) return cached;

  const result = await withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: API_KEY });
    const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
    const prompt = `Summarize the Indian Stock Market (NSE/BSE) activity for today, ${today}. Provide index data, top stories, and sectoral performance in JSON.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: { type: Type.STRING },
            overview: { type: Type.STRING },
            indices: {
              type: Type.OBJECT,
              properties: {
                nifty50: { type: Type.STRING },
                sensex: { type: Type.STRING },
                niftyBank: { type: Type.STRING },
              },
              required: ["nifty50", "sensex", "niftyBank"],
            },
            topStories: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                },
                required: ["title", "description"],
              }
            },
            sectoralPerformance: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  sector: { type: Type.STRING },
                  status: { type: Type.STRING },
                  impact: { type: Type.STRING },
                },
                required: ["sector", "status", "impact"],
              }
            },
            globalCues: { type: Type.STRING },
          },
          required: ["headline", "overview", "indices", "topStories", "sectoralPerformance", "globalCues"]
        },
      },
    });

    return JSON.parse(response.text);
  });

  setCachedData(cacheKey, result);
  return result;
};

export const getRealtimeNews = async (): Promise<MarketNewsItem[]> => {
  const cacheKey = 'market_news';
  const cached = getCachedData<MarketNewsItem[]>(cacheKey);
  if (cached) return cached;

  const result = await withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: API_KEY });
    const prompt = `Identify the 5-8 most impactful news events currently affecting the Indian stock market. Return a JSON array.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              summary: { type: Type.STRING },
              impact: { type: Type.STRING, enum: ['Bullish', 'Bearish', 'Neutral'] },
              impactReason: { type: Type.STRING },
              timestamp: { type: Type.STRING },
            },
            required: ["title", "summary", "impact", "impactReason", "timestamp"],
          }
        },
      },
    });

    return JSON.parse(response.text);
  });

  setCachedData(cacheKey, result);
  return result;
};

export const getIntradayRecommendations = async (searchQuery?: string): Promise<IntradayRecommendation[]> => {
  const cacheKey = searchQuery ? `intraday_${searchQuery.replace(/\s+/g, '_')}` : 'intraday_top_10';
  const cached = getCachedData<IntradayRecommendation[]>(cacheKey);
  if (cached) return cached;

  const result = await withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: API_KEY });
    const context = searchQuery ? `related to "${searchQuery}"` : "across the entire market";
    const prompt = `Identify top 10 intraday momentum picks for the Indian Stock Market (NSE/BSE) ${context} right now. 
    Crucially, for each pick, find the LATEST market price (LTP) using Google Search. 
    Provide entry, target, and stop loss based on technical analysis. Format as JSON array.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              symbol: { type: Type.STRING },
              companyName: { type: Type.STRING },
              bias: { type: Type.STRING, enum: ['Bullish', 'Bearish'] },
              currentPrice: { type: Type.STRING },
              entryPrice: { type: Type.STRING },
              targetPrice: { type: Type.STRING },
              stopLoss: { type: Type.STRING },
              expectedProfit: { type: Type.STRING },
              movementReason: { type: Type.STRING },
              strongReason: { type: Type.STRING },
              volatility: { type: Type.STRING, enum: ['Low', 'Medium', 'High'] },
              lastUpdated: { type: Type.STRING },
            },
            required: ["symbol", "companyName", "bias", "currentPrice", "entryPrice", "targetPrice", "stopLoss", "expectedProfit", "movementReason", "strongReason", "volatility", "lastUpdated"],
          }
        },
      },
    });

    return JSON.parse(response.text);
  });

  setCachedData(cacheKey, result);
  return result;
};

export const getRecentOrders = async (query?: string, timeRange: string = "7 Days"): Promise<CompanyOrder[]> => {
  const cacheKey = `orders_${query || 'all'}_${timeRange.replace(/\s+/g, '_')}`;
  const cached = getCachedData<CompanyOrder[]>(cacheKey);
  if (cached) return cached;

  const result = await withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: API_KEY });
    const today = new Date().toLocaleDateString('en-IN');
    const prompt = `Analyze contract wins and major corporate orders for Indian listed companies (NSE/BSE).
    TIME RANGE: Only include orders received in the LAST ${timeRange} from ${today}.
    QUERY CONTEXT: ${query || 'All major sectors (Defense, Railway, IT, Infra, Power)'}.
    For each win, provide: 
    1. Symbol and Company Name.
    2. Exact worth in ₹ Crores (e.g. "1200 Cr").
    3. Client Name (Who awarded it).
    4. Execution Period in months/years.
    5. A professional description of the order.
    6. Exact Announcement/Received Date.
    Return 15-20 orders in a JSON array. Sort by most recent announcement date.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              symbol: { type: Type.STRING },
              companyName: { type: Type.STRING },
              worth: { type: Type.STRING },
              client: { type: Type.STRING },
              period: { type: Type.STRING },
              description: { type: Type.STRING },
              announcedDate: { type: Type.STRING },
            },
            required: ["symbol", "companyName", "worth", "client", "period", "description", "announcedDate"],
          }
        },
      },
    });

    return JSON.parse(response.text);
  });

  setCachedData(cacheKey, result);
  return result;
};

export const getIPOData = async (): Promise<IPOInfo[]> => {
  const cacheKey = 'ipo_data';
  const cached = getCachedData<IPOInfo[]>(cacheKey);
  if (cached) return cached;

  const result = await withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Analyze current and upcoming IPOs in India (Mainboard/SME). Provide GMP, anchor book status, and AI verdict in JSON.`,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              companyName: { type: Type.STRING },
              priceBand: { type: Type.STRING },
              lotSize: { type: Type.STRING },
              gmp: { type: Type.STRING },
              gmpPercentage: { type: Type.STRING },
              anchorBook: { type: Type.STRING },
              verdict: { type: Type.STRING, enum: ['Apply', 'Avoid', 'Neutral'] },
              reasoning: { type: Type.STRING },
              openDate: { type: Type.STRING },
              closeDate: { type: Type.STRING },
              status: { type: Type.STRING, enum: ['Open', 'Upcoming', 'Closed'] },
            },
            required: ["companyName", "priceBand", "lotSize", "gmp", "gmpPercentage", "anchorBook", "verdict", "reasoning", "openDate", "closeDate", "status"],
          }
        },
      },
    });
    return JSON.parse(response.text);
  });
  setCachedData(cacheKey, result);
  return result;
};

export const editImage = async (base64Data: string, mimeType: string, prompt: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        { inlineData: { data: base64Data, mimeType: mimeType } },
        { text: `Edit this image: "${prompt}". Return edited image.` },
      ],
    },
  });
  for (const part of response.candidates[0].content.parts) {
    if (part.inlineData) return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
  }
  throw new Error("No image returned");
};

export const getScreenerResults = async (filter: string): Promise<ScreenerStock[]> => {
  const ai = new GoogleGenAI({ apiKey: API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `List 10 Indian stocks matching: "${filter}". Format as JSON.`,
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            symbol: { type: Type.STRING },
            companyName: { type: Type.STRING },
            price: { type: Type.STRING },
            change: { type: Type.STRING },
            marketCap: { type: Type.STRING },
            peRatio: { type: Type.STRING },
            sector: { type: Type.STRING },
          },
          required: ["symbol", "companyName", "price", "change", "marketCap", "peRatio", "sector"],
        }
      },
    },
  });
  return JSON.parse(response.text);
};

export const getShortTermPicks = async (): Promise<ShortTermPick[]> => {
  const cacheKey = 'short_term_picks';
  const cached = getCachedData<ShortTermPick[]>(cacheKey);
  if (cached) return cached;

  const result = await withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: API_KEY });
    const prompt = `Identify 6-8 high-conviction short-term (30-day) stock picks for the Indian market (NSE/BSE). 
    Focus on stocks with upcoming catalysts, technical breakouts, or strong sectoral tailwinds.
    For each pick, provide current price, target price, expected return, stop loss, conviction level, and the primary catalyst.
    Format as JSON array.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              symbol: { type: Type.STRING },
              companyName: { type: Type.STRING },
              currentPrice: { type: Type.STRING },
              targetPrice: { type: Type.STRING },
              expectedReturn: { type: Type.STRING },
              stopLoss: { type: Type.STRING },
              timeframe: { type: Type.STRING },
              conviction: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
              catalyst: { type: Type.STRING },
              riskLevel: { type: Type.STRING, enum: ['Low', 'Moderate', 'High'] },
              technicalSetup: { type: Type.STRING },
            },
            required: ["symbol", "companyName", "currentPrice", "targetPrice", "expectedReturn", "stopLoss", "timeframe", "conviction", "catalyst", "riskLevel", "technicalSetup"],
          }
        },
      },
    });

    return JSON.parse(response.text);
  });

  setCachedData(cacheKey, result);
  return result;
};

export const analyzeShortTermStock = async (symbol: string): Promise<ShortTermPick> => {
  const result = await withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: API_KEY });
    const prompt = `Analyze the Indian stock "${symbol}" for a short-term (30-day) investment horizon. 
    Evaluate technical patterns, recent news, and potential catalysts. 
    Provide a target price, expected return, stop loss, and a detailed technical setup description.
    Format as JSON.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            symbol: { type: Type.STRING },
            companyName: { type: Type.STRING },
            currentPrice: { type: Type.STRING },
            targetPrice: { type: Type.STRING },
            expectedReturn: { type: Type.STRING },
            stopLoss: { type: Type.STRING },
            timeframe: { type: Type.STRING },
            conviction: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
            catalyst: { type: Type.STRING },
            riskLevel: { type: Type.STRING, enum: ['Low', 'Moderate', 'High'] },
            technicalSetup: { type: Type.STRING },
          },
          required: ["symbol", "companyName", "currentPrice", "targetPrice", "expectedReturn", "stopLoss", "timeframe", "conviction", "catalyst", "riskLevel", "technicalSetup"],
        },
      },
    });

    return JSON.parse(response.text);
  });

  return result;
};
