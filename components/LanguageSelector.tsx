import React from 'react';
import { Language } from '../types';
import { POPULAR_LANGUAGES } from '../constants';
import { ChevronDown } from 'lucide-react';

interface LanguageSelectorProps {
  label: string;
  selected: Language;
  onSelect: (lang: Language) => void;
}

const LanguageSelector: React.FC<LanguageSelectorProps> = ({ label, selected, onSelect }) => {
  return (
    <div className="flex flex-col gap-1 w-full">
      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">{label}</label>
      <div className="relative">
        <select
          value={selected.code}
          onChange={(e) => {
            const lang = POPULAR_LANGUAGES.find((l) => l.code === e.target.value);
            if (lang) onSelect(lang);
          }}
          className="w-full appearance-none bg-white border border-slate-200 rounded-xl py-3 px-4 pr-10 text-slate-700 font-medium shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
        >
          {POPULAR_LANGUAGES.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.flag} {lang.name}
            </option>
          ))}
        </select>
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-slate-500">
          <ChevronDown className="h-4 w-4" />
        </div>
      </div>
    </div>
  );
};

export default LanguageSelector;
