import { useApp } from '@contexts/AppContext';
import { useMemo } from 'react';

// Import translations data
import { TRANSLATIONS } from './translations-data';

/**
 * Custom hook for translations
 * @returns {Object} Translation functions and current language
 */
export const useTranslation = () => {
  const { language } = useApp();

  const t = useMemo(() => {
    /**
     * Translate a key to current language
     * @param {string} key - Translation key
     * @param {Object} interpolations - Values to interpolate (e.g., { name: 'John' })
     * @returns {string} Translated text
     */
    return (key, interpolations = {}) => {
      const translations = TRANSLATIONS[language] || TRANSLATIONS.en;
      let text = translations[key] || TRANSLATIONS.en[key] || key;

      // Handle interpolations (e.g., "Hello {name}" with { name: 'John' })
      if (interpolations && typeof text === 'string') {
        Object.keys(interpolations).forEach((placeholder) => {
          text = text.replace(`{${placeholder}}`, interpolations[placeholder]);
        });
      }

      return text;
    };
  }, [language]);

  const translateDynamic = useMemo(() => {
    /**
     * Translate dynamic content (e.g., crop names, weather conditions)
     * Uses fuzzy matching for better results
     * @param {string} text - Text to translate
     * @param {string} category - Category (cropNames, weatherConditions, etc.)
     * @returns {string} Translated text
     */
    return (text, category = 'cropNames') => {
      if (!text) return text;

      const translations = TRANSLATIONS[language] || TRANSLATIONS.en;
      const categoryName = category.toLowerCase();

      // Direct lookup
      if (translations[categoryName] && translations[categoryName][text.toLowerCase()]) {
        return translations[categoryName][text.toLowerCase()];
      }

      // Fuzzy matching - check if text contains key
      if (translations[categoryName]) {
        const textLower = text.toLowerCase();
        for (const [key, value] of Object.entries(translations[categoryName])) {
          if (key === textLower || textLower.includes(key)) {
            return value;
          }
        }
      }

      return text; // Return original if no translation found
    };
  }, [language]);

  return {
    t,
    translateDynamic,
    language,
  };
};

/**
 * Get translated text without hook (for use outside components)
 * @param {string} key - Translation key
 * @param {string} lang - Language code (defaults to localStorage)
 * @param {Object} interpolations - Values to interpolate
 * @returns {string} Translated text
 */
export const translate = (key, lang = null, interpolations = {}) => {
  const language = lang || localStorage.getItem('language') || 'en';
  const translations = TRANSLATIONS[language] || TRANSLATIONS.en;
  let text = translations[key] || TRANSLATIONS.en[key] || key;

  // Handle interpolations
  if (interpolations && typeof text === 'string') {
    Object.keys(interpolations).forEach((placeholder) => {
      text = text.replace(`{${placeholder}}`, interpolations[placeholder]);
    });
  }

  return text;
};

/**
 * Translate dynamic content without hook
 * @param {string} text - Text to translate
 * @param {string} category - Category
 * @param {string} lang - Language code
 * @returns {string} Translated text
 */
export const translateDynamic = (text, category = 'cropNames', lang = null) => {
  if (!text) return text;

  const language = lang || localStorage.getItem('language') || 'en';
  const translations = TRANSLATIONS[language] || TRANSLATIONS.en;
  const categoryName = category.toLowerCase();

  // Direct lookup
  if (translations[categoryName] && translations[categoryName][text.toLowerCase()]) {
    return translations[categoryName][text.toLowerCase()];
  }

  // Fuzzy matching
  if (translations[categoryName]) {
    const textLower = text.toLowerCase();
    for (const [key, value] of Object.entries(translations[categoryName])) {
      if (key === textLower || textLower.includes(key)) {
        return value;
      }
    }
  }

  return text;
};

export { TRANSLATIONS };
export default useTranslation;

