// AI Provider Configuration

export type AIProvider = 'claude' | 'openai' | 'ollama';

export interface AIConfig {
  provider: AIProvider;
  apiKey?: string;
  baseUrl?: string;
  model: string;
}

export function getAIConfig(provider?: AIProvider): AIConfig {
  const selectedProvider = provider || (process.env.DEFAULT_AI_PROVIDER as AIProvider) || 'claude';

  switch (selectedProvider) {
    case 'claude':
      return {
        provider: 'claude',
        apiKey: process.env.CLAUDE_API_KEY,
        model: process.env.CLAUDE_MODEL || 'claude-3-sonnet-20240229',
      };

    case 'openai':
      return {
        provider: 'openai',
        apiKey: process.env.OPENAI_API_KEY,
        model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
      };

    case 'ollama':
      return {
        provider: 'ollama',
        baseUrl: process.env.OLLAMA_URL || 'http://localhost:11434',
        model: process.env.OLLAMA_MODEL || 'llama3',
      };

    default:
      throw new Error(`Unknown AI provider: ${selectedProvider}`);
  }
}

export function validateAIConfig(config: AIConfig): void {
  if (config.provider === 'claude' && !config.apiKey) {
    throw new Error('CLAUDE_API_KEY is required for Claude provider');
  }
  if (config.provider === 'openai' && !config.apiKey) {
    throw new Error('OPENAI_API_KEY is required for OpenAI provider');
  }
}
