export interface Prompt {
  system: string;
  user: string;
  /** JSON schema the answer must follow. */
  schema: object;
}

export interface AIProvider {
  name: string;
  generate(prompt: Prompt): Promise<string>;
}

export class AIUnavailableError extends Error {}
