import React, { useState, useEffect } from 'react';
import { Search, Book, BrainCircuit, Sparkles, ArrowRight, Save, Trash2, BookOpen } from 'lucide-react';
import { POPULAR_LANGUAGES } from './constants';
import { Language, DictionaryEntry, ViewMode } from './types';
import LanguageSelector from './components/LanguageSelector';
import AudioButton from './components/AudioButton';
import Flashcard from './components/Flashcard';
import * as GeminiService from './services/geminiService';

const App: React.FC = () => {
  // State
  const [currentView, setCurrentView] = useState<ViewMode>('SEARCH');
  const [nativeLang, setNativeLang] = useState<Language>(POPULAR_LANGUAGES[0]); // English
  const [targetLang, setTargetLang] = useState<Language>(POPULAR_LANGUAGES[1]); // Spanish
  
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<DictionaryEntry | null>(null);
  
  const [notebook, setNotebook] = useState<DictionaryEntry[]>(() => {
    const saved = localStorage.getItem('lingopop_notebook');
    return saved ? JSON.parse(saved) : [];
  });

  const [story, setStory] = useState<string | null>(null);
  const [isGeneratingStory, setIsGeneratingStory] = useState(false);

  // Effects
  useEffect(() => {
    localStorage.setItem('lingopop_notebook', JSON.stringify(notebook));
  }, [notebook]);

  // Handlers
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;

    setIsSearching(true);
    setSearchResult(null);
    setCurrentView('SEARCH');

    try {
      // Parallel fetch for speed
      const [defData, imageBase64] = await Promise.all([
        GeminiService.fetchDefinition(searchTerm, nativeLang, targetLang),
        GeminiService.fetchImage(searchTerm, targetLang)
      ]);

      const newEntry: DictionaryEntry = {
        id: Date.now().toString(),
        term: searchTerm,
        nativeLanguage: nativeLang,
        targetLanguage: targetLang,
        definition: defData.definition,
        examples: defData.examples,
        usageNote: defData.usageNote,
        imageBase64: imageBase64,
        createdAt: Date.now(),
      };

      setSearchResult(newEntry);
    } catch (error) {
      console.error("Search failed:", error);
      alert("Oops! The AI got a bit confused. Try again.");
    } finally {
      setIsSearching(false);
    }
  };

  const saveToNotebook = () => {
    if (searchResult && !notebook.find(n => n.id === searchResult.id)) {
      setNotebook([searchResult, ...notebook]);
    }
  };

  const deleteFromNotebook = (id: string) => {
    setNotebook(notebook.filter(n => n.id !== id));
  };

  const handleGenerateStory = async () => {
    if (notebook.length < 3) {
      alert("Save at least 3 words to generate a story!");
      return;
    }
    setIsGeneratingStory(true);
    setStory(null);
    try {
      // Filter notebook for current target language to make sense
      const relevantWords = notebook
        .filter(n => n.targetLanguage.code === targetLang.code)
        .map(n => n.term);

      if (relevantWords.length === 0) {
        alert(`No words saved for ${targetLang.name} yet!`);
        setIsGeneratingStory(false);
        return;
      }
      
      // Take top 10 most recent to avoid massive prompts
      const wordsToUse = relevantWords.slice(0, 10);
      
      const storyText = await GeminiService.generateStory(wordsToUse, nativeLang, targetLang);
      setStory(storyText);
    } catch (error) {
      console.error("Story failed", error);
    } finally {
      setIsGeneratingStory(false);
    }
  };

  // Views
  const renderSearchView = () => (
    <div className="flex flex-col items-center w-full max-w-2xl mx-auto pb-24">
      <div className="w-full bg-white p-6 rounded-3xl shadow-lg border border-slate-100 mb-8">
        <form onSubmit={handleSearch} className="flex flex-col gap-6">
          <div className="flex gap-4">
            <LanguageSelector label="I speak" selected={nativeLang} onSelect={setNativeLang} />
            <div className="flex items-center justify-center pt-6">
              <ArrowRight className="text-slate-300" />
            </div>
            <LanguageSelector label="I want to learn" selected={targetLang} onSelect={setTargetLang} />
          </div>
          
          <div className="relative">
             <input
               type="text"
               value={searchTerm}
               onChange={(e) => setSearchTerm(e.target.value)}
               placeholder={`Type a word in ${targetLang.name} or ${nativeLang.name}...`}
               className="w-full bg-slate-50 border border-slate-200 text-slate-800 text-lg font-medium py-4 px-6 rounded-2xl focus:outline-none focus:ring-4 focus:ring-indigo-100 transition-all placeholder:text-slate-400"
             />
             <button 
               type="submit"
               disabled={isSearching}
               className="absolute right-2 top-2 bottom-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-6 font-bold flex items-center transition-colors disabled:opacity-50"
             >
               {isSearching ? <Sparkles className="animate-spin" /> : <Search />}
             </button>
          </div>
        </form>
      </div>

      {searchResult && (
        <div className="w-full bg-white rounded-3xl shadow-xl overflow-hidden animate-fade-in border border-slate-100">
           {/* Header Image Area */}
           <div className="relative h-64 bg-slate-100">
             {searchResult.imageBase64 ? (
               <img src={`data:image/png;base64,${searchResult.imageBase64}`} alt="Visual" className="w-full h-full object-cover" />
             ) : (
               <div className="w-full h-full flex items-center justify-center text-slate-400">No Image Generated</div>
             )}
             <div className="absolute top-4 right-4 flex gap-2">
                <button 
                  onClick={saveToNotebook}
                  className="bg-white/90 backdrop-blur text-indigo-600 p-3 rounded-full shadow-lg hover:bg-white transition-all transform hover:scale-105"
                  title="Save to Notebook"
                >
                  <Save className="w-6 h-6" />
                </button>
             </div>
             <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-6 pt-20">
                <div className="flex items-end justify-between">
                   <h2 className="text-4xl font-extrabold text-white">{searchResult.term}</h2>
                   <AudioButton text={searchResult.term} langCode={searchResult.targetLanguage.code} />
                </div>
             </div>
           </div>

           {/* Content */}
           <div className="p-8">
              <div className="mb-8">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Definition</h3>
                <p className="text-2xl font-medium text-slate-800 leading-relaxed">{searchResult.definition}</p>
              </div>

              <div className="bg-orange-50 rounded-2xl p-6 mb-8 border border-orange-100">
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-5 h-5 text-orange-500" />
                  <h3 className="text-sm font-bold text-orange-600 uppercase">Pro Tip</h3>
                </div>
                <p className="text-slate-700 italic leading-relaxed">{searchResult.usageNote}</p>
              </div>

              <div className="space-y-4">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Examples</h3>
                {searchResult.examples.map((ex, idx) => (
                  <div key={idx} className="flex gap-4 p-4 rounded-xl bg-slate-50 border border-slate-100 hover:border-indigo-200 transition-colors">
                    <div className="flex-1">
                      <p className="text-lg font-medium text-indigo-900 mb-1">{ex.target}</p>
                      <p className="text-slate-500">{ex.native}</p>
                    </div>
                    <AudioButton text={ex.target} langCode={searchResult.targetLanguage.code} size="sm" />
                  </div>
                ))}
              </div>
           </div>
        </div>
      )}
    </div>
  );

  const renderNotebookView = () => (
    <div className="w-full max-w-2xl mx-auto pb-24">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-3xl font-bold text-slate-800">My Notebook</h2>
        <div className="text-sm text-slate-500 bg-white px-3 py-1 rounded-full shadow-sm border border-slate-100">
          {notebook.length} Saved
        </div>
      </div>

      <div className="bg-indigo-600 rounded-2xl p-6 text-white shadow-xl mb-8 relative overflow-hidden">
        <div className="relative z-10">
          <h3 className="text-xl font-bold mb-2">Generate AI Story</h3>
          <p className="text-indigo-100 mb-6 text-sm max-w-sm">Use your saved words to create a fun, personalized story to help you memorize them!</p>
          <button 
            onClick={handleGenerateStory}
            disabled={isGeneratingStory}
            className="bg-white text-indigo-600 px-5 py-3 rounded-xl font-bold hover:bg-indigo-50 transition-colors flex items-center gap-2 disabled:opacity-70"
          >
            {isGeneratingStory ? <Sparkles className="animate-spin w-4 h-4" /> : <BrainCircuit className="w-4 h-4" />}
            Make me a Story
          </button>
        </div>
        <BrainCircuit className="absolute -bottom-8 -right-8 w-48 h-48 text-indigo-500 opacity-50" />
      </div>

      {story && (
        <div className="bg-white p-8 rounded-2xl shadow-lg border border-indigo-100 mb-8 animate-fade-in">
          <div className="prose prose-indigo max-w-none">
            <div className="whitespace-pre-wrap">{story}</div>
          </div>
          <button onClick={() => setStory(null)} className="mt-6 text-sm text-slate-400 hover:text-slate-600 underline">Close Story</button>
        </div>
      )}

      {notebook.length === 0 ? (
        <div className="text-center py-12 text-slate-400">
          <Book className="w-16 h-16 mx-auto mb-4 opacity-30" />
          <p>Your notebook is empty. Start searching!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {notebook.map((entry) => (
            <div key={entry.id} className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex items-center gap-4 hover:shadow-md transition-shadow">
              <div className="w-16 h-16 rounded-lg bg-slate-100 overflow-hidden flex-shrink-0">
                {entry.imageBase64 && <img src={`data:image/png;base64,${entry.imageBase64}`} className="w-full h-full object-cover" />}
              </div>
              <div className="flex-grow">
                <div className="flex items-center gap-2">
                   <h4 className="text-lg font-bold text-slate-800">{entry.term}</h4>
                   <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">{entry.targetLanguage.name}</span>
                </div>
                <p className="text-slate-500 text-sm truncate max-w-xs">{entry.definition}</p>
              </div>
              <div className="flex gap-2">
                <AudioButton text={entry.term} langCode={entry.targetLanguage.code} size="sm" />
                <button 
                  onClick={() => deleteFromNotebook(entry.id)}
                  className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderStudyView = () => (
    <div className="w-full max-w-lg mx-auto pb-24 flex flex-col items-center">
       <h2 className="text-3xl font-bold text-slate-800 mb-8">Flashcards</h2>
       {notebook.length === 0 ? (
         <div className="text-center py-20 text-slate-400">
           <p>Save some words to your notebook to start studying!</p>
           <button onClick={() => setCurrentView('SEARCH')} className="mt-4 text-indigo-600 font-bold hover:underline">Go to Search</button>
         </div>
       ) : (
         <div className="w-full flex flex-col gap-8">
            <div className="snap-x snap-mandatory flex w-full overflow-x-auto gap-4 py-4 px-2 no-scrollbar">
              {notebook.map((entry) => (
                <div key={entry.id} className="snap-center shrink-0 w-full">
                  <Flashcard entry={entry} />
                </div>
              ))}
            </div>
            <p className="text-center text-slate-400 text-sm">Swipe to see next card</p>
         </div>
       )}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 font-sans selection:bg-indigo-100 selection:text-indigo-800">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md sticky top-0 z-50 border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-lg flex items-center justify-center shadow-sm">
               <span className="text-white font-bold text-lg">L</span>
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-800">LingoPop</h1>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-3xl mx-auto px-4 pt-6">
        {currentView === 'SEARCH' && renderSearchView()}
        {currentView === 'NOTEBOOK' && renderNotebookView()}
        {currentView === 'STUDY' && renderStudyView()}
      </main>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 pb-safe z-50">
        <div className="max-w-md mx-auto flex justify-around p-2">
          <button 
            onClick={() => setCurrentView('SEARCH')}
            className={`flex flex-col items-center p-3 rounded-2xl w-20 transition-all ${currentView === 'SEARCH' ? 'text-indigo-600 bg-indigo-50' : 'text-slate-400 hover:text-slate-600'}`}
          >
            <Search className="w-6 h-6 mb-1" />
            <span className="text-[10px] font-bold">Dictionary</span>
          </button>
          
          <button 
            onClick={() => setCurrentView('NOTEBOOK')}
            className={`flex flex-col items-center p-3 rounded-2xl w-20 transition-all ${currentView === 'NOTEBOOK' ? 'text-indigo-600 bg-indigo-50' : 'text-slate-400 hover:text-slate-600'}`}
          >
            <BookOpen className="w-6 h-6 mb-1" />
            <span className="text-[10px] font-bold">Notebook</span>
          </button>

          <button 
            onClick={() => setCurrentView('STUDY')}
            className={`flex flex-col items-center p-3 rounded-2xl w-20 transition-all ${currentView === 'STUDY' ? 'text-indigo-600 bg-indigo-50' : 'text-slate-400 hover:text-slate-600'}`}
          >
            <BrainCircuit className="w-6 h-6 mb-1" />
            <span className="text-[10px] font-bold">Study</span>
          </button>
        </div>
      </nav>
    </div>
  );
};

export default App;
