import OpenAI from "openai";
import { z } from "zod";
import { getEnv, requireEnv } from "../env";

export type ModelProvider = {
  generateText(prompt: string): Promise<string>;
  generateStructured<T>(prompt: string, schema: z.ZodType<T>): Promise<T>;
};

let openaiClient: OpenAI | null = null;

export function getOpenAIClient(): OpenAI {
  if (!openaiClient) {
    openaiClient = new OpenAI({ apiKey: requireEnv("OPENAI_API_KEY") });
  }
  return openaiClient;
}

export class OpenAIResponsesProvider implements ModelProvider {
  async generateText(prompt: string): Promise<string> {
    const env = getEnv();
    const response = await getOpenAIClient().responses.create({
      model: env.OPENAI_MODEL,
      input: prompt,
      store: env.OPENAI_STORE_RESPONSES === "true"
    });

    return response.output_text;
  }

  async generateStructured<T>(prompt: string, schema: z.ZodType<T>): Promise<T> {
    const text = await this.generateText(`${prompt}\nReturn only JSON that matches the requested schema.`);
    return schema.parse(JSON.parse(text));
  }
}

export class DeterministicCoachProvider implements ModelProvider {
  async generateText(prompt: string): Promise<string> {
    return `I hear you. Let's turn this into a small execution loop.\n\n${prompt.slice(0, 240)}`;
  }

  async generateStructured<T>(_prompt: string, schema: z.ZodType<T>): Promise<T> {
    return schema.parse({});
  }
}

export function getModelProvider(): ModelProvider {
  return getEnv().OPENAI_API_KEY ? new OpenAIResponsesProvider() : new DeterministicCoachProvider();
}
