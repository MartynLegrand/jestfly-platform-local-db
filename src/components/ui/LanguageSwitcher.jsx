import React from 'react';
import { Globe } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLocale } from "@/components/i18n/LocaleContext";

const LANGUAGES = [
  { code: 'pt-BR', label: 'Português (BR)', flag: '🇧🇷' },
  { code: 'en-US', label: 'English (US)', flag: '🇺🇸' },
  { code: 'es-ES', label: 'Español (ES)', flag: '🇪🇸' },
];

export default function LanguageSwitcher({ variant = "default" }) {
  const { locale, setLocale } = useLocale();

  const currentLang = LANGUAGES.find(l => l.code === locale) || LANGUAGES[0];

  if (variant === "compact") {
    return (
      <button
        onClick={() => {
          const currentIndex = LANGUAGES.findIndex(l => l.code === locale);
          const nextIndex = (currentIndex + 1) % LANGUAGES.length;
          setLocale(LANGUAGES[nextIndex].code);
        }}
        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-surface hover:bg-surfaceAlt border border-borderSubtle text-textPrimary transition-colors"
        title="Mudar idioma"
      >
        <Globe className="w-4 h-4" />
        <span className="text-lg">{currentLang.flag}</span>
        <span className="text-sm hidden sm:inline">{currentLang.code.split('-')[0].toUpperCase()}</span>
      </button>
    );
  }

  return (
    <Select value={locale} onValueChange={setLocale}>
      <SelectTrigger className="w-40 bg-surface border-borderSubtle">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4" />
          <span className="text-lg">{currentLang.flag}</span>
          <SelectValue />
        </div>
      </SelectTrigger>
      <SelectContent>
        {LANGUAGES.map(lang => (
          <SelectItem key={lang.code} value={lang.code}>
            <div className="flex items-center gap-2">
              <span className="text-lg">{lang.flag}</span>
              {lang.label}
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}