import React, { useState, useEffect } from 'react';
import { PeriodService } from '@/lib/api';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, DollarSign, Building2, FileText, Wallet, ChevronDown, ChevronRight, Edit } from 'lucide-react';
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
  // Modal đổi tên tab
  const [renameModalOpen, setRenameModalOpen] = React.useState(false);
  const [renameTabKey, setRenameTabKey] = React.useState(null);
  const [renameValue, setRenameValue] = React.useState("");
  const [renamePosition, setRenamePosition] = React.useState<number>(0);

  const handleRenameTab = (tab) => {
    setRenameTabKey(tab.key);
    setRenameValue(tab.label);
    setRenamePosition(tab.position ?? 0);
    setRenameModalOpen(true);
  };

  const handleRenameConfirm = () => {
    if (renameTabKey && renameValue.trim()) {
      editTabLabel(renameTabKey, renameValue.trim());
      editTabPosition(renameTabKey, renamePosition);
    }
    setRenameModalOpen(false);
    setRenameTabKey(null);
    setRenameValue("");
    setRenamePosition(0);
  };
  const { t } = useTranslation();
  const { toast } = useToast();
  const navigate = useNavigate();

  // Trend pagination
  const [trendPage, setTrendPage] = useState(1);
  const [trendItemsPerPage, setTrendItemsPerPage] = useState(10);
  const trendPageSize = trendItemsPerPage;

  // Core data state
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [budgetTypes, setBudgetTypes] = useState<BudgetType[]>([]);
  const [cashFlowTypes, setCashFlowTypes] = useState<CashFlowType[]>([]);

  // Loading flags
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [loadingTrend, setLoadingTrend] = useState(false);
  const [loadingCashFlow, setLoadingCashFlow] = useState(false);
  const [loadingDepartments, setLoadingDepartments] = useState(false);
  const [loadingBudget, setLoadingBudget] = useState(false);
  const [loadingStatsByCL, setLoadingStatsByCL] = useState(false);

  // Datasets
  const [transactionTrends, setTransactionTrends] = useState<TrendData[]>([]);
  const [cashFlowStats, setCashFlowStats] = useState<any[]>([]);
  const [topDepartments, setTopDepartments] = useState<any[]>([]);
  const [budgetUtilization, setBudgetUtilization] = useState<any[]>([]);
  const [transactionStatsByCL, setTransactionStatsByCL] = useState<any[]>([]);

  // Budget stats balance data
  const [openingBalance, setOpeningBalance] = useState<number>(0);
  const [closingBalance, setClosingBalance] = useState<number>(0);

  // Budget month stats balance data
  const [budgetMonthOpeningBalance, setBudgetMonthOpeningBalance] = useState<number>(0);
  const [budgetMonthClosingBalance, setBudgetMonthClosingBalance] = useState<number>(0);

  // Track collapsed state for root rows in statsByCL (keyed by id or index)
  const [collapsedRoots, setCollapsedRoots] = useState<Record<string, boolean>>({});

  // Generic toggle for any collapsible row (root or child)
  const toggleChildCollapsed = (key: string) => {
    setCollapsedRoots(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // TransactionDialog state
  const [isTransactionDialogOpen, setIsTransactionDialogOpen] = useState(false);
  const [transactionDialogFilters, setTransactionDialogFilters] = useState<Record<string, any>>({});

  const toggleRootCollapsed = (key: string) => {
    setCollapsedRoots(prev => ({ ...prev, [key]: !prev[key] }));
  };
  // Phân trang cho các bảng từng tab
  // Cashflow tab
  const [cfStatsPage, setCfStatsPage] = useState(1);
  const [cfStatsItemsPerPage, setCfStatsItemsPerPage] = useState(10);
  const cfStatsPageSize = cfStatsItemsPerPage;

  // Departments tab
  const [deptPage, setDeptPage] = useState(1);
  const [deptItemsPerPage, setDeptItemsPerPage] = useState(10);
  const deptPageSize = deptItemsPerPage;

  // Sort state for departments
  const [deptSortBy, setDeptSortBy] = useState<'totalAmount' | 'transactionCount'>('totalAmount');
  const [deptSortOrder, setDeptSortOrder] = useState<'asc' | 'desc'>('desc');


  // Budget tab
  const [budgetPage, setBudgetPage] = useState(1);
  const [budgetItemsPerPage, setBudgetItemsPerPage] = useState(10);
  const budgetPageSize = budgetItemsPerPage;


  // StatsByCL tab - removed pagination, show all items with scroll
  // Tính toán phân trang sau khi transactionTrends đã được khai báo


  // Filter state
  const [overviewFilter, setOverviewFilter] = useState({ start_date: '', end_date: '', sort_by: 'totalAmount', sort_order: 'desc' });
  const [trendFilter, setTrendFilter] = useState({ start_date: '', end_date: '', period_id: 'all', deparment_id: '' });
  const [cashFLStatsFilter, setCashFLStatsFilter] = useState({ start_date: '', end_date: '', deparment_id: '' });
  const [topDepartmentsFilter, setTopDepartmentsFilter] = useState({ start_date: '', end_date: '' });
  const [budgetUtilizationFilter, setBudgetUtilizationFilter] = useState({ start_date: '', end_date: '', budget_type_id: '' });
  const [tranStatsByCLFilter, setTranStatsByCLFilter] = useState({ start_date: '', end_date: '', deparment_id: '', cash_flow_type_id: '' });

  // Local state for date inputs
  const [localStartDate, setLocalStartDate] = useState('');
  const [localEndDate, setLocalEndDate] = useState('');

  // New stats and loading flags for additional dashboard tabs
  const [transactionStatsByBudget, setTransactionStatsByBudget] = useState<any[]>([]);
  const [transactionStatsByCashFlowMonth, setTransactionStatsByCashFlowMonth] = useState<any[]>([]);
  // Keep raw/full payload from the server so we can display exactly what the API returned
  // (raw payload storage removed to simplify UI)
  const [transactionStatsByBudgetMonth, setTransactionStatsByBudgetMonth] = useState<any[]>([]);
  const [loadingStatsByBudget, setLoadingStatsByBudget] = useState(false);
  const [loadingStatsByCFMonth, setLoadingStatsByCFMonth] = useState(false);
  const [loadingStatsByBudgetMonth, setLoadingStatsByBudgetMonth] = useState(false);

  // Toggle to show raw/full JSON data for cash-flow-month tab (removed)

  // Filters for new tabs
  const [tranStatsByBudgetFilter, setTranStatsByBudgetFilter] = useState({ start_date: '', end_date: '', budget_type_id: '' });
  const [tranStatsByCFMonthFilter, setTranStatsByCFMonthFilter] = useState({ year: new Date().getFullYear(), department_id: '', cash_flow_type_id: '' });
  const [tranStatsByBudgetMonthFilter, setTranStatsByBudgetMonthFilter] = useState({ year: new Date().getFullYear(), budget_type_id: '' });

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
    { type: "select" as const, name: "sort_by", label: "Sắp xếp theo", options: [
      { value: 'totalAmount', label: 'Tổng số tiền' },
      { value: 'transactionCount', label: 'Số giao dịch' }
    ]},
    { type: "select" as const, name: "sort_order", label: "Thứ tự", options: [
      { value: 'asc', label: 'Tăng dần' },
      { value: 'desc', label: 'Giảm dần' }
    ]},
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
          sort_by: overviewFilter.sort_by,
          sort_order: overviewFilter.sort_order,
        } as any);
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
  }, [toast, t, overviewFilter.start_date, overviewFilter.end_date, overviewFilter.sort_by, overviewFilter.sort_order]);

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
        const response = await DashboardService.getOverview({
          start_date: topDepartmentsFilter.start_date,
          end_date: topDepartmentsFilter.end_date,
          sort_by: deptSortBy,
          sort_order: deptSortOrder,
        } as any);
        setTopDepartments(response.data.departmentStats || []);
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
  }, [toast, t, topDepartmentsFilter.start_date, topDepartmentsFilter.end_date, deptSortBy, deptSortOrder]);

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

  // Fetch Transaction Stats By Budget
  useEffect(() => {
    const fetchTransactionStatsByBudget = async () => {
      try {
        setLoadingStatsByBudget(true);
        const response = await DashboardService.getTransactionStatsByBudget({
          start_date: tranStatsByBudgetFilter.start_date,
          end_date: tranStatsByBudgetFilter.end_date,
          budget_type_id: tranStatsByBudgetFilter.budget_type_id ? Number(tranStatsByBudgetFilter.budget_type_id) : undefined,
        });
        // Some endpoints return the array under different keys; prefer `budgetTypeStats` if present
        setTransactionStatsByBudget(response.data.budgetTypeStats || response.data.budgetStats || response.data.transactionStats || []);
        setOpeningBalance(response.data.openingBalance || 0);
        setClosingBalance(response.data.closingBalance || 0);
      } catch (error) {
        toast({
          title: t('error.loadData'),
          description: error instanceof Error ? error.message : t('error.loadData'),
          variant: 'destructive',
        });
      } finally {
        setLoadingStatsByBudget(false);
      }
    };
    fetchTransactionStatsByBudget();
  }, [toast, t, tranStatsByBudgetFilter.start_date, tranStatsByBudgetFilter.end_date, tranStatsByBudgetFilter.budget_type_id]);

  // Fetch Transaction Stats By CashFlow Month
  useEffect(() => {
    const fetchTransactionStatsByCFMonth = async () => {
      try {
        setLoadingStatsByCFMonth(true);
        const response = await DashboardService.getTransactionStatsByCashFlowMonth({
          year: tranStatsByCFMonthFilter.year ? Number(tranStatsByCFMonthFilter.year) : undefined,
          department_id: tranStatsByCFMonthFilter.department_id ? Number(tranStatsByCFMonthFilter.department_id) : undefined,
          cash_flow_type_id: tranStatsByCFMonthFilter.cash_flow_type_id ? Number(tranStatsByCFMonthFilter.cash_flow_type_id) : undefined,
        });
        // Save both a normalized array for the UI and the full response payload for inspection
        setTransactionStatsByCashFlowMonth(response.data.cashFlowTypeStats || response.data.monthlyStats || response.data.cashFlowMonthStats || []);
      } catch (error) {
        toast({
          title: t('error.loadData'),
          description: error instanceof Error ? error.message : t('error.loadData'),
          variant: 'destructive',
        });
      } finally {
        setLoadingStatsByCFMonth(false);
      }
    };
    fetchTransactionStatsByCFMonth();
  }, [toast, t, tranStatsByCFMonthFilter.year, tranStatsByCFMonthFilter.department_id, tranStatsByCFMonthFilter.cash_flow_type_id]);

  // Fetch Transaction Stats By Budget Month
  useEffect(() => {
    const fetchTransactionStatsByBudgetMonth = async () => {
      try {
        setLoadingStatsByBudgetMonth(true);
        const response = await DashboardService.getTransactionStatsByBudgetMonth({
          year: tranStatsByBudgetMonthFilter.year ? Number(tranStatsByBudgetMonthFilter.year) : undefined,
          budget_type_id: tranStatsByBudgetMonthFilter.budget_type_id ? Number(tranStatsByBudgetMonthFilter.budget_type_id) : undefined,
        });
        // Backend can return different shapes. Try several fallbacks so the UI can consume the payload the server returns.
        const payload = response.data || {};
        const normalized = payload.budgetTypeStats || payload.monthlyStats || payload.monthlyBudgetStats || payload.budgetMonthStats || payload.budgetStats || [];
        setTransactionStatsByBudgetMonth(Array.isArray(normalized) ? normalized : []);
        setBudgetMonthOpeningBalance(response.data.openingBalance || 0);
        setBudgetMonthClosingBalance(response.data.closingBalance || 0);
      } catch (error) {
        toast({
          title: t('error.loadData'),
          description: error instanceof Error ? error.message : t('error.loadData'),
          variant: 'destructive',
        });
      } finally {
        setLoadingStatsByBudgetMonth(false);
      }
    };
    fetchTransactionStatsByBudgetMonth();
  }, [toast, t, tranStatsByBudgetMonthFilter.year, tranStatsByBudgetMonthFilter.budget_type_id]);

  // Format Currency
  const formatCurrency = (amount: string | number) => {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;

    if (numAmount >= 1000000000 || numAmount <= -1000000000) { // 1 billion VND
      const billions = numAmount / 1000000000;
      return `${billions.toLocaleString('vi-VN')} tỷđ`;
    } else if (numAmount >= 1000000 || numAmount <= -1000000) { // 1 million VND
      const millions = numAmount / 1000000;
      return `${millions.toLocaleString('vi-VN')}trđ`;
    } else {
      return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
      }).format(numAmount);
    }
  };

  // Format Balance for opening/closing balance display
  const formatBalance = (amount: string | number) => {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    return numAmount.toLocaleString('vi-VN');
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

  // Tab list
  const defaultTabs = [
    { key: 'cashflow', label: 'Thống kê dòng tiền theo loại', position: 1 },
    { key: 'departments', label: 'Thống kê theo phòng ban', position: 2 },
    { key: 'statsByCL', label: 'Thống kê giao dịch theo dòng tiền', position: 3 },
    { key: 'statsByCFMonth', label: 'Thống kê dòng tiền theo tháng', position: 4 },
    { key: 'budget', label: 'Hiệu suất sử dụng ngân sách', position: 5 },
    { key: 'statsByBudget', label: 'Thống kê giao dịch theo ngân sách', position: 6 },
    { key: 'statsByBudgetMonth', label: 'Thống kê ngân sách theo tháng', position: 7 },
  ];

  const getTabsFromStorage = () => {
    const stored = localStorage.getItem('dashboardTabs');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        const merged = defaultTabs.map(def => {
          const found = parsed.find(t => t.key === def.key);
          return found ? { ...def, ...found } : def;
        });
        return merged;
      } catch {
        return defaultTabs;
      }
    }
    return defaultTabs;
  };

  const [tabList, setTabList] = useState(() => getTabsFromStorage());

  // Lưu tabList vào localStorage mỗi khi thay đổi
  useEffect(() => {
    localStorage.setItem('dashboardTabs', JSON.stringify(tabList));
  }, [tabList]);

  const sortedTabList = [...tabList].sort((a, b) => a.position - b.position);
  const [activeTab, setActiveTab] = useState('cashflow');

  const editTabLabel = (key: string, newLabel: string) => {
    setTabList(prev =>
      prev.map(tab =>
        tab.key === key ? { ...tab, label: newLabel } : tab
      )
    );
  };

  const editTabPosition = (key: string, newPosition: number) => {
    setTabList(prev =>
      prev.map(tab =>
        tab.key === key ? { ...tab, position: newPosition } : tab
      )
    );
  };

  // Derived pagination values (placed after state declarations)
  const totalCfStatsPages = Math.ceil(cashFlowStats.length / cfStatsPageSize);
  const pagedCfStats = cashFlowStats.slice((cfStatsPage - 1) * cfStatsPageSize, cfStatsPage * cfStatsPageSize);
  const totalDeptPages = Math.ceil(topDepartments.length / deptPageSize);
  const pagedDepartments = topDepartments.slice((deptPage - 1) * deptPageSize, deptPage * deptPageSize);
  const totalBudgetPages = Math.ceil(budgetUtilization.length / budgetPageSize);
  const pagedBudget = budgetUtilization.slice((budgetPage - 1) * budgetPageSize, budgetPage * budgetPageSize);
  const totalTrendPages = Math.ceil(transactionTrends.length / trendPageSize);
  const pagedTrends = transactionTrends.slice((trendPage - 1) * trendPageSize, trendPage * trendPageSize);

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
              <Input type="date" value={localStartDate} onChange={e => setLocalStartDate(e.target.value)} />
            </label>
            <label className="flex flex-col text-sm">
              <span className="text-xs text-muted-foreground">Đến ngày</span>
              <Input type="date" value={localEndDate} onChange={e => setLocalEndDate(e.target.value)} />
            </label>
            <div className="flex flex-col gap-2">
              <Button 
                size="sm" 
                onClick={() => {
                  // Apply the selected dates to all filters
                  setOverviewFilter(prev => ({ ...prev, start_date: localStartDate, end_date: localEndDate }));
                  setTrendFilter(prev => ({ ...prev, start_date: localStartDate, end_date: localEndDate }));
                  setCashFLStatsFilter(prev => ({ ...prev, start_date: localStartDate, end_date: localEndDate }));
                  setTopDepartmentsFilter(prev => ({ ...prev, start_date: localStartDate, end_date: localEndDate }));
                  setBudgetUtilizationFilter(prev => ({ ...prev, start_date: localStartDate, end_date: localEndDate }));
                  setTranStatsByCLFilter(prev => ({ ...prev, start_date: localStartDate, end_date: localEndDate }));
                  setTranStatsByBudgetFilter(prev => ({ ...prev, start_date: localStartDate, end_date: localEndDate }));
                }}
                className="px-4"
              >
                Áp dụng
              </Button>
            </div>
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
              <CardContent className="p-4">
                <div className="text-2xl font-bold mb-1">{stat.value}</div>
                <p className="text-xs text-muted-foreground">{stat.description}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Department and Budget Stats */}
      <div className="grid gap-6 md:grid-cols-2">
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
          {/* Scrollable tab list wrapper: limits width to container and enables horizontal scroll when tabs overflow */}
          <div className="w-full overflow-x-auto">
            <TabsList className="inline-flex gap-2 min-w-max px-1">
            {sortedTabList.map(tab => (
              <TabsTrigger
                key={tab.key}
                value={tab.key}
                className="px-4 py-2 rounded-md data-[state=active]:bg-primary data-[state=active]:text-white whitespace-nowrap flex items-center gap-2"
              >
                {tab.label}
                <span
                  className="inline-flex items-center justify-center h-6 w-6 ml-1 border border-gray-300 text-gray-700 bg-white shadow-sm rounded-md cursor-pointer hover:bg-gray-50"
                  onClick={e => {
                    e.stopPropagation();
                    handleRenameTab(tab);
                  }}
                  aria-label="Sửa tab"
                >
                  <Edit className="h-4 w-4" />
                </span>
              </TabsTrigger>
            ))}
          </TabsList>

          </div>
          <TabsContent value="trend">
            <section className="mb-8">
              <div className="mb-2">
                <h2 className="text-lg font-semibold">{tabList.find(tab => tab.key === 'trend')?.label || t('dashboard.monthlyTrend')}</h2>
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
                    <div className="relative">
                      {/* Fixed Header Table */}
                      <div className="sticky top-0 z-10 bg-background shadow-sm">
                        <Table>
                          <colgroup>
                            <col style={{width: '100px', minWidth: '100px', maxWidth: '100px'}} />
                            <col style={{width: '100px', minWidth: '100px', maxWidth: '100px'}} />
                            <col style={{width: '100px', minWidth: '100px', maxWidth: '100px'}} />
                          </colgroup>
                          <TableHeader>
                            <TableRow className="bg-gray-50">
                              <TableHead className="text-left font-semibold" style={{width: '100px', minWidth: '100px', maxWidth: '100px'}}>Kỳ</TableHead>
                              <TableHead className="text-right font-semibold" style={{width: '100px', minWidth: '100px', maxWidth: '100px'}}>Số tiền</TableHead>
                              <TableHead className="text-right font-semibold" style={{width: '100px', minWidth: '100px', maxWidth: '100px'}}>Số giao dịch</TableHead>
                            </TableRow>
                          </TableHeader>
                        </Table>
                      </div>
                      {/* Scrollable Body */}
                      <div className="overflow-y-auto max-h-[80vh] scrollbar-gutter-stable">
                        <Table>
                          <colgroup>
                            <col style={{width: '100px', minWidth: '100px', maxWidth: '100px'}} />
                            <col style={{width: '100px', minWidth: '100px', maxWidth: '100px'}} />
                            <col style={{width: '100px', minWidth: '100px', maxWidth: '100px'}} />
                          </colgroup>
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
                                <TableCell className="font-medium" style={{width: '100px', minWidth: '100px', maxWidth: '100px'}}>{trend.period}</TableCell>
                                <TableCell className="text-right text-green-700" style={{width: '100px', minWidth: '100px', maxWidth: '100px'}}>{formatCurrency(trend.totalAmount)}</TableCell>
                                <TableCell className="text-right" style={{width: '100px', minWidth: '100px', maxWidth: '100px'}}>{trend.transactionCount} {t('common.items')}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                      {/* Pagination */}
                      {totalTrendPages > 1 && (
                        <div className="flex flex-col items-center gap-2 mt-3">
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-muted-foreground">Số giao dịch hiển thị:</span>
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
          <TabsContent value="statsByBudget">
            <section className="mb-8">
              <div className="mb-2">
                <h2 className="text-lg font-semibold">{tabList.find(tab => tab.key === 'statsByBudget')?.label || 'Thống kê giao dịch theo ngân sách'}</h2>
              </div>
              <div className="mb-4">
                <Filter fields={[{ type: 'date', name: 'start_date', label: 'Từ ngày' }, { type: 'date', name: 'end_date', label: 'Đến ngày' }, { type: 'select', name: 'budget_type_id', label: 'Loại ngân sách', options: budgetTypeOptions }]} values={tranStatsByBudgetFilter} onChange={handleFilterChange(setTranStatsByBudgetFilter)} />
              </div>
              <Card className="border border-border/60 mt-2">
                <CardContent className="p-4">
                  {/* Balance Summary */}
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <div className="text-sm text-green-700 font-medium">Số dư đầu kỳ</div>
                      <div className="text-2xl font-bold text-green-800">{formatBalance(openingBalance)}</div>
                    </div>
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <div className="text-sm text-blue-700 font-medium">Số dư cuối kỳ</div>
                      <div className="text-2xl font-bold text-blue-800">{formatBalance(closingBalance)}</div>
                    </div>
                  </div>
                  
                  {loadingStatsByBudget ? (
                    <div className="flex items-center space-x-2"><Loader2 className="h-5 w-5 animate-spin" /><span>{t('common.loading')}</span></div>
                  ) : transactionStatsByBudget.length === 0 ? (
                    <div className="text-muted-foreground">{t('common.noData')}</div>
                  ) : (
                    <div className="relative">
                      {/* Fixed Header Table */}
                      <div className="sticky top-0 z-10 bg-background shadow-sm">
                        <Table>
                          <colgroup>
                            <col style={{width: '100px', minWidth: '100px', maxWidth: '100px'}} />
                            <col style={{width: '100px', minWidth: '100px', maxWidth: '100px'}} />
                            <col style={{width: '100px', minWidth: '100px', maxWidth: '100px'}} />
                          </colgroup>
                          <TableHeader>
                            <TableRow className="bg-gray-50">
                              <TableHead className="text-left font-semibold" style={{width: '100px', minWidth: '100px', maxWidth: '100px'}}>Tên ngân sách</TableHead>
                              <TableHead className="text-right font-semibold" style={{width: '100px', minWidth: '100px', maxWidth: '100px'}}>Tổng số tiền</TableHead>
                              <TableHead className="text-right font-semibold" style={{width: '100px', minWidth: '100px', maxWidth: '100px'}}>Số giao dịch</TableHead>
                            </TableRow>
                          </TableHeader>
                        </Table>
                      </div>
                      {/* Scrollable Body */}
                      <div className="overflow-y-auto max-h-[80vh] scrollbar-gutter-stable">
                        <Table>
                          <colgroup>
                            <col style={{width: '100px', minWidth: '100px', maxWidth: '100px'}} />
                            <col style={{width: '100px', minWidth: '100px', maxWidth: '100px'}} />
                            <col style={{width: '100px', minWidth: '100px', maxWidth: '100px'}} />
                          </colgroup>
                          <TableBody>
                            {transactionStatsByBudget.map((item, idx) => {
                              const rootKey = `statsByBudget-${item.id ?? idx}`;
                              const isCollapsed = !!collapsedRoots[rootKey];
                              const rows: JSX.Element[] = [];

                              rows.push(
                                <TableRow key={rootKey} className="cursor-pointer hover:bg-accent/40 transition" onClick={(e) => {
                                  // If click on expand/collapse button, only toggle
                                  const target = e.target as Element;
                                  if (target === e.currentTarget.querySelector('button') || target?.closest('button')) {
                                    return;
                                  }
                                  // Otherwise, open transaction dialog with budget_id
                                  const budgetId = item.id || item.Budget?.id;
                                  if (budgetId) {
                                    openTransactionDialog({ budget_id: budgetId });
                                  }
                                }}>
                                  <TableCell style={{width: '100px', minWidth: '100px', maxWidth: '100px'}}>
                                    <button
                                      aria-label={isCollapsed ? 'collapse' : 'expand'}
                                      className="mr-2 text-sm p-1 rounded hover:bg-muted"
                                      onClick={(e) => { e.stopPropagation(); toggleRootCollapsed(rootKey); }}
                                    >
                                      {isCollapsed ? (
                                        <ChevronDown className="h-4 w-4 inline" />
                                      ) : (
                                        <ChevronRight className="h-4 w-4 inline" />
                                      )}
                                    </button>
                                    <span className="font-medium">{item.name || item.Budget?.name || item.id}</span>
                                    {item.averageAmount !== undefined && (
                                      <div className="text-xs text-muted-foreground">Trung bình: {formatCurrency(item.averageAmount)}</div>
                                    )}
                                  </TableCell>
                                  <TableCell className="text-right text-orange-700" style={{width: '100px', minWidth: '100px', maxWidth: '100px'}}>{formatCurrency(item.totalAmount ?? item.totalSpent ?? 0)}</TableCell>
                                  <TableCell className="text-right" style={{width: '100px', minWidth: '100px', maxWidth: '100px'}}>{item.transactionCount ?? 0} {t('common.items')}</TableCell>
                                </TableRow>
                              );

                              if (!isCollapsed && Array.isArray(item.budgets)) {
                                item.budgets.forEach((b, bi) => {
                                  rows.push(
                                    <TableRow
                                      key={`${rootKey}-child-${b.id ?? bi}`}
                                      className="bg-muted/5 cursor-pointer hover:bg-accent/40 transition"
                                      onClick={() => openTransactionDialog({ budget_id: b.id })}
                                      tabIndex={0}
                                      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { openTransactionDialog({ budget_id: b.id }); } }}
                                    >
                                      <TableCell className="pl-8" style={{width: '100px', minWidth: '100px', maxWidth: '100px'}}>• {b.name || b.code || `#${b.id ?? bi}`}</TableCell>
                                      <TableCell className="text-right text-orange-600" style={{width: '100px', minWidth: '100px', maxWidth: '100px'}}>{formatCurrency(b.totalAmount ?? 0)}</TableCell>
                                      <TableCell className="text-right" style={{width: '100px', minWidth: '100px', maxWidth: '100px'}}>{b.transactionCount ?? 0}</TableCell>
                                    </TableRow>
                                  );
                                });
                              }

                              return rows;
                            })}
                          </TableBody>
                        </Table>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </section>
          </TabsContent>

          <TabsContent value="statsByCFMonth">
            <section className="mb-8">
              <div className="mb-2">
                <h2 className="text-lg font-semibold">{tabList.find(tab => tab.key === 'statsByCFMonth')?.label || 'Thống kê dòng tiền theo tháng'}</h2>
              </div>
              <div className="mb-4">
                <Filter fields={[{ type: 'text', name: 'year', label: 'Năm' }, { type: 'select', name: 'cash_flow_type_id', label: 'Loại dòng tiền', options: cashFlowTypeOptions }]} values={tranStatsByCFMonthFilter as any} onChange={handleFilterChange(setTranStatsByCFMonthFilter)} />
              </div>
              <Card className="border border-border/60 mt-2">
                <CardContent className="p-4 overflow-y-auto">
                  {loadingStatsByCFMonth ? (
                    <div className="flex items-center space-x-2"><Loader2 className="h-5 w-5 animate-spin" /><span>{t('common.loading')}</span></div>
                  ) : transactionStatsByCashFlowMonth.length === 0 ? (
                    <div className="text-muted-foreground">{t('common.noData')}</div>
                  ) : (
                    <div className="relative">
                      {/* Horizontal Scroll Container */}
                      <div className="overflow-x-auto scrollbar-gutter-stable">
                        {/* Fixed Header Table */}
                        <div className="sticky top-0 z-10 bg-background shadow-sm min-w-max">
                          <Table>
                            <colgroup>
                              <col style={{width: '200px', minWidth: '200px', maxWidth: '200px'}} />
                              <col style={{width: '80px', minWidth: '80px', maxWidth: '80px'}} />
                              {Array.from({ length: 12 }).map((_, i) => (
                                <col key={`header-col-${i + 1}`} style={{width: '80px', minWidth: '80px', maxWidth: '80px'}} />
                              ))}
                              <col style={{width: '100px', minWidth: '100px', maxWidth: '100px'}} />
                            </colgroup>
                            <TableHeader>
                              <TableRow className="bg-gray-50">
                                <TableHead className="text-left font-semibold" style={{width: '200px', minWidth: '200px', maxWidth: '200px'}}>Tên dòng tiền</TableHead>
                                <TableHead className="text-left font-semibold" style={{width: '80px', minWidth: '80px', maxWidth: '80px'}}>Mã</TableHead>
                                {Array.from({ length: 12 }).map((_, i) => (
                                  <TableHead key={`header-${i + 1}`} className="text-right font-semibold" style={{width: '80px', minWidth: '80px', maxWidth: '80px'}}>Tháng {i + 1}</TableHead>
                                ))}
                                <TableHead className="text-right font-semibold" style={{width: '100px', minWidth: '100px', maxWidth: '100px'}}>Tổng (Năm)</TableHead>
                              </TableRow>
                            </TableHeader>
                          </Table>
                        </div>
                        {/* Scrollable Body */}
                        <div className="overflow-y-auto max-h-[80vh] scrollbar-gutter-stable min-w-max">
                          <Table>
                            <colgroup>
                              <col style={{width: '200px', minWidth: '200px', maxWidth: '200px'}} />
                              <col style={{width: '80px', minWidth: '80px', maxWidth: '80px'}} />
                              {Array.from({ length: 12 }).map((_, i) => (
                                <col key={`body-col-${i + 1}`} style={{width: '80px', minWidth: '80px', maxWidth: '80px'}} />
                              ))}
                              <col style={{width: '100px', minWidth: '100px', maxWidth: '100px'}} />
                            </colgroup>
                            <TableBody>
                              {transactionStatsByCashFlowMonth.map((root: any, rootIdx: number) => {
                                const rootKey = `cfMonth-${root.id ?? rootIdx}`;
                                const isCollapsed = !!collapsedRoots[rootKey];

                                // Sum yearly total from monthlyStats if present
                                const monthly = Array.isArray(root.monthlyStats) ? root.monthlyStats : [];
                                const monthlyMap = new Map<number, any>(monthly.map((m: any) => [Number(m.month), m]));
                                const yearlyTotal = monthly.reduce((s: number, m: any) => s + Number(m.totalAmount || m.amount || 0), 0);

                                return (
                                  <div style={{ display: 'contents' }} key={rootKey}>
                                    <TableRow
                                      className="cursor-pointer hover:bg-accent/40 transition"
                                      onClick={() => {
                                        // Always open transaction dialog with cash_flow_type_id and date range for the entire year
                                        const currentYear = tranStatsByCFMonthFilter.year || new Date().getFullYear();
                                        const cashFlowTypeId = tranStatsByCFMonthFilter.cash_flow_type_id || root.id;

                                        const filters: any = {};
                                        if (cashFlowTypeId) filters.cash_flow_type_id = cashFlowTypeId;
                                        filters.start_date = `${currentYear}-01-01`;
                                        filters.end_date = `${currentYear}-12-31`;

                                        openTransactionDialog(filters);
                                      }}
                                      tabIndex={0}
                                      onKeyDown={e => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                          const currentYear = tranStatsByCFMonthFilter.year || new Date().getFullYear();
                                          const cashFlowTypeId = tranStatsByCFMonthFilter.cash_flow_type_id || root.id;

                                          const filters: any = {};
                                          if (cashFlowTypeId) filters.cash_flow_type_id = cashFlowTypeId;
                                          filters.start_date = `${currentYear}-01-01`;
                                          filters.end_date = `${currentYear}-12-31`;

                                          openTransactionDialog(filters);
                                        }
                                      }}
                                      role="button"
                                      aria-label={root.name || root.code || `CF ${rootIdx}`}>
                                      <TableCell style={{width: '200px', minWidth: '200px', maxWidth: '200px'}}>
                                        <button
                                          aria-label={isCollapsed ? 'collapse' : 'expand'}
                                          className="mr-2 text-sm p-1 rounded hover:bg-muted"
                                          onClick={(e) => { e.stopPropagation(); toggleRootCollapsed(rootKey); }}
                                        >
                                          {isCollapsed ? (
                                            <ChevronDown className="h-4 w-4 inline" />
                                          ) : (
                                            <ChevronRight className="h-4 w-4 inline" />
                                          )}
                                        </button>
                                        <span className="font-medium">{root.name || root.title || `#${root.id ?? rootIdx}`}</span>
                                      </TableCell>
                                      <TableCell style={{width: '80px', minWidth: '80px', maxWidth: '80px'}}>{root.code || '-'}</TableCell>
                                      {Array.from({ length: 12 }).map((_, mi) => {
                                        const mIdx = mi + 1;
                                        const mVal = monthlyMap.get(mIdx);
                                        const amt = mVal ? (mVal.totalAmount ?? mVal.amount ?? 0) : 0;
                                        const currentYear = tranStatsByCFMonthFilter.year || new Date().getFullYear();
                                        const startDate = `${currentYear}-${String(mIdx).padStart(2, '0')}-01`;
                                        const lastDay = new Date(currentYear, mIdx, 0).getDate();
                                        const endDate = `${currentYear}-${String(mIdx).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
                                        return (
                                          <TableCell key={`root-${rootKey}-m-${mIdx}`} 
                                            className="text-right text-sm text-muted-foreground cursor-pointer hover:bg-accent/40 transition" 
                                            style={{width: '80px', minWidth: '80px', maxWidth: '80px'}}
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              const filters: any = { cash_flow_type_id: root.id, start_date: startDate, end_date: endDate };
                                              openTransactionDialog(filters);
                                            }}
                                            tabIndex={0}
                                            onKeyDown={e => {
                                              if (e.key === 'Enter' || e.key === ' ') {
                                                const filters: any = { cash_flow_type_id: root.id, start_date: startDate, end_date: endDate };
                                                openTransactionDialog(filters);
                                              }
                                            }}
                                            role="button"
                                            aria-label={`Tháng ${mIdx} - ${root.name || root.code || `CF ${rootIdx}`}`}>
                                            {mVal ? formatCurrency(amt) : '-'}
                                          </TableCell>
                                        );
                                      })}
                                      <TableCell className="text-right text-teal-700" style={{width: '100px', minWidth: '100px', maxWidth: '100px'}}>{formatCurrency(yearlyTotal)}</TableCell>
                                    </TableRow>

                                    {/* Children rows */}
                                    {!isCollapsed && Array.isArray(root.childrenStats) && root.childrenStats.length > 0 && root.childrenStats.map((child: any, ci: number) => {
                                      const childKey = `${rootKey}-child-${child.id ?? ci}`;
                                      const childMonthly = Array.isArray(child.monthlyStats) ? child.monthlyStats : [];
                                      const childMonthlyMap = new Map<number, any>(childMonthly.map((m: any) => [Number(m.month), m]));
                                      const childTotal = childMonthly.reduce((s: number, m: any) => s + Number(m.totalAmount || m.amount || 0), 0);
                                      return (
                                        <TableRow key={childKey} className="bg-gray-50 cursor-pointer hover:bg-accent/40 transition"
                                          onClick={() => openTransactionDialog({ cash_flow_type_id: child.id })}
                                          tabIndex={0}
                                          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { openTransactionDialog({ cash_flow_type_id: child.id }); } }}
                                          role="button"
                                          aria-label={child.name}>
                                          <TableCell className="pl-8 font-normal" style={{width: '200px', minWidth: '200px', maxWidth: '200px'}}>• {child.name || `#${child.id ?? ci}`}</TableCell>
                                          <TableCell style={{width: '80px', minWidth: '80px', maxWidth: '80px'}}>{child.code || '-'}</TableCell>
                                          {Array.from({ length: 12 }).map((_, mi) => {
                                            const mIdx = mi + 1;
                                            const mVal = childMonthlyMap.get(mIdx);
                                            const amt = mVal ? (mVal.totalAmount ?? mVal.amount ?? 0) : 0;
                                            const currentYear = tranStatsByCFMonthFilter.year || new Date().getFullYear();
                                            const startDate = `${currentYear}-${String(mIdx).padStart(2, '0')}-01`;
                                            const lastDay = new Date(currentYear, mIdx, 0).getDate();
                                            const endDate = `${currentYear}-${String(mIdx).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
                                            return (
                                              <TableCell key={`child-${childKey}-m-${mIdx}`} 
                                                className="text-right text-sm text-muted-foreground cursor-pointer hover:bg-accent/40 transition" 
                                                style={{width: '80px', minWidth: '80px', maxWidth: '80px'}}
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  const filters: any = { cash_flow_type_id: child.id, start_date: startDate, end_date: endDate };
                                                  openTransactionDialog(filters);
                                                }}
                                                tabIndex={0}
                                                onKeyDown={e => {
                                                  if (e.key === 'Enter' || e.key === ' ') {
                                                    const filters: any = { cash_flow_type_id: child.id, start_date: startDate, end_date: endDate };
                                                    openTransactionDialog(filters);
                                                  }
                                                }}
                                                role="button"
                                                aria-label={`Tháng ${mIdx} - ${child.name || child.code || `Child ${ci}`}`}>
                                                {mVal ? formatCurrency(amt) : '-'}
                                              </TableCell>
                                            );
                                          })}
                                          <TableCell className="text-right text-teal-500" style={{width: '100px', minWidth: '100px', maxWidth: '100px'}}>{formatCurrency(childTotal)}</TableCell>
                                        </TableRow>
                                      );
                                    })}
                                  </div>
                                );
                              })}
                            </TableBody>
                          </Table>
                        </div>
                      </div>
                    </div>
                  )}
                  {/* Raw JSON toggle removed */}
                </CardContent>
              </Card>
            </section>
          </TabsContent>

          <TabsContent value="statsByBudgetMonth">
            <section className="mb-8">
              <div className="mb-2">
                <h2 className="text-lg font-semibold">{tabList.find(tab => tab.key === 'statsByBudgetMonth')?.label || 'Thống kê ngân sách theo tháng'}</h2>
              </div>
              <div className="mb-4">
                <Filter fields={[{ type: 'text', name: 'year', label: 'Năm' }, { type: 'select', name: 'budget_type_id', label: 'Loại ngân sách', options: budgetTypeOptions }]} values={tranStatsByBudgetMonthFilter as any} onChange={handleFilterChange(setTranStatsByBudgetMonthFilter)} />
              </div>
              <Card className="border border-border/60 mt-2">
                <CardContent className="p-4 overflow-y-auto">
                  {/* Balance Summary */}
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <div className="text-sm text-green-700 font-medium">Số dư đầu kỳ</div>
                      <div className="text-2xl font-bold text-green-800">{formatBalance(budgetMonthOpeningBalance)}</div>
                    </div>
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <div className="text-sm text-blue-700 font-medium">Số dư cuối kỳ</div>
                      <div className="text-2xl font-bold text-blue-800">{formatBalance(budgetMonthClosingBalance)}</div>
                    </div>
                  </div>
                  
                  {loadingStatsByBudgetMonth ? (
                    <div className="flex items-center space-x-2"><Loader2 className="h-5 w-5 animate-spin" /><span>{t('common.loading')}</span></div>
                  ) : transactionStatsByBudgetMonth.length === 0 ? (
                    <div className="text-muted-foreground">{t('common.noData')}</div>
                  ) : (
                    <div className="relative">
                      {/* Horizontal Scroll Container */}
                      <div className="overflow-x-auto scrollbar-gutter-stable">
                        {/* Fixed Header Table */}
                        <div className="sticky top-0 z-10 bg-background shadow-sm min-w-max">
                          <Table>
                            <colgroup>
                              <col style={{width: '200px', minWidth: '200px', maxWidth: '200px'}} />
                              <col style={{width: '80px', minWidth: '80px', maxWidth: '80px'}} />
                              {Array.from({ length: 12 }).map((_, i) => (
                                <col key={`header-col-${i + 1}`} style={{width: '100px', minWidth: '100px', maxWidth: '100px'}} />
                              ))}
                              <col style={{width: '100px', minWidth: '100px', maxWidth: '100px'}} />
                            </colgroup>
                            <TableHeader>
                              <TableRow className="bg-gray-50">
                                <TableHead className="text-left font-semibold" style={{width: '200px', minWidth: '200px', maxWidth: '200px'}}>Tên ngân sách</TableHead>
                                <TableHead className="text-left font-semibold" style={{width: '80px', minWidth: '80px', maxWidth: '80px'}}>Mã</TableHead>
                                {Array.from({ length: 12 }).map((_, i) => (
                                  <TableHead key={`bud-header-${i + 1}`} className="text-right font-semibold" style={{width: '100px', minWidth: '100px', maxWidth: '100px'}}>Tháng {i + 1}</TableHead>
                                ))}
                                <TableHead className="text-right font-semibold" style={{width: '100px', minWidth: '100px', maxWidth: '100px'}}>Tổng (Năm)</TableHead>
                                {/* <TableHead className="text-right font-semibold" style={{width: '100px', minWidth: '100px', maxWidth: '100px'}}>Số giao dịch</TableHead> */}
                              </TableRow>
                            </TableHeader>
                          </Table>
                        </div>
                        {/* Scrollable Body */}
                        <div className="overflow-y-auto max-h-[80vh] scrollbar-gutter-stable min-w-max">
                          <Table>
                            <colgroup>
                              <col style={{width: '200px', minWidth: '200px', maxWidth: '200px'}} />
                              <col style={{width: '80px', minWidth: '80px', maxWidth: '80px'}} />
                              {Array.from({ length: 12 }).map((_, i) => (
                                <col key={`body-col-${i + 1}`} style={{width: '100px', minWidth: '100px', maxWidth: '100px'}} />
                              ))}
                              <col style={{width: '100px', minWidth: '100px', maxWidth: '100px'}} />
                            </colgroup>
                            <TableBody>
                              {transactionStatsByBudgetMonth.map((root: any, rootIdx: number) => {
                                const rootKey = `budgetMonth-${root.id ?? rootIdx}`;
                                const isCollapsed = !!collapsedRoots[rootKey];

                                const monthly = Array.isArray(root.monthlyStats) ? root.monthlyStats : [];
                                const monthlyMap = new Map<number, any>(monthly.map((m: any) => [Number(m.month), m]));
                                const yearlyTotal = monthly.reduce((s: number, m: any) => s + Number(m.totalAmount || m.amount || 0), 0);

                                return (
                                  <div style={{ display: 'contents' }} key={rootKey}>
                                    <TableRow
                                      className="cursor-pointer hover:bg-accent/40 transition"
                                      onClick={() => {
                                        // Always open transaction dialog with budget_type_id and date range
                                        const currentYear = tranStatsByBudgetMonthFilter.year || new Date().getFullYear();
                                        const budgetTypeId = tranStatsByBudgetMonthFilter.budget_type_id || root.id;

                                        const filters: any = {};
                                        if (budgetTypeId) filters.budget_type_id = budgetTypeId;
                                        filters.start_date = `${currentYear}-01-01`;
                                        filters.end_date = `${currentYear}-12-31`;

                                        openTransactionDialog(filters);
                                      }}
                                      tabIndex={0}
                                      onKeyDown={e => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                          const currentYear = tranStatsByBudgetMonthFilter.year || new Date().getFullYear();
                                          const budgetTypeId = tranStatsByBudgetMonthFilter.budget_type_id || root.id;

                                          const filters: any = {};
                                          if (budgetTypeId) filters.budget_type_id = budgetTypeId;
                                          filters.start_date = `${currentYear}-01-01`;
                                          filters.end_date = `${currentYear}-12-31`;

                                          openTransactionDialog(filters);
                                        }
                                      }}
                                      role="button"
                                      aria-label={root.name || `Budget ${rootIdx}`}>
                                      <TableCell style={{width: '200px', minWidth: '200px', maxWidth: '200px'}}>
                                        <button
                                          aria-label={isCollapsed ? 'collapse' : 'expand'}
                                          className="mr-2 text-sm p-1 rounded hover:bg-muted"
                                          onClick={(e) => { e.stopPropagation(); toggleRootCollapsed(rootKey); }}
                                        >
                                          {isCollapsed ? (
                                            <ChevronDown className="h-4 w-4 inline" />
                                          ) : (
                                            <ChevronRight className="h-4 w-4 inline" />
                                          )}
                                        </button>
                                        <span className="font-medium">{root.name || `#${root.id ?? rootIdx}`}</span>
                                      </TableCell>
                                      <TableCell className="text-left" style={{width: '80px', minWidth: '80px', maxWidth: '80px'}}>{root.code || '-'}</TableCell>
                                      {Array.from({ length: 12 }).map((_, mi) => {
                                        const mIdx = mi + 1;
                                        const mVal = monthlyMap.get(mIdx);
                                        const amt = mVal ? (mVal.totalAmount ?? mVal.amount ?? 0) : 0;
                                        return (
                                          <TableCell key={`root-${rootKey}-m-${mIdx}`} className="text-right text-sm text-muted-foreground" style={{width: '100px', minWidth: '100px', maxWidth: '100px'}}>{mVal ? formatCurrency(amt) : '-'}</TableCell>
                                        );
                                      })}
                                      <TableCell className="text-right text-orange-700" style={{width: '100px', minWidth: '100px', maxWidth: '100px'}}>{formatCurrency(yearlyTotal)}</TableCell>
                                      {/* <TableCell className="text-right" style={{width: '100px', minWidth: '100px', maxWidth: '100px'}}>{root.transactionCount ?? '-'}</TableCell> */}
                                    </TableRow>

                                    {!isCollapsed && Array.isArray(root.childrenStats) && root.childrenStats.length > 0 && root.childrenStats.map((child: any, ci: number) => {
                                      const childKey = `${rootKey}-child-${child.id ?? ci}`;
                                      const childMonthly = Array.isArray(child.monthlyStats) ? child.monthlyStats : [];
                                      const childMonthlyMap = new Map<number, any>(childMonthly.map((m: any) => [Number(m.month), m]));
                                      const childTotal = childMonthly.reduce((s: number, m: any) => s + Number(m.totalAmount || m.amount || 0), 0);
                                      return (
                                        <TableRow key={childKey} className="bg-gray-50 cursor-pointer hover:bg-accent/40 transition"
                                          onClick={() => openTransactionDialog({ budget_id: child.id })}
                                          tabIndex={0}
                                          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { openTransactionDialog({ budget_id: child.id }); } }}
                                          role="button"
                                          aria-label={child.name}>
                                          <TableCell className="pl-8 font-normal" style={{width: '200px', minWidth: '200px', maxWidth: '200px'}}>• {child.name || `#${child.id ?? ci}`}</TableCell>
                                          <TableCell style={{width: '80px', minWidth: '80px', maxWidth: '80px'}}>{child.code || '-'}</TableCell>
                                          {Array.from({ length: 12 }).map((_, mi) => {
                                            const mIdx = mi + 1;
                                            const mVal = childMonthlyMap.get(mIdx);
                                            const amt = mVal ? (mVal.totalAmount ?? mVal.amount ?? 0) : 0;
                                            return (
                                              <TableCell key={`child-${childKey}-m-${mIdx}`} className="text-right text-sm text-muted-foreground" style={{width: '100px', minWidth: '100px', maxWidth: '100px'}}>{mVal ? formatCurrency(amt) : '-'}</TableCell>
                                            );
                                          })}
                                          <TableCell className="text-right text-orange-600" style={{width: '100px', minWidth: '100px', maxWidth: '100px'}}>{formatCurrency(childTotal)}</TableCell>
                                          {/* <TableCell className="text-right" style={{width: '100px', minWidth: '100px', maxWidth: '100px'}}>{child.transactionCount ?? '-'}</TableCell> */}
                                        </TableRow>
                                      );
                                    })}
                                  </div>
                                );
                              })}
                            </TableBody>
                          </Table>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </section>
          </TabsContent>
          <TabsContent value="cashflow">
            <section className="mb-8">
              <div className="mb-2">
                <h2 className="text-lg font-semibold">{tabList.find(tab => tab.key === 'cashflow')?.label || 'Thống kê dòng tiền theo loại'}</h2>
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
                    <div className="relative">
                      {/* Fixed Header Table */}
                      <div className="sticky top-0 z-10 bg-background shadow-sm">
                        <Table>
                          <colgroup>
                            <col style={{width: '300px', minWidth: '300px', maxWidth: '300px'}} />
                            <col style={{width: '200px', minWidth: '200px', maxWidth: '200px'}} />
                            <col style={{width: '150px', minWidth: '150px', maxWidth: '150px'}} />
                          </colgroup>
                          <TableHeader>
                            <TableRow className="bg-gray-50">
                              <TableHead className="text-left font-semibold" style={{width: '300px', minWidth: '300px', maxWidth: '300px'}}>Tên loại dòng tiền</TableHead>
                              <TableHead className="text-right font-semibold" style={{width: '200px', minWidth: '200px', maxWidth: '200px'}}>Số tiền</TableHead>
                              <TableHead className="text-right font-semibold" style={{width: '150px', minWidth: '150px', maxWidth: '150px'}}>Số giao dịch</TableHead>
                            </TableRow>
                          </TableHeader>
                        </Table>
                      </div>
                      {/* Scrollable Body */}
                      <div className="overflow-y-auto max-h-[80vh] scrollbar-gutter-stable">
                        <Table>
                          <colgroup>
                            <col style={{width: '300px', minWidth: '300px', maxWidth: '300px'}} />
                            <col style={{width: '200px', minWidth: '200px', maxWidth: '200px'}} />
                            <col style={{width: '150px', minWidth: '150px', maxWidth: '150px'}} />
                          </colgroup>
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
                                <TableCell className="font-medium" style={{width: '300px', minWidth: '300px', maxWidth: '300px'}}>
                                  {root.name} <span className="text-xs text-muted-foreground">({root.code})</span>
                                </TableCell>
                                <TableCell className="text-right text-blue-700" style={{width: '200px', minWidth: '200px', maxWidth: '200px'}}>{formatCurrency(root.totalAmount)}</TableCell>
                                <TableCell className="text-right" style={{width: '150px', minWidth: '150px', maxWidth: '150px'}}>{root.transactionCount} {t('common.items')}</TableCell>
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
                                    <TableCell className="pl-8 font-normal" style={{width: '300px', minWidth: '300px', maxWidth: '300px'}}>
                                      {child.name} <span className="text-xs text-muted-foreground">({child.code})</span>
                                    </TableCell>
                                    <TableCell className="text-right text-blue-500" style={{width: '200px', minWidth: '200px', maxWidth: '200px'}}>{formatCurrency(child.totalAmount)}</TableCell>
                                    <TableCell className="text-right" style={{width: '150px', minWidth: '150px', maxWidth: '150px'}}>{child.transactionCount} {t('common.items')}</TableCell>
                                  </TableRow>
                                ))
                                : [])
                            ])}
                          </TableBody>
                        </Table>
                      </div>
                      {totalCfStatsPages > 1 && (
                        <div className="flex flex-col items-center gap-2 mt-3">
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-muted-foreground">Số giao dịch hiển thị:</span>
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
                    </div>
                  )}
                </CardContent>
              </Card>
            </section>
          </TabsContent>
          <TabsContent value="departments">
            <section className="mb-8">
              <div className="mb-2">
                <h2 className="text-lg font-semibold">{tabList.find(tab => tab.key === 'departments')?.label || 'Phòng ban nổi bật'}</h2>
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
                    <div className="relative">
                      {/* Fixed Header Table */}
                      <div className="sticky top-0 z-10 bg-background shadow-sm">
                        <Table>
                          <colgroup>
                            <col style={{width: '250px', minWidth: '250px', maxWidth: '250px'}} />
                            <col style={{width: '200px', minWidth: '200px', maxWidth: '200px'}} />
                            <col style={{width: '150px', minWidth: '150px', maxWidth: '150px'}} />
                            <col style={{width: '150px', minWidth: '150px', maxWidth: '150px'}} />
                          </colgroup>
                          <TableHeader>
                            <TableRow className="bg-gray-50">
                              <TableHead className="text-left font-semibold" style={{width: '250px', minWidth: '250px', maxWidth: '250px'}}>Tên phòng ban</TableHead>
                              <TableHead 
                                className="text-right font-semibold cursor-pointer hover:bg-gray-100 select-none" 
                                style={{width: '200px', minWidth: '200px', maxWidth: '200px'}}
                                onClick={() => {
                                  if (deptSortBy === 'totalAmount') {
                                    setDeptSortOrder(deptSortOrder === 'asc' ? 'desc' : 'asc');
                                  } else {
                                    setDeptSortBy('totalAmount');
                                    setDeptSortOrder('desc');
                                  }
                                }}
                              >
                                Số tiền {deptSortBy === 'totalAmount' && (deptSortOrder === 'asc' ? '↑' : '↓')}
                              </TableHead>
                              <TableHead 
                                className="text-right font-semibold cursor-pointer hover:bg-gray-100 select-none" 
                                style={{width: '150px', minWidth: '150px', maxWidth: '150px'}}
                                onClick={() => {
                                  if (deptSortBy === 'transactionCount') {
                                    setDeptSortOrder(deptSortOrder === 'asc' ? 'desc' : 'asc');
                                  } else {
                                    setDeptSortBy('transactionCount');
                                    setDeptSortOrder('desc');
                                  }
                                }}
                              >
                                Số giao dịch {deptSortBy === 'transactionCount' && (deptSortOrder === 'asc' ? '↑' : '↓')}
                              </TableHead>
                              <TableHead className="text-right font-semibold" style={{width: '150px', minWidth: '150px', maxWidth: '150px'}}>Trung bình</TableHead>
                            </TableRow>
                          </TableHeader>
                        </Table>
                      </div>
                      {/* Scrollable Body */}
                      <div className="overflow-y-auto max-h-[80vh] scrollbar-gutter-stable">
                        <Table>
                          <colgroup>
                            <col style={{width: '250px', minWidth: '250px', maxWidth: '250px'}} />
                            <col style={{width: '200px', minWidth: '200px', maxWidth: '200px'}} />
                            <col style={{width: '150px', minWidth: '150px', maxWidth: '150px'}} />
                            <col style={{width: '150px', minWidth: '150px', maxWidth: '150px'}} />
                          </colgroup>
                          <TableBody>
                            {pagedDepartments.map((dept, idx) => (
                              <TableRow key={idx}
                                className="cursor-pointer hover:bg-accent/40 transition"
                                onClick={() => openTransactionDialog({ deparment_id: dept['CashFlow.Department.id'] })}
                                tabIndex={0}
                                onKeyDown={e => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    openTransactionDialog({ deparment_id: dept['CashFlow.Department.id'] });
                                  }
                                }}
                                role="button"
                                aria-label={dept['CashFlow.Department.name']}>
                                <TableCell className="font-medium" style={{width: '250px', minWidth: '250px', maxWidth: '250px'}}>{dept['CashFlow.Department.name']}</TableCell>
                                <TableCell className="text-right text-purple-700" style={{width: '200px', minWidth: '200px', maxWidth: '200px'}}>{formatCurrency(dept.totalAmount)}</TableCell>
                                <TableCell className="text-right" style={{width: '150px', minWidth: '150px', maxWidth: '150px'}}>{dept.transactionCount} {t('common.items')}</TableCell>
                                <TableCell className="text-right" style={{width: '150px', minWidth: '150px', maxWidth: '150px'}}>{formatCurrency(dept.totalAmount / dept.transactionCount || 0)}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                      {totalDeptPages > 1 && (
                        <div className="flex flex-col items-center gap-2 mt-3">
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-muted-foreground">Số giao dịch hiển thị:</span>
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
                    </div>
                  )}
                </CardContent>
              </Card>
            </section>
          </TabsContent>
          <TabsContent value="budget">
            <section className="mb-8">
              <div className="mb-2">
                <h2 className="text-lg font-semibold">{tabList.find(tab => tab.key === 'budget')?.label || 'Hiệu suất sử dụng ngân sách'}</h2>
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
                    <div className="relative">
                      {/* Fixed Header Table */}
                      <div className="sticky top-0 z-10 bg-background shadow-sm">
                        <Table>
                          <colgroup>
                            <col style={{width: '400px', minWidth: '400px', maxWidth: '400px'}} />
                            <col style={{width: '200px', minWidth: '200px', maxWidth: '200px'}} />
                            <col style={{width: '150px', minWidth: '150px', maxWidth: '150px'}} />
                          </colgroup>
                          <TableHeader>
                            <TableRow className="bg-gray-50">
                              <TableHead className="text-left font-semibold" style={{width: '400px', minWidth: '400px', maxWidth: '400px'}}>Tên ngân sách</TableHead>
                              <TableHead className="text-right font-semibold" style={{width: '200px', minWidth: '200px', maxWidth: '200px'}}>Tổng số tiền</TableHead>
                              <TableHead className="text-right font-semibold" style={{width: '150px', minWidth: '150px', maxWidth: '150px'}}>Số giao dịch</TableHead>
                            </TableRow>
                          </TableHeader>
                        </Table>
                      </div>
                      {/* Scrollable Body */}
                      <div className="overflow-y-auto max-h-[80vh] scrollbar-gutter-stable">
                        <Table>
                          <colgroup>
                            <col style={{width: '400px', minWidth: '400px', maxWidth: '400px'}} />
                            <col style={{width: '200px', minWidth: '200px', maxWidth: '200px'}} />
                            <col style={{width: '150px', minWidth: '150px', maxWidth: '150px'}} />
                          </colgroup>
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
                                <TableCell className="font-medium" style={{width: '400px', minWidth: '400px', maxWidth: '400px'}}>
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
                                <TableCell className="text-right text-orange-700" style={{width: '200px', minWidth: '200px', maxWidth: '200px'}}>{formatCurrency(item.totalSpent)}</TableCell>
                                <TableCell className="text-right" style={{width: '150px', minWidth: '150px', maxWidth: '150px'}}>{item.transactionCount} {t('common.items')}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                      {totalBudgetPages > 1 && (
                        <div className="flex flex-col items-center gap-2 mt-3">
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-muted-foreground">Số giao dịch hiển thi:</span>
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
                    </div>
                  )}
                </CardContent>
              </Card>
            </section>
          </TabsContent>
          <TabsContent value="statsByCL">
            <section className="mb-8">
              <div className="mb-2">
                <h2 className="text-lg font-semibold">{tabList.find(tab => tab.key === 'statsByCL')?.label || 'Thống kê giao dịch theo dòng tiền'}</h2>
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
                    <div className="relative">
                      {/* Fixed Header Table */}
                      <div className="sticky top-0 z-10 bg-background shadow-sm">
                        <Table>
                          <colgroup>
                            <col style={{width: '300px', minWidth: '300px', maxWidth: '300px'}} />
                            <col style={{width: '120px', minWidth: '120px', maxWidth: '120px'}} />
                            <col style={{width: '200px', minWidth: '200px', maxWidth: '200px'}} />
                            <col style={{width: '150px', minWidth: '150px', maxWidth: '150px'}} />
                            <col style={{width: '120px', minWidth: '120px', maxWidth: '120px'}} />
                            <col style={{width: '150px', minWidth: '150px', maxWidth: '150px'}} />
                          </colgroup>
                          <TableHeader>
                            <TableRow className="bg-gray-50">
                              <TableHead className="text-left font-semibold" style={{width: '300px', minWidth: '300px', maxWidth: '300px'}}>Tên dòng tiền</TableHead>
                              <TableHead className="text-left font-semibold" style={{width: '120px', minWidth: '120px', maxWidth: '120px'}}>Mã</TableHead>
                              <TableHead className="text-left font-semibold" style={{width: '200px', minWidth: '200px', maxWidth: '200px'}}>Phòng ban</TableHead>
                              <TableHead className="text-right font-semibold" style={{width: '150px', minWidth: '150px', maxWidth: '150px'}}>Số tiền</TableHead>
                              <TableHead className="text-right font-semibold" style={{width: '120px', minWidth: '120px', maxWidth: '120px'}}>Số giao dịch</TableHead>
                              <TableHead className="text-right font-semibold" style={{width: '150px', minWidth: '150px', maxWidth: '150px'}}>Trung bình</TableHead>
                            </TableRow>
                          </TableHeader>
                        </Table>
                      </div>
                      {/* Scrollable Body */}
                      <div className="overflow-y-auto max-h-[80vh] scrollbar-gutter-stable">
                        <DragDropContext onDragEnd={handleStatsByCLDragEnd}>
                          <Table>
                            <colgroup>
                              <col style={{width: '300px', minWidth: '300px', maxWidth: '300px'}} />
                              <col style={{width: '120px', minWidth: '120px', maxWidth: '120px'}} />
                              <col style={{width: '200px', minWidth: '200px', maxWidth: '200px'}} />
                              <col style={{width: '150px', minWidth: '150px', maxWidth: '150px'}} />
                              <col style={{width: '120px', minWidth: '120px', maxWidth: '120px'}} />
                              <col style={{width: '150px', minWidth: '150px', maxWidth: '150px'}} />
                            </colgroup>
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
                                            <TableCell className="font-medium flex items-center gap-2" style={{width: '300px', minWidth: '300px', maxWidth: '300px'}}>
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
                                            <TableCell style={{width: '120px', minWidth: '120px', maxWidth: '120px'}}>{root.code}</TableCell>
                                            <TableCell style={{width: '200px', minWidth: '200px', maxWidth: '200px'}}>-</TableCell>
                                            <TableCell className="text-right text-teal-700" style={{width: '150px', minWidth: '150px', maxWidth: '150px'}}>{formatCurrency(root.totalAmount)}</TableCell>
                                            <TableCell className="text-right" style={{width: '120px', minWidth: '120px', maxWidth: '120px'}}>{root.transactionCount} {t('common.items')}</TableCell>
                                            <TableCell className="text-right" style={{width: '150px', minWidth: '150px', maxWidth: '150px'}}>{formatCurrency(root.averageAmount || 0)}</TableCell>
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
                                              <TableCell className="pl-8 font-normal flex items-center gap-2" style={{width: '300px', minWidth: '300px', maxWidth: '300px'}}>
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
                                              <TableCell style={{width: '120px', minWidth: '120px', maxWidth: '120px'}}>{child.code}</TableCell>
                                              <TableCell style={{width: '200px', minWidth: '200px', maxWidth: '200px'}}>-</TableCell>
                                              <TableCell className="text-right text-teal-500" style={{width: '150px', minWidth: '150px', maxWidth: '150px'}}>{formatCurrency(child.totalAmount)}</TableCell>
                                              <TableCell className="text-right" style={{width: '120px', minWidth: '120px', maxWidth: '120px'}}>{child.transactionCount} {t('common.items')}</TableCell>
                                              <TableCell className="text-right" style={{width: '150px', minWidth: '150px', maxWidth: '150px'}}>{formatCurrency(child.averageAmount || 0)}</TableCell>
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
                                                  <TableCell className="pl-16 font-normal" style={{width: '300px', minWidth: '300px', maxWidth: '300px'}}>&nbsp;&nbsp;&nbsp;• {cf.CashFlow?.name}</TableCell>
                                                  <TableCell style={{width: '120px', minWidth: '120px', maxWidth: '120px'}}>{cf.CashFlow?.code}</TableCell>
                                                  <TableCell style={{width: '200px', minWidth: '200px', maxWidth: '200px'}}>{cf.CashFlow?.Department?.name || '-'}</TableCell>
                                                  <TableCell className="text-right" style={{width: '150px', minWidth: '150px', maxWidth: '150px'}}>{formatCurrency(cf.totalAmount)}</TableCell>
                                                  <TableCell className="text-right" style={{width: '120px', minWidth: '120px', maxWidth: '120px'}}>{cf.transactionCount} {t('common.items')}</TableCell>
                                                  <TableCell className="text-right" style={{width: '150px', minWidth: '150px', maxWidth: '150px'}}>{formatCurrency(cf.averageAmount || 0)}</TableCell>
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
                                              <TableCell className="pl-8 font-normal" style={{width: '300px', minWidth: '300px', maxWidth: '300px'}}>• {cf.CashFlow?.name}</TableCell>
                                              <TableCell style={{width: '120px', minWidth: '120px', maxWidth: '120px'}}>{cf.CashFlow?.code}</TableCell>
                                              <TableCell style={{width: '200px', minWidth: '200px', maxWidth: '200px'}}>{cf.CashFlow?.Department?.name || '-'}</TableCell>
                                              <TableCell className="text-right" style={{width: '150px', minWidth: '150px', maxWidth: '150px'}}>{formatCurrency(cf.totalAmount)}</TableCell>
                                              <TableCell className="text-right" style={{width: '120px', minWidth: '120px', maxWidth: '120px'}}>{cf.transactionCount} {t('common.items')}</TableCell>
                                              <TableCell className="text-right" style={{width: '150px', minWidth: '150px', maxWidth: '150px'}}>{formatCurrency(cf.averageAmount || 0)}</TableCell>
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
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </section>
          </TabsContent>
        </Tabs>
        {/* Modal Nhập tên mới */}
        {renameModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-30">
            <div className="bg-white rounded-lg shadow-lg p-6 min-w-[320px]">
              <h3 className="text-lg font-semibold mb-2">Nhập tên mới</h3>
              <input
                className="border rounded px-3 py-2 w-full mb-3"
                value={renameValue}
                onChange={e => setRenameValue(e.target.value)}
                placeholder="Nhập tên mới cho tab"
                autoFocus
              />
              <input
              type="number" 
              className="border rounded px-3 py-2 mb-3 w-full" 
              value={renamePosition} 
              onChange={e => setRenamePosition(parseInt(e.target.value) || 0)} 
              placeholder="Nhập số thứ tự" 
            /> 
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setRenameModalOpen(false)}>Hủy</Button>
                <Button onClick={handleRenameConfirm}>Lưu</Button>
              </div>
            </div>
          </div>
        )}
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
