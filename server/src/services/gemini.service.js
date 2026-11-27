import { getGeminiClient, isGeminiConfigured } from '../config/gemini.js';
import { env } from '../config/env.js';

export class GeminiService {
  async generateStructuredHint({ systemInstruction, userContent }) {
    if (!isGeminiConfigured()) {
      return {
        success: false,
        source: 'curated_fallback',
        error: 'Gemini API key is not configured on the server.',
      };
    }

    const ai = getGeminiClient();
    const model = env.GEMINI_MODEL || 'gemini-2.5-flash';

    const maxRetries = 1;
    let attempt = 0;
    let lastError = null;

    while (attempt <= maxRetries) {
      const startTime = Date.now();
      try {
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Gemini API request timed out')), env.GEMINI_TIMEOUT_MS);
        });

        const apiPromise = ai.models.generateContent({
          model,
          contents: userContent,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            maxOutputTokens: env.TUTOR_MAX_OUTPUT_TOKENS,
            temperature: 0.2,
          },
        });

        const response = await Promise.race([apiPromise, timeoutPromise]);
        const latencyMs = Date.now() - startTime;

        const rawText = response.text ? response.text.trim() : '';
        let parsedJson;
        try {
          parsedJson = JSON.parse(rawText);
        } catch {
          const jsonMatch = rawText.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            parsedJson = JSON.parse(jsonMatch[0]);
          } else {
            throw new Error('Gemini response could not be parsed as JSON');
          }
        }

        const inputTokens = response.usageMetadata?.promptTokenCount || null;
        const outputTokens = response.usageMetadata?.candidatesTokenCount || null;

        return {
          success: true,
          data: parsedJson,
          source: 'gemini',
          modelName: model,
          latencyMs,
          inputTokens,
          outputTokens,
        };
      } catch (err) {
        lastError = err;
        attempt++;
        if (attempt <= maxRetries) {
          await new Promise((r) => setTimeout(r, 800));
        }
      }
    }

    return {
      success: false,
      source: 'curated_fallback',
      error: lastError?.message || 'Gemini API generation failed',
    };
  }
}

export const geminiService = new GeminiService();
