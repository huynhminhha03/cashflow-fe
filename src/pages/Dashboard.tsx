import React, { useState, useEffect } from 'react';
import { PeriodService } from '@/lib/api';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, DollarSign, Building2, FileText, Wallet, ChevronDown, ChevronRight } from 'lucide-react';
import { useTranslation } from '@/locales';
import { DashboardService, DepartmentService, BudgetTypeService, CashFlowTypeService, type DashboardOverview, type Department, type BudgetType, type CashFlowType, type TrendData } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import Filter from '@/components/ui/filter';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { link } from 'fs';
import { useNavigate } from 'react-router-dom';
import TransactionDialog from '@/components/transaction/transactionDialog';
import { DragDropContext, Droppable, Draggable, DropResult } from 'react-beautiful-dnd';


const Dashboard = () => {
  const navigate = useNavigate();

  // TransactionDialog state
  const [isTransactionDialogOpen, setIsTransactionDialogOpen] = useState(false);
  const [transactionDialogFilters, setTransactionDialogFilters] = useState<Record<string, any>>({});

  // ...existing code...
  // Lấy tất cả dữ liệu khi vào trang lần đầu
  useEffect(() => {
    // Gọi tất cả các API cần thiết
    const fetchAll = async () => {
      setLoadingOverview(true);
      setLoadingTrend(true);
      setLoadingCashFlow(true);
      setLoadingDepartments(true);
      setLoadingBudget(true);
      setLoadingStatsByCL(true);
      try {
        // Helper loại bỏ các trường rỗng/undefined
        const filterParams = (params) => {
          const result = {};
          Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && value !== '') {
              result[key] = value;
            }
          });
          return result;
        };
        const [overviewRes, deptRes, budgetTypeRes, cashFlowTypeRes, topDeptRes, budgetUtilRes, statsByCLRes] = await Promise.all([
          DashboardService.getOverview(filterParams({ start_date: '', end_date: '' })),
          DepartmentService.getAll(),
          BudgetTypeService.getAll(),
          CashFlowTypeService.getAll(),
          DashboardService.getTopDepartments(filterParams({ start_date: '', end_date: '', limit: 10 })),
          DashboardService.getBudgetUtilization(filterParams({ start_date: '', end_date: '' })),
          DashboardService.getTransactionStatsByCashFlow({})
        ]);
        setOverview(overviewRes.data);
        setDepartments(Array.isArray(deptRes.data.departments) ? deptRes.data.departments : []);
        setBudgetTypes(Array.isArray(budgetTypeRes.data.budgetTypes) ? budgetTypeRes.data.budgetTypes : []);
        setCashFlowTypes(Array.isArray(cashFlowTypeRes.data.cashFlowTypes) ? cashFlowTypeRes.data.cashFlowTypes : []);
        setTopDepartments(topDeptRes.data.topDepartments || []);
        setBudgetUtilization(budgetUtilRes.data.budgetUtilization || []);
        setTransactionStatsByCL(statsByCLRes.data.cashFlowTypeStats || []);
      } catch (error) {
        toast({
          title: t('error.loadData'),
          description: error instanceof Error ? error.message : t('error.loadData'),
          variant: 'destructive',
        });
      } finally {
        setLoadingOverview(false);
        setLoadingTrend(false);
        setLoadingCashFlow(false);
        setLoadingDepartments(false);
        setLoadingBudget(false);
        setLoadingStatsByCL(false);
      }
    };
    fetchAll();
  }, []);
  // Phân trang cho transactionTrends
  const [trendPage, setTrendPage] = useState(1);
  const [trendItemsPerPage, setTrendItemsPerPage] = useState(10);
  const trendPageSize = trendItemsPerPage;
  const { t } = useTranslation();
  const { toast } = useToast();

  // State cho các filter và dữ liệu
  const [departments, setDepartments] = useState<Department[]>([]);
  const [budgetTypes, setBudgetTypes] = useState<BudgetType[]>([]);
  const [cashFlowTypes, setCashFlowTypes] = useState<CashFlowType[]>([]);
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  // Loading state cho từng module
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [loadingTrend, setLoadingTrend] = useState(false);
  const [loadingCashFlow, setLoadingCashFlow] = useState(false);
  const [loadingDepartments, setLoadingDepartments] = useState(false);
  const [loadingBudget, setLoadingBudget] = useState(false);
  const [loadingStatsByCL, setLoadingStatsByCL] = useState(false);
  const [transactionTrends, setTransactionTrends] = useState<TrendData[]>([]);
  const [cashFlowStats, setCashFlowStats] = useState<any[]>([]);
  const [topDepartments, setTopDepartments] = useState<any[]>([]);
  const [budgetUtilization, setBudgetUtilization] = useState<any[]>([]);
  const [transactionStatsByCL, setTransactionStatsByCL] = useState<any[]>([]);
  // Track collapsed state for root rows in statsByCL (keyed by id or index)
  const [collapsedRoots, setCollapsedRoots] = useState<Record<string, boolean>>({});

  const toggleRootCollapsed = (key: string) => {
    setCollapsedRoots(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Generic toggle for any collapsible row (root or child)
  const toggleChildCollapsed = (key: string) => {
    setCollapsedRoots(prev => ({ ...prev, [key]: !prev[key] }));
  };
  // Phân trang cho các bảng từng tab
  // Cashflow tab
  const [cfStatsPage, setCfStatsPage] = useState(1);
  const [cfStatsItemsPerPage, setCfStatsItemsPerPage] = useState(10);
  const cfStatsPageSize = cfStatsItemsPerPage;
  const totalCfStatsPages = Math.ceil(cashFlowStats.length / cfStatsPageSize);
  const pagedCfStats = cashFlowStats.slice((cfStatsPage - 1) * cfStatsPageSize, cfStatsPage * cfStatsPageSize);

  // Departments tab
  const [deptPage, setDeptPage] = useState(1);
  const [deptItemsPerPage, setDeptItemsPerPage] = useState(10);
  const deptPageSize = deptItemsPerPage;
  const totalDeptPages = Math.ceil(topDepartments.length / deptPageSize);
  const pagedDepartments = topDepartments.slice((deptPage - 1) * deptPageSize, deptPage * deptPageSize);

  // Budget tab
  const [budgetPage, setBudgetPage] = useState(1);
  const [budgetItemsPerPage, setBudgetItemsPerPage] = useState(10);
  const budgetPageSize = budgetItemsPerPage;
  const totalBudgetPages = Math.ceil(budgetUtilization.length / budgetPageSize);
  const pagedBudget = budgetUtilization.slice((budgetPage - 1) * budgetPageSize, budgetPage * budgetPageSize);

  // StatsByCL tab - removed pagination, show all items with scroll
  // Tính toán phân trang sau khi transactionTrends đã được khai báo
  const totalTrendPages = Math.ceil(transactionTrends.length / trendPageSize);
  const pagedTrends = transactionTrends.slice((trendPage - 1) * trendPageSize, trendPage * trendPageSize);

  // Filter state
  const [overviewFilter, setOverviewFilter] = useState({ start_date: '', end_date: '' });
  const [trendFilter, setTrendFilter] = useState({ start_date: '', end_date: '', period_id: 'all', deparment_id: '' });
  const [cashFLStatsFilter, setCashFLStatsFilter] = useState({ start_date: '', end_date: '', deparment_id: '' });
  const [topDepartmentsFilter, setTopDepartmentsFilter] = useState({ start_date: '', end_date: '', limit: '10' });
  const [budgetUtilizationFilter, setBudgetUtilizationFilter] = useState({ start_date: '', end_date: '', budget_type_id: '' });
  const [tranStatsByCLFilter, setTranStatsByCLFilter] = useState({ start_date: '', end_date: '', deparment_id: '', cash_flow_type_id: '' });

  // Drag and drop handler for statsByCL
  const handleStatsByCLDragEnd = (result: DropResult) => {
    if (!result.destination) {
      return;
    }

    const items = Array.from(transactionStatsByCL);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    setTransactionStatsByCL(items);
  };

  // Fetch departments
  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const res = await DepartmentService.getAll();
        setDepartments(Array.isArray(res.data.departments) ? res.data.departments : []);
      } catch (err) {
        setDepartments([]);
      }
    };
    fetchDepartments();
  }, []);

  // Fetch budget types
  useEffect(() => {
    const fetchBudgetTypes = async () => {
      try {
        const res = await BudgetTypeService.getAll();
        setBudgetTypes(Array.isArray(res.data.budgetTypes) ? res.data.budgetTypes : []);
      } catch (err) {
        setBudgetTypes([]);
      }
    };
    fetchBudgetTypes();
  }, []);

  // Fetch cash flow types
  useEffect(() => {
    const fetchCashFlowTypes = async () => {
      try {
        const res = await CashFlowTypeService.getAll();
        setCashFlowTypes(Array.isArray(res.data.cashFlowTypes) ? res.data.cashFlowTypes : []);
      } catch (err) {
        setCashFlowTypes([]);
      }
    };
    fetchCashFlowTypes();
  }, []);

  // Filter options
  const departmentOptions = departments.map(d => ({ value: d.id.toString(), label: d.name }));
  const budgetTypeOptions = budgetTypes.map(b => ({ value: b.id.toString(), label: b.name }));
  const cashFlowTypeOptions = cashFlowTypes.map(c => ({ value: c.id.toString(), label: c.name }));

  // Periods state and fetch
  const [periods, setPeriods] = useState<any[]>([]);
  const [filterPeriodSearch, setFilterPeriodSearch] = useState('');
  useEffect(() => {
    const fetchPeriods = async () => {
      try {
        // Thay bằng PeriodService.getAll nếu có
        const response = await PeriodService.getAll({ limit: 100 });
        if (response.success) {
          const periodData = response.data.periods || [];
          setPeriods(Array.isArray(periodData) ? periodData : []);
        }
      } catch (error) {
        setPeriods([]);
      }
    };
    fetchPeriods();
  }, []);

  // Period options for select
  const periodOptions = [
    { value: 'all', label: 'Tất cả kỳ' },
    ...periods
      .filter(p =>
        !filterPeriodSearch ||
        (p.name && p.name.toLowerCase().includes(filterPeriodSearch.toLowerCase())) ||
        (p.code && p.code.toLowerCase().includes(filterPeriodSearch.toLowerCase()))
      )
      .map(p => ({ value: p.id.toString(), label: p.code ? `${p.name} (${p.code})` : p.name }))
  ];

  // Helper for filter onChange
  function handleFilterChange<T>(setter: React.Dispatch<React.SetStateAction<T>>) {
    return (values: Record<string, string>) => setter(prev => ({ ...prev, ...values }));
  }

  // Helper function to open transaction dialog with filters
  const openTransactionDialog = (additionalParams: Record<string, any> = {}) => {
    // Collect all filters from different dashboard sections
    const allFilters = [overviewFilter, trendFilter, cashFLStatsFilter, topDepartmentsFilter, budgetUtilizationFilter, tranStatsByCLFilter];

    // Merge filters, with later filters overriding earlier ones if they have values
    const currentFilters: Record<string, string> = {};
    allFilters.forEach(filter => {
      Object.entries(filter).forEach(([key, value]) => {
        if (value && value !== '' && value !== 'all') {
          currentFilters[key] = value as string;
        }
      });
    });

    console.log('openTransactionDialog called with:', additionalParams);
    console.log('All dashboard filters merged:', currentFilters);

    // Merge current filters with additional parameters
    const finalFilters = {
      ...currentFilters,
      ...additionalParams
    };

    console.log('Final dialog filters:', finalFilters);

    setTransactionDialogFilters(finalFilters);
    setIsTransactionDialogOpen(true);
  };

  // Filter fields (fix type)
  const overviewFields = [
    { type: "date" as const, name: "start_date", label: "Từ ngày" },
    { type: "date" as const, name: "end_date", label: "Đến ngày" },
  ];
  const trendFields = [
    {
      type: "select" as const,
      name: "period_id",
      label: "Kỳ",
      options: periodOptions,
      render: ({ value, onChange }) => (
        <div className="grid gap-2">
          <Label htmlFor="filter_period">Kỳ</Label>
          <Select value={value} onValueChange={onChange}>
            <SelectTrigger>
              <SelectValue placeholder="Tất cả kỳ" />
            </SelectTrigger>
            <SelectContent>
              <div className="px-2 py-1">
                <Input
                  placeholder="Tìm kiếm kỳ..."
                  value={filterPeriodSearch}
                  onChange={e => setFilterPeriodSearch(e.target.value)}
                  onKeyDown={e => e.stopPropagation()}
                  onClick={e => e.stopPropagation()}
                  className="h-8"
                />
              </div>
              {periodOptions.map(opt => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )
    },
    { type: "date" as const, name: "start_date", label: "Từ ngày" },
    { type: "date" as const, name: "end_date", label: "Đến ngày" },
    { type: "select" as const, name: "deparment_id", label: "Phòng ban", options: departmentOptions },
  ];
  const cashFLStatsFields = [
    { type: "date" as const, name: "start_date", label: "Từ ngày" },
    { type: "date" as const, name: "end_date", label: "Đến ngày" },
    { type: "select" as const, name: "deparment_id", label: "Phòng ban", options: departmentOptions },
  ];
  const topDepartmentsFields = [
    { type: "date" as const, name: "start_date", label: "Từ ngày" },
    { type: "date" as const, name: "end_date", label: "Đến ngày" },
    { type: "text" as const, name: "limit", label: "Số lượng" },
  ];
  const budgetUtilizationFields = [
    { type: "date" as const, name: "start_date", label: "Từ ngày" },
    { type: "date" as const, name: "end_date", label: "Đến ngày" },
    { type: "select" as const, name: "budget_type_id", label: "Loại ngân sách", options: budgetTypeOptions },
  ];
  const tranStatsByCLFields = [
    { type: "date" as const, name: "start_date", label: "Từ ngày" },
    { type: "date" as const, name: "end_date", label: "Đến ngày" },
    { type: "select" as const, name: "deparment_id", label: "Phòng ban", options: departmentOptions },
    { type: "select" as const, name: "cash_flow_type_id", label: "Loại dòng tiền", options: cashFlowTypeOptions },
  ];

  // Fetch Overview Data
  useEffect(() => {
    const fetchOverViewData = async () => {
      try {
        setLoadingOverview(true);
        const response = await DashboardService.getOverview({
          start_date: overviewFilter.start_date,
          end_date: overviewFilter.end_date,
        });
        setOverview(response.data);
      } catch (error) {
        toast({
          title: t('error.loadData'),
          description: error instanceof Error ? error.message : t('error.loadData'),
          variant: 'destructive',
        });
      } finally {
        setLoadingOverview(false);
      }
    };
    fetchOverViewData();
  }, [toast, t, overviewFilter.start_date, overviewFilter.end_date]);

  // Fetch Transaction Trend Data
  useEffect(() => {
    const fetchTrendData = async () => {
      try {
        setLoadingTrend(true);

        const response = await DashboardService.getTransactionTrends({
          start_date: trendFilter.start_date,
          end_date: trendFilter.end_date,
          period_id: trendFilter.period_id && trendFilter.period_id !== 'all' ? Number(trendFilter.period_id) : undefined,
          deparment_id: trendFilter.deparment_id ? Number(trendFilter.deparment_id) : undefined,
        } as any);
        setTransactionTrends(response.data.trends || []);
        console.log('Transaction Trends:', response.data.trends);
      } catch (error) {
        toast({
          title: t('error.loadData'),
          description: error instanceof Error ? error.message : t('error.loadData'),
          variant: 'destructive',
        });
      } finally {
        setLoadingTrend(false);
      }
    };
    fetchTrendData();
  }, [toast, t, trendFilter.start_date, trendFilter.end_date, trendFilter.period_id, trendFilter.deparment_id]);

  // Fetch CashFlow Stats
  useEffect(() => {
    const fetchCashFlowStats = async () => {
      try {
        setLoadingCashFlow(true);
        const response = await DashboardService.getCashFlowStatsByType({
          start_date: cashFLStatsFilter.start_date,
          end_date: cashFLStatsFilter.end_date,
          deparment_id: cashFLStatsFilter.deparment_id ? Number(cashFLStatsFilter.deparment_id) : undefined,
        });
        setCashFlowStats(response.data.cashFlowTypeStats || []);
        console.log('Cash Flow Stats:', response.data.cashFlowTypeStats);
      } catch (error) {
        toast({
          title: t('error.loadData'),
          description: error instanceof Error ? error.message : t('error.loadData'),
          variant: 'destructive',
        });
      } finally {
        setLoadingCashFlow(false);
      }
    };
    fetchCashFlowStats();
  }, [toast, t, cashFLStatsFilter.start_date, cashFLStatsFilter.end_date, cashFLStatsFilter.deparment_id]);

  // Fetch Top Departments
  useEffect(() => {
    const fetchTopDepartments = async () => {
      try {
        setLoadingDepartments(true);
        const response = await DashboardService.getTopDepartments({
          start_date: topDepartmentsFilter.start_date,
          end_date: topDepartmentsFilter.end_date,
          limit: topDepartmentsFilter.limit ? Number(topDepartmentsFilter.limit) : undefined,
        });
        setTopDepartments(response.data.topDepartments || []);
      } catch (error) {
        toast({
          title: t('error.loadData'),
          description: error instanceof Error ? error.message : t('error.loadData'),
          variant: 'destructive',
        });
      } finally {
        setLoadingDepartments(false);
      }
    };
    fetchTopDepartments();
  }, [toast, t, topDepartmentsFilter.start_date, topDepartmentsFilter.end_date, topDepartmentsFilter.limit]);

  // Fetch Budget Utilization  
  useEffect(() => {
    const fetchBudgetUtilization = async () => {
      try {
        setLoadingBudget(true);
        const response = await DashboardService.getBudgetUtilization({
          start_date: budgetUtilizationFilter.start_date,
          end_date: budgetUtilizationFilter.end_date,
          budget_type_id: budgetUtilizationFilter.budget_type_id ? Number(budgetUtilizationFilter.budget_type_id) : undefined,
        });
        setBudgetUtilization(response.data.budgetUtilization || []);
      } catch (error) {
        toast({
          title: t('error.loadData'),
          description: error instanceof Error ? error.message : t('error.loadData'),
          variant: 'destructive',
        });
      } finally {
        setLoadingBudget(false);
      }
    };
    fetchBudgetUtilization();
  }, [toast, t, budgetUtilizationFilter.start_date, budgetUtilizationFilter.end_date, budgetUtilizationFilter.budget_type_id]);

  // Fetch Transaction Stats By CashFlow
  useEffect(() => {
    const fetchTransactionStatsByCL = async () => {
      try {
        setLoadingStatsByCL(true);
        const response = await DashboardService.getTransactionStatsByCashFlow({
          start_date: tranStatsByCLFilter.start_date,
          end_date: tranStatsByCLFilter.end_date,
          deparment_id: tranStatsByCLFilter.deparment_id ? Number(tranStatsByCLFilter.deparment_id) : undefined,
          cash_flow_type_id: tranStatsByCLFilter.cash_flow_type_id ? Number(tranStatsByCLFilter.cash_flow_type_id) : undefined,
        });
        setTransactionStatsByCL(response.data.cashFlowTypeStats || []);
      } catch (error) {
        toast({
          title: t('error.loadData'),
          description: error instanceof Error ? error.message : t('error.loadData'),
          variant: 'destructive',
        });
      } finally {
        setLoadingStatsByCL(false);
      }
    };
    fetchTransactionStatsByCL();
  }, [toast, t, tranStatsByCLFilter.start_date, tranStatsByCLFilter.end_date, tranStatsByCLFilter.deparment_id, tranStatsByCLFilter.cash_flow_type_id]);

  // Format Currency
  const formatCurrency = (amount: string | number) => {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(numAmount);
  };

  // State cho phân trang cashFlowTypeStats
  // ...existing code...

  let dashboardContent;
  if (loadingOverview) {
    dashboardContent = (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('dashboard.title')}</h1>
          <p className="text-muted-foreground">{t('dashboard.subtitle')}</p>
        </div>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="flex items-center space-x-2">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span>{t('common.loading')}</span>
          </div>
        </div>
      </div>
    );
  } else if (!overview) {
    dashboardContent = (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('dashboard.title')}</h1>
          <p className="text-muted-foreground">{t('dashboard.subtitle')}</p>
        </div>
        <div className="flex items-center justify-center min-h-[400px]">
          <p className="text-muted-foreground">{t('common.noData')}</p>
        </div>
      </div>
    );
  }

  // Stats cards
  const overviewStats = overview ? [
    {
      title: t('dashboard.totalTransactions'),
      value: overview.overview.totalTransactions.toString(),
      description: t('dashboard.transactionsDescription'),
      icon: FileText,
      color: 'text-blue-600',
      onClick: () => openTransactionDialog()
    },
    {
      title: t('dashboard.totalRevenue'),
      value: formatCurrency(overview.overview.totalAmount),
      description: t('dashboard.totalValueDescription'),
      icon: DollarSign,
      color: 'text-green-600',
      onClick: () => openTransactionDialog()
    },
    {
      title: t('dashboard.activeDepartments'),
      value: overview.departmentStats.length.toString(),
      description: t('dashboard.activeDepartmentsDescription'),
      icon: Building2,
      color: 'text-purple-600',
      onClick: () => navigate("/departments")
    },
    {
      title: t('dashboard.budgetTypes'),
      value: overview.budgetTypeStats.length.toString(),
      description: t('dashboard.budgetTypesDescription'),
      icon: Wallet,
      color: 'text-orange-600',
      onClick: () => navigate("/budget-types")
    },
  ] : [];

  const tabList = [
    { key: 'trend', label: 'Xu hướng giao dịch trong tháng' },
    { key: 'cashflow', label: 'Thống kê dòng tiền theo loại' },
    { key: 'departments', label: 'Phòng ban nổi bật' },
    { key: 'budget', label: 'Hiệu suất sử dụng ngân sách' },
    { key: 'statsByCL', label: 'Thống kê giao dịch theo dòng tiền' },
  ];
  const [activeTab, setActiveTab] = useState('trend');

  return dashboardContent || (
    <div className="space-y-8 px-4 py-6 max-w-screen-xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 mb-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-1">{t('dashboard.title')}</h1>
          <p className="text-muted-foreground text-base">{t('dashboard.subtitle')}</p>
        </div>
        <div className="mt-2 md:mt-0">
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col text-sm">
              <span className="text-xs text-muted-foreground">Từ ngày</span>
              <Input type="date" value={overviewFilter.start_date || ''} onChange={e => {
                const start = e.target.value;
                setOverviewFilter(prev => ({ ...prev, start_date: start }));
                setTrendFilter(prev => ({ ...prev, start_date: start }));
                setCashFLStatsFilter(prev => ({ ...prev, start_date: start }));
                setTopDepartmentsFilter(prev => ({ ...prev, start_date: start }));
                setBudgetUtilizationFilter(prev => ({ ...prev, start_date: start }));
                setTranStatsByCLFilter(prev => ({ ...prev, start_date: start }));
              }} />
            </label>
            <label className="flex flex-col text-sm">
              <span className="text-xs text-muted-foreground">Đến ngày</span>
              <Input type="date" value={overviewFilter.end_date || ''} onChange={e => {
                const end = e.target.value;
                setOverviewFilter(prev => ({ ...prev, end_date: end }));
                setTrendFilter(prev => ({ ...prev, end_date: end }));
                setCashFLStatsFilter(prev => ({ ...prev, end_date: end }));
                setTopDepartmentsFilter(prev => ({ ...prev, end_date: end }));
                setBudgetUtilizationFilter(prev => ({ ...prev, end_date: end }));
                setTranStatsByCLFilter(prev => ({ ...prev, end_date: end }));
              }} />
            </label>
          </div>
        </div>
      </div>
      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {overviewStats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <Card key={index}
              className="shadow-sm border border-border/60 cursor-pointer hover:shadow-md hover:border-primary transition"
              onClick={() => stat.onClick && stat.onClick()}
              tabIndex={0}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  stat.onClick && stat.onClick();
                }
              }}
              role="button"
              aria-label={stat.title}>
              <CardHeader className="flex flex-row items-center justify-between pb-1">
                <CardTitle className="text-sm font-semibold">{stat.title}</CardTitle>
                <Icon className={`h-5 w-5 ${stat.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold mb-1">{stat.value}</div>
                <p className="text-xs text-muted-foreground">{stat.description}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>
      {/* Department and Budget Stats */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Department Stats */}
        <section>
          <h2 className="text-lg font-semibold mb-2">{t('dashboard.departmentStats.title')}</h2>
          <Card className="border border-border/60">
            <CardContent className="p-4">
              <div className="space-y-4">
                {overview && overview.departmentStats.map((dept, index) => (
                  <div key={dept['CashFlow.Department.id']}
                    className="flex items-center justify-between cursor-pointer hover:bg-accent/40 rounded transition"
                    onClick={() => openTransactionDialog({ deparment_id: dept['CashFlow.Department.id'] })}
                    tabIndex={0}
                    onKeyDown={e => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        openTransactionDialog({ deparment_id: dept['CashFlow.Department.id'] });
                      }
                    }}
                    role="button"
                    aria-label={dept['CashFlow.Department.name']}>
                    <div className="flex items-center space-x-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${index === 0 ? 'bg-blue-100 text-blue-700' :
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
        </section>
        {/* Budget Stats */}
        <section>
          <h2 className="text-lg font-semibold mb-2">{t('dashboard.budgetTypeStats.title')}</h2>
          <Card className="border border-border/60">
            <CardContent className="p-4">
              <div className="space-y-4">
                {overview && overview.budgetTypeStats.map((budget, index) => (
                  <div key={budget['Budget.BudgetType.id']}
                    className="flex items-center justify-between cursor-pointer hover:bg-accent/40 rounded transition"
                    onClick={() => openTransactionDialog({ budget_type_id: budget['Budget.BudgetType.id'] })}
                    tabIndex={0}
                    onKeyDown={e => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        openTransactionDialog({ budget_type_id: budget['Budget.BudgetType.id'] });
                      }
                    }}
                    role="button"
                    aria-label={budget['Budget.BudgetType.name']}>
                    <div className="flex items-center space-x-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${index === 0 ? 'bg-green-100 text-green-700' :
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
        </section>
      </div>
      {/* Tabs */}
      <div className="mb-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="flex gap-2">
            {tabList.map(tab => (
              <TabsTrigger
                key={tab.key}
                value={tab.key}
                className="flex-1 px-4 py-2 rounded-md data-[state=active]:bg-primary data-[state=active]:text-white"
              >
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="trend">
            <section className="mb-8">
              <div className="mb-2">
                <h2 className="text-lg font-semibold">{t('dashboard.monthlyTrend')}</h2>
              </div>
              <div className="mb-4">
                <Filter fields={trendFields} values={trendFilter} onChange={handleFilterChange(setTrendFilter)} />
              </div>
              <Card className="border border-border/60">
                <CardContent className="p-4">
                  {loadingTrend ? (
                    <div className="flex items-center space-x-2"><Loader2 className="h-5 w-5 animate-spin" /><span>{t('common.loading')}</span></div>
                  ) : transactionTrends.length === 0 ? (
                    <div className="text-muted-foreground">{t('common.noData')}</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-gray-50">
                            <TableHead className="text-left font-semibold">Kỳ</TableHead>
                            <TableHead className="text-right font-semibold">Số tiền</TableHead>
                            <TableHead className="text-right font-semibold">Số giao dịch</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {pagedTrends.map((trend, idx) => (
                            <TableRow key={idx + (trendPage - 1) * trendPageSize}
                              className="cursor-pointer hover:bg-accent/40 transition"
                              onClick={() => openTransactionDialog()}
                              tabIndex={0}
                              onKeyDown={e => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  openTransactionDialog();
                                }
                              }}
                              role="button"
                              aria-label={`Giao dịch kỳ ${trend.period}`}>
                              <TableCell className="font-medium">{trend.period}</TableCell>
                              <TableCell className="text-right text-green-700">{formatCurrency(trend.totalAmount)}</TableCell>
                              <TableCell className="text-right">{trend.transactionCount} {t('common.items')}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                      {/* Pagination */}
                      {totalTrendPages > 1 && (
                        <div className="flex flex-col items-center gap-2 mt-3">
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-muted-foreground">Số giao dịch hiển thị:</span>
                            {/* <Select value={String(trendItemsPerPage)} onValueChange={(v) => setTrendItemsPerPage(parseInt(v))}>
                              <SelectTrigger><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="10">10</SelectItem>
                                <SelectItem value="20">20</SelectItem>
                                <SelectItem value="50">50</SelectItem>
                                <SelectItem value="100">100</SelectItem>
                              </SelectContent>
                            </Select> */}
                            <Input className="w-20" value={String(trendItemsPerPage)} onChange={e => {
                              const raw = e.target.value.replace(/[^0-9]/g, '');
                              setTrendItemsPerPage(raw === '' ? 1 : parseInt(raw));
                            }} inputMode="numeric" />
                          </div>
                          <div className="flex justify-center items-center gap-2">
                            <button
                              className="px-2 py-1 border rounded disabled:opacity-50"
                              onClick={() => setTrendPage(p => Math.max(1, p - 1))}
                              disabled={trendPage === 1}
                            >
                              &lt;
                            </button>
                            <input
                              type="number"
                              min={1}
                              max={totalTrendPages}
                              className="px-2 py-1 border rounded text-sm w-16 text-center bg-white"
                              value={trendPage}
                              onChange={e => {
                                let val = Number(e.target.value);
                                if (isNaN(val)) val = 1;
                                if (val < 1) val = 1;
                                if (val > totalTrendPages) val = totalTrendPages;
                                setTrendPage(val);
                              }}
                            />
                            <span className="text-sm">/ {totalTrendPages}</span>
                            <button
                              className="px-2 py-1 border rounded disabled:opacity-50"
                              onClick={() => setTrendPage(p => Math.min(totalTrendPages, p + 1))}
                              disabled={trendPage === totalTrendPages}
                            >
                              &gt;
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </section>
          </TabsContent>
          <TabsContent value="cashflow">
            <section className="mb-8">
              <div className="mb-2">
                <h2 className="text-lg font-semibold">Thống kê dòng tiền theo loại</h2>
              </div>
              <div className="mb-4">
                <Filter fields={cashFLStatsFields} values={cashFLStatsFilter} onChange={handleFilterChange(setCashFLStatsFilter)} />
              </div>
              <Card className="border border-border/60">
                <CardContent className="p-4">
                  {loadingCashFlow ? (
                    <div className="flex items-center space-x-2"><Loader2 className="h-5 w-5 animate-spin" /><span>{t('common.loading')}</span></div>
                  ) : cashFlowStats.length === 0 ? (
                    <div className="text-muted-foreground">{t('common.noData')}</div>
                  ) : (
                    <>
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-gray-50">
                            <TableHead className="text-left font-semibold">Tên loại dòng tiền</TableHead>
                            <TableHead className="text-right font-semibold">Số tiền</TableHead>
                            <TableHead className="text-right font-semibold">Số giao dịch</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {pagedCfStats.map(root => [
                            <TableRow key={root.id}
                              className="cursor-pointer hover:bg-accent/40 transition"
                              onClick={() => openTransactionDialog({ cash_flow_type_id: root.id })}
                              tabIndex={0}
                              onKeyDown={e => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  openTransactionDialog({ cash_flow_type_id: root.id });
                                }
                              }}
                              role="button"
                              aria-label={root.name}>
                              <TableCell className="font-medium">
                                {root.name} <span className="text-xs text-muted-foreground">({root.code})</span>
                              </TableCell>
                              <TableCell className="text-right text-blue-700">{formatCurrency(root.totalAmount)}</TableCell>
                              <TableCell className="text-right">{root.transactionCount} {t('common.items')}</TableCell>
                            </TableRow>,
                            ...(root.childrenStats && root.childrenStats.length > 0
                              ? root.childrenStats.map(child => (
                                <TableRow key={child.id} className="bg-gray-50 cursor-pointer hover:bg-accent/40 transition"
                                  onClick={() => openTransactionDialog({ cash_flow_type_id: child.id })}
                                  tabIndex={0}
                                  onKeyDown={e => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                      openTransactionDialog({ cash_flow_type_id: child.id });
                                    }
                                  }}
                                  role="button"
                                  aria-label={child.name}>
                                  <TableCell className="pl-8 font-normal">
                                    {child.name} <span className="text-xs text-muted-foreground">({child.code})</span>
                                  </TableCell>
                                  <TableCell className="text-right text-blue-500">{formatCurrency(child.totalAmount)}</TableCell>
                                  <TableCell className="text-right">{child.transactionCount} {t('common.items')}</TableCell>
                                </TableRow>
                              ))
                              : [])
                          ])}
                        </TableBody>
                      </Table>
                      {totalCfStatsPages > 1 && (
                        <div className="flex flex-col items-center gap-2 mt-3">
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-muted-foreground">Số giao dịch hiển thị:</span>
                            {/* <Select value={String(cfStatsItemsPerPage)} onValueChange={(v) => setCfStatsItemsPerPage(parseInt(v))}>
                              <SelectTrigger><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="10">10</SelectItem>
                                <SelectItem value="20">20</SelectItem>
                                <SelectItem value="50">50</SelectItem>
                                <SelectItem value="100">100</SelectItem>
                              </SelectContent>
                            </Select> */}
                            <Input className="w-20" value={String(cfStatsItemsPerPage)} onChange={e => { const raw = e.target.value.replace(/[^0-9]/g, ''); setCfStatsItemsPerPage(raw === '' ? 1 : parseInt(raw)); }} inputMode="numeric" />
                          </div>
                          <div className="flex justify-center items-center gap-2">
                            <button
                              className="px-2 py-1 border rounded disabled:opacity-50"
                              onClick={() => setCfStatsPage(p => Math.max(1, p - 1))}
                              disabled={cfStatsPage === 1}
                            >
                              &lt;
                            </button>
                            <input
                              type="number"
                              min={1}
                              max={totalCfStatsPages}
                              className="px-2 py-1 border rounded text-sm w-16 text-center bg-white"
                              value={cfStatsPage}
                              onChange={e => {
                                let val = Number(e.target.value);
                                if (isNaN(val)) val = 1;
                                if (val < 1) val = 1;
                                if (val > totalCfStatsPages) val = totalCfStatsPages;
                                setCfStatsPage(val);
                              }}
                            />
                            <span className="text-sm">/ {totalCfStatsPages}</span>
                            <button
                              className="px-2 py-1 border rounded disabled:opacity-50"
                              onClick={() => setCfStatsPage(p => Math.min(totalCfStatsPages, p + 1))}
                              disabled={cfStatsPage === totalCfStatsPages}
                            >
                              &gt;
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            </section>
          </TabsContent>
          <TabsContent value="departments">
            <section className="mb-8">
              <div className="mb-2">
                <h2 className="text-lg font-semibold">Phòng ban nổi bật</h2>
              </div>
              <div className="mb-4">
                <Filter fields={topDepartmentsFields} values={topDepartmentsFilter} onChange={handleFilterChange(setTopDepartmentsFilter)} />
              </div>
              <Card className="border border-border/60">
                <CardContent className="p-4">
                  {loadingDepartments ? (
                    <div className="flex items-center space-x-2"><Loader2 className="h-5 w-5 animate-spin" /><span>{t('common.loading')}</span></div>
                  ) : topDepartments.length === 0 ? (
                    <div className="text-muted-foreground">{t('common.noData')}</div>
                  ) : (
                    <>
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-gray-50">
                            <TableHead className="text-left font-semibold">Tên phòng ban</TableHead>
                            <TableHead className="text-right font-semibold">Số tiền</TableHead>
                            <TableHead className="text-right font-semibold">Số giao dịch</TableHead>
                            <TableHead className="text-right font-semibold">Trung bình</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {pagedDepartments.map((dept, idx) => (
                            <TableRow key={idx}
                              className="cursor-pointer hover:bg-accent/40 transition"
                              onClick={() => openTransactionDialog({ deparment_id: dept.departmentId || dept.id })}
                              tabIndex={0}
                              onKeyDown={e => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  openTransactionDialog({ deparment_id: dept.departmentId || dept.id });
                                }
                              }}
                              role="button"
                              aria-label={dept.departmentName}>
                              <TableCell className="font-medium">{dept.departmentName || `Phòng ban #${idx + 1}`}</TableCell>
                              <TableCell className="text-right text-purple-700">{formatCurrency(dept.totalAmount)}</TableCell>
                              <TableCell className="text-right">{dept.transactionCount} {t('common.items')}</TableCell>
                              <TableCell className="text-right">{formatCurrency(dept.averageAmount || 0)}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                      {totalDeptPages > 1 && (
                        <div className="flex flex-col items-center gap-2 mt-3">
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-muted-foreground">Số giao dịch hiển thị:</span>
                            {/* <Select value={String(deptItemsPerPage)} onValueChange={(v) => setDeptItemsPerPage(parseInt(v))}>
                              <SelectTrigger><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="10">10</SelectItem>
                                <SelectItem value="20">20</SelectItem>
                                <SelectItem value="50">50</SelectItem>
                                <SelectItem value="100">100</SelectItem>
                              </SelectContent>
                            </Select> */}
                            <Input className="w-20" value={String(deptItemsPerPage)} onChange={e => { const raw = e.target.value.replace(/[^0-9]/g, ''); setDeptItemsPerPage(raw === '' ? 1 : parseInt(raw)); }} inputMode="numeric" />
                          </div>
                          <div className="flex justify-center items-center gap-2">
                            <button
                              className="px-2 py-1 border rounded disabled:opacity-50"
                              onClick={() => setDeptPage(p => Math.max(1, p - 1))}
                              disabled={deptPage === 1}
                            >
                              &lt;
                            </button>
                            <input
                              type="number"
                              min={1}
                              max={totalDeptPages}
                              className="px-2 py-1 border rounded text-sm w-16 text-center bg-white"
                              value={deptPage}
                              onChange={e => {
                                let val = Number(e.target.value);
                                if (isNaN(val)) val = 1;
                                if (val < 1) val = 1;
                                if (val > totalDeptPages) val = totalDeptPages;
                                setDeptPage(val);
                              }}
                            />
                            <span className="text-sm">/ {totalDeptPages}</span>
                            <button
                              className="px-2 py-1 border rounded disabled:opacity-50"
                              onClick={() => setDeptPage(p => Math.min(totalDeptPages, p + 1))}
                              disabled={deptPage === totalDeptPages}
                            >
                              &gt;
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            </section>
          </TabsContent>
          <TabsContent value="budget">
            <section className="mb-8">
              <div className="mb-2">
                <h2 className="text-lg font-semibold">Hiệu suất sử dụng ngân sách</h2>
              </div>
              <div className="mb-4">
                <Filter fields={budgetUtilizationFields} values={budgetUtilizationFilter} onChange={handleFilterChange(setBudgetUtilizationFilter)} />
              </div>
              <Card className="border border-border/60 mt-2">
                <CardContent className="p-4">
                  {loadingBudget ? (
                    <div className="flex items-center space-x-2"><Loader2 className="h-5 w-5 animate-spin" /><span>{t('common.loading')}</span></div>
                  ) : budgetUtilization.length === 0 ? (
                    <div className="text-muted-foreground">{t('common.noData')}</div>
                  ) : (
                    <>
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-gray-50">
                            <TableHead className="text-left font-semibold">Tên ngân sách</TableHead>
                            <TableHead className="text-right font-semibold">Tổng số tiền</TableHead>
                            <TableHead className="text-right font-semibold">Số giao dịch</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {pagedBudget.map((item, idx) => (
                            <TableRow key={idx}
                              className="cursor-pointer hover:bg-accent/40 transition"
                              onClick={() => openTransactionDialog({ budget_id: item.budgetId || item.Budget?.id })}
                              tabIndex={0}
                              onKeyDown={e => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  openTransactionDialog({ budget_id: item.budgetId || item.Budget?.id });
                                }
                              }}
                              role="button"
                              aria-label={item.Budget?.name || 'Ngân sách'}>
                              <TableCell className="font-medium">
                                {item.Budget ? (
                                  <>
                                    {item.Budget.name}
                                    {item.Budget.code && (
                                      <span className="ml-2 text-xs text-muted-foreground">({item.Budget.code})</span>
                                    )}
                                    {item.Budget.BudgetType && (
                                      <span className="ml-2 text-xs text-blue-700">{item.Budget.BudgetType.name}</span>
                                    )}
                                  </>
                                ) : 'Tổng chi chưa phân loại'}
                              </TableCell>
                              <TableCell className="text-right text-orange-700">{formatCurrency(item.totalSpent)}</TableCell>
                              <TableCell className="text-right">{item.transactionCount} {t('common.items')}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                      {totalBudgetPages > 1 && (
                        <div className="flex flex-col items-center gap-2 mt-3">
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-muted-foreground">Số giao dịch hiển thi:</span>
                            {/* <Select value={String(budgetItemsPerPage)} onValueChange={(v) => setBudgetItemsPerPage(parseInt(v))}>
                              <SelectTrigger><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="10">10</SelectItem>
                                <SelectItem value="20">20</SelectItem>
                                <SelectItem value="50">50</SelectItem>
                                <SelectItem value="100">100</SelectItem>
                              </SelectContent>
                            </Select> */}
                            <Input className="w-20" value={String(budgetItemsPerPage)} onChange={e => { const raw = e.target.value.replace(/[^0-9]/g, ''); setBudgetItemsPerPage(raw === '' ? 1 : parseInt(raw)); }} inputMode="numeric" />
                          </div>
                          <div className="flex justify-center items-center gap-2">
                            <button
                              className="px-2 py-1 border rounded disabled:opacity-50"
                              onClick={() => setBudgetPage(p => Math.max(1, p - 1))}
                              disabled={budgetPage === 1}
                            >
                              &lt;
                            </button>
                            <input
                              type="number"
                              min={1}
                              max={totalBudgetPages}
                              className="px-2 py-1 border rounded text-sm w-16 text-center bg-white"
                              value={budgetPage}
                              onChange={e => {
                                let val = Number(e.target.value);
                                if (isNaN(val)) val = 1;
                                if (val < 1) val = 1;
                                if (val > totalBudgetPages) val = totalBudgetPages;
                                setBudgetPage(val);
                              }}
                            />
                            <span className="text-sm">/ {totalBudgetPages}</span>
                            <button
                              className="px-2 py-1 border rounded disabled:opacity-50"
                              onClick={() => setBudgetPage(p => Math.min(totalBudgetPages, p + 1))}
                              disabled={budgetPage === totalBudgetPages}
                            >
                              &gt;
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            </section>
          </TabsContent>
          <TabsContent value="statsByCL">
            <section className="mb-8">
              <div className="mb-2">
                <h2 className="text-lg font-semibold">Thống kê giao dịch theo dòng tiền</h2>
              </div>
              <div className="mb-4">
                <Filter fields={tranStatsByCLFields} values={tranStatsByCLFilter} onChange={handleFilterChange(setTranStatsByCLFilter)} />
              </div>
              <Card className="border border-border/60 mt-2">
                <CardContent className="p-4 overflow-y-auto">
                  {loadingStatsByCL ? (
                    <div className="flex items-center space-x-2"><Loader2 className="h-5 w-5 animate-spin" /><span>{t('common.loading')}</span></div>
                  ) : transactionStatsByCL.length === 0 ? (
                    <div className="text-muted-foreground">{t('common.noData')}</div>
                  ) : (
                    <>
                      <DragDropContext onDragEnd={handleStatsByCLDragEnd}>
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-gray-50">
                              <TableHead className="text-left font-semibold">Tên dòng tiền</TableHead>
                              <TableHead className="text-left font-semibold">Mã</TableHead>
                              <TableHead className="text-left font-semibold">Phòng ban</TableHead>
                              <TableHead className="text-right font-semibold">Số tiền</TableHead>
                              <TableHead className="text-right font-semibold">Số giao dịch</TableHead>
                              <TableHead className="text-right font-semibold">Trung bình</TableHead>
                            </TableRow>
                          </TableHeader>
                          <Droppable droppableId="statsByCL">
                            {(provided) => (
                              <TableBody {...provided.droppableProps} ref={provided.innerRef}>
                                {transactionStatsByCL.map((root, rootIdx) => {
                                  const rootKey = String(root.id || rootIdx);
                                  const isCollapsed = !!collapsedRoots[rootKey];

                                  const rootElement = (
                                    <Draggable key={`root-${root.id || rootIdx}`} draggableId={`root-${root.id || rootIdx}`} index={rootIdx}>
                                      {(provided, snapshot) => (
                                        <TableRow
                                          ref={provided.innerRef}
                                          {...provided.draggableProps}
                                          {...provided.dragHandleProps}
                                          className={`cursor-pointer hover:bg-accent/40 transition ${snapshot.isDragging ? 'bg-accent/60 shadow-lg' : ''}`}
                                          onClick={() => openTransactionDialog({ cash_flow_type_id: root.id })}
                                          tabIndex={0}
                                          onKeyDown={e => {
                                            if (e.key === 'Enter' || e.key === ' ') {
                                              openTransactionDialog({ cash_flow_type_id: root.id });
                                            }
                                          }}
                                          role="button"
                                          aria-label={root.name}
                                        >
                                          <TableCell className="font-medium flex items-center gap-2">
                                            {root.childrenStats && root.childrenStats.length > 0 ? (
                                              <button
                                                type="button"
                                                onClick={(e) => { e.stopPropagation(); toggleRootCollapsed(rootKey); }}
                                                className="p-1 rounded hover:bg-muted"
                                                aria-label={isCollapsed ? 'Mở rộng' : 'Thu gọn'}
                                              >
                                                {isCollapsed ? (
                                                  <ChevronRight className="h-4 w-4" />
                                                ) : (
                                                  <ChevronDown className="h-4 w-4" />
                                                )}
                                              </button>
                                            ) : <span className="w-5" />}
                                            <span>{root.name}</span>
                                          </TableCell>
                                          <TableCell>{root.code}</TableCell>
                                          <TableCell>-</TableCell>
                                          <TableCell className="text-right text-teal-700">{formatCurrency(root.totalAmount)}</TableCell>
                                          <TableCell className="text-right">{root.transactionCount} {t('common.items')}</TableCell>
                                          <TableCell className="text-right">{formatCurrency(root.averageAmount || 0)}</TableCell>
                                        </TableRow>
                                      )}
                                    </Draggable>
                                  );

                                  const childrenElements = isCollapsed ? [] : (
                                    root.childrenStats && root.childrenStats.length > 0
                                      ? root.childrenStats.flatMap((child) => [
                                        <>
                                          <TableRow key={`child-${child.id}`} className="bg-gray-50 cursor-pointer hover:bg-accent/40 transition"
                                            onClick={() => openTransactionDialog({ cash_flow_type_id: child.id })}
                                            tabIndex={0}
                                            onKeyDown={e => {
                                              if (e.key === 'Enter' || e.key === ' ') {
                                                openTransactionDialog({ cash_flow_type_id: child.id });
                                              }
                                            }}
                                            role="button"
                                            aria-label={child.name}>
                                            <TableCell className="pl-8 font-normal flex items-center gap-2">
                                              {child.cashFlows && child.cashFlows.length > 0 ? (
                                                <button
                                                  type="button"
                                                  onClick={(e) => { e.stopPropagation(); toggleChildCollapsed(`child-${child.id}`); }}
                                                  className="p-1 rounded hover:bg-muted"
                                                  aria-label={collapsedRoots[`child-${child.id}`] ? 'Mở rộng' : 'Thu gọn'}
                                                >
                                                  {collapsedRoots[`child-${child.id}`] ? (
                                                    <ChevronRight className="h-4 w-4" />
                                                  ) : (
                                                    <ChevronDown className="h-4 w-4" />
                                                  )}
                                                </button>
                                              ) : <span className="w-5" />}
                                              <span>↳ {child.name}</span>
                                            </TableCell>
                                            <TableCell>{child.code}</TableCell>
                                            <TableCell>-</TableCell>
                                            <TableCell className="text-right text-teal-500">{formatCurrency(child.totalAmount)}</TableCell>
                                            <TableCell className="text-right">{child.transactionCount} {t('common.items')}</TableCell>
                                            <TableCell className="text-right">{formatCurrency(child.averageAmount || 0)}</TableCell>
                                          </TableRow>
                                          {!(collapsedRoots[`child-${child.id}`]) && (child.cashFlows && child.cashFlows.length > 0
                                            ? child.cashFlows.map((cf, cfIdx) => (
                                              <TableRow key={`childcf-${child.id}-${cfIdx}`} className="bg-gray-100 cursor-pointer hover:bg-accent/40 transition"
                                                onClick={() => openTransactionDialog({ cash_flow_id: cf.CashFlow?.id || cf.cashFlowId })}
                                                tabIndex={0}
                                                onKeyDown={e => {
                                                  if (e.key === 'Enter' || e.key === ' ') {
                                                    openTransactionDialog({ cash_flow_id: cf.CashFlow?.id || cf.cashFlowId });
                                                  }
                                                }}
                                                role="button"
                                                aria-label={cf.CashFlow?.name}>
                                                <TableCell className="pl-16 font-normal">&nbsp;&nbsp;&nbsp;• {cf.CashFlow?.name}</TableCell>
                                                <TableCell>{cf.CashFlow?.code}</TableCell>
                                                <TableCell>{cf.CashFlow?.Department?.name || '-'}</TableCell>
                                                <TableCell className="text-right">{formatCurrency(cf.totalAmount)}</TableCell>
                                                <TableCell className="text-right">{cf.transactionCount} {t('common.items')}</TableCell>
                                                <TableCell className="text-right">{formatCurrency(cf.averageAmount || 0)}</TableCell>
                                              </TableRow>
                                            ))
                                            : null)}
                                        </>
                                      ])
                                      : // Root's direct CashFlows if no childrenStats
                                      root.cashFlows && root.cashFlows.length > 0
                                        ? root.cashFlows.map((cf, cfIdx) => (
                                          <TableRow key={`rootcf-${root.id || rootIdx}-${cfIdx}`} className="bg-gray-100 cursor-pointer hover:bg-accent/40 transition"
                                            onClick={() => openTransactionDialog({ cash_flow_id: cf.CashFlow?.id || cf.cashFlowId })}
                                            tabIndex={0}
                                            onKeyDown={e => {
                                              if (e.key === 'Enter' || e.key === ' ') {
                                                openTransactionDialog({ cash_flow_id: cf.CashFlow?.id || cf.cashFlowId });
                                              }
                                            }}
                                            role="button"
                                            aria-label={cf.CashFlow?.name}>
                                            <TableCell className="pl-8 font-normal">• {cf.CashFlow?.name}</TableCell>
                                            <TableCell>{cf.CashFlow?.code}</TableCell>
                                            <TableCell>{cf.CashFlow?.Department?.name || '-'}</TableCell>
                                            <TableCell className="text-right">{formatCurrency(cf.totalAmount)}</TableCell>
                                            <TableCell className="text-right">{cf.transactionCount} {t('common.items')}</TableCell>
                                            <TableCell className="text-right">{formatCurrency(cf.averageAmount || 0)}</TableCell>
                                          </TableRow>
                                        ))
                                        : []
                                  );

                                  return [rootElement, ...childrenElements];
                                })}
                                {provided.placeholder}
                              </TableBody>
                            )}
                          </Droppable>
                        </Table>
                      </DragDropContext>
                    </>
                  )}
                </CardContent>
              </Card>
            </section>
          </TabsContent>
        </Tabs>
      </div>

      {/* Transaction Dialog */}
      <TransactionDialog
        open={isTransactionDialogOpen}
        onOpenChange={setIsTransactionDialogOpen}
        initialFilters={transactionDialogFilters}
      />
    </div>
  );
};

export default Dashboard;
