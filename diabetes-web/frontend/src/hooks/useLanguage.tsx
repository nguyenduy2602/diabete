import { createContext, useContext } from "react";
export const LanguageContext = createContext<"vi" | "en">("vi");
export function useLanguage() {
  const language = useContext(LanguageContext);
  return {
    language,
    t: (vi: string, en: string) => (language === "vi" ? vi : en),
  };
}
