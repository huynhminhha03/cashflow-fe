import { createContext, useContext, useState, ReactNode } from 'react';
import { vi } from './vi';
import { en } from './en';

// Định nghĩa các ngôn ngữ hỗ trợ
export type Language = 'vi' | 'en';

// Interface cho context ngôn ngữ
interface LanguageContextType {
    language: Language;
    setLanguage: (lang: Language) => void;
    t: (key: string) => string;
}

// Tạo context
const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

// Định nghĩa các chuỗi ngôn ngữ - import từ các file riêng biệt
const translations = {
    vi,
    en,
};

// Hook để sử dụng context ngôn ngữ
export const useLanguage = (): LanguageContextType => {
    const context = useContext(LanguageContext);
    if (!context) {
        throw new Error('useLanguage must be used within a LanguageProvider');
    }
    return context;
};

// Component Provider cho ngôn ngữ
interface LanguageProviderProps {
    children: ReactNode;
    defaultLanguage?: Language;
}

export const LanguageProvider = ({
    children,
    defaultLanguage = 'vi'
}: LanguageProviderProps) => {
    // Lấy ngôn ngữ từ localStorage hoặc sử dụng mặc định
    const [language, setLanguageState] = useState<Language>(() => {
        const stored = localStorage.getItem('language');
        return (stored as Language) || defaultLanguage;
    });

    // Hàm đổi ngôn ngữ
    const setLanguage = (lang: Language) => {
        setLanguageState(lang);
        localStorage.setItem('language', lang);
    };

    // Hàm dịch văn bản
    const t = (key: string): string => {
        // Vì translations là flat object với keys như 'nav.dashboard'
        // Ta truy cập trực tiếp thay vì split và loop
        const translation = translations[language][key];

        if (translation) {
            return translation;
        }

        // Fallback to Vietnamese if not found
        const fallback = translations.vi[key];
        if (fallback) {
            console.warn(`Translation not found for key: ${key} in language: ${language}, using Vietnamese fallback`);
            return fallback;
        }

        console.warn(`Translation not found for key: ${key} in any language`);
        return key;
    };

    const value: LanguageContextType = {
        language,
        setLanguage,
        t,
    };

    return (
        <LanguageContext.Provider value={value}>
            {children}
        </LanguageContext.Provider>
    );
};

// Component chuyển đổi ngôn ngữ
export const LanguageSwitcher = ({ className }: { className?: string }) => {
    const { language, setLanguage } = useLanguage();

    return (
        <div className={className}>
            <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as Language)}
                className="px-2 py-1 border rounded bg-background text-foreground"
            >
                <option value="vi">Tiếng Việt</option>
                <option value="en">English</option>
            </select>
        </div>
    );
};

// Hook để dịch nhanh
export const useTranslation = () => {
    const { t, language } = useLanguage();
    return { t, language };
};

export default LanguageProvider;
