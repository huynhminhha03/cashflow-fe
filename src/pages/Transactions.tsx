import React from 'react';
import { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, Receipt, Filter, Calendar, Eye, ArrowUpDown, ChevronUp, ChevronDown, Settings, X } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Check, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import {
  TransactionService,
  CashFlowService,
  CashFlowTypeService,
  BudgetService,
  BudgetTypeService,
  DepartmentService,
  CurrencyService,
  PeriodService,
  apiClient,
  type Transaction,
  type CashFlow,
  type Budget,
  type BudgetType,
  type Department,
  type Currency
} from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { useInlineEdit } from '@/hooks/useInlineEdit';
import { useLocation } from 'react-router-dom';

const Transactions = () => {
  const location = useLocation();
  const [filtersReady, setFiltersReady] = useState(false);
  const [totalAmount, setTotalAmount] = useState(0);
  const [periods, setPeriods] = useState([]);
  const [filterPeriodSearch, setFilterPeriodSearch] = useState('');
  const [viewingTransaction, setViewingTransaction] = useState<Transaction | null>(null);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [cashFlows, setCashFlows] = useState<CashFlow[]>([]);
  const [cashFlowTypes, setCashFlowTypes] = useState<any[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [budgetTypes, setBudgetTypes] = useState<BudgetType[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [filters, setFilters] = useState({
    start_date: '',
    end_date: '',
    cash_flow_id: 'all',
    budget_id: 'all',
    department_id: 'all',
    cash_flow_type_id: 'all',
    budget_type_id: 'all',
    limit: '',
    period_id: 'all',
    is_paid: 'all',
    have_documents: 'all',
    is_revenue: 'all',
    amount_min: '',
    amount_max: '',
    currency_id: 'all',
  });

  // Sorting state
  const [sortConfig, setSortConfig] = useState<{
    key: string;
    direction: 'asc' | 'desc';
  } | null>(null);
  const [sortColumn, setSortColumn] = useState<string>('transaction_day');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Available filters configuration
  const [availableFilters, setAvailableFilters] = useState({
    start_date: { label: 'Từ ngày', type: 'date' as const, enabled: true },
    end_date: { label: 'Đến ngày', type: 'date' as const, enabled: true },
    amount_min: { label: 'Số tiền từ', type: 'number' as const, enabled: true },
    amount_max: { label: 'Số tiền đến', type: 'number' as const, enabled: true },
    currency_id: { label: 'Loại tiền', type: 'select' as const, enabled: true },
    period_id: { label: 'Kỳ', type: 'select' as const, enabled: true },
    cash_flow_type_id: { label: 'Loại dòng tiền', type: 'select' as const, enabled: true },
    cash_flow_id: { label: 'Dòng tiền', type: 'select' as const, enabled: true },
    budget_type_id: { label: 'Loại ngân sách', type: 'select' as const, enabled: true },
    budget_id: { label: 'Ngân sách', type: 'select' as const, enabled: true },
    department_id: { label: 'Phòng ban', type: 'select' as const, enabled: true },
    is_revenue: { label: 'Thu chi', type: 'select' as const, enabled: true },
    is_paid: { label: 'Đã thực hiện', type: 'select' as const, enabled: true },
    have_documents: { label: 'Chứng từ', type: 'select' as const, enabled: true },
  });

  // Filter management functions
  const toggleFilter = (key: string) => {
    setAvailableFilters(prev => ({
      ...prev,
      [key]: { ...prev[key], enabled: !prev[key].enabled }
    }));
  };

  const resetFilterConfig = () => {
    setAvailableFilters(prev =>
      Object.keys(prev).reduce((acc, key) => ({
        ...acc,
        [key]: { ...prev[key], enabled: true }
      }), {} as typeof prev)
    );
  };

  const [formData, setFormData] = useState({
    cash_flow_id: '',
    budget_id: '',
    currency_id: '',
    partner_info: '',
    foreign_currency: '',
    exchange_value: '',
    amount: '',
    suggested_code: '',
    description: '',
    transaction_day: '',
    is_paid: 'true',
    have_documents: 'false',
  });
  // Money type for the form: 'revenue' or 'expense'
  const [moneyType, setMoneyType] = useState<'revenue' | 'expense' | null>(null);
  const [currencySearch, setCurrencySearch] = useState('');
  const [openCashFlowPopover, setOpenCashFlowPopover] = useState(false);
  const [openBudgetPopover, setOpenBudgetPopover] = useState(false);
  const [openFilterCashFlowPopover, setOpenFilterCashFlowPopover] = useState(false);
  const [openFilterBudgetPopover, setOpenFilterBudgetPopover] = useState(false);
  const [cashFlowSearch, setCashFlowSearch] = useState('');
  const [budgetSearch, setBudgetSearch] = useState('');
  const [filterCashFlowSearch, setFilterCashFlowSearch] = useState('');
  const [filterBudgetSearch, setFilterBudgetSearch] = useState('');
  const [filterBudgetTypeSearch, setFilterBudgetTypeSearch] = useState('');
  const [filterDepartmentSearch, setFilterDepartmentSearch] = useState('');
  const [scrollPosition, setScrollPosition] = useState(0);

  // Initialize toast hook
  const { toast } = useToast();

  // Save and restore scroll position when dialog opens/closes
  useEffect(() => {
    if (isDialogOpen) {
      // Save current scroll position when dialog opens
      setScrollPosition(window.scrollY);
    } else {
      // Restore scroll position when dialog closes
      setTimeout(() => {
        window.scrollTo(0, scrollPosition);
      }, 0);
    }
  }, [isDialogOpen, scrollPosition]);

  // Initialize inline editing hook
  const inlineEdit = useInlineEdit<Transaction>({
    onUpdate: async (id, data) => {
      const response = await TransactionService.update(id, data);
      if (response.success) {
        // Update local state
        const updated = ((response.data as any)?.transaction || (response.data as any)?.transactions) || data;
        setTransactions((prev) => prev.map((t) => (t.id === id ? { ...t, ...(updated as any) } : t)));
        // Reload all data to ensure consistency
        await fetchTransactions();
        // await fetchCurrencies();
        // await fetchCashFlows(moneyType);
        // await fetchBudgets();
        // await fetchBudgetTypes();
        // await fetchDepartments();
        // await fetchCashFlowTypes();
        // await fetchPeriods();
      }
      return response;
    },
  });

  // Handle exchange rate for inline editing
  useEffect(() => {
    if (inlineEdit.editingRowId) {
      const edits = inlineEdit.getRowEdits(inlineEdit.editingRowId);
      const transaction = transactions.find(t => t.id === inlineEdit.editingRowId);
      
      if (transaction && edits) {
        const currencyId = (edits as any).currency_id !== undefined ? (edits as any).currency_id : transaction.currency_id;
        const transactionDay = (edits as any).transaction_day !== undefined ? (edits as any).transaction_day : transaction.transaction_day;
        
        const selectedCurrency = currencies.find(c => c.id === currencyId);
        const todayStr = new Date().toLocaleDateString('en-CA');
        const isToday = transactionDay === todayStr;

        if (selectedCurrency && selectedCurrency.code !== 'VND' && isToday) {
          // Auto-fill exchange rate for today's transactions with non-VND currency
          if (selectedCurrency.exchange_value && (edits as any).exchange_value !== selectedCurrency.exchange_value) {
            inlineEdit.updateInlineEdit(inlineEdit.editingRowId, 'exchange_value' as keyof Transaction, selectedCurrency.exchange_value);
          }
        }
      }
    }
  }, [inlineEdit.editingRowId, currencies, transactions, inlineEdit.getRowEdits(inlineEdit.editingRowId || 0)]);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const params: any = {
        page,
        search: search || undefined,
        sortBy: sortColumn,
        sortOrder: sortDirection,
      };

      // If itemsPerPage === 0 (user selected 'Tất cả'), send a safe large limit to avoid omitting param
      // This avoids returning infinite/huge result sets unexpectedly while still approximating 'all'.
      // Only include limit if itemsPerPage > 0. itemsPerPage === 0 means 'all'.
      if (itemsPerPage > 0) params.limit = itemsPerPage;

      // Add filters
      if (filters.start_date) params.start_date = filters.start_date;
      if (filters.end_date) params.end_date = filters.end_date;
      if (filters.cash_flow_id && filters.cash_flow_id !== 'all') params.cash_flow_id = parseInt(filters.cash_flow_id);
      if (filters.budget_id && filters.budget_id !== 'all') params.budget_id = parseInt(filters.budget_id);
      if (filters.department_id && filters.department_id !== 'all') params.department_id = parseInt(filters.department_id);
      if (filters.cash_flow_type_id && filters.cash_flow_type_id !== 'all') params.cash_flow_type_id = parseInt(filters.cash_flow_type_id);
      if (filters.budget_type_id && filters.budget_type_id !== 'all') params.budget_type_id = parseInt(filters.budget_type_id);
      if (filters.period_id && filters.period_id !== 'all') params.period_id = parseInt(filters.period_id);
      if (filters.is_paid && filters.is_paid !== 'all') params.is_paid = filters.is_paid === 'true';
      if (filters.have_documents && filters.have_documents !== 'all') params.have_documents = filters.have_documents === 'true';
      if (filters.is_revenue && filters.is_revenue !== 'all') params.is_revenue = filters.is_revenue === 'true';
      if (filters.amount_min) params.amount_min = parseFloat(filters.amount_min);
      if (filters.amount_max) params.amount_max = parseFloat(filters.amount_max);
      if (filters.currency_id && filters.currency_id !== 'all') params.currency_id = parseInt(filters.currency_id);

      console.log('Fetching transactions with API params:', params);
      console.log('Current filters state:', filters);


      const response = await TransactionService.getAll(params);

      console.log('API Response received:', response);

      if (response.success) {
        const transactionData = response.data.transactions || response.data.transaction;
        console.log('Transaction data from API:', transactionData);
        console.log('Is transaction data array?', Array.isArray(transactionData));

        const processedData = Array.isArray(transactionData) ? transactionData : [];
        console.log('Processed transaction data:', processedData);
        console.log('Setting transactions to state with length:', processedData.length);

        setTransactions(processedData);

        // Lấy tổng tiền từ API
        if ('totalAmount' in response.data && typeof response.data.totalAmount === 'number') {
          setTotalAmount(response.data.totalAmount);
        } else {
          setTotalAmount(0);
        }
        const pagination = response.data.pagination;
        console.log('Pagination data:', pagination);

        if (pagination && typeof pagination === 'object') {
          if ('totalItems' in pagination) {
            setTotal(pagination.totalItems);
            console.log('Set total items to:', pagination.totalItems);
          }
          if ('totalPages' in pagination) {
            setTotalPages(pagination.totalPages);
            console.log('Set total pages to:', pagination.totalPages);
          }
          // Only update itemsPerPage from server when the user didn't explicitly
          // choose the "Tất cả" option (itemsPerPage === 0). This preserves the
          // user's selection of "Tất cả" rather than being overwritten by the
          // server's pagination response.
          if ('itemsPerPage' in pagination && itemsPerPage !== 0) {
            setItemsPerPage(pagination.itemsPerPage);
            console.log('Set items per page to:', pagination.itemsPerPage);
          }
        }
      } else {
        console.log('API response not successful:', response);
      }
    } catch (error) {
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách giao dịch",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };
  const fetchCashFlowTypes = async () => {
    try {
      const response = await CashFlowTypeService.getAll({ limit: 100 });
      if (response.success) {
        const cashFlowTypeData = response.data.cashFlowTypes || response.data.cashFlowType;
        setCashFlowTypes(Array.isArray(cashFlowTypeData) ? cashFlowTypeData : []);
      }
    } catch (error) {
      console.error('Error fetching cash flow types:', error);
    }
  };

  const fetchCashFlows = async (moneyTypeParam?: 'revenue' | 'expense') => {
    try {
      const params: any = { limit: 1000 };
      if (moneyTypeParam) {
        // Send explicit param `cash_flow_type_target` so backend filters by revenue/expense
        params.cash_flow_type_target = moneyTypeParam;
      }
      const response = await CashFlowService.getAll(params);
      if (response.success) {
        const cashFlowData = response.data.cashFlows || response.data.cashFlow;
        setCashFlows(Array.isArray(cashFlowData) ? cashFlowData : []);
      }
    } catch (error) {
      console.error('Error fetching cash flows:', error);
    }
  };

  const fetchCurrencies = async () => {
    try {
      const response = await CurrencyService.getAll({ limit: 100 });
      if (response.success) {
        const currencyData = response.data.currencies;
        setCurrencies(Array.isArray(currencyData) ? currencyData : []);
      }
    } catch (error) {
      console.error('Error fetching currencies:', error);
    }
  };

  const fetchBudgets = async () => {
    try {
      const response = await BudgetService.getAll({ limit: 100 });
      if (response.success) {
        const budgetData = response.data.budgets || response.data.budget;
        setBudgets(Array.isArray(budgetData) ? budgetData : []);
      }
    } catch (error) {
      console.error('Error fetching budgets:', error);
    }
  };

  const fetchBudgetTypes = async () => {
    try {
      const response = await BudgetTypeService.getAll({ limit: 100 });
      if (response.success) {
        const budgetTypeData = response.data.budgetTypes || response.data.budgetType;
        setBudgetTypes(Array.isArray(budgetTypeData) ? budgetTypeData : []);
      }
    } catch (error) {
      console.error('Error fetching budget types:', error);
    }
  };

  const fetchDepartments = async () => {
    try {
      const response = await DepartmentService.getAll({ limit: 100 });
      if (response.success) {
        const departmentData = response.data.departments || response.data.department;
        setDepartments(Array.isArray(departmentData) ? departmentData : []);
      }
    } catch (error) {
      console.error('Error fetching departments:', error);
    }
  };

  // Handle URL query parameters
  useEffect(() => {
    const params = new URLSearchParams(location.search);

    // Get all possible parameters from URL
    const urlParams = {
      department_id: params.get('department_id'),
      cash_flow_id: params.get('cash_flow_id'),
      budget_id: params.get('budget_id'),
      cash_flow_type_id: params.get('cash_flow_type_id'),
      budget_type_id: params.get('budget_type_id'),
      start_date: params.get('start_date'),
      end_date: params.get('end_date'),
      period_id: params.get('period_id'),
      limit: params.get('limit')
    };

    // Debug log để kiểm tra parameters
    console.log('URL Parameters:', urlParams);
    console.log('Current filters:', filters);

    let needsUpdate = false;
    const newFilters = { ...filters };

    // Update filters for each parameter if it exists and is different
    Object.entries(urlParams).forEach(([key, value]) => {
      if (value && value !== filters[key as keyof typeof filters]) {
        (newFilters as any)[key] = value;
        needsUpdate = true;
      }
    });

    if (needsUpdate) {
      console.log('Updating filters to:', newFilters);
      setFilters(newFilters);
      setPage(1);
    }

    // Always mark filters as ready after processing URL params
    setFiltersReady(true);
  }, [location.search]);

  // Fetch transactions when page or filters change
  useEffect(() => {
    console.log('Fetch useEffect triggered:', { filtersReady, page, filters });
    if (!filtersReady) {
      console.log('Filters not ready, skipping fetch');
      return;
    }
    console.log('Fetching transactions with filters:', filters);
    setTransactions([]);
    fetchTransactions();
  }, [page, filters, filtersReady]);

  // Refetch when itemsPerPage changes
  useEffect(() => {
    setPage(1);
    if (filtersReady) {
      fetchTransactions();
    }
  }, [itemsPerPage]);

  // Debug useEffect to monitor transactions state
  useEffect(() => {
    console.log('Transactions state changed:', {
      transactions,
      length: transactions.length,
      loading,
      filtersReady,
      page,
      total
    });
  }, [transactions, loading, filtersReady, page, total]);

  // Debounce search effect - chỉ gọi khi search thay đổi
  useEffect(() => {
    if (search === '') {
      setPage(1);
      fetchTransactions();
      return;
    }

    const timer = setTimeout(() => {
      setPage(1); // Reset to first page when searching
      fetchTransactions();
    }, 500);

    return () => clearTimeout(timer);
  }, [search]);

  // Fetch transactions when sort changes
  useEffect(() => {
    if (filtersReady) {
      fetchTransactions();
    }
  }, [sortColumn, sortDirection]);

  // Sorting functions
  // Duplicate handleSort removed to fix redeclaration error

  // Fetch reference data chỉ 1 lần khi component mount
  // Fetch periods
  const fetchPeriods = async () => {
    try {
      // Thay bằng PeriodService.getAll nếu có
      const response = await PeriodService.getAll({ limit: 100 });
      if (response.success) {
        const periodData = response.data.periods || [];
        setPeriods(Array.isArray(periodData) ? periodData : []);
      }
    } catch (error) {
      console.error('Error fetching periods:', error);
    }
  };

  useEffect(() => {
    // initial load and whenever moneyType changes
    fetchCashFlows(moneyType);
    fetchBudgets();
    fetchBudgetTypes();
    fetchDepartments();
    fetchCurrencies();
    fetchPeriods();
    fetchCashFlowTypes();
  }, []);

  // re-fetch cash flows if user toggles Thu/Chi in the form
  useEffect(() => {
    fetchCashFlows(moneyType);
  }, [moneyType]);
  // Lọc dòng tiền theo loại dòng tiền đã chọn
  const getFilteredCashFlows = () => {
    let filtered = cashFlows;
    // Filter by selected cash flow type filter if present
    if (filters.cash_flow_type_id && filters.cash_flow_type_id !== 'all') {
      filtered = filtered.filter(cf => cf.cash_flow_type_id && cf.cash_flow_type_id.toString() === filters.cash_flow_type_id);
    }
    // Additionally filter by moneyType selected in the create/edit form (revenue/expense)
    if (moneyType) {
      filtered = filtered.filter(cf => {
        const target = cf.CashFlowType?.cash_flow_type_target;
        return target ? target === moneyType : true;
      });
    }
    // Filter by search
    if (filterCashFlowSearch) {
      filtered = filtered.filter(cf =>
        cf.name.toLowerCase().includes(filterCashFlowSearch.toLowerCase()) ||
        cf.code.toLowerCase().includes(filterCashFlowSearch.toLowerCase())
      );
    }
    return filtered;
  };

  // Reset budget_id khi budget_type_id thay đổi để tránh conflict
  useEffect(() => {
    if (filters.budget_type_id !== 'all' && filters.budget_id !== 'all') {
      const selectedBudget = budgets.find(b => b.id.toString() === filters.budget_id);
      if (selectedBudget && selectedBudget.budget_type_id?.toString() !== filters.budget_type_id) {
        setFilters(prev => ({ ...prev, budget_id: 'all' }));
      }
    }
  }, [filters.budget_type_id, budgets, filters.budget_id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const submitData: any = {
        ...formData,
        cash_flow_id: parseInt(formData.cash_flow_id),
        budget_id: parseInt(formData.budget_id),
        currency_id: formData.currency_id ? parseInt(formData.currency_id) : null,
        is_paid: formData.is_paid === 'true',
        have_documents: formData.have_documents === 'true',
      };
      // Conditional logic for VND
      const selectedCurrency = currencies.find(c => c.id.toString() === formData.currency_id);
      if (selectedCurrency && selectedCurrency.code !== 'VND') {
        submitData.foreign_currency = formData.foreign_currency;
        submitData.exchange_value = formData.exchange_value;
        submitData.amount = '';
      } else {
        submitData.amount = formData.amount;
        submitData.foreign_currency = '';
        submitData.exchange_value = '';
      }
      if (editingTransaction) {
        const response = await TransactionService.update(editingTransaction.id, submitData);
        if (response.success) {
          toast({
            title: "Thành công",
            description: "Cập nhật giao dịch thành công",
          });
        }
      } else {
        const response = await TransactionService.create(submitData);
        if (response.success) {
          toast({
            title: "Thành công",
            description: "Tạo giao dịch thành công",
          });
        }
      }

      setIsDialogOpen(false);
      setEditingTransaction(null);
      setFormData({
        cash_flow_id: '',
        budget_id: '',
        currency_id: '',
        partner_info: '',
        foreign_currency: '',
        exchange_value: '',
        amount: '',
        suggested_code: '',
        description: '',
        transaction_day: '',
        is_paid: 'true',
        have_documents: 'false',
      });
      fetchTransactions();
    } catch (error) {
      toast({
        title: "Lỗi",
        description: error instanceof Error ? error.message : "Đã xảy ra lỗi",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (transaction: Transaction) => {
    setEditingTransaction(transaction);
    setFormData({
      cash_flow_id: transaction.cash_flow_id?.toString() || '',
      budget_id: transaction.budget_id?.toString() || '',
      currency_id: transaction.currency_id?.toString() || '',
      partner_info: transaction.partner_info || '',
      foreign_currency: transaction.foreign_currency || '',
      exchange_value: transaction.exchange_value || '',
      amount: transaction.amount || '',
      transaction_day: transaction.transaction_day || '',
      is_paid: transaction.is_paid ? 'true' : 'false',
      have_documents: transaction.have_documents ? 'true' : 'false',
      suggested_code: transaction.suggested_code || '',
      description: transaction.description || '',
    });
    // Determine moneyType from CashFlowType target if available
    const cfTarget = transaction.CashFlow?.CashFlowType?.cash_flow_type_target;
    if (cfTarget === 'revenue' || cfTarget === 'expense') {
      setMoneyType(cfTarget);
    } else {
      const num = parseFloat(transaction.amount as any);
      setMoneyType(!isNaN(num) && num >= 0 ? 'revenue' : 'expense');
    }
    setIsDialogOpen(true);
  };

  // If transaction_day equals today's date and selected currency is not VND,
  // use the currency's stored exchange_value (from DB) and lock the input.
  // If transaction_day is different, allow user to edit exchange_value.
  React.useEffect(() => {
    try {
      const selectedCurrency = currencies.find(c => c.id.toString() === formData.currency_id);
      // Use local YYYY-MM-DD format to match input[type=date] value
      const todayStr = new Date().toLocaleDateString('en-CA');
      const isToday = formData.transaction_day === todayStr;

      if (selectedCurrency && selectedCurrency.code !== 'VND' && isToday) {
        // If DB rate exists and differs from current form value, update it.
        if (selectedCurrency.exchange_value && formData.exchange_value !== selectedCurrency.exchange_value) {
          setFormData(prev => ({ ...prev, exchange_value: selectedCurrency.exchange_value }));
        }
      }
      // Do not clear user's custom input when switching away from today; allow manual edit.
    } catch (err) {
      // silent
    }
  }, [formData.transaction_day, formData.currency_id, currencies]);

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa giao dịch này?')) return;

    try {
      const response = await TransactionService.delete(id);
      if (response.success) {
        toast({
          title: "Thành công",
          description: "Xóa giao dịch thành công",
        });
        fetchTransactions();
      }
    } catch (error) {
      toast({
        title: "Lỗi",
        description: error instanceof Error ? error.message : "Đã xảy ra lỗi",
        variant: "destructive",
      });
    }
  };

  const resetForm = () => {
    setEditingTransaction(null);
    setFormData({
      cash_flow_id: '',
      budget_id: '',
      currency_id: '',
      partner_info: '',
      foreign_currency: '',
      exchange_value: '',
      amount: '',
      suggested_code: '',
      description: '',
      transaction_day: '',
      is_paid: 'true',
      have_documents: 'false',
    });
    setOpenCashFlowPopover(false);
    setOpenBudgetPopover(false);
    setCashFlowSearch('');
    setBudgetSearch('');
    setCurrencySearch('');
  };

  // Helper to determine if exchange input should be locked (today + non-VND)
  const isExchangeLocked = React.useMemo(() => {
    const selectedCurrency = currencies.find(c => c.id.toString() === formData.currency_id);
    const todayStr = new Date().toLocaleDateString('en-CA');
    return Boolean(selectedCurrency && selectedCurrency.code !== 'VND' && formData.transaction_day === todayStr);
  }, [formData.transaction_day, formData.currency_id, currencies]);

  const clearFilters = () => {
    setFilters({
      start_date: '',
      end_date: '',
      cash_flow_id: 'all',
      budget_id: 'all',
      department_id: 'all',
      cash_flow_type_id: 'all',
      budget_type_id: 'all',
      limit: '',
      period_id: 'all',
      is_paid: 'all',
      have_documents: 'all',
      is_revenue: 'all',
      amount_min: '',
      amount_max: '',
      currency_id: 'all',
    });
    setOpenFilterCashFlowPopover(false);
    setOpenFilterBudgetPopover(false);
    setFilterCashFlowSearch('');
    setFilterBudgetSearch('');
    setFilterBudgetTypeSearch('');
    setFilterDepartmentSearch('');
  };

  // Sorting functions
  const handleSort = (key: string) => {
    if (sortColumn === key) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(key);
      setSortDirection('asc');
    }
  };

  const getSortIcon = (key: string) => {
    if (sortColumn !== key) {
      return <ChevronUp className="h-4 w-4 opacity-0 group-hover:opacity-50" />;
    }
    return sortDirection === 'asc' 
      ? <ChevronUp className="h-4 w-4" /> 
      : <ChevronDown className="h-4 w-4" />;
  };

  // Render filter field function
  const renderFilterField = (key: string, config: { label: string; type: 'date' | 'number' | 'select'; enabled: boolean }) => {
    if (!config.enabled) return null;

    switch (config.type) {
      case 'date':
        return (
          <div key={key} className="grid gap-2">
            <Label htmlFor={key}>{config.label}</Label>
            <Input
              id={key}
              type="date"
              value={(filters as any)[key] || ''}
              onChange={(e) => setFilters({ ...filters, [key]: e.target.value } as any)}
            />
          </div>
        );

      case 'number':
        return (
          <div key={key} className="grid gap-2">
            <Label htmlFor={key}>{config.label}</Label>
            <Input
              id={key}
              type="text"
              inputMode="numeric"
              placeholder={key.includes('min') ? 'Từ...' : 'Đến...'}
              value={(filters as any)[key] ? Number((filters as any)[key]).toLocaleString('vi-VN') : ''}
              onChange={(e) => {
                const raw = e.target.value.replace(/[^\d]/g, '');
                setFilters({ ...filters, [key]: raw } as any);
              }}
            />
          </div>
        );

      case 'select':
        if (key === 'currency_id') {
          return (
            <div key={key} className="grid gap-2">
              <Label htmlFor={key}>{config.label}</Label>
              <Select value={(filters as any)[key]} onValueChange={(value) => setFilters({ ...filters, [key]: value } as any)}>
                <SelectTrigger>
                  <SelectValue placeholder="Tất cả loại tiền" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả loại tiền</SelectItem>
                  {currencies.map(currency => (
                    <SelectItem key={currency.id} value={currency.id.toString()}>
                      {currency.code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          );
        }

        if (key === 'period_id') {
          return (
            <div key={key} className="grid gap-2">
              <Label htmlFor={key}>{config.label}</Label>
              <Select value={(filters as any)[key]} onValueChange={(value) => setFilters({ ...filters, [key]: value } as any)}>
                <SelectTrigger>
                  <SelectValue placeholder="Tất cả kỳ" />
                </SelectTrigger>
                <SelectContent>
                  <div className="px-2 py-1">
                    <Input
                      placeholder="Tìm kiếm kỳ..."
                      value={filterPeriodSearch}
                      onChange={(e) => setFilterPeriodSearch(e.target.value)}
                      onKeyDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      className="h-8"
                    />
                  </div>
                  <SelectItem value="all">Tất cả kỳ</SelectItem>
                  {periods.filter(p => p.name?.toLowerCase().includes(filterPeriodSearch.toLowerCase()) || p.code?.toLowerCase().includes(filterPeriodSearch.toLowerCase())).map((period) => (
                    <SelectItem key={period.id} value={period.id.toString()}>
                      {period.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          );
        }

        if (key === 'cash_flow_type_id') {
          return (
            <div key={key} className="grid gap-2">
              <Label htmlFor={key}>{config.label}</Label>
              <Select value={(filters as any)[key]} onValueChange={(value) => setFilters({ ...filters, [key]: value, cash_flow_id: 'all' } as any)}>
                <SelectTrigger>
                  <SelectValue placeholder="Tất cả loại dòng tiền" />
                </SelectTrigger>
                <SelectContent>
                  <div className="px-2 py-1">
                    <Input
                      placeholder="Tìm kiếm loại dòng tiền..."
                      value={filterBudgetTypeSearch}
                      onChange={e => setFilterBudgetTypeSearch(e.target.value)}
                      onKeyDown={e => e.stopPropagation()}
                      onClick={e => e.stopPropagation()}
                      className="h-8"
                    />
                  </div>
                  <SelectItem value="all">Tất cả loại dòng tiền</SelectItem>
                  {cashFlowTypes
                    .filter(type =>
                      !filterBudgetTypeSearch || type.name.toLowerCase().includes(filterBudgetTypeSearch.toLowerCase())
                    )
                    .map(type => (
                      <SelectItem key={type.id} value={type.id.toString()}>{type.name}</SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          );
        }

        if (key === 'cash_flow_id') {
          return (
            <div key={key} className="grid gap-2">
              <Label htmlFor={key}>{config.label}</Label>
              <Select value={(filters as any)[key]} onValueChange={(value) => setFilters({ ...filters, [key]: value } as any)}>
                <SelectTrigger>
                  <SelectValue placeholder="Tất cả dòng tiền" />
                </SelectTrigger>
                <SelectContent>
                  <div className="px-2 py-1">
                    <Input
                      placeholder="Tìm kiếm dòng tiền..."
                      value={filterCashFlowSearch}
                      onChange={(e) => setFilterCashFlowSearch(e.target.value)}
                      onKeyDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      className="h-8"
                    />
                  </div>
                  <SelectItem value="all">Tất cả dòng tiền</SelectItem>
                  {getFilteredCashFlows().map((cashFlow) => (
                    <SelectItem key={cashFlow.id} value={cashFlow.id.toString()}>
                      {cashFlow.name} ({cashFlow.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          );
        }

        if (key === 'budget_type_id') {
          return (
            <div key={key} className="grid gap-2">
              <Label htmlFor={key}>{config.label}</Label>
              <Select value={(filters as any)[key]} onValueChange={(value) => setFilters({ ...filters, [key]: value, budget_id: 'all' } as any)}>
                <SelectTrigger>
                  <SelectValue placeholder="Tất cả loại ngân sách" />
                </SelectTrigger>
                <SelectContent>
                  <div className="px-2 py-1">
                    <Input
                      placeholder="Tìm kiếm loại ngân sách..."
                      value={filterBudgetTypeSearch}
                      onChange={(e) => setFilterBudgetTypeSearch(e.target.value)}
                      onKeyDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      className="h-8"
                    />
                  </div>
                  <SelectItem value="all">Tất cả loại ngân sách</SelectItem>
                  {filterBudgetTypes(filterBudgetTypeSearch).map((budgetType) => (
                    <SelectItem key={budgetType.id} value={budgetType.id.toString()}>
                      {budgetType.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          );
        }

        if (key === 'budget_id') {
          return (
            <div key={key} className="grid gap-2">
              <Label htmlFor={key}>{config.label}</Label>
              <Select value={(filters as any)[key]} onValueChange={(value) => setFilters({ ...filters, [key]: value } as any)}>
                <SelectTrigger>
                  <SelectValue placeholder="Tất cả ngân sách" />
                </SelectTrigger>
                <SelectContent>
                  <div className="px-2 py-1">
                    <Input
                      placeholder="Tìm kiếm ngân sách..."
                      value={filterBudgetSearch}
                      onChange={(e) => setFilterBudgetSearch(e.target.value)}
                      onKeyDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      className="h-8"
                    />
                  </div>
                  <SelectItem value="all">Tất cả ngân sách</SelectItem>
                  {getFilteredBudgets().map((budget) => (
                    <SelectItem key={budget.id} value={budget.id.toString()}>
                      {budget.name} ({budget.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          );
        }

        if (key === 'department_id') {
          return (
            <div key={key} className="grid gap-2">
              <Label htmlFor={key}>{config.label}</Label>
              <Select value={(filters as any)[key]} onValueChange={(value) => setFilters({ ...filters, [key]: value } as any)}>
                <SelectTrigger>
                  <SelectValue placeholder="Tất cả phòng ban" />
                </SelectTrigger>
                <SelectContent>
                  <div className="px-2 py-1">
                    <Input
                      placeholder="Tìm kiếm phòng ban..."
                      value={filterDepartmentSearch}
                      onChange={(e) => setFilterDepartmentSearch(e.target.value)}
                      onKeyDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      className="h-8"
                    />
                  </div>
                  <SelectItem value="all">Tất cả phòng ban</SelectItem>
                  {filterDepartments(filterDepartmentSearch).map((department) => (
                    <SelectItem key={department.id} value={department.id.toString()}>
                      {department.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          );
        }

        if (key === 'is_revenue') {
          return (
            <div key={key} className="grid gap-2">
              <Label htmlFor={key}>{config.label}</Label>
              <Select value={(filters as any)[key]} onValueChange={(value) => setFilters({ ...filters, [key]: value } as any)}>
                <SelectTrigger>
                  <SelectValue placeholder="Tất cả" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả</SelectItem>
                  <SelectItem value="true">Doanh thu</SelectItem>
                  <SelectItem value="false">Chi phí</SelectItem>
                </SelectContent>
              </Select>
            </div>
          );
        }

        if (key === 'is_paid') {
          return (
            <div key={key} className="grid gap-2">
              <Label htmlFor={key}>{config.label}</Label>
              <Select value={(filters as any)[key]} onValueChange={(value) => setFilters({ ...filters, [key]: value } as any)}>
                <SelectTrigger>
                  <SelectValue placeholder="Tất cả" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả</SelectItem>
                  <SelectItem value="true">Đã thực hiện</SelectItem>
                  <SelectItem value="false">Chưa thực hiện</SelectItem>
                </SelectContent>
              </Select>
            </div>
          );
        }

        if (key === 'have_documents') {
          return (
            <div key={key} className="grid gap-2">
              <Label htmlFor={key}>{config.label}</Label>
              <Select value={(filters as any)[key]} onValueChange={(value) => setFilters({ ...filters, [key]: value } as any)}>
                <SelectTrigger>
                  <SelectValue placeholder="Tất cả" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả</SelectItem>
                  <SelectItem value="true">Đủ chứng từ</SelectItem>
                  <SelectItem value="false">Thiếu chứng từ</SelectItem>
                </SelectContent>
              </Select>
            </div>
          );
        }

        return null;

      default:
        return null;
    }
  };

  const formatCurrency = (amount: string | number) => {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;

    if (numAmount >= 1000000000 || numAmount <= -1000000000) { // 1 billion VND
      const billions = numAmount / 1000000000;
      return `${billions.toLocaleString('vi-VN')} tỷđ`;
    } else if (numAmount >= 1000000 || numAmount <= -1000000) { // 1 million VND
      const millions = numAmount / 1000000;
      return `${millions.toLocaleString('vi-VN')}trđ`;
    } else {
      // Format with dots separating every 3 zeros
      const formatted = new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
      }).format(numAmount);
      return formatted;
    }
  };

  const formatForeignCurrency = (amount: string | number, currencyCode: string) => {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currencyCode,
    }).format(numAmount);
  };

  const formatCurrencyForModal = (amount: string | number) => {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    // Always show full amount with dots, no tỷ/tr formatting
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(numAmount);
  };

  const getAmountColor = (amount: string | number) => {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    return numAmount >= 0 ? 'text-success' : 'text-destructive';
  };

  const filterCashFlows = (search: string) => {
    if (!search) return cashFlows;
    return cashFlows.filter(cf =>
      cf.name.toLowerCase().includes(search.toLowerCase()) ||
      cf.code.toLowerCase().includes(search.toLowerCase())
    );
  };

  const filterBudgets = (search: string) => {
    if (!search) return budgets;
    return budgets.filter(b =>
      b.name.toLowerCase().includes(search.toLowerCase()) ||
      b.code.toLowerCase().includes(search.toLowerCase())
    );
  };

  const filterBudgetTypes = (search: string) => {
    if (!search) return budgetTypes;
    return budgetTypes.filter(bt =>
      bt.name.toLowerCase().includes(search.toLowerCase())
    );
  };

  // Hàm lọc ngân sách theo loại ngân sách đã chọn và từ khóa tìm kiếm
  const getFilteredBudgets = () => {
    let filteredBudgets = budgets;

    // Lọc theo loại ngân sách nếu đã chọn
    if (filters.budget_type_id && filters.budget_type_id !== 'all') {
      filteredBudgets = filteredBudgets.filter(budget =>
        budget.budget_type_id && budget.budget_type_id.toString() === filters.budget_type_id
      );
    }

    // Lọc theo từ khóa tìm kiếm
    if (filterBudgetSearch) {
      filteredBudgets = filteredBudgets.filter(b =>
        b.name.toLowerCase().includes(filterBudgetSearch.toLowerCase()) ||
        b.code.toLowerCase().includes(filterBudgetSearch.toLowerCase())
      );
    }

    return filteredBudgets;
  };

  const filterDepartments = (search: string) => {
    if (!search) return departments;
    return departments.filter(dept =>
      dept.name.toLowerCase().includes(search.toLowerCase())
    );
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage);
    }
  };

  const renderPaginationItems = () => {
    const items = [];
    const maxVisiblePages = 5;
    const startPage = Math.max(1, page - Math.floor(maxVisiblePages / 2));
    const endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

    if (startPage > 1) {
      items.push(
        <PaginationItem key={1}>
          <PaginationLink
            onClick={() => handlePageChange(1)}
            className="cursor-pointer hover:bg-primary/10 hover:text-primary transition-all duration-200"
          >
            1
          </PaginationLink>
        </PaginationItem>
      );
      if (startPage > 2) {
        items.push(
          <PaginationItem key="ellipsis-start">
            <PaginationEllipsis className="text-muted-foreground" />
          </PaginationItem>
        );
      }
    }

    for (let i = startPage; i <= endPage; i++) {
      items.push(
        <PaginationItem key={i}>
          <PaginationLink
            onClick={() => handlePageChange(i)}
            isActive={i === page}
            className={`
              cursor-pointer transition-all duration-200
              ${i === page
                ? 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm'
                : 'hover:bg-primary/10 hover:text-primary'
              }
            `}
          >
            {i}
          </PaginationLink>
        </PaginationItem>
      );
    }

    if (endPage < totalPages) {
      if (endPage < totalPages - 1) {
        items.push(
          <PaginationItem key="ellipsis-end">
            <PaginationEllipsis className="text-muted-foreground" />
          </PaginationItem>
        );
      }
      items.push(
        <PaginationItem key={totalPages}>
          <PaginationLink
            onClick={() => handlePageChange(totalPages)}
            className="cursor-pointer hover:bg-primary/10 hover:text-primary transition-all duration-200"
          >
            {totalPages}
          </PaginationLink>
        </PaginationItem>
      );
    }

    return items;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Quản lý Giao dịch</h1>
          <p className="text-muted-foreground">
            Quản lý các giao dịch tài chính trong hệ thống
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={resetForm}>
                <Plus className="h-4 w-4 mr-2" />
                Thêm giao dịch
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
              <form onSubmit={handleSubmit}>
                <DialogHeader>
                  <DialogTitle>
                    {editingTransaction ? 'Sửa giao dịch' : 'Thêm giao dịch mới'}
                  </DialogTitle>
                  <DialogDescription>
                    {editingTransaction
                      ? 'Cập nhật thông tin giao dịch'
                      : 'Nhập thông tin để tạo giao dịch mới'}
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label>Loại tiền</Label>
                    <RadioGroup
                      value={moneyType}
                      onValueChange={(value: 'revenue' | 'expense') => setMoneyType(value)}
                      className="flex space-x-6"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="revenue" id="revenue" />
                        <Label htmlFor="revenue" className="text-green-600 font-medium">Thu (+)</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="expense" id="expense" />
                        <Label htmlFor="expense" className="text-red-600 font-medium">Chi (-)</Label>
                      </div>
                    </RadioGroup>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="cash_flow_id">Dòng tiền</Label>
                    <Select value={formData.cash_flow_id} onValueChange={(value) => setFormData({ ...formData, cash_flow_id: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Chọn dòng tiền" />
                      </SelectTrigger>
                      <SelectContent>
                        <div className="px-2 py-1">
                          <Input
                            placeholder="Tìm kiếm dòng tiền..."
                            value={cashFlowSearch}
                            onChange={(e) => setCashFlowSearch(e.target.value)}
                            onKeyDown={(e) => e.stopPropagation()}
                            onClick={(e) => e.stopPropagation()}
                            className="h-8"
                          />
                        </div>
                        {getFilteredCashFlows()
                          .filter(cf =>
                            !cashFlowSearch || cf.name.toLowerCase().includes(cashFlowSearch.toLowerCase()) || cf.code.toLowerCase().includes(cashFlowSearch.toLowerCase())
                          )
                          .map((cashFlow) => (
                            <SelectItem key={cashFlow.id} value={cashFlow.id.toString()}>
                              {cashFlow.name} ({cashFlow.code})
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="budget_id">Ngân sách</Label>
                    <Select value={formData.budget_id} onValueChange={(value) => setFormData({ ...formData, budget_id: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Chọn ngân sách" />
                      </SelectTrigger>
                      <SelectContent>
                        <div className="px-2 py-1">
                          <Input
                            placeholder="Tìm kiếm ngân sách..."
                            value={budgetSearch}
                            onChange={(e) => setBudgetSearch(e.target.value)}
                            onKeyDown={(e) => e.stopPropagation()}
                            onClick={(e) => e.stopPropagation()}
                            className="h-8"
                          />
                        </div>
                        {filterBudgets(budgetSearch).map((budget) => (
                          <SelectItem key={budget.id} value={budget.id.toString()}>
                            ({budget.code}) {budget.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="partner_info">Đối tác</Label>
                    <Input
                      id="partner_info"
                      value={formData.partner_info}
                      onChange={(e) => setFormData({ ...formData, partner_info: e.target.value })}
                      placeholder="Tên đối tác, thông tin liên quan"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="description">Mô tả</Label>
                    <Input
                      id="description"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Mô tả chi tiết về giao dịch"
                      required
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="currency_id">Loại tiền</Label>
                    <Select value={formData.currency_id} onValueChange={(value) => setFormData({ ...formData, currency_id: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Chọn loại tiền" />
                      </SelectTrigger>
                      <SelectContent>
                        <div className="px-2 py-1">
                          <Input
                            placeholder="Tìm kiếm loại tiền..."
                            value={currencySearch}
                            onChange={(e) => setCurrencySearch(e.target.value)}
                            onKeyDown={(e) => e.stopPropagation()}
                            onClick={(e) => e.stopPropagation()}
                            className="h-8"
                          />
                        </div>
                        {currencies.filter(c => c.code.toLowerCase().includes(currencySearch.toLowerCase()) || c.name.toLowerCase().includes(currencySearch.toLowerCase())).map((currency) => (
                          <SelectItem key={currency.id} value={currency.id.toString()}>
                            {currency.name} ({currency.code})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="transaction_day">Ngày giao dịch</Label>
                    <Input
                      id="transaction_day"
                      type="date"
                      value={formData.transaction_day}
                      onChange={(e) => setFormData({ ...formData, transaction_day: e.target.value })}
                      required
                    />
                  </div>
                  {/* Conditional fields for currency */}
                  {(() => {
                    const selectedCurrency = currencies.find(c => c.id.toString() === formData.currency_id);
                    if (selectedCurrency && selectedCurrency.code !== 'VND') {
                      return (
                        <>
                          <div className="grid gap-2">
                            <Label htmlFor="foreign_currency">Số tiền ngoại tệ</Label>
                            <Input
                              id="foreign_currency"
                              type="number"
                              value={formData.foreign_currency}
                              onChange={(e) => setFormData({ ...formData, foreign_currency: e.target.value })}
                              placeholder="Nhập số tiền ngoại tệ"
                              required
                            />
                          </div>
                          <div className="grid gap-2">
                            <Label htmlFor="exchange_value">Tỷ giá</Label>
                            <Input
                              id="exchange_value"
                              type="number"
                              value={formData.exchange_value}
                              onChange={(e) => setFormData({ ...formData, exchange_value: e.target.value })}
                              placeholder="Nhập tỷ giá"
                              required
                              disabled={isExchangeLocked}
                              readOnly={isExchangeLocked}
                            />
                            {isExchangeLocked && (
                              <div className="text-xs text-muted-foreground">Tỷ giá lấy từ hệ thống (ghi nhận hôm nay)</div>
                            )}
                          </div>
                        </>
                      );
                    } else {
                      return (
                        <div className="grid gap-2">
                          <Label htmlFor="amount">Số tiền (VND)</Label>
                          <Input
                            id="amount"
                            type="number"
                            value={formData.amount}
                            onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                            placeholder="Nhập số tiền VND"
                            required
                          />
                        </div>
                      );
                    }
                  })()}
                  <div className="grid gap-2">
                    <Label htmlFor="have_documents">Chứng từ</Label>
                    <Select value={formData.have_documents} onValueChange={(value) => setFormData({ ...formData, have_documents: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Trạng thái chứng từ" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="true">Đủ chứng từ</SelectItem>
                        <SelectItem value="false">Thiếu chứng từ</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="suggested_code">Mã đề xuất</Label>
                    <Input
                      id="suggested_code"
                      value={formData.suggested_code}
                      onChange={(e) => setFormData({ ...formData, suggested_code: e.target.value })}
                      placeholder="Mã đề xuất"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="is_paid">Đã thực hiện</Label>
                    <Select value={formData.is_paid} onValueChange={(value) => setFormData({ ...formData, is_paid: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Trạng thái chi" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="true">Đã thực hiện</SelectItem>
                        <SelectItem value="false">Chưa thực hiện</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                </div>
                <DialogFooter>
                  <Button type="submit">
                    {editingTransaction ? 'Cập nhật' : 'Tạo mới'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
          <Button variant="outline" size="sm" onClick={async () => {
            try {
              const { blob, headers } = await TransactionService.ExportExcel();
              // If backend returned JSON error as blob, try to parse text
              const contentType = headers.get('content-type') || '';
              if (contentType.includes('application/json')) {
                const text = await blob.text();
                try {
                  const j = JSON.parse(text);
                  throw new Error(j.message || 'Lỗi server khi xuất excel');
                } catch (e: any) {
                  throw new Error(text || 'Lỗi server khi xuất excel');
                }
              }
              // Otherwise download file
              const url = window.URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              // Try to get filename from headers
              const disposition = headers.get('content-disposition') || '';
              let filename = 'transactions.xlsx';
              const match = /filename\*=UTF-8''(.+)$/.exec(disposition) || /filename="?([^";]+)"?/.exec(disposition);
              if (match && match[1]) filename = decodeURIComponent(match[1]);
              a.download = filename;
              document.body.appendChild(a);
              a.click();
              a.remove();
              window.URL.revokeObjectURL(url);
              toast({ title: 'Xuất Excel', description: 'Tệp đã được tải xuống.' });
            } catch (err: any) {
              toast({ title: 'Lỗi', description: err?.message || 'Không thể xuất excel', variant: 'destructive' });
            }
          }}>
            Xuất Excel mẫu
          </Button>
          <Button variant="outline" size="sm" onClick={async () => {
            // Open system file picker via hidden input
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.xlsx,.xls';
            input.onchange = async () => {
              const file = input.files && input.files[0];
              if (!file) return;
              try {
                const { blob, headers } = await TransactionService.ImportExcel(file);
                const contentType = headers.get('content-type') || '';
                if (contentType.includes('application/json')) {
                  const text = await blob.text();
                  try {
                    const j = JSON.parse(text);
                    if (j.success) {
                      toast({ title: 'Nhập Excel', description: j.message || 'Nhập dữ liệu thành công.' });
                      fetchTransactions();
                    } else {
                      throw new Error(j.message || 'Lỗi khi nhập excel');
                    }
                  } catch (e: any) {
                    throw new Error(text || 'Lỗi khi nhập excel');
                  }
                } else {
                  // If backend returned a file (e.g., report), download it
                  const url = window.URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  const disposition = headers.get('content-disposition') || '';
                  let filename = 'import-result.xlsx';
                  const match = /filename\*=UTF-8''(.+)$/.exec(disposition) || /filename="?([^";]+)"?/.exec(disposition);
                  if (match && match[1]) filename = decodeURIComponent(match[1]);
                  a.download = filename;
                  document.body.appendChild(a);
                  a.click();
                  a.remove();
                  window.URL.revokeObjectURL(url);
                  toast({ title: 'Nhập Excel', description: 'Tệp kết quả đã được tải xuống.' });
                  // Reload transactions after successful import
                  fetchTransactions();
                }
              } catch (err: any) {
                toast({ title: 'Lỗi', description: err?.message || 'Không thể nhập excel', variant: 'destructive' });
              }
            };
            input.click();
          }}>
            Nhập Excel
          </Button>
        </div>
      </div>

      {/* Filters */}
      {(() => {
        const [showFilters, setShowFilters] = React.useState(true);
        // Nút mở/tắt filter và Card bộ lọc
        return (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div className="flex items-center gap-2">
                <Filter className="h-5 w-5" />
                <CardTitle className="text-base">Bộ lọc</CardTitle>
              </div>
              <div className="flex gap-2 ml-auto">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">
                      <Settings className="h-4 w-4 mr-2" />
                      Cấu hình bộ lọc
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>Cấu hình bộ lọc</DialogTitle>
                      <DialogDescription>
                        Chọn các trường bộ lọc muốn hiển thị
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="grid gap-3">
                        {Object.entries(availableFilters).map(([key, config]) => (
                          <div key={key} className="flex items-center justify-between p-3 border rounded-lg">
                            <div className="flex items-center gap-3">
                              <input
                                type="checkbox"
                                checked={config.enabled}
                                onChange={() => toggleFilter(key)}
                                className="w-4 h-4"
                              />
                              <span className="font-medium">{config.label}</span>
                              <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded">
                                {config.type === 'date' ? 'Ngày' :
                                  config.type === 'number' ? 'Số' : 'Lựa chọn'}
                              </span>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toggleFilter(key)}
                              className="text-muted-foreground hover:text-foreground"
                            >
                              {config.enabled ? (
                                <X className="h-4 w-4" />
                              ) : (
                                <Plus className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-2 pt-4 border-t">
                        <Button onClick={resetFilterConfig} variant="outline">
                          Khôi phục mặc định
                        </Button>
                        <DialogTrigger asChild>
                          <Button>Xong</Button>
                        </DialogTrigger>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
                <Button variant="outline" onClick={() => setShowFilters((v) => !v)}>
                  {showFilters ? 'Ẩn bộ lọc' : 'Hiện bộ lọc'}
                </Button>
                <Button variant="outline" onClick={clearFilters}>
                  Xóa bộ lọc
                </Button>
                <Button variant="outline" size="sm" onClick={async () => {
                  try {
                    // Build same params as fetchTransactions for filtering, but remove pagination
                    const params: any = {
                      search: search || undefined,
                      export_excel: true
                    };
                    // Remove pagination to get all filtered data
                    // if (itemsPerPage > 0) params.limit = itemsPerPage;
                    if (filters.start_date) params.start_date = filters.start_date;
                    if (filters.end_date) params.end_date = filters.end_date;
                    if (filters.cash_flow_id && filters.cash_flow_id !== 'all') params.cash_flow_id = parseInt(filters.cash_flow_id);
                    if (filters.budget_id && filters.budget_id !== 'all') params.budget_id = parseInt(filters.budget_id);
                    if (filters.department_id && filters.department_id !== 'all') params.department_id = parseInt(filters.department_id);
                    if (filters.cash_flow_type_id && filters.cash_flow_type_id !== 'all') params.cash_flow_type_id = parseInt(filters.cash_flow_type_id);
                    if (filters.budget_type_id && filters.budget_type_id !== 'all') params.budget_type_id = parseInt(filters.budget_type_id);
                    if (filters.period_id && filters.period_id !== 'all') params.period_id = parseInt(filters.period_id);
                    if (filters.is_paid && filters.is_paid !== 'all') params.is_paid = filters.is_paid === 'true';
                    if (filters.have_documents && filters.have_documents !== 'all') params.have_documents = filters.have_documents === 'true';
                    if (filters.is_revenue && filters.is_revenue !== 'all') params.is_revenue = filters.is_revenue === 'true';
                    if (filters.amount_min) params.amount_min = parseFloat(filters.amount_min);
                    if (filters.amount_max) params.amount_max = parseFloat(filters.amount_max);
                    if (filters.currency_id && filters.currency_id !== 'all') params.currency_id = parseInt(filters.currency_id);

                    // Use getBlob to handle binary Excel file response
                    const { blob, headers } = await apiClient.getBlob('/api/transactions', params);

                    // Check if backend returned JSON error as blob
                    const contentType = headers.get('content-type') || '';
                    if (contentType.includes('application/json')) {
                      const text = await blob.text();
                      try {
                        const j = JSON.parse(text);
                        throw new Error(j.message || 'Lỗi server khi xuất excel');
                      } catch (e: any) {
                        throw new Error(text || 'Lỗi server khi xuất excel');
                      }
                    }

                    // Otherwise download file
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    // Try to get filename from headers
                    const disposition = headers.get('content-disposition') || '';
                    let filename = 'filtered-transactions.xlsx';
                    const match = /filename\*=UTF-8''(.+)$/.exec(disposition) || /filename="?([^";]+)"?/.exec(disposition);
                    if (match && match[1]) filename = decodeURIComponent(match[1]);
                    a.download = filename;
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                    window.URL.revokeObjectURL(url);
                    toast({ title: 'Xuất Excel', description: 'Tệp đã được tải xuống theo bộ lọc.' });
                  } catch (err: any) {
                    toast({ title: 'Lỗi', description: err?.message || 'Không thể xuất excel', variant: 'destructive' });
                  }
                }}>
                  Xuất Excel
                </Button>
              </div>
            </CardHeader>
            {showFilters && (
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {Object.entries(availableFilters)
                    .filter(([key, config]) => config.enabled)
                    .map(([key, config]) => renderFilterField(key, config))}
                </div>
              </CardContent>
            )}
          </Card>
        );
      })()}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5" />
              Danh sách giao dịch
            </CardTitle>
            <div className="min-w-[220px] flex items-center gap-2 justify-end">
              <div className="bg-success/10 border border-success rounded-lg px-4 py-2 flex flex-col items-end shadow-sm">
                <span className="text-xs text-muted-foreground font-medium">Tổng tiền</span>
                <span className="font-bold text-success text-sm">{formatCurrency(totalAmount)}</span>
              </div>
              {/* Nút check cân quỹ: gọi API và hiển thị kết quả */}
              {(() => {
                const [open, setOpen] = React.useState(false);
                const [year, setYear] = React.useState(new Date().getFullYear());
                const [month, setMonth] = React.useState(new Date().getMonth() + 1);
                const [loadingCheck, setLoadingCheck] = React.useState(false);
                const [dayCheckData, setDayCheckData] = React.useState<any[]>([]);
                const [selectedDate, setSelectedDate] = React.useState<string | null>(null);
                const [checkResult, setCheckResult] = React.useState<any | null>(null);

                const handleCheck = async () => {
                  setLoadingCheck(true);
                  try {
                    const params: any = { year, month };
                    const response = await apiClient.get('/api/day-check-fund-balances', params) as any;
                    
                    if (response.success && response.data?.dayCheckFundBalances) {
                      setDayCheckData(response.data.dayCheckFundBalances);
                    } else {
                      setDayCheckData([]);
                    }
                  } catch (err: any) {
                    toast({ title: 'Lỗi', description: err?.message || 'Không thể tải dữ liệu cân quỹ', variant: 'destructive' });
                    setDayCheckData([]);
                  } finally {
                    setLoadingCheck(false);
                  }
                };

                const handleDateClick = async (dateStr: string) => {
                  setSelectedDate(dateStr);
                  setLoadingCheck(true);
                  try {
                    const params: any = { date_check: dateStr };
                    const resp = await TransactionService.getCheckFundBalance(params);
                    setCheckResult(resp.data || resp?.data?.data || null);
                  } catch (err: any) {
                    toast({ title: 'Lỗi', description: err?.message || 'Không thể kiểm tra cân quỹ', variant: 'destructive' });
                    setCheckResult(null);
                  } finally {
                    setLoadingCheck(false);
                  }
                };

                const reset = () => {
                  setOpen(false);
                  setYear(new Date().getFullYear());
                  setMonth(new Date().getMonth() + 1);
                  setDayCheckData([]);
                  setSelectedDate(null);
                  setCheckResult(null);
                };

                const fmt = (v: any) => typeof v === 'number' ? v.toLocaleString('vi-VN') : (v ?? '-');

                // Generate calendar days
                const generateCalendarDays = () => {
                  const days = [];
                  const firstDay = new Date(year, month - 1, 1);
                  const lastDay = new Date(year, month, 0);
                  const startDate = new Date(firstDay);
                  startDate.setDate(startDate.getDate() - firstDay.getDay());

                  const today = new Date();
                  today.setHours(0, 0, 0, 0);
                  
                  // Create a date-only comparison (ignore time)
                  const todayDateOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());

                  for (let i = 0; i < 42; i++) {
                    const currentDate = new Date(startDate);
                    currentDate.setDate(startDate.getDate() + i);
                    
                    const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(currentDate.getDate()).padStart(2, '0')}`;
                    const isCurrentMonth = currentDate.getMonth() === month - 1 && currentDate.getFullYear() === year;
                    const isToday = currentDate.toDateString() === today.toDateString();
                    const currentDateOnly = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate());
                    const isFuture = currentDateOnly > todayDateOnly;
                    
                    // Find status for this date
                    const dayData = dayCheckData.find(d => d.date_check === dateStr);
                    const status = dayData?.status;

                    let bgColor = '';
                    if (!isCurrentMonth) {
                      bgColor = 'bg-gray-100';
                    } else if (isFuture) {
                      bgColor = 'bg-blue-100 hover:bg-blue-200';
                    } else if (status === 'match') {
                      bgColor = 'bg-green-100 hover:bg-green-200';
                    } else if (status === 'not_match') {
                      bgColor = 'bg-red-100 hover:bg-red-200';
                    } else {
                      bgColor = 'bg-gray-100 hover:bg-gray-200';
                    }

                    days.push({
                      date: currentDate.getDate(),
                      dateStr,
                      isCurrentMonth,
                      isToday,
                      isFuture,
                      status,
                      bgColor
                    });
                  }
                  
                  return days;
                };

                return (
                  <>
                    <Button size="lg" className="bg-blue-500 text-white" variant="outline" onClick={() => setOpen(true)}>
                      Kiểm tra cân quỹ
                    </Button>

                    <Dialog open={open} onOpenChange={setOpen}>
                      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                          <DialogTitle className="flex items-center gap-2">
                            <Receipt className="h-5 w-5" />
                            Kiểm tra cân quỹ theo tháng
                          </DialogTitle>
                          <DialogDescription>
                            Chọn năm và tháng để xem lịch kiểm tra cân quỹ
                          </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-6">
                          {/* Form nhập năm tháng */}
                          <div className="flex items-center gap-4 p-4 bg-muted/30 rounded-lg">
                            <div className="flex flex-col">
                              <label className="text-sm font-medium">Năm</label>
                              <select 
                                className="border rounded px-3 py-2 mt-1" 
                                value={year} 
                                onChange={e => setYear(parseInt(e.target.value))}
                              >
                                {Array.from({ length: 10 }, (_, i) => {
                                  const y = new Date().getFullYear() - 5 + i;
                                  return <option key={y} value={y}>{y}</option>;
                                })}
                              </select>
                            </div>
                            <div className="flex flex-col">
                              <label className="text-sm font-medium">Tháng</label>
                              <select 
                                className="border rounded px-3 py-2 mt-1" 
                                value={month} 
                                onChange={e => setMonth(parseInt(e.target.value))}
                              >
                                {Array.from({ length: 12 }, (_, i) => {
                                  const m = i + 1;
                                  return <option key={m} value={m}>{m}</option>;
                                })}
                              </select>
                            </div>
                            <div className="flex items-end gap-2">
                              <Button size="sm" onClick={handleCheck} disabled={loadingCheck}>
                                {loadingCheck ? 'Đang tải...' : 'Tải dữ liệu'}
                              </Button>
                              <Button size="sm" variant="outline" onClick={reset}>Đặt lại</Button>
                            </div>
                          </div>

                          {/* Calendar */}
                          <div className="border rounded-lg p-4">
                            <div className="text-center mb-4">
                              <h3 className="text-lg font-medium">
                                Tháng {month} năm {year}
                              </h3>
                            </div>
                            
                            {/* Calendar Header */}
                            <div className="grid grid-cols-7 gap-1 mb-2">
                              {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map(day => (
                                <div key={day} className="text-center text-sm font-medium text-muted-foreground py-2">
                                  {day}
                                </div>
                              ))}
                            </div>

                            {/* Calendar Body */}
                            <div className="grid grid-cols-7 gap-1">
                              {generateCalendarDays().map((day, index) => {
                                // Tính ngày mai để cho phép bấm
                                const tomorrow = new Date();
                                tomorrow.setDate(tomorrow.getDate() + 1);
                                tomorrow.setHours(0, 0, 0, 0);
                                const currentDateOnly = new Date(day.dateStr);
                                currentDateOnly.setHours(0, 0, 0, 0);
                                const isTomorrow = currentDateOnly.getTime() === tomorrow.getTime();
                                const canClick = day.isCurrentMonth && (!day.isFuture || isTomorrow);
                                
                                return (
                                  <button
                                    key={index}
                                    onClick={() => canClick && handleDateClick(day.dateStr)}
                                    disabled={!canClick}
                                    className={`
                                      h-12 w-full rounded-md text-sm font-medium transition-colors
                                      ${day.bgColor}
                                      ${day.isToday ? 'ring-2 ring-blue-500' : ''}
                                      ${!day.isCurrentMonth ? 'text-muted-foreground' : ''}
                                      ${!canClick ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:shadow-sm'}
                                      ${selectedDate === day.dateStr ? 'ring-2 ring-primary' : ''}
                                    `}
                                  >
                                    {day.date}
                                  </button>
                                );
                              })}
                            </div>

                            {/* Legend */}
                            <div className="flex flex-wrap gap-4 mt-4 text-sm">
                              <div className="flex items-center gap-2">
                                <div className="w-4 h-4 bg-green-100 border rounded"></div>
                                <span>Cân quỹ khớp</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <div className="w-4 h-4 bg-red-100 border rounded"></div>
                                <span>Cân quỹ không khớp</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <div className="w-4 h-4 bg-blue-100 border rounded"></div>
                                <span>Ngày mai (có thể bấm)</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <div className="w-4 h-4 bg-gray-100 border rounded"></div>
                                <span>Chưa kiểm tra</span>
                              </div>
                            </div>
                          </div>

                          {/* Kết quả kiểm tra chi tiết */}
                          {checkResult && selectedDate && (
                            <div className="space-y-4">
                              <div className="text-center">
                                <h4 className="text-lg font-medium">Chi tiết ngày {new Date(selectedDate).toLocaleDateString('vi-VN')}</h4>
                              </div>

                              {/* Tổng quan */}
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="bg-blue-100 p-4 rounded-lg border">
                                  <div className="text-sm text-muted-foreground">Ngày kiểm tra</div>
                                  <div className="font-medium">{checkResult.date_check || selectedDate || '-'}</div>
                                </div>
                                <div className="bg-green-100 p-4 rounded-lg border">
                                  <div className="text-sm text-muted-foreground">Số dư thực tế</div>
                                  <div className="font-medium text-green-600">{fmt(checkResult.actualEndingBalance)} đ</div>
                                </div>
                                <div className="bg-orange-50 p-4 rounded-lg border">
                                  <div className="text-sm text-muted-foreground">Số dư hệ thống</div>
                                  <div className="font-medium text-orange-600">{fmt(checkResult.systemEndingBalance)} đ</div>
                                </div>
                              </div>

                              {/* Kết quả tổng thể */}
                              <div className="bg-red-100 p-4 rounded-lg border">
                                <div className="text-sm text-muted-foreground">Kết quả kiểm tra</div>
                                <div className={`font-bold text-lg ${Number(checkResult.checkFundBalance) === 0 ? 'text-success' : Number(checkResult.checkFundBalance) > 0 ? 'text-primary' : 'text-destructive'}`}>
                                  {fmt(checkResult.checkFundBalance)} đ
                                </div>
                              </div>

                              {/* So sánh Dư tiền đầu kỳ và cuối kỳ */}
                              <div className="border rounded-lg p-4">
                                <div className="text-lg font-medium mb-4 text-center">SO SÁNH DƯ TIỀN ĐẦU KỲ vs CUỐI KỲ</div>
                                
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                  {/* Dư tiền đầu kỳ (A) */}
                                  <div className="space-y-3">
                                    <div className="font-medium text-blue-600 border-b pb-2 text-center">Dư tiền đầu kỳ (A)</div>
                                    {checkResult.cashFlowTypeA && Array.isArray(checkResult.cashFlowTypeA.children) && checkResult.cashFlowTypeA.children.map((ch: any) => (
                                      <div key={ch.id} className="space-y-2">
                                        <div className="font-medium text-sm bg-blue-100 p-2 rounded">{ch.name} ({ch.code})</div>
                                        <div className="pl-4 space-y-1">
                                          {Array.isArray(ch.cashFlows) && ch.cashFlows.map((cf: any) => (
                                            <div key={cf.id} className="flex justify-between text-sm py-1">
                                              <span>{cf.name} ({cf.code})</span>
                                              <span className={`font-medium ${cf.totalAmount !== 0 ? 'text-orange-600 font-bold' : 'text-muted-foreground'}`}>
                                                {fmt(cf.totalAmount)} đ
                                              </span>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    ))}
                                  </div>

                                  {/* Dư tiền cuối kỳ (E) */}
                                  <div className="space-y-3">
                                    <div className="font-medium text-green-600 border-b pb-2 text-center">Dư tiền cuối kỳ (E)</div>
                                    {checkResult.cashFlowTypeE && Array.isArray(checkResult.cashFlowTypeE.children) && checkResult.cashFlowTypeE.children.map((ch: any) => (
                                      <div key={ch.id} className="space-y-2">
                                        <div className="font-medium text-sm bg-green-100 p-2 rounded">{ch.name} ({ch.code})</div>
                                        <div className="pl-4 space-y-1">
                                          {Array.isArray(ch.cashFlows) && ch.cashFlows.map((cf: any) => (
                                            <div key={cf.id} className="flex justify-between text-sm py-1">
                                              <span>{cf.name} ({cf.code})</span>
                                              <span className={`font-medium ${cf.totalAmount !== 0 ? 'text-red-600 font-bold' : 'text-muted-foreground'}`}>
                                                {fmt(cf.totalAmount)} đ
                                              </span>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>

                              {/* Tóm tắt chênh lệch */}
                              <div className="bg-muted/30 p-4 rounded-lg border">
                                <div className="text-sm text-muted-foreground mb-3 font-medium">TÓM TẮT CHÊNH LỆCH</div>
                                <div className="space-y-2 text-sm">
                                  {(() => {
                                    const differences = [];
                                    
                                    if (checkResult.cashFlowTypeA && checkResult.cashFlowTypeE) {
                                      // So sánh từng nhóm
                                      const aChildren = checkResult.cashFlowTypeA.children || [];
                                      const eChildren = checkResult.cashFlowTypeE.children || [];
                                      
                                      aChildren.forEach((aGroup: any) => {
                                        const eGroup = eChildren.find((e: any) => e.code === aGroup.code.replace('A', 'E'));
                                        if (eGroup) {
                                          // So sánh từng cash flow trong nhóm
                                          (aGroup.cashFlows || []).forEach((aCf: any) => {
                                            const eCf = (eGroup.cashFlows || []).find((e: any) => e.code === aCf.code.replace('A', 'E'));
                                            if (eCf && (aCf.totalAmount !== 0 || eCf.totalAmount !== 0)) {
                                              const diff = eCf.totalAmount - aCf.totalAmount;
                                              if (diff !== 0) {
                                                differences.push({
                                                  name: aCf.name,
                                                  code: aCf.code,
                                                  diff: diff
                                                });
                                              }
                                            }
                                          });
                                        }
                                      });
                                    }
                                    
                                    return differences.length > 0 ? (
                                      differences.map((diff, idx) => (
                                        <div key={idx} className="flex justify-between py-1 border-b border-border/50 last:border-b-0">
                                          <span>{diff.name} ({diff.code}):</span>
                                          <span className={`font-bold ${diff.diff > 0 ? 'text-red-600' : 'text-orange-600'}`}>
                                            {fmt(diff.diff)} đ
                                          </span>
                                        </div>
                                      ))
                                    ) : (
                                      <div className="text-green-600 font-medium text-center py-2">✅ Không có chênh lệch</div>
                                    );
                                  })()}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        <DialogFooter>
                          <Button variant="outline" onClick={() => setOpen(false)}>
                            Đóng
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </>
                );
              })()}
            </div>
          </div>
          <CardDescription>
            Tổng cộng {total} giao dịch{totalPages > 1 ? ` - Trang ${page}/${totalPages}` : ''}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-2 mb-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Tìm kiếm mô tả giao dịch, mã đề xuất..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>

          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              <p className="text-muted-foreground mt-2">Đang tải...</p>
            </div>
          ) : (
            <div className="border rounded-md overflow-x-auto">
              <div className="min-w-[1440px]">
                <Table className="w-full" style={{ tableLayout: 'fixed' }}>
                  <colgroup>
                    <col style={{ width: '120px' }} />
                    <col style={{ width: '120px' }} />
                    <col style={{ width: '120px' }} />
                    <col style={{ width: '120px' }} />
                    <col style={{ width: '120px' }} />
                    <col style={{ width: '120px' }} />
                    <col style={{ width: '120px' }} />
                    <col style={{ width: '120px' }} />
                    <col style={{ width: '120px' }} />
                    <col style={{ width: '120px' }} />
                    <col style={{ width: '120px' }} />
                    <col style={{ width: '120px' }} />
                  </colgroup>
                  <TableHeader className="bg-background shadow-sm">
                    <TableRow>
                      <TableHead 
                        className="min-w-[120px] cursor-pointer hover:bg-muted/50 transition-colors group"
                        onClick={() => handleSort('description')}
                      >
                        <div className="flex items-center gap-2">
                          Mô tả
                          {getSortIcon('description')}
                        </div>
                      </TableHead>
                      <TableHead 
                        className="min-w-[120px] cursor-pointer hover:bg-muted/50 transition-colors group"
                        onClick={() => handleSort('cash_flow_id')}
                      >
                        <div className="flex items-center gap-2">
                          Dòng tiền
                          {getSortIcon('cash_flow_id')}
                        </div>
                      </TableHead>
                      <TableHead 
                        className="min-w-[120px] cursor-pointer hover:bg-muted/50 transition-colors group"
                        onClick={() => handleSort('budget_id')}
                      >
                        <div className="flex items-center gap-2">
                          Ngân sách
                          {getSortIcon('budget_id')}
                        </div>
                      </TableHead>
                      <TableHead 
                        className="min-w-[120px] cursor-pointer hover:bg-muted/50 transition-colors group"
                        onClick={() => handleSort('partner_info')}
                      >
                        <div className="flex items-center gap-2">
                          Đối tác
                          {getSortIcon('partner_info')}
                        </div>
                      </TableHead>
                      <TableHead 
                        className="min-w-[120px] cursor-pointer hover:bg-muted/50 transition-colors group"
                        onClick={() => handleSort('foreign_currency')}
                      >
                        <div className="flex items-center gap-2">
                          Ngoại tệ
                          {getSortIcon('foreign_currency')}
                        </div>
                      </TableHead>
                      <TableHead 
                        className="min-w-[120px] cursor-pointer hover:bg-muted/50 transition-colors group"
                        onClick={() => handleSort('currency_id')}
                      >
                        <div className="flex items-center gap-2">
                          Loại tiền
                          {getSortIcon('currency_id')}
                        </div>
                      </TableHead>
                      <TableHead 
                        className="min-w-[120px] cursor-pointer hover:bg-muted/50 transition-colors group"
                        onClick={() => handleSort('amount')}
                      >
                        <div className="flex items-center gap-2">
                          Quy đổi VNĐ
                          {getSortIcon('amount')}
                        </div>
                      </TableHead>
                      <TableHead 
                        className="min-w-[120px] cursor-pointer hover:bg-muted/50 transition-colors group"
                        onClick={() => handleSort('suggested_code')}
                      >
                        <div className="flex items-center gap-2">
                          Mã đề xuất
                          {getSortIcon('suggested_code')}
                        </div>
                      </TableHead>
                      <TableHead 
                        className="min-w-[120px] cursor-pointer hover:bg-muted/50 transition-colors group"
                        onClick={() => handleSort('have_documents')}
                      >
                        <div className="flex items-center gap-2">
                          Chứng từ
                          {getSortIcon('have_documents')}
                        </div>
                      </TableHead>
                      <TableHead 
                        className="min-w-[120px] cursor-pointer hover:bg-muted/50 transition-colors group"
                        onClick={() => handleSort('is_paid')}
                      >
                        <div className="flex items-center gap-2">
                          Đã thực hiện
                          {getSortIcon('is_paid')}
                        </div>
                      </TableHead>
                      <TableHead 
                        className="min-w-[120px] cursor-pointer hover:bg-muted/50 transition-colors group"
                        onClick={() => handleSort('transaction_day')}
                      >
                        <div className="flex items-center gap-2">
                          Ngày giao dịch
                          {getSortIcon('transaction_day')}
                        </div>
                      </TableHead>
                      <TableHead className="min-w-[120px] text-right">Thao tác</TableHead>
                    </TableRow>
                  </TableHeader>
                </Table>
                <div className="max-h-[600px] overflow-y-auto" style={{ scrollbarGutter: 'stable' }}>
                  <Table className="w-full" style={{ tableLayout: 'fixed' }}>
                    <colgroup>
                      <col style={{ width: '120px' }} />
                      <col style={{ width: '120px' }} />
                      <col style={{ width: '120px' }} />
                      <col style={{ width: '120px' }} />
                      <col style={{ width: '120px' }} />
                      <col style={{ width: '120px' }} />
                      <col style={{ width: '120px' }} />
                      <col style={{ width: '120px' }} />
                      <col style={{ width: '120px' }} />
                      <col style={{ width: '120px' }} />
                      <col style={{ width: '120px' }} />
                      <col style={{ width: '120px' }} />
                    </colgroup>
                    <TableBody>
                {transactions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={12} className="p-0" style={{ height: '300px' }}>
                      <div className="flex flex-col items-center justify-center h-full w-full gap-2" style={{ minHeight: '300px' }}>
                        <Receipt className="h-8 w-8 text-muted-foreground" />
                        <p className="text-muted-foreground text-center">Không có giao dịch nào</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  transactions.map((transaction) => {
                    const currency = transaction.Currency;
                    const isVND = currency?.code === 'VND';
                    const isEditing = inlineEdit.editingRowId === transaction.id;

                    // Nếu đang edit, hiển thị form inline trên nhiều hàng
                    if (isEditing) {
                      return (
                        <React.Fragment key={transaction.id}>
                          {/* Hàng 1: Mô tả và Dòng tiền */}
                          <TableRow className="bg-blue-50/50 border-blue-200">
                            <TableCell colSpan={2} className="font-medium text-blue-900">
                              <div className="flex items-center gap-2">
                                <Edit className="h-4 w-4" />
                                Chỉnh sửa nhanh
                                <span className="text-xs text-blue-600 font-normal">
                                  (Đầy đủ các trường)
                                </span>
                              </div>
                            </TableCell>
                            <TableCell colSpan={4}>
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <Label className="text-sm font-medium">Mô tả</Label>
                                  <Input
                                    value={(inlineEdit.getRowEdits(transaction.id) as any).description ?? transaction.description}
                                    onChange={e => inlineEdit.updateInlineEdit(transaction.id, 'description' as keyof Transaction, e.target.value)}
                                    className="mt-1"
                                    placeholder="Nhập mô tả giao dịch"
                                  />
                                </div>
                                <div>
                                  <Label className="text-sm font-medium">Dòng tiền</Label>
                                  <Select
                                    value={(inlineEdit.getRowEdits(transaction.id) as any).cash_flow_id !== undefined ? String((inlineEdit.getRowEdits(transaction.id) as any).cash_flow_id) : String(transaction.cash_flow_id)}
                                    onValueChange={(v) => inlineEdit.updateInlineEdit(transaction.id, 'cash_flow_id' as keyof Transaction, v ? Number(v) : undefined)}
                                  >
                                    <SelectTrigger className="mt-1">
                                      <SelectValue placeholder="Chọn dòng tiền" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {cashFlows.map(cf => (
                                        <SelectItem key={cf.id} value={cf.id.toString()}>{cf.name} ({cf.code})</SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell colSpan={3} className="text-right">
                              <div className="flex items-center justify-end gap-2">
                                <Button size="sm" onClick={() => inlineEdit.saveInlineEdit(transaction.id)}>
                                  <Check className="h-4 w-4 mr-1" />
                                  Lưu
                                </Button>
                                <Button size="sm" variant="outline" onClick={() => inlineEdit.cancelInlineEdit(transaction.id)}>
                                  <X className="h-4 w-4 mr-1" />
                                  Hủy
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>

                          {/* Hàng 2: Ngân sách và Đối tác */}
                          <TableRow className="bg-blue-50/50 border-blue-200">
                            <TableCell colSpan={2}></TableCell>
                            <TableCell colSpan={4}>
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <Label className="text-sm font-medium">Ngân sách</Label>
                                  <Select
                                    value={(inlineEdit.getRowEdits(transaction.id) as any).budget_id !== undefined ? String((inlineEdit.getRowEdits(transaction.id) as any).budget_id) : String(transaction.budget_id)}
                                    onValueChange={(v) => inlineEdit.updateInlineEdit(transaction.id, 'budget_id' as keyof Transaction, v ? Number(v) : undefined)}
                                  >
                                    <SelectTrigger className="mt-1">
                                      <SelectValue placeholder="Chọn ngân sách" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {budgets.map(b => (
                                        <SelectItem key={b.id} value={b.id.toString()}>({b.code}) {b.name}</SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div>
                                  <Label className="text-sm font-medium">Đối tác</Label>
                                  <Input
                                    value={String((inlineEdit.getRowEdits(transaction.id) as any).partner_info ?? transaction.partner_info ?? '')}
                                    onChange={e => inlineEdit.updateInlineEdit(transaction.id, 'partner_info' as keyof Transaction, e.target.value)}
                                    className="mt-1"
                                    placeholder="Tên đối tác"
                                  />
                                </div>
                              </div>
                            </TableCell>
                            <TableCell colSpan={3}></TableCell>
                          </TableRow>

                          {/* Hàng 3: Tiền tệ và số tiền */}
                          <TableRow className="bg-blue-50/50 border-blue-200">
                            <TableCell colSpan={2}></TableCell>
                            <TableCell colSpan={4}>
                              <div className="grid grid-cols-1 gap-4">
                                <div>
                                  <Label className="text-sm font-medium">Loại tiền</Label>
                                  <Select
                                    value={(inlineEdit.getRowEdits(transaction.id) as any).currency_id !== undefined ? String((inlineEdit.getRowEdits(transaction.id) as any).currency_id) : String(transaction.currency_id)}
                                    onValueChange={(v) => inlineEdit.updateInlineEdit(transaction.id, 'currency_id' as keyof Transaction, v ? Number(v) : undefined)}
                                  >
                                    <SelectTrigger className="mt-1">
                                      <SelectValue placeholder="Chọn loại tiền" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {currencies.map(c => (
                                        <SelectItem key={c.id} value={c.id.toString()}>{c.name} ({c.code})</SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                                {(() => {
                                  const selectedCurrencyId = (inlineEdit.getRowEdits(transaction.id) as any).currency_id !== undefined 
                                    ? (inlineEdit.getRowEdits(transaction.id) as any).currency_id 
                                    : transaction.currency_id;
                                  const selectedCurrency = currencies.find(c => c.id === selectedCurrencyId);
                                  
                                  if (selectedCurrency && selectedCurrency.code !== 'VND') {
                                    return (
                                      <>
                                        <div>
                                          <Label className="text-sm font-medium">Số tiền ngoại tệ</Label>
                                          <Input
                                            type="number"
                                            value={String((inlineEdit.getRowEdits(transaction.id) as any).foreign_currency ?? transaction.foreign_currency ?? '')}
                                            onChange={e => inlineEdit.updateInlineEdit(transaction.id, 'foreign_currency' as keyof Transaction, e.target.value)}
                                            className="mt-1"
                                            placeholder="0"
                                          />
                                        </div>
                                        <div>
                                          <Label className="text-sm font-medium">Tỷ giá</Label>
                                          {(() => {
                                            const transactionDay = (inlineEdit.getRowEdits(transaction.id) as any).transaction_day !== undefined 
                                              ? (inlineEdit.getRowEdits(transaction.id) as any).transaction_day 
                                              : transaction.transaction_day;
                                            const todayStr = new Date().toLocaleDateString('en-CA');
                                            const isToday = transactionDay === todayStr;
                                            const isLocked = Boolean(selectedCurrency && selectedCurrency.code !== 'VND' && isToday);
                                            
                                            return (
                                              <>
                                                <Input
                                                  type="number"
                                                  value={String((inlineEdit.getRowEdits(transaction.id) as any).exchange_value ?? transaction.exchange_value ?? '')}
                                                  onChange={e => inlineEdit.updateInlineEdit(transaction.id, 'exchange_value' as keyof Transaction, e.target.value)}
                                                  className="mt-1"
                                                  placeholder="Tỷ giá"
                                                  disabled={isLocked}
                                                  readOnly={isLocked}
                                                />
                                                {isLocked && (
                                                  <div className="text-xs text-muted-foreground mt-1">
                                                    Tỷ giá lấy từ hệ thống (ghi nhận hôm nay)
                                                  </div>
                                                )}
                                              </>
                                            );
                                          })()}
                                        </div>
                                      </>
                                    );
                                  } else {
                                    return (
                                      <div>
                                        <Label className="text-sm font-medium">Số tiền (VNĐ)</Label>
                                        <Input
                                          type="number"
                                          value={String((inlineEdit.getRowEdits(transaction.id) as any).amount ?? transaction.amount ?? '')}
                                          onChange={e => inlineEdit.updateInlineEdit(transaction.id, 'amount' as keyof Transaction, e.target.value)}
                                          className="mt-1"
                                          placeholder="0"
                                        />
                                      </div>
                                    );
                                  }
                                })()}
                              </div>
                            </TableCell>
                            <TableCell colSpan={3}></TableCell>
                          </TableRow>

                          {/* Hàng 4: Ngày giao dịch */}
                          <TableRow className="bg-blue-50/50 border-blue-200">
                            <TableCell colSpan={2}></TableCell>
                            <TableCell colSpan={4}>
                              <div className="grid grid-cols-1 gap-4">
                                <div>
                                  <Label className="text-sm font-medium">Ngày giao dịch</Label>
                                  <Input
                                    type="date"
                                    value={String((inlineEdit.getRowEdits(transaction.id) as any).transaction_day ?? transaction.transaction_day ?? '')}
                                    onChange={e => inlineEdit.updateInlineEdit(transaction.id, 'transaction_day' as keyof Transaction, e.target.value)}
                                    className="mt-1"
                                  />
                                </div>
                              </div>
                            </TableCell>
                            <TableCell colSpan={3}></TableCell>
                          </TableRow>

                          {/* Hàng 5: Trạng thái và Mã đề xuất */}
                          <TableRow className="bg-blue-50/50 border-blue-200">
                            <TableCell colSpan={2}></TableCell>
                            <TableCell colSpan={4}>
                              <div className="grid grid-cols-3 gap-4">
                                <div>
                                  <Label className="text-sm font-medium">Đã thực hiện</Label>
                                  <Select
                                    value={(inlineEdit.getRowEdits(transaction.id) as any).is_paid !== undefined ? String((inlineEdit.getRowEdits(transaction.id) as any).is_paid) : String(transaction.is_paid)}
                                    onValueChange={(v) => inlineEdit.updateInlineEdit(transaction.id, 'is_paid' as keyof Transaction, v === 'true')}
                                  >
                                    <SelectTrigger className="mt-1">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="true">Đã thực hiện</SelectItem>
                                      <SelectItem value="false">Chưa thực hiện</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div>
                                  <Label className="text-sm font-medium">Chứng từ</Label>
                                  <Select
                                    value={(inlineEdit.getRowEdits(transaction.id) as any).have_documents !== undefined ? String((inlineEdit.getRowEdits(transaction.id) as any).have_documents) : String(transaction.have_documents)}
                                    onValueChange={(v) => inlineEdit.updateInlineEdit(transaction.id, 'have_documents' as keyof Transaction, v === 'true')}
                                  >
                                    <SelectTrigger className="mt-1">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="true">Đủ chứng từ</SelectItem>
                                      <SelectItem value="false">Thiếu chứng từ</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div>
                                  <Label className="text-sm font-medium">Mã đề xuất</Label>
                                  <Input
                                    value={String((inlineEdit.getRowEdits(transaction.id) as any).suggested_code ?? transaction.suggested_code ?? '')}
                                    onChange={e => inlineEdit.updateInlineEdit(transaction.id, 'suggested_code' as keyof Transaction, e.target.value)}
                                    className="mt-1"
                                    placeholder="Mã đề xuất"
                                  />
                                </div>
                              </div>
                            </TableCell>
                            <TableCell colSpan={3}></TableCell>
                          </TableRow>
                        </React.Fragment>
                      );
                    }

                    // Hiển thị bình thường khi không edit
                    return (
                      <TableRow key={transaction.id} onDoubleClick={() => inlineEdit.startInlineEdit(transaction)} className="hover:bg-muted/50 cursor-pointer">
                        <TableCell className="max-w-xs">
                          <div className="truncate font-medium">{transaction.description}</div>
                        </TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">{transaction.CashFlow?.name || 'N/A'}</div>
                            <div className="text-sm text-muted-foreground">
                              {transaction.CashFlow?.Department?.name}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">{transaction.Budget?.name || 'N/A'}</div>
                            <div className="text-sm text-muted-foreground">
                              {transaction.Budget?.BudgetType?.name}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {transaction.partner_info || '-'}
                        </TableCell>
                        <TableCell>
                          <div className={`font-medium ${getAmountColor(transaction.amount)}`}>
                            {formatForeignCurrency(transaction.foreign_currency || 0, transaction.Currency?.code || 'USD')}
                          </div>
                        </TableCell>
                        <TableCell>
                          {transaction.Currency ? `${transaction.Currency.name} (${transaction.Currency.code})` : 'N/A'}
                        </TableCell>
                        <TableCell>
                          <div className={`font-medium ${getAmountColor(transaction.amount)}`}>
                            {formatCurrency(transaction.amount)}
                          </div>
                        </TableCell>
                        <TableCell className="max-w-xs">
                          <div className="truncate">{transaction.suggested_code}</div>
                        </TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            transaction.have_documents
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {transaction.have_documents ? 'Đủ chứng từ' : 'Thiếu chứng từ'}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            transaction.is_paid
                              ? 'bg-green-100 text-green-800'
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {transaction.is_paid ? 'Đã thực hiện' : 'Chưa thực hiện'}
                          </span>
                        </TableCell>
                        <TableCell>
                          {new Date(transaction.transaction_day).toLocaleDateString('vi-VN')}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={(e) => {
                                e.stopPropagation();
                                setViewingTransaction(transaction);
                                setIsViewDialogOpen(true);
                              }}
                              aria-label="Xem chi tiết"
                              className="h-8 w-8"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleEdit(transaction);
                              }}
                              aria-label="Sửa"
                              className="h-8 w-8"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDelete(transaction.id);
                              }}
                              aria-label="Xóa"
                              className="h-8 w-8 text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </div>
          )}

          {itemsPerPage > 0 && totalPages > 1 && (
            <>
              {/* Divider */}
              <div className="border-t border-border/50 mt-6"></div>

              <div className="mt-6 space-y-4">
                {/* Pagination Controls */}
                <div className="flex justify-center">
                  <Pagination>
                    <PaginationContent className="gap-1">
                      <PaginationItem>
                        <PaginationPrevious
                          onClick={() => handlePageChange(page - 1)}
                          className={`
                            transition-all duration-200 
                            ${page === 1
                              ? 'pointer-events-none opacity-50 cursor-not-allowed'
                              : 'cursor-pointer hover:bg-primary/10 hover:text-primary'
                            }
                          `}
                        />
                      </PaginationItem>
                      {renderPaginationItems()}
                      <PaginationItem>
                        <PaginationNext
                          onClick={() => handlePageChange(page + 1)}
                          className={`
                            transition-all duration-200
                            ${page === totalPages
                              ? 'pointer-events-none opacity-50 cursor-not-allowed'
                              : 'cursor-pointer hover:bg-primary/10 hover:text-primary'
                            }
                          `}
                        />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                </div>

                {/* Pagination Info */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-2 px-2">
                  <div className="flex items-center gap-4">
                    <div className="text-sm text-muted-foreground">
                      Hiển thị <span className="font-medium text-foreground">{transactions.length}</span> trong tổng số <span className="font-medium text-foreground">{total}</span> giao dịch
                    </div>
                    <div className="flex items-center gap-2">
                      <Select
                        value={itemsPerPage === 0 ? '0' : String(itemsPerPage)}
                        onValueChange={(value) => {
                          const v = value === '0' ? 0 : parseInt(value, 10);
                          setItemsPerPage(isNaN(v) ? 10 : v);
                        }}
                      >
                        <SelectTrigger className="w-28 h-8">
                          <SelectValue placeholder={`${itemsPerPage} / trang`} />
                        </SelectTrigger>
                        <SelectContent>
                          {([10, 20, 50, 100] as number[]).map((opt) => (
                            (total === 0 || opt <= total) ? (
                              <SelectItem key={opt} value={String(opt)}>{opt} / trang</SelectItem>
                            ) : null
                          ))}
                          {total > 0 && (
                            <SelectItem value="0">Tất cả ({total})</SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Trang <span className="font-medium text-foreground">{page}</span> / <span className="font-medium text-foreground">{totalPages}</span>
                  </div>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* View Transaction Modal */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5" />
              Chi tiết giao dịch
            </DialogTitle>
            <DialogDescription>
              Thông tin chi tiết của giao dịch
            </DialogDescription>
          </DialogHeader>
          {viewingTransaction && (
            <div className="space-y-6">
              {/* Basic Information */}
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Mô tả</Label>
                    <p className="text-sm font-medium mt-1">{viewingTransaction.description}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Ngày giao dịch</Label>
                    <p className="text-sm font-medium mt-1">
                      {new Date(viewingTransaction.transaction_day).toLocaleDateString('vi-VN')}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Dòng tiền</Label>
                    <p className="text-sm font-medium mt-1">
                      {viewingTransaction.CashFlow?.name || 'N/A'}
                      {viewingTransaction.CashFlow?.Department && (
                        <span className="text-muted-foreground block text-xs">
                          {viewingTransaction.CashFlow.Department.name}
                        </span>
                      )}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Ngân sách</Label>
                    <p className="text-sm font-medium mt-1">
                      {viewingTransaction.Budget?.name || 'N/A'}
                      {viewingTransaction.Budget?.BudgetType && (
                        <span className="text-muted-foreground block text-xs">
                          {viewingTransaction.Budget.BudgetType.name}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Đối tác</Label>
                    <p className="text-sm font-medium mt-1">{viewingTransaction.partner_info || '-'}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Mã đề xuất</Label>
                    <p className="text-sm font-medium mt-1">{viewingTransaction.suggested_code || '-'}</p>
                  </div>
                </div>
              </div>

              {/* Financial Information */}
              <div className="border-t pt-4">
                <h4 className="text-sm font-medium text-muted-foreground mb-3">Thông tin tài chính</h4>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Loại tiền</Label>
                      <p className="text-sm font-medium mt-1">
                        {viewingTransaction.Currency ? `${viewingTransaction.Currency.name} (${viewingTransaction.Currency.code})` : 'N/A'}
                      </p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Quy đổi VNĐ</Label>
                      <p className={`text-sm font-medium mt-1 ${getAmountColor(viewingTransaction.amount)}`}>
                        {formatCurrencyForModal(viewingTransaction.amount)}
                      </p>
                    </div>
                  </div>

                  {viewingTransaction.Currency && viewingTransaction.Currency.code !== 'VND' && (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Số tiền ngoại tệ</Label>
                        <p className="text-sm font-medium mt-1">
                          {formatForeignCurrency(viewingTransaction.foreign_currency || 0, viewingTransaction.Currency.code)}
                        </p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Tỷ giá</Label>
                        <p className="text-sm font-medium mt-1">
                          {viewingTransaction.exchange_value ? 
                            new Intl.NumberFormat('vi-VN').format(parseFloat(viewingTransaction.exchange_value)) : 
                            '-'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Status Information */}
              <div className="border-t pt-4">
                <h4 className="text-sm font-medium text-muted-foreground mb-3">Trạng thái</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Đã thực hiện</Label>
                    <div className="mt-1">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        viewingTransaction.is_paid
                          ? 'bg-green-100 text-green-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {viewingTransaction.is_paid ? 'Đã thực hiện' : 'Chưa thực hiện'}
                      </span>
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Chứng từ</Label>
                    <div className="mt-1">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        viewingTransaction.have_documents
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {viewingTransaction.have_documents ? 'Đủ chứng từ' : 'Thiếu chứng từ'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Metadata */}
              <div className="border-t pt-4">
                <h4 className="text-sm font-medium text-muted-foreground mb-3">Thông tin hệ thống</h4>
                <div className="grid grid-cols-2 gap-4 text-xs text-muted-foreground">
                  <div>
                    <span>ID: {viewingTransaction.id}</span>
                  </div>
                  <div>
                    <span>Ngày tạo: {new Date(viewingTransaction.createdAt).toLocaleDateString('vi-VN')}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsViewDialogOpen(false)}>
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Transactions;