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
  // Inline edit state: id of row being edited and staged edits
  const [editingRowId, setEditingRowId] = useState<number | null>(null);
  const [rowEdits, setRowEdits] = useState<Partial<Transaction>>({});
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
  const { toast } = useToast();

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const params: any = {
        page,
        search: search || undefined,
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
          if ('itemsPerPage' in pagination) {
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

  // Inline edit save handler
  const handleInlineSave = async (id: number) => {
    try {
      // Find original transaction to compare changes
      const original = transactions.find(t => t.id === id);
      if (!original) {
        toast({ title: 'Lỗi', description: 'Giao dịch không tồn tại', variant: 'destructive' });
        return;
      }

      const payload: any = {};

      // Helper to compare and set changed fields
      const addIfChanged = (key: string) => {
        const edited = (rowEdits as any)[key];
        if (edited === undefined) return; // user didn't touch this field

        const orig = (original as any)[key];

        // numeric comparison for foreign_currency
        if (key === 'foreign_currency') {
          const editedNum = edited === '' || edited === null ? null : Number(edited);
          const origNum = orig === '' || orig === null || orig === undefined ? null : Number(orig);
          if ((editedNum === null && origNum !== null) || (editedNum !== null && editedNum !== origNum)) {
            payload[key] = editedNum;
          }
          return;
        }

        // id fields: cash_flow_id, budget_id, currency_id
        if (key === 'cash_flow_id' || key === 'budget_id' || key === 'currency_id') {
          const editedNum = edited === '' || edited === null ? null : Number(edited);
          const origNum = orig === '' || orig === null || orig === undefined ? null : Number(orig);
          if ((editedNum === null && origNum !== null) || (editedNum !== null && editedNum !== origNum)) {
            payload[key] = editedNum;
          }
          return;
        }

        // boolean fields
        if (key === 'is_paid' || key === 'have_documents') {
          const editedBool = edited === 'true' || edited === true;
          const origBool = orig === 'true' || orig === true || orig === 1 || orig === '1';
          if (editedBool !== Boolean(origBool)) {
            payload[key] = editedBool;
          }
          return;
        }

        // string/date/text comparison
        if (String(edited) !== String(orig)) {
          payload[key] = edited;
        }
      };

      // Fields to check
      ['suggested_code', 'description', 'partner_info', 'transaction_day', 'foreign_currency', 'cash_flow_id', 'budget_id', 'currency_id', 'is_paid', 'have_documents'].forEach(addIfChanged);

      if (Object.keys(payload).length === 0) {
        toast({ title: 'Không có thay đổi', description: 'Không có trường nào được chỉnh sửa' });
        setEditingRowId(null);
        setRowEdits({});
        return;
      }

      // Call update API
      const response = await TransactionService.update(id, payload);
      if (response.success) {
        toast({ title: 'Thành công', description: 'Cập nhật giao dịch thành công' });
        setEditingRowId(null);
        setRowEdits({});
        fetchTransactions();
      } else {
        toast({ title: 'Lỗi', description: response.message || 'Không thể cập nhật', variant: 'destructive' });
      }
    } catch (error) {
      toast({ title: 'Lỗi', description: error instanceof Error ? error.message : 'Không thể cập nhật', variant: 'destructive' });
    }
  };

  // Sorting functions
  const handleSort = (key: string) => {
    setSortConfig(prev => {
      if (prev?.key === key) {
        return { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { key, direction: 'asc' };
    });
  };

  const getSortIcon = (key: string) => {
    if (sortConfig?.key !== key) {
      return <ArrowUpDown className="h-4 w-4 text-muted-foreground" />;
    }
    return sortConfig.direction === 'asc'
      ? <ChevronUp className="h-4 w-4 text-foreground" />
      : <ChevronDown className="h-4 w-4 text-foreground" />;
  };

  const sortTransactions = (transactions: Transaction[]) => {
    if (!sortConfig) return transactions;

    return [...transactions].sort((a, b) => {
      let aValue, bValue;

      switch (sortConfig.key) {
        case 'transaction_date':
          aValue = new Date(a.transaction_day);
          bValue = new Date(b.transaction_day);
          break;
        case 'amount':
          aValue = Number(a.amount);
          bValue = Number(b.amount);
          break;
        case 'description':
          aValue = a.description?.toLowerCase() || '';
          bValue = b.description?.toLowerCase() || '';
          break;
        case 'partner_info':
          aValue = a.partner_info?.toLowerCase() || '';
          bValue = b.partner_info?.toLowerCase() || '';
          break;
        case 'suggested_code':
          aValue = a.suggested_code?.toLowerCase() || '';
          bValue = b.suggested_code?.toLowerCase() || '';
          break;
        case 'cash_flow_type':
          aValue = a.CashFlow?.CashFlowType?.name?.toLowerCase() || '';
          bValue = b.CashFlow?.CashFlowType?.name?.toLowerCase() || '';
          break;
        case 'budget':
          aValue = a.Budget?.name?.toLowerCase() || '';
          bValue = b.Budget?.name?.toLowerCase() || '';
          break;
        case 'department':
          aValue = '';
          bValue = '';
          break;
        case 'period':
          aValue = '';
          bValue = '';
          break;
        default:
          return 0;
      }

      if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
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
                const [startDate, setStartDate] = React.useState('');
                const [endDate, setEndDate] = React.useState('');
                const [loadingCheck, setLoadingCheck] = React.useState(false);
                const [checkResult, setCheckResult] = React.useState<any | null>(null);

                const handleCheck = async () => {
                  setLoadingCheck(true);
                  try {
                    const params: any = {};
                    if (startDate) params.start_date = startDate;
                    if (endDate) params.end_date = endDate;
                    const resp = await TransactionService.getCheckFundBalance(params);
                    // API returns { success, note, data: { ... } }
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
                  setStartDate('');
                  setEndDate('');
                  setCheckResult(null);
                };

                const fmt = (v: any) => typeof v === 'number' ? v.toLocaleString('vi-VN') : (v ?? '-');

                return (
                  <div className="relative">
                    <Button size="lg" className="bg-blue-500 text-white" variant="outline" onClick={() => setOpen((v) => !v)}>
                      Kiểm tra cân quỹ
                    </Button>
                    {open && (
                      <div className="absolute right-0 z-50 mt-2 w-96 bg-white border border-border rounded-lg shadow-lg p-4 flex flex-col gap-3">
                        <div className="flex items-center gap-2">
                          <div className="flex flex-col">
                            <label className="text-sm">Từ ngày</label>
                            <input type="date" className="border rounded px-2 py-1" value={startDate} onChange={e => setStartDate(e.target.value)} />
                          </div>
                          <div className="flex flex-col">
                            <label className="text-sm">Đến ngày</label>
                            <input type="date" className="border rounded px-2 py-1" value={endDate} onChange={e => setEndDate(e.target.value)} />
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <Button size="sm" onClick={handleCheck} disabled={loadingCheck}>
                            {loadingCheck ? 'Đang kiểm tra...' : 'Kiểm tra'}
                          </Button>
                          <Button size="sm" variant="ghost" onClick={reset}>Đóng</Button>
                        </div>

                        {checkResult && (
                          <div className="space-y-2 text-sm">
                            <div className="text-xs text-muted-foreground">Khoảng thời gian</div>
                            <div className="flex gap-2">
                              <div><strong>{checkResult.start_date || '-'}</strong></div>
                              <div>-</div>
                              <div><strong>{checkResult.end_date || '-'}</strong></div>
                            </div>

                            <div className="pt-2">
                              <div className="text-xs text-muted-foreground">Số dư thực tế </div>
                              <div className="font-medium">{fmt(checkResult.actualEndingBalance)} đ</div>
                            </div>

                            <div>
                              <div className="text-xs text-muted-foreground">Số dư hệ thống</div>
                              <div className="font-medium">{fmt(checkResult.systemEndingBalance)} đ</div>
                            </div>

                            <div>
                              <div className="text-xs text-muted-foreground">Kết quả kiểm tra</div>
                              <div className={`font-bold ${Number(checkResult.checkFundBalance) === 0 ? 'text-success' : Number(checkResult.checkFundBalance) > 0 ? 'text-primary' : 'text-destructive'}`}>{fmt(checkResult.checkFundBalance)} đ</div>
                            </div>

                            {checkResult.cashFlowTypeE && (
                              <div className="pt-2">
                                <div className="text-xs text-muted-foreground">Chi tiết Dư tiền cuối kỳ</div>
                                <div className="border rounded p-2">
                                  <div className="font-medium">{checkResult.cashFlowTypeE.name} ({checkResult.cashFlowTypeE.code})</div>
                                  {Array.isArray(checkResult.cashFlowTypeE.children) && checkResult.cashFlowTypeE.children.map((ch: any) => (
                                    <div key={ch.id} className="mt-2">
                                      <div className="font-medium">{ch.name} ({ch.code}) — Tổng: {fmt(ch.totalAmount)} đ</div>
                                      <div className="pl-4 mt-1 text-sm">
                                        {Array.isArray(ch.cashFlows) && ch.cashFlows.map((cf: any) => (
                                          <div key={cf.id} className="flex justify-between">
                                            <div>{cf.name} ({cf.code})</div>
                                            <div>{fmt(cf.totalAmount)} đ</div>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
          <CardDescription>
            Tổng cộng <span className="font-bold text-primary">{total}</span> giao dịch{totalPages > 1 ? ` - Trang ${page}/${totalPages}` : ''}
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
                      <TableHead className="min-w-[120px]">Mô tả</TableHead>
                      <TableHead className="min-w-[120px]">Dòng tiền</TableHead>
                      <TableHead className="min-w-[120px]">Ngân sách</TableHead>
                      <TableHead className="min-w-[120px]">Đối tác</TableHead>
                      <TableHead className="min-w-[120px]">Số tiền</TableHead>
                      <TableHead className="min-w-[120px]">Loại tiền</TableHead>
                      <TableHead className="min-w-[120px]">Quy đổi VNĐ</TableHead>
                      <TableHead className="min-w-[120px]">Mã đề xuất</TableHead>
                      <TableHead className="min-w-[120px]">Chứng từ</TableHead>
                      <TableHead className="min-w-[120px]">Đã thực hiện</TableHead>
                      <TableHead className="min-w-[120px]">Ngày giao dịch</TableHead>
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
                  sortTransactions(transactions).map((transaction) => {
                    const currency = transaction.Currency;
                    const isVND = currency?.code === 'VND';
                    const isEditing = editingRowId === transaction.id;
                    return (
                      <TableRow key={transaction.id}>
                        {/* ... suggested_code cell moved after 'Chứng từ' */}
                        <TableCell className="max-w-xs" onDoubleClick={() => { setEditingRowId(transaction.id); setRowEdits({ description: transaction.description, foreign_currency: transaction.foreign_currency, partner_info: transaction.partner_info, transaction_day: transaction.transaction_day }); }}>
                          {isEditing ? (
                            <Input value={String(rowEdits.description || '')} onChange={e => setRowEdits(prev => ({ ...prev, description: e.target.value }))} />
                          ) : (
                            <div className="truncate">{transaction.description}</div>
                          )}
                        </TableCell>
                        <TableCell onDoubleClick={() => { setEditingRowId(transaction.id); setRowEdits({ ...transaction }); }}>
                          {isEditing ? (
                            <Select value={rowEdits.cash_flow_id !== undefined ? String(rowEdits.cash_flow_id) : ''} onValueChange={(v) => setRowEdits(prev => ({ ...prev, cash_flow_id: v ? Number(v) : undefined }))}>
                              <SelectTrigger>
                                <SelectValue placeholder="Chọn dòng tiền" />
                              </SelectTrigger>
                              <SelectContent>
                                {cashFlows.map(cf => (
                                  <SelectItem key={cf.id} value={cf.id.toString()}>{cf.name} ({cf.code})</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <div>
                              <div className="font-medium">{transaction.CashFlow?.name || 'N/A'}</div>
                              <div className="text-sm text-muted-foreground">
                                {transaction.CashFlow?.Department?.name}
                              </div>
                            </div>
                          )}
                        </TableCell>
                        <TableCell onDoubleClick={() => { setEditingRowId(transaction.id); setRowEdits(prev => ({ ...prev, budget_id: transaction.budget_id ?? undefined })); }}>
                          {isEditing ? (
                            <Select value={rowEdits.budget_id !== undefined ? String(rowEdits.budget_id) : ''} onValueChange={(v) => setRowEdits(prev => ({ ...prev, budget_id: v ? Number(v) : undefined }))}>
                              <SelectTrigger>
                                <SelectValue placeholder="Chọn ngân sách" />
                              </SelectTrigger>
                              <SelectContent>
                                {budgets.map(b => (
                                  <SelectItem key={b.id} value={b.id.toString()}>({b.code}) {b.name}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <div>
                              <div className="font-medium">{transaction.Budget?.name || 'N/A'}</div>
                              <div className="text-sm text-muted-foreground">
                                {transaction.Budget?.BudgetType?.name}
                              </div>
                            </div>
                          )}
                        </TableCell>

                        <TableCell onDoubleClick={() => { setEditingRowId(transaction.id); setRowEdits(prev => ({ ...prev, partner_info: transaction.partner_info || '' })); }}>
                          {isEditing ? (
                            <Input value={String(rowEdits.partner_info || '')} onChange={e => setRowEdits(prev => ({ ...prev, partner_info: e.target.value }))} />
                          ) : (
                            transaction.partner_info || '-'
                          )}
                        </TableCell>
                        <TableCell onDoubleClick={() => { setEditingRowId(transaction.id); setRowEdits(prev => ({ ...prev, foreign_currency: transaction.foreign_currency || '' })); }}>
                          {isEditing ? (
                            <Input value={String(rowEdits.foreign_currency || '')} onChange={e => setRowEdits(prev => ({ ...prev, foreign_currency: e.target.value }))} inputMode="numeric" />
                          ) : (
                            <div className={`font-medium ${getAmountColor(transaction.amount)}`}>
                              {formatCurrency(transaction.foreign_currency)}
                            </div>
                          )}
                        </TableCell>
                        <TableCell onDoubleClick={() => { setEditingRowId(transaction.id); setRowEdits(prev => ({ ...prev, currency_id: transaction.currency_id ?? undefined })); }}>
                          {isEditing ? (
                            <Select value={rowEdits.currency_id !== undefined ? String(rowEdits.currency_id) : ''} onValueChange={(v) => setRowEdits(prev => ({ ...prev, currency_id: v ? Number(v) : undefined }))}>
                              <SelectTrigger>
                                <SelectValue placeholder="Chọn loại tiền" />
                              </SelectTrigger>
                              <SelectContent>
                                {currencies.map(c => (
                                  <SelectItem key={c.id} value={c.id.toString()}>{c.name} ({c.code})</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            currency ? `${currency.name} (${currency.code})` : 'N/A'
                          )}
                        </TableCell>
                        <TableCell>
                          <div className={`font-medium ${getAmountColor(transaction.amount)}`}>
                            {formatCurrency(transaction.amount)}
                          </div>
                        </TableCell>
                        
                        <TableCell className="max-w-xs">
                          <div className="truncate">{transaction.suggested_code}</div>
                        </TableCell>
                        <TableCell onDoubleClick={() => { setEditingRowId(transaction.id); setRowEdits(prev => ({ ...prev, have_documents: transaction.have_documents ?? false })); }}>
                          {isEditing ? (
                            <Select value={rowEdits.have_documents ? 'true' : 'false'} onValueChange={(v) => setRowEdits(prev => ({ ...prev, have_documents: v === 'true' }))}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="true">Đủ chứng từ</SelectItem>
                                <SelectItem value="false">Thiếu chứng từ</SelectItem>
                              </SelectContent>
                            </Select>
                          ) : (
                            transaction.have_documents ? 'Đủ chứng từ' : 'Thiếu chứng từ'
                          )}
                        </TableCell>
                        <TableCell onDoubleClick={() => { setEditingRowId(transaction.id); setRowEdits(prev => ({ ...prev, is_paid: transaction.is_paid ?? false })); }}>
                          {isEditing ? (
                            <Select value={rowEdits.is_paid ? 'true' : 'false'} onValueChange={(v) => setRowEdits(prev => ({ ...prev, is_paid: v === 'true' }))}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="true">Đã thực hiện</SelectItem>
                                <SelectItem value="false">Chưa thực hiện</SelectItem>
                              </SelectContent>
                            </Select>
                          ) : (
                            transaction.is_paid ? 'Đã thực hiện' : 'Chưa thực hiện'
                          )}
                        </TableCell>

                        <TableCell>
                          {new Date(transaction.transaction_day).toLocaleDateString('vi-VN')}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex flex-col items-end gap-2">
                            {isEditing ? (
                              <div className="flex items-center gap-2">
                                <Button size="sm" onClick={() => handleInlineSave(transaction.id)}>Lưu</Button>
                                <Button size="sm" variant="ghost" onClick={() => { setEditingRowId(null); setRowEdits({}); }}>Hủy</Button>
                              </div>
                            ) : (
                              <>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => {
                                    setViewingTransaction(transaction);
                                    setIsViewDialogOpen(true);
                                  }}
                                  aria-label="Xem chi tiết"
                                >
                                  <Eye className="h-5 w-5" />
                                </Button>
                                <Button
                                  variant="outline"
                                  size="icon"
                                  onClick={() => handleEdit(transaction)}
                                  aria-label="Sửa"
                                >
                                  <Edit className="h-5 w-5" />
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="icon"
                                  onClick={() => handleDelete(transaction.id)}
                                  aria-label="Xóa"
                                >
                                  <Trash2 className="h-5 w-5" />
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                        {/* Modal xem chi tiết giao dịch */}
                        <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
                          <DialogContent className="max-w-lg">
                            <DialogHeader>
                              <DialogTitle>Chi tiết giao dịch</DialogTitle>
                              <DialogDescription>Thông tin chi tiết về giao dịch</DialogDescription>
                            </DialogHeader>
                            {viewingTransaction && (
                              <div className="space-y-4">
                                <div>
                                  <span className="font-semibold">Mô tả:</span> {viewingTransaction.description}
                                </div>
                                <div>
                                  <span className="font-semibold">Dòng tiền:</span> {viewingTransaction.CashFlow?.name} ({viewingTransaction.CashFlow?.code})
                                </div>
                                <div>
                                  <span className="font-semibold">Ngân sách:</span> {viewingTransaction.Budget?.name} ({viewingTransaction.Budget?.code})
                                </div>
                                <div>
                                  <span className="font-semibold">Loại tiền:</span> {viewingTransaction.Currency ? `${viewingTransaction.Currency.name} (${viewingTransaction.Currency.code})` : 'N/A'}
                                </div>
                                <div>
                                  <span className="font-semibold">Đối tác:</span> {viewingTransaction.partner_info || '-'}
                                </div>
                                <div>
                                  <span className="font-semibold">Ngoại tệ:</span> {viewingTransaction.foreign_currency
                                    ? `${parseFloat(viewingTransaction.foreign_currency).toLocaleString()} ${viewingTransaction.Currency?.code} | ${formatCurrency(viewingTransaction.amount)}`
                                    : formatCurrency(viewingTransaction.amount)}
                                </div>
                                <div>
                                  <span className="font-semibold">Tỷ giá:</span> {viewingTransaction.exchange_value || '-'}
                                </div>
                                <div>
                                  <span className="font-semibold">Đã thực hiện:</span> {viewingTransaction.is_paid ? 'Đã thực hiện' : 'Chưa thực hiện'}
                                </div>
                                <div>
                                  <span className="font-semibold">Chứng từ:</span> {viewingTransaction.have_documents ? 'Đủ chứng từ' : 'Thiếu chứng từ'}
                                </div>
                                <div>
                                  <span className="font-semibold">Mã đề xuất:</span> {viewingTransaction.suggested_code || '-'}
                                </div>
                                <div>
                                  <span className="font-semibold">Ngày giao dịch:</span> {new Date(viewingTransaction.transaction_day).toLocaleDateString('vi-VN')}
                                </div>
                                <div>
                                  <span className="font-semibold">Tạo lúc:</span> {new Date(viewingTransaction.createdAt).toLocaleString('vi-VN')}
                                </div>
                                <div>
                                  <span className="font-semibold">Cập nhật lúc:</span> {new Date(viewingTransaction.updatedAt).toLocaleString('vi-VN')}
                                </div>
                              </div>
                            )}
                          </DialogContent>
                        </Dialog>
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
                          const v = parseInt(value, 10);
                          setItemsPerPage(isNaN(v) ? 0 : v);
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
    </div>
  );
};

export default Transactions;