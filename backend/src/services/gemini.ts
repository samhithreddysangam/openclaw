/**
 * Gemini Compatibility Layer
 * 
 * This module provides the same interface as the original Gemini service
 * but delegates all calls to Ollama's local models.
 * 
 * Every file that imported from './gemini' continues to work unchanged.
 * 
 * Ollama models used:
 *   - Chat:    OLLAMA_CHAT_MODEL  (default: llama3.2)
 *   - Vision:  OLLAMA_VISION_MODEL (default: llava)
 *   - Embed:   OLLAMA_EMBED_MODEL (default: znbang/bge:small-en-v1.5-q8_0)
 */

import {
  chat as ollamaChat,
  analyzeImage as ollamaAnalyzeImage,
  generateCongratulationMessage as ollamaCongratulate,
  generateEmbedding as ollamaEmbed,
} from './ollama';

export interface GeminiChatOptions {
  history?: { role: 'user' | 'model'; content: string }[];
  config?: { temperature?: number; maxOutputTokens?: number };
}

/**
 * Chat completion — delegates to Ollama.
 */
export async function chat(
  message: string,
  options?: GeminiChatOptions
): Promise<{ text: string; isFarmingRelated: boolean }> {
  return ollamaChat(message, {
    history: options?.history?.map(h => ({
      role: h.role === 'model' ? 'assistant' : 'user',
      content: h.content,
    })),
    config: options?.config,
  });
}

/**
 * Image analysis — delegates to Ollama vision model.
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
  return ollamaAnalyzeImage(imageBase64, mimeType, context);
}

/**
 * Congratulatory message for harvests — delegates to Ollama.
 */
export async function generateCongratulationMessage(
  harvestDetails: { plantType?: string; conditionName?: string }
): Promise<string> {
  return ollamaCongratulate(harvestDetails);
}

export default {
  chat,
  analyzeImage,
  generateCongratulationMessage,
};
