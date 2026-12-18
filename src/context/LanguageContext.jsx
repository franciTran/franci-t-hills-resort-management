
import { createContext, useContext, useState, useEffect } from "react";
import { vietnameseUi } from "../i18n/uiTranslations";

const LanguageContext = createContext();

const translations = {
  en: {
    home: "Home",
    golf: "Golf",
    wellness: "Wellness",
    inquire: "Inquire",
    reserve: "Reserve",
    settings: "Settings",
    workspaceLanguage: "Workspace Language",
    vietnamese: "Vietnamese",
    english: "English",
    confirmPreview: "Confirm preview",
    resetSection: "Reset section",
    revenue: "Revenue",
    expenses: "Expenses",
    transactions: "Transactions",
    customers: "Customers",
    reservations: "Reservations",
    inventory: "Inventory",
    analytics: "Analytics",
    dining: "Dining",
    finance: "Finance",
    save: "Save",
    cancel: "Cancel",
    search: "Search",
    status: "Status",
    actions: "Actions",
  },
  vi: {
    home: "Trang chủ",
    golf: "Golf",
    wellness: "Chăm sóc sức khỏe",
    inquire: "Liên hệ",
    reserve: "Đặt chỗ",
    settings: "Cài đặt",
    workspaceLanguage: "Ngôn ngữ hệ thống",
    vietnamese: "Tiếng Việt",
    english: "Tiếng Anh",
    confirmPreview: "Xác nhận xem trước",
    resetSection: "Đặt lại mục",
    revenue: "Doanh thu",
    expenses: "Chi phí",
    transactions: "Giao dịch",
    customers: "Khách hàng",
    reservations: "Đặt chỗ",
    inventory: "Kho hàng",
    analytics: "Phân tích",
    dining: "Ẩm thực",
    finance: "Tài chính",
    save: "Lưu",
    cancel: "Hủy",
    search: "Tìm kiếm",
    status: "Trạng thái",
    actions: "Thao tác",
  },
};

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(
    () => {
      const stored = localStorage.getItem("franci-language") || localStorage.getItem("franci-customer-language");
      return stored === "vi" ? "vi" : "en";
    }
  );

  useEffect(() => {
    localStorage.setItem("franci-language", language);
    localStorage.removeItem("franci-customer-language");
    document.documentElement.lang = language;
  }, [language]);

  const t = (key) =>
    translations[language]?.[key] ?? translations.en[key] ?? key;
  const text = (english, vietnamese) => language === "vi" ? vietnamese : english;
  const ui = (english) => language === "vi" ? (vietnameseUi[english] ?? english) : english;

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, text, ui }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
