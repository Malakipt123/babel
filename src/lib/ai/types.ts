export interface Prompt {
  system: string;
  user: string;
  /** JSON schema the answer must follow. */
  schema: object;
}

export interface AIProvider {
  name: string;
  /** False when the provider is not made for this language, so the seller should double-check. */
  supportsLanguage(code: string): boolean;
  generate(prompt: Prompt): Promise<string>;
}

export class AIUnavailableError extends Error {}
