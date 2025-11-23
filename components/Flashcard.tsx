import React, { useState } from 'react';
import { DictionaryEntry } from '../types';
import AudioButton from './AudioButton';

interface FlashcardProps {
  entry: DictionaryEntry;
}

const Flashcard: React.FC<FlashcardProps> = ({ entry }) => {
  const [isFlipped, setIsFlipped] = useState(false);

  return (
    <div 
      className="group w-full h-96 [perspective:1000px] cursor-pointer"
      onClick={() => setIsFlipped(!isFlipped)}
    >
      <div
        className={`relative w-full h-full transition-all duration-500 [transform-style:preserve-3d] shadow-xl rounded-2xl ${
          isFlipped ? '[transform:rotateY(180deg)]' : ''
        }`}
      >
        {/* Front Face */}
        <div className="absolute w-full h-full [backface-visibility:hidden] bg-white rounded-2xl overflow-hidden flex flex-col border border-slate-100">
          <div className="h-3/5 w-full bg-slate-100 relative">
             {entry.imageBase64 ? (
                <img 
                  src={`data:image/png;base64,${entry.imageBase64}`} 
                  alt={entry.term}
                  className="w-full h-full object-cover"
                />
             ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400">
                  No Image
                </div>
             )}
             <div className="absolute top-4 right-4 bg-black/20 backdrop-blur-sm px-3 py-1 rounded-full text-white text-xs font-bold">
               {entry.targetLanguage.name}
             </div>
          </div>
          <div className="h-2/5 flex flex-col items-center justify-center p-6 bg-gradient-to-b from-white to-indigo-50">
             <h3 className="text-3xl font-extrabold text-slate-800 text-center mb-2">{entry.term}</h3>
             <p className="text-slate-400 text-sm font-medium animate-pulse">Tap to flip</p>
          </div>
        </div>

        {/* Back Face */}
        <div className="absolute w-full h-full [backface-visibility:hidden] [transform:rotateY(180deg)] bg-white rounded-2xl overflow-hidden p-6 flex flex-col border border-slate-100">
          <div className="flex justify-between items-start mb-4">
             <div>
               <h3 className="text-xl font-bold text-slate-800">{entry.term}</h3>
               <p className="text-sm text-slate-500">{entry.nativeLanguage.name} Definition</p>
             </div>
             <AudioButton text={entry.term} langCode={entry.targetLanguage.code} size="sm" />
          </div>
          
          <div className="flex-grow overflow-y-auto no-scrollbar">
            <p className="text-lg text-indigo-600 font-medium mb-4 leading-relaxed">
              {entry.definition}
            </p>
            
            {entry.examples.length > 0 && (
              <div className="mt-4 p-3 bg-slate-50 rounded-lg border border-slate-100">
                <p className="text-xs font-bold text-slate-400 uppercase mb-1">Example</p>
                <div className="flex justify-between items-start gap-2">
                   <p className="text-slate-700 italic text-sm">"{entry.examples[0].target}"</p>
                   <AudioButton text={entry.examples[0].target} langCode={entry.targetLanguage.code} size="sm" />
                </div>
                <p className="text-slate-500 text-xs mt-1">{entry.examples[0].native}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Flashcard;
