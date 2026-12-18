import { useLanguage } from "./LanguageContext";

// Existing customer pages share the same language state as Public and Admin.
export function useCustomerLanguage() {
  const { language, setLanguage } = useLanguage();
  return { language, changeLanguage: setLanguage };
}
