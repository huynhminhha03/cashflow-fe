import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  DollarSign, 
  Building2, 
  FileText,
  Wallet,
  Loader2
} from 'lucide-react';
import { useTranslation } from '@/locales';
import { DashboardService, type DashboardOverview } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

const Dashboard = () => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const response = await DashboardService.getOverview();
        setOverview(response.data);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
        toast({
          title: t('error.loadData'),
          description: error instanceof Error ? error.message : t('error.loadData'),
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [toast]);

  const formatCurrency = (amount: string | number) => {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(numAmount);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('dashboard.title')}</h1>
          <p className="text-muted-foreground">
            {t('dashboard.subtitle')}
          </p>
        </div>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="flex items-center space-x-2">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span>{t('common.loading')}</span>
          </div>
        </div>
      </div>
    );
  }

  if (!overview) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('dashboard.title')}</h1>
          <p className="text-muted-foreground">
            {t('dashboard.subtitle')}
          </p>
        </div>
        <div className="flex items-center justify-center min-h-[400px]">
          <p className="text-muted-foreground">{t('common.noData')}</p>
        </div>
      </div>
    );
  }

  const overviewStats = [
    {
      title: t("dashboard.totalTransactions"),
      value: overview.overview.totalTransactions.toString(),
      description: t("dashboard.transactionsDescription"),
      icon: FileText,
      color: "text-blue-600"
    },
    {
      title: t("dashboard.totalRevenue"),
      value: formatCurrency(overview.overview.totalAmount),
      description: t("dashboard.totalValueDescription"),
      icon: DollarSign,
      color: "text-green-600"
    },
    {
      title: t("dashboard.activeDepartments"),
      value: overview.departmentStats.length.toString(),
      description: t("dashboard.activeDepartmentsDescription"),
      icon: Building2,
      color: "text-purple-600"
    },
    {
      title: t("dashboard.budgetTypes"),
      value: overview.budgetTypeStats.length.toString(),
      description: t("dashboard.budgetTypesDescription"),
      icon: Wallet,
      color: "text-orange-600"
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{t('dashboard.title')}</h1>
        <p className="text-muted-foreground">
          {t('dashboard.subtitle')}
        </p>
      </div>

      {/* Overview Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {overviewStats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <Card key={index}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {stat.title}
                </CardTitle>
                <Icon className={`h-4 w-4 ${stat.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
                <p className="text-xs text-muted-foreground">
                  {stat.description}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Department and Budget Stats */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Department Stats */}
        <Card>
          <CardHeader>
            <CardTitle>{t('dashboard.departmentStats.title')}</CardTitle>
            <CardDescription>
              {t('dashboard.departmentStats.description')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {overview.departmentStats.map((dept, index) => (
                <div key={dept['CashFlow.Department.id']} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                      index === 0 ? 'bg-blue-100 text-blue-700' :
                      index === 1 ? 'bg-purple-100 text-purple-700' :
                      index === 2 ? 'bg-green-100 text-green-700' :
                      index === 3 ? 'bg-yellow-100 text-yellow-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {index + 1}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{dept['CashFlow.Department.name']}</p>
                      <p className="text-xs text-muted-foreground">
                        {dept.transactionCount} {t('common.items')}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium">{formatCurrency(dept.totalAmount)}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Budget Stats */}
        <Card>
          <CardHeader>
            <CardTitle>{t('dashboard.budgetTypeStats.title')}</CardTitle>
            <CardDescription>
              {t('dashboard.budgetTypeStats.description')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {overview.budgetTypeStats.map((budget, index) => (
                <div key={budget['Budget.BudgetType.id']} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                      index === 0 ? 'bg-green-100 text-green-700' :
                      index === 1 ? 'bg-blue-100 text-blue-700' :
                      index === 2 ? 'bg-purple-100 text-purple-700' :
                      'bg-orange-100 text-orange-700'
                    }`}>
                      {index + 1}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{budget['Budget.BudgetType.name']}</p>
                      <p className="text-xs text-muted-foreground">
                        {budget.transactionCount} {t('common.items')}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium">{formatCurrency(budget.totalAmount)}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
