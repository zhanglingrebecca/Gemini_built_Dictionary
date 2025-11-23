import { GoogleGenAI, Type, Modality } from "@google/genai";
import { GeminiDictionaryResponse, Language } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// --- Helper for Audio Decoding ---
const decodeAudioData = async (
  base64Data: string,
  audioContext: AudioContext
): Promise<AudioBuffer> => {
  const binaryString = atob(base64Data);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return await audioContext.decodeAudioData(bytes.buffer);
};

export const playAudio = async (base64Audio: string) => {
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const audioBuffer = await decodeAudioData(base64Audio, audioContext);
    const source = audioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioContext.destination);
    source.start();
  } catch (error) {
    console.error("Error playing audio:", error);
  }
};

// --- Text Definition Generation ---
export const fetchDefinition = async (
  term: string,
  nativeLang: Language,
  targetLang: Language
): Promise<GeminiDictionaryResponse> => {
  const prompt = `
    Define the term "${term}" (which is in ${targetLang.name}).
    The user's native language is ${nativeLang.name}.
    
    Return a JSON object with:
    1. 'definition': A natural language definition in ${nativeLang.name}.
    2. 'examples': An array of 2 objects, each with 'target' (sentence in ${targetLang.name}) and 'native' (translation in ${nativeLang.name}).
    3. 'usageNote': A fun, lively, casual explanation of cultural nuance, tone, or synonyms in ${nativeLang.name}. Talk like a friend, not a textbook. Be concise.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          definition: { type: Type.STRING },
          examples: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                target: { type: Type.STRING },
                native: { type: Type.STRING }
              }
            }
          },
          usageNote: { type: Type.STRING }
        }
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("No definition returned");
  return JSON.parse(text) as GeminiDictionaryResponse;
};

// --- Image Generation ---
export const fetchImage = async (term: string, targetLang: Language): Promise<string | null> => {
  try {
    const prompt = `A clear, bright, iconic illustration representing the concept of "${term}" in ${targetLang.name}. Minimalist, colorful style.`;
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: prompt,
      config: {
        imageConfig: {
          aspectRatio: "1:1",
        }
      }
    });

    // Extract image from parts
    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          return part.inlineData.data; // Base64 string
        }
      }
    }
    return null;
  } catch (error) {
    console.error("Image generation failed:", error);
    return null; 
  }
};

// --- TTS Generation ---
export const fetchTTS = async (text: string, langCode: string): Promise<string | null> => {
  try {
    // Note: The preview-tts model might not support all specific locale codes perfectly, 
    // but usually defaults well.
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    return base64Audio || null;
  } catch (error) {
    console.error("TTS generation failed:", error);
    return null;
  }
};

// --- Story Generation ---
export const generateStory = async (
  words: string[],
  nativeLang: Language,
  targetLang: Language
): Promise<string> => {
  const wordList = words.join(", ");
  const prompt = `
    Write a short, fun story (max 150 words) in ${targetLang.name} that uses the following words: ${wordList}.
    The story should help a student remember these words.
    After the story, provide a brief translation/summary in ${nativeLang.name}.
    Format the output as Markdown.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
  });

  return response.text || "Could not generate story.";
};
