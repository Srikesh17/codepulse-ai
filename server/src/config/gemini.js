import { GoogleGenAI } from '@google/genai';
import { env } from './env.js';

let client = null;

export function getGeminiClient() {
  if (!env.GEMINI_API_KEY) {
    return null;
  }
  if (!client) {
    client = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  }
  return client;
}

export function isGeminiConfigured() {
  return Boolean(env.GEMINI_API_KEY);
}
