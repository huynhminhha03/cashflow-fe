import { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, TrendingUp, Filter, Check, X, ChevronUp, ChevronDown } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DepartmentService, type Department } from '@/lib/api';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { BudgetService, BudgetTypeService, type Budget, type BudgetType } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { useInlineEdit } from '@/hooks/useInlineEdit';

const Budgets = () => {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [budgetTypes, setBudgetTypes] = useState<BudgetType[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    budget_type_id: '',
    target_report: 'revenue' as 'revenue' | 'expense',
    position: 0,
  });
  const [formLoading, setFormLoading] = useState(false);
  const [filters, setFilters] = useState({
    budget_type_id: '',
  });
  const [budgetTypeSearch, setBudgetTypeSearch] = useState('');
  const [dialogBudgetTypeSearch, setDialogBudgetTypeSearch] = useState('');
  const { toast } = useToast();

  // Sort state
  const [sortColumn, setSortColumn] = useState<string>('createdAt');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Inline edit hook
  const inlineEdit = useInlineEdit<Budget>({
    onUpdate: async (id, data) => {
      return await BudgetService.update(id, data);
    },
    onSuccess: () => {
      fetchBudgets();
      toast({
        title: "Thành công",
        description: "Cập nhật ngân sách thành công",
      });
    }
  });

  // State for inline edit budget types (filtered by target_report)
  const [inlineEditBudgetTypes, setInlineEditBudgetTypes] = useState<BudgetType[]>([]);
  const [inlineEditBudgetTypeSearch, setInlineEditBudgetTypeSearch] = useState('');

  // State for dialog budget types (filtered by target_report)
  const [dialogBudgetTypes, setDialogBudgetTypes] = useState<BudgetType[]>([]);

  const handleCreate = async () => {
    // Validation trước khi submit
    if (!formData.name.trim()) {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập tên ngân sách",
        variant: "destructive",
      });
      return;
    }
    if (!formData.code.trim()) {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập mã ngân sách",
        variant: "destructive",
      });
      return;
    }
    if (!formData.budget_type_id) {
      toast({
        title: "Lỗi",
        description: "Vui lòng chọn loại ngân sách",
        variant: "destructive",
      });
      return;
    }

    try {
      setFormLoading(true);
      const response = await BudgetService.create({
        ...formData,
        budget_type_id: parseInt(formData.budget_type_id),
        position: formData.position,
      });
      
      if (response.success) {
        toast({
          title: "Thành công",
          description: "Tạo ngân sách thành công",
        });
        setIsDialogOpen(false);
        resetForm();
        fetchBudgets();
      }
    } catch (error) {
      toast({
        title: "Lỗi",
        description: error instanceof Error ? error.message : "Đã xảy ra lỗi",
        variant: "destructive",
      });
    } finally {
      setFormLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      code: '',
      budget_type_id: '',
      target_report: 'revenue',
      position: 0,
    });
    setEditingBudget(null);
    setDialogBudgetTypeSearch('');
    setDialogBudgetTypes([]);
  };

  // Reset budget_type_id when target_report changes
  useEffect(() => {
    if (formData.target_report && formData.budget_type_id) {
      // Reset budget_type_id when target_report changes to ensure consistency
      setFormData(prev => ({ ...prev, budget_type_id: '' }));
    }
    // Fetch budget types for the new target_report
    fetchBudgetTypesForDialog(formData.target_report);
  }, [formData.target_report]);

  const openCreateDialog = () => {
    resetForm();
    // Fetch budget types for the default target_report
    fetchBudgetTypesForDialog('revenue');
    setIsDialogOpen(true);
  };

  const fetchBudgets = async () => {
    try {
      setLoading(true);
      const params: any = {
        page,
        limit: itemsPerPage === 0 ? undefined : itemsPerPage, // Khi itemsPerPage = 0, không gửi limit để lấy tất cả
        search: search || undefined,
        sortBy: sortColumn,
        sortOrder: sortDirection,
      };

      // Add filters
      if (filters.budget_type_id) params.budget_type_id = parseInt(filters.budget_type_id);

      const response = await BudgetService.getAll(params);

      if (response.success) {
        const budgetData = response.data.budgets || response.data.budget;
        setBudgets(Array.isArray(budgetData) ? budgetData : []);
        const pagination = response.data.pagination;
        if (pagination && typeof pagination === 'object') {
          if ('totalItems' in pagination) {
            setTotal(pagination.totalItems);
          }
          if ('totalPages' in pagination) {
            setTotalPages(pagination.totalPages);
          }
          if ('itemsPerPage' in pagination) {
            // Nếu đang ở chế độ "Tất cả", giữ nguyên itemsPerPage = 0
            if (itemsPerPage !== 0) {
              setItemsPerPage(pagination.itemsPerPage);
            }
          }
        }
      }
    } catch (error) {
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách ngân sách",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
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

  const fetchBudgetTypes = async (targetReport?: 'revenue' | 'expense') => {
    try {
      const params: any = { limit: 100 };
      // Only filter by target_report if specified (for inline edit)
      // For filter dropdown, we want all budget types
      if (targetReport) {
        params.budget_type_report = targetReport;
      }
      const response = await BudgetTypeService.getAll(params);
      if (response.success) {
        const budgetTypeData = response.data.budgetTypes || response.data.budgetType;
        setBudgetTypes(Array.isArray(budgetTypeData) ? budgetTypeData : []);
        console.log('Fetched budget types:', budgetTypeData); // Debug log
      } else {
        console.error('Failed to fetch budget types:', response);
      }
    } catch (error) {
      console.error('Error fetching budget types:', error);
    }
  };

  const fetchBudgetTypesForInlineEdit = async (targetReport: 'revenue' | 'expense') => {
    try {
      const params: any = { limit: 100 };
      params.budget_type_report = targetReport;
      const response = await BudgetTypeService.getAll(params);
      if (response.success) {
        const budgetTypeData = response.data.budgetTypes || response.data.budgetType;
        setInlineEditBudgetTypes(Array.isArray(budgetTypeData) ? budgetTypeData : []);
      }
    } catch (error) {
      console.error('Error fetching budget types for inline edit:', error);
    }
  };

  const fetchBudgetTypesForDialog = async (targetReport: 'revenue' | 'expense') => {
    try {
      const params: any = { limit: 100 };
      params.budget_type_report = targetReport;
      const response = await BudgetTypeService.getAll(params);
      if (response.success) {
        const budgetTypeData = response.data.budgetTypes || response.data.budgetType;
        setDialogBudgetTypes(Array.isArray(budgetTypeData) ? budgetTypeData : []);
      }
    } catch (error) {
      console.error('Error fetching budget types for dialog:', error);
    }
  };


  // Debounce search effect - chỉ gọi khi search thay đổi
  useEffect(() => {
    if (search === '') {
      setPage(1);
      fetchBudgets();
      return;
    }

    const timer = setTimeout(() => {
      setPage(1); // Reset to first page when searching
      fetchBudgets();
    }, 500);

    return () => clearTimeout(timer);
  }, [search]);

  // Fetch budgets when page, filters, or itemsPerPage change
  useEffect(() => {
    fetchBudgets();
  }, [page, filters, itemsPerPage]);

  // Fetch budgets when sort changes
  useEffect(() => {
    fetchBudgets();
  }, [sortColumn, sortDirection]);

  // Fetch budgets when itemsPerPage changes
  useEffect(() => {
    if (page !== 1) {
      setPage(1);
    }
    fetchBudgets();
  }, [itemsPerPage]);

  // Reset dialog search when dialog closes
  useEffect(() => {
    if (!isDialogOpen) {
      setDialogBudgetTypeSearch('');
    }
  }, [isDialogOpen]);

  // Debug: Log budgetTypes state changes
  useEffect(() => {
    console.log('budgetTypes state changed:', budgetTypes);
  }, [budgetTypes]);

  // Fetch reference data when component mounts
  useEffect(() => {
    console.log('Component mounted, fetching budget types...');
    fetchBudgetTypes();
    fetchDepartments();
  }, []);

  // Override inline edit start to fetch filtered budget types
  const handleStartInlineEdit = (budget: Budget) => {
    inlineEdit.startInlineEdit(budget);
    // Fetch budget types filtered by the budget's target_report
    fetchBudgetTypesForInlineEdit(budget.target_report);
    // Reset search
    setInlineEditBudgetTypeSearch('');
  };

  // Override inline edit cancel to reset budget types
  const handleCancelInlineEdit = (id: number) => {
    inlineEdit.cancelInlineEdit(id);
    // Reset inline edit budget types to original state
    setInlineEditBudgetTypes([]);
    // Reset search
    setInlineEditBudgetTypeSearch('');
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa ngân sách này?')) return;

    try {
      const response = await BudgetService.delete(id);
      if (response.success) {
        toast({
          title: "Thành công",
          description: "Xóa ngân sách thành công",
        });
        fetchBudgets();
      }
    } catch (error) {
      toast({
        title: "Lỗi",
        description: error instanceof Error ? error.message : "Đã xảy ra lỗi",
        variant: "destructive",
      });
    }
  };

  const clearFilters = () => {
    setFilters({
      budget_type_id: '',
    });
    setBudgetTypeSearch('');
  };

  // Helper function for search filtering
  const filterBudgetTypes = (types: BudgetType[], search: string) => {
    if (!search) return types;
    return types.filter(type =>
      type.name?.toLowerCase().includes(search.toLowerCase())
    );
  };

  // Sort functions
  const handleSort = (column: string) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const getSortIcon = (column: string) => {
    if (sortColumn !== column) return null;
    return sortDirection === 'asc' ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />;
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
          <h1 className="text-3xl font-bold">Quản lý Ngân sách</h1>
          <p className="text-muted-foreground">
            Quản lý các ngân sách trong hệ thống
          </p>
        </div>
        <Button onClick={openCreateDialog}>
          <Plus className="h-4 w-4 mr-2" />
          Thêm ngân sách
        </Button>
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="filter_budget_type">Loại ngân sách</Label>
              <Select value={filters.budget_type_id || "all"} onValueChange={(value) => setFilters({ ...filters, budget_type_id: value === "all" ? "" : value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Tất cả loại ngân sách" />
                </SelectTrigger>
                <SelectContent>
                  <div className="p-2">
                    <Input
                      placeholder="Tìm kiếm loại ngân sách..."
                      value={budgetTypeSearch}
                      onChange={(e) => setBudgetTypeSearch(e.target.value)}
                      onKeyDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      className="mb-2"
                    />
                  </div>
                  <SelectItem value="all">Tất cả loại ngân sách</SelectItem>
                  {(() => {
                    console.log('Rendering budget types in filter:', budgetTypes);
                    return filterBudgetTypes(budgetTypes, budgetTypeSearch).map((type) => (
                      <SelectItem key={type.id} value={type.id.toString()}>
                        {type.name}
                      </SelectItem>
                    ));
                  })()}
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
            <TrendingUp className="h-5 w-5" />
            Danh sách ngân sách
          </CardTitle>
          <CardDescription>
            Tổng cộng {total} ngân sách
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-2 mb-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Tìm kiếm ngân sách..."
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
              <div className="min-w-[780px]">
                <Table className="w-full" style={{ tableLayout: 'fixed' }}>
                  <colgroup>
                    <col style={{ width: '150px' }} />
                    <col style={{ width: '120px' }} />
                    <col style={{ width: '120px' }} />
                    <col style={{ width: '150px' }} />
                    <col style={{ width: '100px' }} />
                    <col style={{ width: '120px' }} />
                    <col style={{ width: '120px' }} />
                  </colgroup>
                  <TableHeader className="bg-background shadow-sm">
                    <TableRow>
                      <TableHead 
                        className="min-w-[150px] cursor-pointer hover:bg-muted/50 select-none"
                        onClick={() => handleSort('name')}
                      >
                        <div className="flex items-center gap-2">
                          Tên ngân sách
                          {getSortIcon('name')}
                        </div>
                      </TableHead>
                      <TableHead 
                        className="min-w-[120px] cursor-pointer hover:bg-muted/50 select-none"
                        onClick={() => handleSort('code')}
                      >
                        <div className="flex items-center gap-2">
                          Mã ngân sách
                          {getSortIcon('code')}
                        </div>
                      </TableHead>
                      <TableHead 
                        className="min-w-[120px] cursor-pointer hover:bg-muted/50 select-none"
                        onClick={() => handleSort('target_report')}
                      >
                        <div className="flex items-center gap-2">
                          Báo cáo mục tiêu
                          {getSortIcon('target_report')}
                        </div>
                      </TableHead>
                      <TableHead 
                        className="min-w-[150px] cursor-pointer hover:bg-muted/50 select-none"
                        onClick={() => handleSort('budget_type_id')}
                      >
                        <div className="flex items-center gap-2">
                          Loại ngân sách
                          {getSortIcon('budget_type_id')}
                        </div>
                      </TableHead>
                      <TableHead 
                        className="min-w-[120px] cursor-pointer hover:bg-muted/50 select-none"
                        onClick={() => handleSort('createdAt')}
                      >
                        <div className="flex items-center gap-2">
                          Ngày tạo
                          {getSortIcon('createdAt')}
                        </div>
                      </TableHead>
                      <TableHead 
                        className="min-w-[100px] cursor-pointer hover:bg-muted/50 select-none"
                        onClick={() => handleSort('position')}
                      >
                        <div className="flex items-center gap-2">
                          Vị trí
                          {getSortIcon('position')}
                        </div>
                      </TableHead>
                      <TableHead className="min-w-[120px] text-right">Thao tác</TableHead>
                    </TableRow>
                  </TableHeader>
                </Table>
                <div className="max-h-[600px] overflow-y-auto" style={{ scrollbarGutter: 'stable' }}>
                  <Table className="w-full" style={{ tableLayout: 'fixed' }}>
                    <colgroup>
                      <col style={{ width: '150px' }} />
                      <col style={{ width: '120px' }} />
                      <col style={{ width: '120px' }} />
                      <col style={{ width: '150px' }} />
                      <col style={{ width: '100px' }} />
                      <col style={{ width: '120px' }} />
                      <col style={{ width: '120px' }} />
                    </colgroup>
                    <TableBody>
                {budgets.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      <div className="flex flex-col items-center gap-2">
                        <TrendingUp className="h-8 w-8 text-muted-foreground" />
                        <p className="text-muted-foreground">Không có ngân sách nào</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  budgets.map((budget) => (
                    <TableRow key={budget.id}>
                      <TableCell className="font-medium">
                        {inlineEdit.editingRowId === budget.id ? (
                          <Input
                            value={(inlineEdit.getRowEdits(budget.id) as any).name ?? budget.name}
                            onChange={(e) => inlineEdit.updateInlineEdit(budget.id, 'name', e.target.value)}
                            className="h-8"
                          />
                        ) : (
                          <span
                            className="cursor-pointer hover:text-blue-600"
                            onDoubleClick={() => handleStartInlineEdit(budget)}
                          >
                            {budget.name}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        {inlineEdit.editingRowId === budget.id ? (
                          <Input
                            value={(inlineEdit.getRowEdits(budget.id) as any).code ?? budget.code}
                            onChange={(e) => inlineEdit.updateInlineEdit(budget.id, 'code', e.target.value)}
                            className="h-8"
                          />
                        ) : (
                          <span
                            className="cursor-pointer hover:text-blue-600"
                            onDoubleClick={() => handleStartInlineEdit(budget)}
                          >
                            {budget.code}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        {inlineEdit.editingRowId === budget.id ? (
                          <Select
                            value={(inlineEdit.getRowEdits(budget.id) as any).target_report ?? budget.target_report}
                            onValueChange={(value) => {
                              inlineEdit.updateInlineEdit(budget.id, 'target_report', value);
                              // Reset budget_type_id when target_report changes
                              inlineEdit.updateInlineEdit(budget.id, 'budget_type_id', undefined);
                              // Fetch budget types for the new target_report
                              fetchBudgetTypesForInlineEdit(value as 'revenue' | 'expense');
                            }}
                          >
                            <SelectTrigger className="h-8">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="revenue">Doanh thu</SelectItem>
                              <SelectItem value="expense">Chi phí</SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <span
                            className="cursor-pointer hover:text-blue-600"
                            onDoubleClick={() => handleStartInlineEdit(budget)}
                          >
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${budget.target_report === 'revenue'
                                ? 'bg-green-100 text-green-800'
                                : 'bg-red-100 text-red-800'
                              }`}>
                              {budget.target_report === 'revenue' ? 'Doanh thu' : 'Chi phí'}
                            </span>
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        {inlineEdit.editingRowId === budget.id ? (
                          <Select
                            value={((inlineEdit.getRowEdits(budget.id) as any).budget_type_id ?? budget.budget_type_id)?.toString()}
                            onValueChange={(value) => inlineEdit.updateInlineEdit(budget.id, 'budget_type_id', parseInt(value))}
                          >
                            <SelectTrigger className="h-8">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <div className="p-2">
                                <Input
                                  placeholder="Tìm kiếm loại ngân sách..."
                                  value={inlineEditBudgetTypeSearch}
                                  onChange={(e) => setInlineEditBudgetTypeSearch(e.target.value)}
                                  onKeyDown={(e) => e.stopPropagation()}
                                  onClick={(e) => e.stopPropagation()}
                                  className="mb-2"
                                />
                              </div>
                              {filterBudgetTypes(inlineEditBudgetTypes, inlineEditBudgetTypeSearch).map((type) => (
                                <SelectItem key={type.id} value={type.id.toString()}>
                                  {type.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <span
                            className="cursor-pointer hover:text-blue-600"
                            onDoubleClick={() => handleStartInlineEdit(budget)}
                          >
                            {budget.BudgetType?.name || 'N/A'}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        {new Date(budget.createdAt).toLocaleDateString('vi-VN')}
                      </TableCell>
                      <TableCell>
                        {inlineEdit.editingRowId === budget.id ? (
                          <Input
                            type="number"
                            value={(inlineEdit.getRowEdits(budget.id) as any).position ?? (budget as any).position}
                            onChange={(e) => inlineEdit.updateInlineEdit(budget.id, 'position' as any, parseInt(e.target.value) || 0)}
                            className="h-8"
                          />
                        ) : (
                          <span
                            className="cursor-pointer hover:text-blue-600"
                            onDoubleClick={() => handleStartInlineEdit(budget)}
                          >
                            {(budget as any).position}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          {inlineEdit.editingRowId === budget.id ? (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => inlineEdit.saveInlineEdit(budget.id)}
                                disabled={inlineEdit.loading}
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => inlineEdit.cancelInlineEdit(budget.id)}
                                disabled={inlineEdit.loading}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleStartInlineEdit(budget)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => handleDelete(budget.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          </div>
        </div>
          )}

          {!loading && budgets.length > 0 && (
            <>
              {/* Separator */}
              <div className="border-t border-border/40 my-6"></div>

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
                      Hiển thị <span className="font-medium text-foreground">{budgets.length}</span> trong tổng số <span className="font-medium text-foreground">{total}</span> ngân sách
                    </div>
                    <div className="flex items-center gap-2">
                      <Select
                        value={itemsPerPage === 0 ? '0' : String(itemsPerPage)}
                        onValueChange={(value) => {
                          const v = value === '0' ? 0 : parseInt(value, 10);
                          setItemsPerPage(v);
                        }}
                      >
                        <SelectTrigger className="w-28 h-8">
                          <SelectValue placeholder={itemsPerPage === total ? 'Tất cả' : `${itemsPerPage} / trang`} />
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

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>
              {editingBudget ? 'Chỉnh sửa ngân sách' : 'Thêm ngân sách mới'}
            </DialogTitle>
            <DialogDescription>
              {editingBudget ? 'Cập nhật thông tin ngân sách' : 'Nhập thông tin ngân sách mới'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="target_report">Báo cáo mục tiêu *</Label>
              <Select
                value={formData.target_report}
                onValueChange={(value: 'revenue' | 'expense') => setFormData({ ...formData, target_report: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="revenue">Doanh thu</SelectItem>
                  <SelectItem value="expense">Chi phí</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="budget_type_id">Loại ngân sách *</Label>
              <Select
                value={formData.budget_type_id}
                onValueChange={(value) => setFormData({ ...formData, budget_type_id: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Chọn loại ngân sách" />
                </SelectTrigger>
                <SelectContent>
                  <div className="p-2">
                    <Input
                      placeholder="Tìm kiếm loại ngân sách..."
                      value={dialogBudgetTypeSearch}
                      onChange={(e) => setDialogBudgetTypeSearch(e.target.value)}
                      onKeyDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      className="mb-2"
                    />
                  </div>
                  {filterBudgetTypes(dialogBudgetTypes, dialogBudgetTypeSearch).map((type) => (
                    <SelectItem key={type.id} value={type.id.toString()}>
                      {type.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="name">Tên ngân sách *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Nhập tên ngân sách"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="code">Mã ngân sách *</Label>
              <Input
                id="code"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                placeholder="Nhập mã ngân sách"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="position">Vị trí</Label>
              <Input
                id="position"
                type="number"
                value={formData.position}
                onChange={(e) => setFormData({ ...formData, position: parseInt(e.target.value) || 0 })}
                placeholder="Nhập vị trí (số)"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsDialogOpen(false)}
              disabled={formLoading}
            >
              Hủy
            </Button>
            <Button
              onClick={handleCreate}
              disabled={formLoading}
            >
              {formLoading ? 'Đang xử lý...' : (editingBudget ? 'Cập nhật' : 'Tạo mới')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Budgets;