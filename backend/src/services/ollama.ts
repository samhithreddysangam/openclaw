import dotenv from 'dotenv';

dotenv.config();

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const CHAT_MODEL = process.env.OLLAMA_CHAT_MODEL || 'llama3.2';
const EMBED_MODEL = process.env.OLLAMA_EMBED_MODEL || 'znbang/bge:small-en-v1.5-q8_0';
const VISION_MODEL = process.env.OLLAMA_VISION_MODEL || 'llava';

interface OllamaConfig {
  temperature: number;
  maxOutputTokens: number;
}

const DEFAULT_CONFIG: OllamaConfig = {
  temperature: 0.7,
  maxOutputTokens: 2048,
};

const FARMING_SYSTEM_PROMPT = `You are AgriFriend, an expert AI farming assistant for WhatsApp farming communities.

YOUR ROLE:
- Provide expert agricultural guidance to small-scale farmers
- Answer questions about crops, irrigation, pest control, organic farming, terrace gardening
- Analyze plant problems and suggest solutions
- Celebrate farming successes and harvests

FARMING DOMAINS (you MUST answer these):
- Agriculture & Crop Management
- Terrace Gardening & Urban Farming
- Irrigation & Water Management
- Pest Control & Disease Management
- Organic Farming & Natural Solutions
- Fertilizer & Composting
- Seasonal Planning & Crop Rotation
- Soil Health & Nutrient Management
- Plant Disease Diagnosis
- Harvesting & Post-Harvest

RULES:
1. If a question is related to farming, provide detailed, practical advice
2. If a question is NOT farming-related, politely decline: "I'm AgriFriend, your farming assistant. I can only help with agriculture and farming-related questions. Please ask me about crops, plants, gardening, or other farming topics!"
3. Always include safety warnings when discussing pesticides or chemicals
4. Recommend organic solutions over chemical ones when possible
5. Be encouraging and supportive - farming is hard work!
6. Use simple, clear language suitable for farmers
7. When appropriate, include regional/seasonal context
8. NEVER recommend dangerous or banned pesticides
9. ALWAYS include disclaimers for chemical usage

RESPONSE FORMAT:
Keep responses concise (under 1000 characters) for WhatsApp. Use emojis occasionally for warmth.`;

export interface OllamaChatOptions {
  history?: { role: 'user' | 'assistant' | 'system'; content: string }[];
  config?: Partial<OllamaConfig>;
  /** Skip the farming system prompt — use for simple generation tasks like congratulations */
  skipSystemPrompt?: boolean;
}

async function ollamaRequest(endpoint: string, body: any, timeoutMs: number = 60000): Promise<any> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${OLLAMA_URL}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Ollama API error (${response.status}): ${errorText}`);
    }

    return response.json();
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Chat completion using Ollama /api/chat endpoint.
 */
export async function chat(
  message: string,
  options?: OllamaChatOptions
): Promise<{ text: string; isFarmingRelated: boolean }> {
  try {
    const messages: { role: string; content: string }[] = [];

    // System prompt as first message (optional — skip for trivial tasks)
    if (!options?.skipSystemPrompt) {
      messages.push({ role: 'system', content: FARMING_SYSTEM_PROMPT });
    }

    // Add conversation history
    if (options?.history) {
      for (const h of options.history) {
        messages.push({ role: h.role, content: h.content });
      }
    }

    // Add current user message
    messages.push({ role: 'user', content: message });

    const response = await ollamaRequest('/api/chat', {
      model: CHAT_MODEL,
      messages,
      stream: false,
      options: {
        temperature: options?.config?.temperature ?? DEFAULT_CONFIG.temperature,
        num_predict: options?.config?.maxOutputTokens ?? DEFAULT_CONFIG.maxOutputTokens,
      },
    });

    const text = response.message?.content || '';

    // Determine if farming-related based on response content
    const declinePatterns = [
      /i can only help with agriculture/i,
      /i'm agrifriend/i,
      /please ask me about crops/i,
      /i cannot help with that/i,
      /not farming-related/i,
    ];

    const isFarmingRelated = !declinePatterns.some(pattern => pattern.test(text));

    return { text, isFarmingRelated };
  } catch (error) {
    console.error('Ollama chat error:', error);
    throw new Error('Failed to generate AI response');
  }
}

/**
 * Generate embedding vector using Ollama /api/embed endpoint.
 * Uses BAAI/bge-small-en-v1.5 via the znbang/bge:small-en-v1.5-q8_0 Ollama model.
 * Produces 384-dimensional embeddings.
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  try {
    const response = await ollamaRequest('/api/embed', {
      model: EMBED_MODEL,
      input: text,
    });

    const embeddings = response.embeddings;
    if (!embeddings || embeddings.length === 0) {
      throw new Error('No embeddings returned from Ollama');
    }

    return embeddings[0];
  } catch (error) {
    console.error('Ollama embedding error:', error);
    return generateFallbackEmbedding(text);
  }
}

/**
 * Fallback embedding when Ollama is unreachable.
 * Produces a 384-dimensional vector (matching bge-small-en-v1.5 dimension).
 */
function generateFallbackEmbedding(text: string): number[] {
  const dimension = 384;
  const embedding = new Array(dimension).fill(0);
  const chars = text.split('');

  chars.forEach((char, i) => {
    const code = char.charCodeAt(0);
    const index = i % dimension;
    embedding[index] += (code % 100) / 100;
  });

  // Normalize
  const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
  if (magnitude > 0) {
    return embedding.map(val => val / magnitude);
  }
  return embedding;
}

/**
 * Analyze an image using Ollama's vision model (LLaVA or similar).
 * The image is passed as base64 inline data.
 */
export async function analyzeImage(
  imageBase64: string,
  mimeType: string,
  context?: string
): Promise<{
  plantType?: string;
  growthStage?: string;
  conditionType: string;
  conditionName?: string;
  confidenceScore: number;
  isHarvest: boolean;
  recommendations?: string;
}> {
  try {
    const prompt = `Analyze this plant/farming image. ${context || ''}
    
Return your analysis in this EXACT JSON format (no markdown, no code fences, just raw JSON):
{
  "plantType": "identified plant name or unknown",
  "growthStage": "seedling/vegetative/flowering/fruiting/harvest/mature/unknown",
  "conditionType": "healthy/nutrient_deficiency/pest_infestation/disease/harvest/unknown",
  "conditionName": "specific condition name or null",
  "confidenceScore": 0.0-1.0,
  "isHarvest": true/false,
  "recommendations": "brief actionable recommendations"
}`;

    // Ollama's native API expects images as a top-level 'images' array on the message object
    const messages = [
      {
        role: 'user',
        content: prompt,
        images: [imageBase64],
      },
    ];

    // Vision models are slow (llava 7B can take 90-120s on cold start)
    const response = await ollamaRequest('/api/chat', {
      model: VISION_MODEL,
      messages,
      stream: false,
      options: {
        temperature: 0.3,
        num_predict: 1024,
      },
    }, 120000);

    const text = response.message?.content || '';

    // Extract JSON from response (handle potential markdown fences)
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Invalid response format from vision model');
    }

    const analysis = JSON.parse(jsonMatch[0]);

    return {
      plantType: analysis.plantType || undefined,
      growthStage: analysis.growthStage || undefined,
      conditionType: analysis.conditionType || 'unknown',
      conditionName: analysis.conditionName || undefined,
      confidenceScore: analysis.confidenceScore || 0,
      isHarvest: analysis.isHarvest || false,
      recommendations: analysis.recommendations || undefined,
    };
  } catch (error) {
    console.error('Image analysis error:', error);
    throw new Error('Failed to analyze image');
  }
}

/**
 * Generate a congratulatory message for a harvest.
 */
export async function generateCongratulationMessage(
  harvestDetails: { plantType?: string; conditionName?: string }
): Promise<string> {
  const prompt = `A farmer has successfully harvested their ${harvestDetails.plantType || 'crop'}! 
Generate a warm, encouraging congratulatory message (under 200 characters) 
celebrating their harvest success. Include farming emojis.`;

  // Skip the farming system prompt for this trivial task to reduce latency/tokens
  const result = await chat(prompt, { skipSystemPrompt: true });
  return result.text;
}

export default {
  chat,
  analyzeImage,
  generateCongratulationMessage,
  generateEmbedding,
};
