import { useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { SidebarProvider, SidebarTrigger, useSidebar } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/AppSidebar';
import { LanguageSwitcher, useTranslation } from '@/locales';
import { AuthService } from '@/lib/auth';

const LayoutContent = () => {
  const { state } = useSidebar();
  const sidebarWidth = state === 'collapsed' ? 'ml-16' : 'ml-64';
  const headerLeft = state === 'collapsed' ? 'left-16' : 'left-64';

  return (
    <div className="h-screen w-full bg-background overflow-hidden">
      <AppSidebar />
      <div className="flex flex-col h-full">
        <header className={`fixed top-0 ${headerLeft} right-0 h-14 flex items-center justify-between border-b border-border bg-card px-6 z-40 transition-all duration-200`}>
          <div className="flex items-center gap-4">
            <SidebarTrigger />
            <h1 className="font-semibold text-foreground">
              Hệ thống Quản lý Dòng tiền
            </h1>
          </div>
          <div className="flex items-center gap-4">
            {/* <LanguageSwitcher /> */}
            <div className="text-sm text-muted-foreground">
              {new Date().toLocaleDateString('vi-VN', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </div>
          </div>
        </header>
        <main className={`${sidebarWidth} mt-14 p-6 h-full overflow-auto transition-all duration-200`}>
          <Outlet />
        </main>
      </div>
    </div>
  );
};

const Layout = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  useEffect(() => {
    if (!AuthService.isAuthenticated()) {
      navigate('/login');
    }
  }, [navigate]);

  if (!AuthService.isAuthenticated()) {
    return null;
  }

  return (
    <SidebarProvider>
      <LayoutContent />
    </SidebarProvider>
  );
};

export default Layout;