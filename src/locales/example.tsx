// Ví dụ sử dụng hệ thống ngôn ngữ trong component
import { useTranslation } from '@/locales';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const ExampleComponent = () => {
    const { t } = useTranslation();

    return (
        <div className="space-y-4">
            <h1 className="text-2xl font-bold">{t('departments.title')}</h1>
            <p className="text-muted-foreground">{t('departments.subtitle')}</p>

            <div className="space-y-2">
                <Label htmlFor="name">{t('common.name')}</Label>
                <Input id="name" placeholder={t('departments.name')} />
            </div>

            <div className="space-y-2">
                <Label htmlFor="code">{t('common.code')}</Label>
                <Input id="code" placeholder={t('departments.code')} />
            </div>

            <div className="flex gap-2">
                <Button>{t('common.save')}</Button>
                <Button variant="outline">{t('common.cancel')}</Button>
            </div>
        </div>
    );
};

export default ExampleComponent;
