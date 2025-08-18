import { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, Receipt, Filter, Calendar } from 'lucide-react';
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
  BudgetService,
  DepartmentService,
  type Transaction,
  type CashFlow,
  type Budget,
  type Department
} from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { useLocation } from 'react-router-dom';

const Transactions = () => {
  const location = useLocation();
  const [filtersReady, setFiltersReady] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [cashFlows, setCashFlows] = useState<CashFlow[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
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
    deparment_id: 'all',
    cash_flow_type_id: 'all',
    budget_type_id: 'all',
    period: '',
    limit: '',
    is_paid: 'all',
    have_documents: 'all',
    is_revenue: 'all',
    amount_min: '',
    amount_max: '',
  });
  const [formData, setFormData] = useState({
    cash_flow_id: '',
    budget_id: '',
    description: '',
    amount: '',
    transaction_day: '',
  });
  const [openCashFlowPopover, setOpenCashFlowPopover] = useState(false);
  const [openBudgetPopover, setOpenBudgetPopover] = useState(false);
  const [openFilterCashFlowPopover, setOpenFilterCashFlowPopover] = useState(false);
  const [openFilterBudgetPopover, setOpenFilterBudgetPopover] = useState(false);
  const [cashFlowSearch, setCashFlowSearch] = useState('');
  const [budgetSearch, setBudgetSearch] = useState('');
  const [filterCashFlowSearch, setFilterCashFlowSearch] = useState('');
  const [filterBudgetSearch, setFilterBudgetSearch] = useState('');
  const [filterDepartmentSearch, setFilterDepartmentSearch] = useState('');
  const { toast } = useToast();

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const params: any = {
        page,
        limit: itemsPerPage,
        search: search || undefined,
      };

      // Add filters
      if (filters.start_date) params.start_date = filters.start_date;
      if (filters.end_date) params.end_date = filters.end_date;
      if (filters.cash_flow_id && filters.cash_flow_id !== 'all') params.cash_flow_id = parseInt(filters.cash_flow_id);
      if (filters.budget_id && filters.budget_id !== 'all') params.budget_id = parseInt(filters.budget_id);
      if (filters.deparment_id && filters.deparment_id !== 'all') params.deparment_id = parseInt(filters.deparment_id);
      if (filters.cash_flow_type_id && filters.cash_flow_type_id !== 'all') params.cash_flow_type_id = parseInt(filters.cash_flow_type_id);
      if (filters.budget_type_id && filters.budget_type_id !== 'all') params.budget_type_id = parseInt(filters.budget_type_id);
      if (filters.is_paid && filters.is_paid !== 'all') params.is_paid = filters.is_paid === 'true';
      if (filters.have_documents && filters.have_documents !== 'all') params.have_documents = filters.have_documents === 'true';
      if (filters.is_revenue && filters.is_revenue !== 'all') params.is_revenue = filters.is_revenue === 'true';
      if (filters.amount_min) params.amount_min = parseFloat(filters.amount_min);
      if (filters.amount_max) params.amount_max = parseFloat(filters.amount_max);
      // Note: period and limit are typically used for dashboard aggregation, not transaction filtering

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

  const fetchCashFlows = async () => {
    try {
      const response = await CashFlowService.getAll({ limit: 1000 });
      if (response.success) {
        const cashFlowData = response.data.cashFlows || response.data.cashFlow;
        setCashFlows(Array.isArray(cashFlowData) ? cashFlowData : []);
      }
    } catch (error) {
      console.error('Error fetching cash flows:', error);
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
      deparment_id: params.get('deparment_id'),
      cash_flow_id: params.get('cash_flow_id'),
      budget_id: params.get('budget_id'),
      cash_flow_type_id: params.get('cash_flow_type_id'),
      budget_type_id: params.get('budget_type_id'),
      start_date: params.get('start_date'),
      end_date: params.get('end_date'),
      period: params.get('period'),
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
  useEffect(() => {
    fetchCashFlows();
    fetchBudgets();
    fetchDepartments();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const submitData = {
        ...formData,
        cash_flow_id: parseInt(formData.cash_flow_id),
        budget_id: parseInt(formData.budget_id),
        amount: formData.amount, // Keep as string
      };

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
        description: '',
        amount: '',
        transaction_day: '',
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
      cash_flow_id: transaction.cash_flow_id.toString(),
      budget_id: transaction.budget_id.toString(),
      description: transaction.description,
      amount: transaction.amount,
      transaction_day: transaction.transaction_day,
    });
    setIsDialogOpen(true);
  };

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
      description: '',
      amount: '',
      transaction_day: '',
    });
    setOpenCashFlowPopover(false);
    setOpenBudgetPopover(false);
    setCashFlowSearch('');
    setBudgetSearch('');
  };

  const clearFilters = () => {
    setFilters({
      start_date: '',
      end_date: '',
      cash_flow_id: 'all',
      budget_id: 'all',
      deparment_id: 'all',
      cash_flow_type_id: 'all',
      budget_type_id: 'all',
      period: '',
      limit: '',
      is_paid: 'all',
      have_documents: 'all',
      is_revenue: 'all',
      amount_min: '',
      amount_max: '',
    });
    setOpenFilterCashFlowPopover(false);
    setOpenFilterBudgetPopover(false);
    setFilterCashFlowSearch('');
    setFilterBudgetSearch('');
    setFilterDepartmentSearch('');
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

  const getCashFlowDisplayName = (cashFlow: CashFlow) => {
    return `${cashFlow.name} (${cashFlow.code})`;
  };

  const getBudgetDisplayName = (budget: Budget) => {
    return `${budget.name} (${budget.code})`;
  };

  const findCashFlowById = (id: string) => {
    return cashFlows.find(cf => cf.id.toString() === id);
  };

  const findBudgetById = (id: string) => {
    return budgets.find(b => b.id.toString() === id);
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
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="h-4 w-4 mr-2" />
              Thêm giao dịch
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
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
                      {filterCashFlows(cashFlowSearch).map((cashFlow) => (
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
                          {budget.name} ({budget.code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="description">Mô tả</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Mô tả chi tiết về giao dịch"
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="amount">Số tiền</Label>
                  <Input
                    id="amount"
                    type="number"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    placeholder="Nhập số tiền "
                    required
                  />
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
              </div>
              <DialogFooter>
                <Button type="submit">
                  {editingTransaction ? 'Cập nhật' : 'Tạo mới'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Bộ lọc
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Row 1 */}
            <div className="grid gap-2">
              <Label htmlFor="start_date">Từ ngày</Label>
              <Input
                id="start_date"
                type="date"
                value={filters.start_date}
                onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="end_date">Đến ngày</Label>
              <Input
                id="end_date"
                type="date"
                value={filters.end_date}
                onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="amount_min">Số tiền từ</Label>
              <Input
                id="amount_min"
                type="number"
                placeholder="VD: 1000000"
                value={filters.amount_min}
                onChange={(e) => setFilters({ ...filters, amount_min: e.target.value })}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="amount_max">Số tiền đến</Label>
              <Input
                id="amount_max"
                type="number"
                placeholder="VD: 10000000"
                value={filters.amount_max}
                onChange={(e) => setFilters({ ...filters, amount_max: e.target.value })}
              />
            </div>

            {/* Row 2 */}
            <div className="grid gap-2">
              <Label htmlFor="filter_cash_flow">Dòng tiền</Label>
              <Select value={filters.cash_flow_id} onValueChange={(value) => setFilters({ ...filters, cash_flow_id: value })}>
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
                  {filterCashFlows(filterCashFlowSearch).map((cashFlow) => (
                    <SelectItem key={cashFlow.id} value={cashFlow.id.toString()}>
                      {cashFlow.name} ({cashFlow.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="filter_budget">Ngân sách</Label>
              <Select value={filters.budget_id} onValueChange={(value) => setFilters({ ...filters, budget_id: value })}>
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
                  {filterBudgets(filterBudgetSearch).map((budget) => (
                    <SelectItem key={budget.id} value={budget.id.toString()}>
                      {budget.name} ({budget.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="filter_department">Phòng ban</Label>
              <Select value={filters.deparment_id} onValueChange={(value) => setFilters({ ...filters, deparment_id: value })}>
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
            <div className="grid gap-2">
              <Label htmlFor="filter_is_revenue">Thu chi</Label>
              <Select value={filters.is_revenue} onValueChange={(value) => setFilters({ ...filters, is_revenue: value })}>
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

            {/* Row 3 */}
            <div className="grid gap-2">
              <Label htmlFor="filter_is_paid">Chi phí</Label>
              <Select value={filters.is_paid} onValueChange={(value) => setFilters({ ...filters, is_paid: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Tất cả" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả</SelectItem>
                  <SelectItem value="true">Đã chi</SelectItem>
                  <SelectItem value="false">Chưa chi</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="filter_have_documents">Chứng từ</Label>
              <Select value={filters.have_documents} onValueChange={(value) => setFilters({ ...filters, have_documents: value })}>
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
            <div className="flex items-end">
              <Button variant="outline" onClick={clearFilters} className="w-full">
                Xóa bộ lọc
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Receipt className="h-5 w-5" />
            Danh sách giao dịch
          </CardTitle>
          <CardDescription>
            Tổng cộng {total} giao dịch{totalPages > 1 ? ` - Trang ${page}/${totalPages}` : ''}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-2 mb-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Tìm kiếm mô tả giao dịch..."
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
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mô tả</TableHead>
                  <TableHead>Dòng tiền</TableHead>
                  <TableHead>Ngân sách</TableHead>
                  <TableHead>Số tiền</TableHead>
                  <TableHead>Ngày giao dịch</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      <div className="flex flex-col items-center gap-2">
                        <Receipt className="h-8 w-8 text-muted-foreground" />
                        <p className="text-muted-foreground">Không có giao dịch nào</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  transactions.map((transaction) => (
                    <TableRow key={transaction.id}>
                      <TableCell className="max-w-xs">
                        <div className="truncate">{transaction.description}</div>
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
                        <div className={`font-medium ${getAmountColor(transaction.amount)}`}>
                          {formatCurrency(transaction.amount)}
                        </div>
                      </TableCell>
                      <TableCell>
                        {new Date(transaction.transaction_day).toLocaleDateString('vi-VN')}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEdit(transaction)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDelete(transaction.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}

          {totalPages > 1 && (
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
                  <div className="text-sm text-muted-foreground">
                    Hiển thị <span className="font-medium text-foreground">{transactions.length}</span> trong tổng số <span className="font-medium text-foreground">{total}</span> giao dịch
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