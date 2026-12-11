import { LLM_MODEL } from './config.js';

export const hasLlm = (env: Record<string, string | undefined>) => !!env.ANTHROPIC_API_KEY;

export async function askClaude(env: Record<string, string | undefined>, prompt: string, maxTokens = 1500, system?: string): Promise<string> {
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const res = await client.messages.create({ model: LLM_MODEL, max_tokens: maxTokens, ...(system ? { system } : {}), messages: [{ role: 'user', content: prompt }] });
  return res.content.map((b) => (b.type === 'text' ? b.text : '')).join('').trim();
}

export function extractJson<T = any>(text: string): T {
  const m = /```(?:json)?\s*([\s\S]*?)```/.exec(text);
  const body = m ? m[1]! : text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
  return JSON.parse(body) as T;
}
