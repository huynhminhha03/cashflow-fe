# Hệ thống Đa ngôn ngữ (Internationalization - i18n)

Hệ thống đa ngôn ngữ này cho phép ứng dụng hỗ trợ nhiều ngôn ngữ khác nhau. Hiện tại hỗ trợ:
- **Tiếng Việt (vi)** - Ngôn ngữ mặc định
- **Tiếng Anh (en)**

## Cấu trúc Files

```
src/locales/
├── language.tsx    # File chính chứa logic đa ngôn ngữ
├── vi.ts          # Bản dịch tiếng Việt
├── en.ts          # Bản dịch tiếng Anh
├── index.ts        # Export các thành phần chính
├── example.tsx     # Ví dụ sử dụng
└── README.md       # Tài liệu hướng dẫn
```

## Cách sử dụng

### 1. Setup Provider (Đã được thêm vào App.tsx)

```tsx
import { LanguageProvider } from '@/locales';

const App = () => (
  <LanguageProvider defaultLanguage="vi">
    {/* Các component khác */}
  </LanguageProvider>
);
```

### 2. Sử dụng Translation trong Component

```tsx
import { useTranslation } from '@/locales';

const MyComponent = () => {
  const { t } = useTranslation();

  return (
    <div>
      <h1>{t('departments.title')}</h1>
      <p>{t('departments.subtitle')}</p>
      <button>{t('common.save')}</button>
    </div>
  );
};
```

### 3. Thêm Language Switcher

```tsx
import { LanguageSwitcher } from '@/locales';

const Header = () => (
  <div>
    <LanguageSwitcher />
  </div>
);
```

### 4. Sử dụng Hook useLanguage (Advanced)

```tsx
import { useLanguage } from '@/locales';

const AdvancedComponent = () => {
  const { language, setLanguage, t } = useLanguage();

  const handleLanguageChange = (newLang: 'vi' | 'en') => {
    setLanguage(newLang);
  };

  return (
    <div>
      <p>Current language: {language}</p>
      <p>{t('common.welcome')}</p>
    </div>
  );
};
```

## Thêm Translation Keys Mới

### 1. Thêm vào file vi.ts:

```tsx
// src/locales/vi.ts
export const vi = {
  // Existing keys...
  'newFeature.title': 'Tính năng mới',
  'newFeature.description': 'Mô tả tính năng mới',
};
```

### 2. Thêm vào file en.ts:

```tsx
// src/locales/en.ts
export const en = {
  // Existing keys...
  'newFeature.title': 'New Feature',
  'newFeature.description': 'New feature description',
};
```

### 3. Sử dụng key mới:

```tsx
const NewComponent = () => {
  const { t } = useTranslation();
  
  return (
    <div>
      <h1>{t('newFeature.title')}</h1>
      <p>{t('newFeature.description')}</p>
    </div>
  );
};
```

## Quy tắc đặt tên Keys

1. **Phân nhóm theo module**: `moduleName.keyName`
   - `departments.title`
   - `budgets.add`
   - `transactions.edit`

2. **Common keys**: Sử dụng prefix `common.` cho các từ chung
   - `common.save`
   - `common.cancel`
   - `common.delete`

3. **Navigation**: Sử dụng prefix `nav.`
   - `nav.dashboard`
   - `nav.settings`

4. **Authentication**: Sử dụng prefix `auth.`
   - `auth.login`
   - `auth.password`

5. **Errors**: Sử dụng prefix `error.`
   - `error.general`
   - `error.network`

## Features

### ✅ Đã implement
- Context Provider cho quản lý state ngôn ngữ
- Hook `useTranslation()` để dịch văn bản
- Hook `useLanguage()` để quản lý ngôn ngữ
- Component `LanguageSwitcher` để đổi ngôn ngữ
- Lưu trữ ngôn ngữ trong localStorage
- Fallback về tiếng Việt nếu không tìm thấy bản dịch
- Cấu trúc keys phân cấp (nested keys)

### 🔄 Có thể mở rộng
- Thêm ngôn ngữ mới (Nhật, Trung, Hàn...)
- Load translations từ API
- Lazy loading translations
- Pluralization rules
- Date/Number formatting theo locale
- RTL support

## Cách thêm ngôn ngữ mới

### 1. Tạo file ngôn ngữ mới (VD: ja.ts cho tiếng Nhật):
```tsx
// src/locales/ja.ts
export const ja = {
  'common.save': '保存',
  'common.cancel': 'キャンセル',
  // ... other translations
};
```

### 2. Thêm type Language:
```tsx
// src/locales/language.tsx
export type Language = 'vi' | 'en' | 'ja'; // Thêm 'ja'
```

### 3. Import và thêm vào translations:
```tsx
// src/locales/language.tsx
import { vi } from './vi';
import { en } from './en';
import { ja } from './ja'; // Import file mới

const translations = {
  vi,
  en,
  ja, // Thêm vào object
};
```

### 4. Export trong index.ts:
```tsx
// src/locales/index.ts
export { ja } from './ja';
```

### 5. Cập nhật LanguageSwitcher:
```tsx
<select value={language} onChange={(e) => setLanguage(e.target.value as Language)}>
  <option value="vi">Tiếng Việt</option>
  <option value="en">English</option>
  <option value="ja">日本語</option>
</select>
```

## Best Practices

1. **Luôn sử dụng keys thay vì hardcode text**
   ```tsx
   // ❌ Sai
   <button>Lưu</button>
   
   // ✅ Đúng
   <button>{t('common.save')}</button>
   ```

2. **Đặt tên keys có ý nghĩa và nhất quán**
   ```tsx
   // ❌ Sai
   'btn1': 'Save'
   'text_delete': 'Delete'
   
   // ✅ Đúng
   'common.save': 'Save'
   'common.delete': 'Delete'
   ```

3. **Nhóm keys theo chức năng**
   ```tsx
   // ✅ Đúng
   'user.profile.title': 'User Profile'
   'user.profile.edit': 'Edit Profile'
   'user.settings.title': 'User Settings'
   ```

4. **Kiểm tra console warnings** cho các keys bị thiếu

5. **Test với cả hai ngôn ngữ** để đảm bảo UI không bị vỡ layout

## Troubleshooting

### Lỗi "Translation not found"
- Kiểm tra key có đúng không
- Đảm bảo key tồn tại trong cả vi và en
- Xem console để biết key nào bị thiếu

### Component không re-render khi đổi ngôn ngữ
- Đảm bảo component sử dụng `useTranslation()` hoặc `useLanguage()`
- Kiểm tra component có được wrap bởi `LanguageProvider` không

### Language không được lưu
- Kiểm tra localStorage có hoạt động không
- Thử clear localStorage và test lại
