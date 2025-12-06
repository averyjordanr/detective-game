import type { AIAdapter } from './adapter.interface.js';
import { ClaudeAdapter } from './claude.adapter.js';
import { MockAdapter } from './mock.adapter.js';
import { AI_CONFIG } from '../config/ai.js';

export type { AIAdapter } from './adapter.interface.js';
export { ClaudeAdapter } from './claude.adapter.js';
export { MockAdapter } from './mock.adapter.js';

let adapterInstance: AIAdapter | null = null;

/**
 * Get the configured AI adapter instance.
 * Uses singleton pattern to reuse adapter across requests.
 */
export function getAIAdapter(): AIAdapter {
  if (adapterInstance) {
    return adapterInstance;
  }

  const provider = AI_CONFIG.provider;

  switch (provider) {
    case 'claude':
      if (!AI_CONFIG.claude.apiKey) {
        console.warn('Claude API key not set, falling back to mock adapter');
        adapterInstance = new MockAdapter();
      } else {
        adapterInstance = new ClaudeAdapter();
      }
      break;

    case 'openai':
      // OpenAI adapter would be implemented similarly
      console.warn('OpenAI adapter not yet implemented, using mock');
      adapterInstance = new MockAdapter();
      break;

    case 'ollama':
      // Ollama adapter for local models
      console.warn('Ollama adapter not yet implemented, using mock');
      adapterInstance = new MockAdapter();
      break;

    case 'mock':
    default:
      adapterInstance = new MockAdapter();
      break;
  }

  console.log(`AI adapter initialized: ${provider}`);
  return adapterInstance;
}

/**
 * Reset the adapter instance (useful for testing or config changes)
 */
export function resetAIAdapter(): void {
  adapterInstance = null;
}

/**
 * Set a custom adapter instance (useful for testing)
 */
export function setAIAdapter(adapter: AIAdapter): void {
  adapterInstance = adapter;
}
