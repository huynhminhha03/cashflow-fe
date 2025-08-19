import {
  Building2,
  LayoutDashboard,
  Users,
  CreditCard,
  TrendingUp,
  ArrowLeftRight,
  Receipt,
  Settings,
  LogOut,
  Coins
} from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { AuthService, type User } from '@/lib/auth';
import { useToast } from '@/hooks/use-toast';
import { useSidebar } from '@/components/ui/sidebar';
import { useTranslation } from '@/locales';

const getMenuItems = (t: (key: string) => string) => [
  {
    titleKey: "nav.dashboard",
    title: t("nav.dashboard"),
    url: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    titleKey: "nav.departments",
    title: t("nav.departments"),
    url: "/departments",
    icon: Building2,
  },
  {
    titleKey: "nav.budgetTypes",
    title: t("nav.budgetTypes"),
    url: "/budget-types",
    icon: CreditCard,
  },
  {
    titleKey: "nav.budgets",
    title: t("nav.budgets"),
    url: "/budgets",
    icon: TrendingUp,
  },
  {
    titleKey: "nav.cashFlowTypes",
    title: t("nav.cashFlowTypes"),
    url: "/cash-flow-types",
    icon: ArrowLeftRight,
  },
  {
    titleKey: "nav.cashFlows",
    title: t("nav.cashFlows"),
    url: "/cash-flows",
    icon: TrendingUp,
  },
  {
    titleKey: "nav.periods",
    title: t("nav.periods"),
    url: "/periods",
    icon: TrendingUp, // Use an existing icon as a placeholder
  },
  {
    titleKey: "nav.cashFlowTypeTargets",
    title: t("nav.cashFlowTypeTargets"),
    url: "/cash-flow-type-targets",
    icon: TrendingUp, // Use an existing icon as a placeholder
  },
  {
    titleKey: "nav.transactions",
    title: t("nav.transactions"),
    url: "/transactions",
    icon: Receipt,
  },
  {
    titleKey: "nav.currencies",
    title: t("nav.currencies"),
    url: "/currencies",
    icon: Coins,
  },
];

export function AppSidebar() {
  const { state, toggleSidebar } = useSidebar();
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t, language } = useTranslation();
  const currentPath = location.pathname;
  const user: User | null = AuthService.getUser();
  const collapsed = state === 'collapsed';

  console.log("Current language:", language);
  console.log("Translation function result:", t("nav.dashboard"));

  const menuItems = getMenuItems(t);

  const isActive = (path: string) => currentPath === path;

  const handleLogout = () => {
    AuthService.logout();
    toast({
      title: "Đăng xuất thành công",
      description: "Bạn đã đăng xuất khỏi hệ thống.",
    });
    navigate('/login');
  };

  return (
    <div className={`fixed left-0 top-0 ${collapsed ? "w-16" : "w-64"} transition-all duration-200 bg-card border-r border-border flex flex-col h-screen z-50`}>
      {/* Header */}
      <div className="border-b border-border">
        <div className="flex items-center gap-3 p-4">
          <div className="bg-primary p-2 rounded-lg flex-shrink-0">
            <Building2 className="h-5 w-5 text-primary-foreground" />
          </div>
          {!collapsed && (
            <div>
              <h2 className="font-semibold text-sm truncate whitespace-nowrap">Cash Flow</h2>
              <p className="text-xs text-muted-foreground truncate whitespace-nowrap">Management</p>
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto py-4">
        <div>
          {!collapsed && (
            <div className="px-3 pb-2">
              <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Menu chính</h3>
            </div>
          )}
          <div className="space-y-1 px-2">
            {menuItems.map((item) => {
              const isItemActive = isActive(item.url);
              return (
                <div key={item.titleKey} className="relative group">
                  <NavLink
                    to={item.url}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-md transition-all duration-200 w-full ${isItemActive
                      ? "bg-primary text-primary-foreground font-medium"
                      : "hover:bg-accent hover:text-accent-foreground text-foreground"
                      }`}
                  >
                    <item.icon className="h-4 w-4 flex-shrink-0" />
                    {!collapsed && (
                      <span className="truncate whitespace-nowrap">
                        {item.title}
                      </span>
                    )}
                  </NavLink>
                  {collapsed && (
                    <div className="absolute left-full ml-2 px-2 py-1 bg-popover text-popover-foreground text-sm rounded-md shadow-lg border opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-50 whitespace-nowrap">
                      {item.title}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-border">
        {user && (
          <div className="p-4 space-y-3">
            {!collapsed && (
              <div className="text-sm space-y-1">
                <p className="font-medium truncate">{user.fullName}</p>
                <p className="text-muted-foreground text-xs truncate">{user.email}</p>
                <p className="text-muted-foreground text-xs capitalize">{user.role}</p>
              </div>
            )}
            <div className="relative group">
              <Button
                variant="outline"
                size={collapsed ? "icon" : "sm"}
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2"
              >
                <LogOut className="h-4 w-4 flex-shrink-0" />
                {!collapsed && (
                  <span className="truncate">
                    {t('nav.logout')}
                  </span>
                )}
              </Button>
              {collapsed && (
                <div className="absolute left-full ml-2 px-2 py-1 bg-popover text-popover-foreground text-sm rounded-md shadow-lg border opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-50 whitespace-nowrap">
                  {t('nav.logout')}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}