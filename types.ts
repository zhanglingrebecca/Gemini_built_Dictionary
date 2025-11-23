export interface Language {
  code: string;
  name: string;
  flag: string;
}

export interface ExampleSentence {
  target: string;
  native: string;
}

export interface DictionaryEntry {
  id: string;
  term: string;
  nativeLanguage: Language;
  targetLanguage: Language;
  definition: string;
  examples: ExampleSentence[];
  usageNote: string;
  imageBase64: string | null;
  createdAt: number;
}

export type ViewMode = 'SEARCH' | 'NOTEBOOK' | 'STUDY';

// Gemini Response Schemas
export interface GeminiDictionaryResponse {
  definition: string;
  examples: ExampleSentence[];
  usageNote: string;
}
