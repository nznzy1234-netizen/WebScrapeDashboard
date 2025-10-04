import { GoogleGenAI } from "@google/genai";
import type { AIConfig } from "@shared/schema";

export async function rewriteContent(content: string, aiConfig: AIConfig): Promise<string> {
  try {
    // Initialize Gemini client with API key from config or environment
    const apiKey = aiConfig.apiKey || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('Gemini API key not provided');
    }

    const ai = new GoogleGenAI({ apiKey });

    // Replace template variables in the user prompt
    const userPrompt = replaceTemplateVariables(aiConfig.userPromptTemplate, {
      intensity: aiConfig.rewriteSettings.intensity,
      tone: aiConfig.rewriteSettings.tone,
      formality: aiConfig.rewriteSettings.formality,
      language: aiConfig.rewriteSettings.language,
      content: content,
    });

    // Generate content using Gemini
    const response = await ai.models.generateContent({
      model: aiConfig.model || "gemini-2.5-flash",
      config: {
        systemInstruction: aiConfig.systemPrompt,
        temperature: aiConfig.settings.temperature,
        maxOutputTokens: aiConfig.settings.maxTokens,
        topP: aiConfig.settings.topP,
        topK: aiConfig.settings.topK,
      },
      contents: userPrompt,
    });

    const rewrittenContent = response.text;
    if (!rewrittenContent) {
      throw new Error('No content received from Gemini API');
    }

    return rewrittenContent;
  } catch (error) {
    console.error('Gemini AI rewriting failed:', error);
    throw new Error(`AI rewriting failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function replaceTemplateVariables(template: string, variables: Record<string, string>): string {
  let result = template;
  
  Object.entries(variables).forEach(([key, value]) => {
    const placeholder = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, 'g');
    result = result.replace(placeholder, value);
  });

  return result;
}

export async function testGeminiConnection(apiKey: string, model: string, testContent: string): Promise<string> {
  try {
    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: model || "gemini-2.5-flash",
      config: {
        systemInstruction: "You are a helpful assistant. Respond briefly to test the connection.",
        temperature: 0.7,
        maxOutputTokens: 100,
      },
      contents: `Test connection with this content: ${testContent}`,
    });

    const result = response.text;
    if (!result) {
      throw new Error('No response received from Gemini API');
    }

    return result;
  } catch (error) {
    console.error('Gemini connection test failed:', error);
    throw new Error(`Gemini connection test failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}
