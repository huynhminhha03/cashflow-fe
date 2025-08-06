// Export tất cả các thành phần từ language.tsx
export {
    LanguageProvider,
    LanguageSwitcher,
    useLanguage,
    useTranslation,
    type Language,
} from './language';

// Export các file ngôn ngữ riêng biệt
export { vi } from './vi';
export { en } from './en';

// Export default provider
export { default } from './language';
