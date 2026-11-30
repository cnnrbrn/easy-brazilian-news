export type Prompt = {
  // What to write and how.
  instructions: string;
  // What to write it from.
  input: string;
};

/** One LLM provider. Returns plain text; throws when the provider fails or declines. */
export interface TextGenerator {
  generate(prompt: Prompt): Promise<string>;
}
