import React, { useState } from 'react';
import { Volume2, Loader2 } from 'lucide-react';
import { fetchTTS, playAudio } from '../services/geminiService';

interface AudioButtonProps {
  text: string;
  langCode: string;
  size?: 'sm' | 'md';
  className?: string;
}

const AudioButton: React.FC<AudioButtonProps> = ({ text, langCode, size = 'md', className = '' }) => {
  const [isLoading, setIsLoading] = useState(false);

  const handlePlay = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent card flips if inside a card
    if (isLoading) return;
    
    setIsLoading(true);
    try {
      const base64 = await fetchTTS(text, langCode);
      if (base64) {
        await playAudio(base64);
      }
    } catch (err) {
      console.error("Failed to play audio", err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button
      onClick={handlePlay}
      disabled={isLoading}
      className={`rounded-full bg-orange-100 text-orange-600 hover:bg-orange-200 transition-colors flex items-center justify-center ${
        size === 'sm' ? 'p-1.5 w-8 h-8' : 'p-2 w-10 h-10'
      } ${className}`}
      title="Play pronunciation"
    >
      {isLoading ? (
        <Loader2 className={`${size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'} animate-spin`} />
      ) : (
        <Volume2 className={`${size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'}`} />
      )}
    </button>
  );
};

export default AudioButton;
