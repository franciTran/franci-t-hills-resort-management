import { useLanguage } from "../context/LanguageContext";
import { vietnameseUi } from "../i18n/uiTranslations";

export default function Translate({ children }) {
  const { language } = useLanguage();
  const source = String(children);
  if (language !== "vi") return source;
  const trimmed = source.trim().replace(/\s+/g, " ");
  return vietnameseUi[trimmed]
    ? source.replace(source.trim(), vietnameseUi[trimmed])
    : source;
}
