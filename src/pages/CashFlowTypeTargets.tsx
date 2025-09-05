import { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, Target, Filter, Check, X, ChevronUp, ChevronDown } from 'lucide-react';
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
import {
  CashFlowTypeTargetService,
  CashFlowTypeService,
  PeriodService,
  type CashFlowTypeTarget,
  type CashFlowType,
  type Period
} from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { useInlineEdit } from '@/hooks/useInlineEdit';

const CashFlowTypeTargets = () => {
  const [targets, setTargets] = useState<CashFlowTypeTarget[]>([]);
  const [cashFlowTypes, setCashFlowTypes] = useState<CashFlowType[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [filters, setFilters] = useState({
    cash_flow_type_id: 'all',
    period_id: 'all',
  });
  const [filterCashFlowTypeSearch, setFilterCashFlowTypeSearch] = useState('');
  const [filterPeriodSearch, setFilterPeriodSearch] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingTarget, setEditingTarget] = useState<CashFlowTypeTarget | null>(null);
  const [sortColumn, setSortColumn] = useState<string>('createdAt');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [formData, setFormData] = useState({
    cash_flow_type_id: '',
    period_id: '',
    target_amount: '',
    target_type: 'revenue' as 'revenue' | 'expense',
  });
  const [editFormData, setEditFormData] = useState({
    cash_flow_type_id: '',
    period_id: '',
    target_amount: '',
    target_type: 'revenue' as 'revenue' | 'expense',
  });
  const [formLoading, setFormLoading] = useState(false);
  const { toast } = useToast();

  // Initialize inline editing hook
  const inlineEdit = useInlineEdit<CashFlowTypeTarget>({
    onUpdate: async (id, data) => {
      // Find the current target to get original values
      const currentTarget = targets.find(t => t.id === id);
      if (!currentTarget) {
        throw new Error('Target not found');
      }

      // Merge edited data with original data to ensure all required fields are present
      const updateData = {
        cash_flow_type_id: (data as any).cash_flow_type_id ?? currentTarget.cash_flow_type_id,
        period_id: (data as any).period_id ?? currentTarget.period_id,
        target_amount: (data as any).target_amount ?? currentTarget.target_amount,
      };

      const response = await CashFlowTypeTargetService.update(id, updateData);
      if (response.success) {
        // Reload data from server to get the latest data
        await fetchTargets();
      }
      return response;
    },
  });

  const handleCreate = async () => {
    try {
      setFormLoading(true);
      const targetAmount = formData.target_type === 'expense' 
        ? -Math.abs(parseFloat(formData.target_amount))
        : Math.abs(parseFloat(formData.target_amount));

      const response = await CashFlowTypeTargetService.create({
        cash_flow_type_id: parseInt(formData.cash_flow_type_id),
        period_id: parseInt(formData.period_id),
        target_amount: targetAmount.toString(),
      });
      
      if (response.success) {
        toast({
          title: "Thành công",
          description: "Tạo mục tiêu dòng tiền thành công",
        });
        setIsDialogOpen(false);
        resetForm();
        fetchTargets();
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
      cash_flow_type_id: '',
      period_id: '',
      target_amount: '',
      target_type: 'revenue',
    });
  };

  const openCreateDialog = () => {
    resetForm();
    setIsDialogOpen(true);
  };

  const openEditDialog = (target: CashFlowTypeTarget) => {
    setEditingTarget(target);
    setEditFormData({
      cash_flow_type_id: target.cash_flow_type_id.toString(),
      period_id: target.period_id.toString(),
      target_amount: Math.abs(parseFloat(target.target_amount)).toString(),
      target_type: parseFloat(target.target_amount) >= 0 ? 'revenue' : 'expense',
    });
    setIsEditDialogOpen(true);
  };

  const handleUpdate = async () => {
    if (!editingTarget) return;

    try {
      setFormLoading(true);
      const targetAmount = editFormData.target_type === 'expense' 
        ? -Math.abs(parseFloat(editFormData.target_amount))
        : Math.abs(parseFloat(editFormData.target_amount));

      const response = await CashFlowTypeTargetService.update(editingTarget.id, {
        cash_flow_type_id: parseInt(editFormData.cash_flow_type_id),
        period_id: parseInt(editFormData.period_id),
        target_amount: targetAmount.toString(),
      });
      
      if (response.success) {
        toast({
          title: "Thành công",
          description: "Cập nhật mục tiêu dòng tiền thành công",
        });
        setIsEditDialogOpen(false);
        setEditingTarget(null);
        fetchTargets();
      }
    } catch (error) {
      toast({
        title: "Lỗi",
        description: error instanceof Error ? error.message : "Đã xảy ra lỗi khi cập nhật",
        variant: "destructive",
      });
    } finally {
      setFormLoading(false);
    }
  };

  const fetchTargets = async () => {
    try {
      setLoading(true);
      const params: any = {
        page,
        search: search || undefined,
        sortBy: sortColumn,
        sortOrder: sortDirection,
      };

      // If itemsPerPage > 0, include limit. If itemsPerPage === 0 ("Tất cả"), don't send limit
      if (itemsPerPage > 0) {
        params.limit = itemsPerPage;
      }

      // Add filters
      if (filters.cash_flow_type_id) params.cash_flow_type_id = parseInt(filters.cash_flow_type_id);
      if (filters.period_id) params.period_id = parseInt(filters.period_id);

      const response = await CashFlowTypeTargetService.getAll(params);

      if (response.success) {
        const targetData = response.data.targets;
        setTargets(Array.isArray(targetData) ? targetData : []);
        const pagination = response.data.pagination;
        if (pagination && typeof pagination === 'object') {
          if ('totalItems' in pagination) {
            setTotal(pagination.totalItems);
          }
          if ('totalPages' in pagination) {
            setTotalPages(pagination.totalPages);
          }
          // Only update itemsPerPage from server when the user didn't explicitly
          // choose the "Tất cả" option (itemsPerPage === 0). This preserves the
          // user's selection of "Tất cả" rather than being overwritten by the
          // server's pagination response.
          if ('itemsPerPage' in pagination && itemsPerPage !== 0) {
            setItemsPerPage(pagination.itemsPerPage);
          }
        }
      }
    } catch (error) {
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách mục tiêu dòng tiền",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchCashFlowTypes = async () => {
    try {
      const response = await CashFlowTypeService.getAll({ limit: 1000 });
      if (response.success) {
        const cashFlowTypeData = response.data.cashFlowTypes || response.data.cashFlowType;
        setCashFlowTypes(Array.isArray(cashFlowTypeData) ? cashFlowTypeData : []);
      }
    } catch (error) {
      console.error('Error fetching cash flow types:', error);
    }
  };

  const fetchPeriods = async () => {
    try {
      const response = await PeriodService.getAll({ limit: 100 });
      if (response.success) {
        const periodData = response.data.periods;
        setPeriods(Array.isArray(periodData) ? periodData : []);
      }
    } catch (error) {
      console.error('Error fetching periods:', error);
    }
  };



  // Debounce search effect - chỉ gọi khi search thay đổi
  useEffect(() => {


    const timer = setTimeout(() => {
      setPage(page); // Reset to first page when searching
      fetchTargets();
    }, 500);

    return () => clearTimeout(timer);
  }, [search, page, filters]);

  // Fetch reference data chỉ 1 lần khi component mount
  useEffect(() => {
    fetchCashFlowTypes();
    fetchPeriods();
  }, []);

  // Clear cash_flow_type_id when target_type changes in create form
  useEffect(() => {
    setFormData(prev => ({
      ...prev,
      cash_flow_type_id: ''
    }));
  }, [formData.target_type]);

  // Clear cash_flow_type_id when target_type changes in edit form
  useEffect(() => {
    setEditFormData(prev => ({
      ...prev,
      cash_flow_type_id: ''
    }));
  }, [editFormData.target_type]);

  // Refetch when itemsPerPage changes (user updated limit)
  useEffect(() => {
    setPage(1);
    fetchTargets();
  }, [itemsPerPage]);

  // Fetch targets when sort changes
  useEffect(() => {
    fetchTargets();
  }, [sortColumn, sortDirection]);

  const handleSort = (column: string) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const getSortIcon = (column: string) => {
    if (sortColumn !== column) {
      return <ChevronUp className="h-4 w-4 opacity-0 group-hover:opacity-50" />;
    }
    return sortDirection === 'asc' 
      ? <ChevronUp className="h-4 w-4" /> 
      : <ChevronDown className="h-4 w-4" />;
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa mục tiêu dòng tiền này?')) return;

    try {
      const response = await CashFlowTypeTargetService.delete(id);
      if (response.success) {
        toast({
          title: "Thành công",
          description: "Xóa mục tiêu dòng tiền thành công",
        });
        fetchTargets();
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
      cash_flow_type_id: '',
      period_id: '',
    });
    setFilterCashFlowTypeSearch('');
    setFilterPeriodSearch('');
  };

  // Helper functions for search filtering
  const filterCashFlowTypes = (types: CashFlowType[], search: string) => {
    if (!search) return types;
    return types.filter(type =>
      type.name?.toLowerCase().includes(search.toLowerCase()) ||
      type.code?.toLowerCase().includes(search.toLowerCase())
    );
  };

  const filterPeriods = (periods: Period[], search: string) => {
    if (!search) return periods;
    return periods.filter(period =>
      period.name?.toLowerCase().includes(search.toLowerCase())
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
  const formatCurrency = (amount: string | number) => {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;

    if (numAmount >= 1000000000) { // 1 billion VND
      const billions = numAmount / 1000000000;
      return `${billions.toLocaleString('vi-VN')} tỷđ`;
    } else if (numAmount >= 1000000) { // 1 million VND
      const millions = numAmount / 1000000;
      return `${millions.toLocaleString('vi-VN')}trđ`;
    } else {
      return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
      }).format(numAmount);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Quản lý Mục tiêu Dòng tiền</h1>
          <p className="text-muted-foreground">
            Quản lý mục tiêu dòng tiền theo loại và kỳ báo cáo
          </p>
        </div>
        <Button onClick={openCreateDialog}>
          <Plus className="h-4 w-4 mr-2" />
          Thêm mục tiêu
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
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="filter_cash_flow_type">Loại dòng tiền</Label>
              <Select value={filters.cash_flow_type_id || "all"} onValueChange={(value) => setFilters({ ...filters, cash_flow_type_id: value === "all" ? "" : value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Tất cả loại dòng tiền" />
                </SelectTrigger>
                <SelectContent>
                  <div className="px-2 py-1">
                    <Input
                      placeholder="Tìm kiếm loại dòng tiền..."
                      value={filterCashFlowTypeSearch}
                      onChange={(e) => setFilterCashFlowTypeSearch(e.target.value)}
                      onKeyDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      className="h-8"
                    />
                  </div>
                  <SelectItem value="all">Tất cả loại dòng tiền</SelectItem>
                  {filterCashFlowTypes(cashFlowTypes, filterCashFlowTypeSearch).map((type) => (
                    <SelectItem key={type.id} value={type.id.toString()}>
                      {type.name} ({type.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="filter_period">Kỳ báo cáo</Label>
              <Select value={filters.period_id || "all"} onValueChange={(value) => setFilters({ ...filters, period_id: value === "all" ? "" : value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Tất cả kỳ báo cáo" />
                </SelectTrigger>
                <SelectContent>
                  <div className="px-2 py-1">
                    <Input
                      placeholder="Tìm kiếm kỳ báo cáo..."
                      value={filterPeriodSearch}
                      onChange={(e) => setFilterPeriodSearch(e.target.value)}
                      onKeyDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      className="h-8"
                    />
                  </div>
                  <div className="max-h-60 overflow-y-auto">
                    <SelectItem value="all">Tất cả kỳ báo cáo</SelectItem>
                    {filterPeriods(periods, filterPeriodSearch).map((period) => (
                      <SelectItem key={period.id} value={period.id.toString()}>
                        {period.name}
                      </SelectItem>
                    ))}
                  </div>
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
            <Target className="h-5 w-5" />
            Danh sách mục tiêu dòng tiền
          </CardTitle>
          <CardDescription>
            Tổng cộng {total} mục tiêu{totalPages > 1 ? ` - Trang ${page}/${totalPages}` : ''}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-2 mb-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Tìm kiếm mục tiêu..."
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
              <div className="min-w-[660px]">
                <Table className="w-full" style={{ tableLayout: 'fixed' }}>
                  <TableHeader className="bg-background shadow-sm">
                    <TableRow>
                      <TableHead 
                        className="min-w-[150px] cursor-pointer hover:bg-muted/50 transition-colors group"
                        onClick={() => handleSort('cash_flow_type_id')}
                      >
                        <div className="flex items-center gap-2">
                          Loại dòng tiền
                          {getSortIcon('cash_flow_type_id')}
                        </div>
                      </TableHead>
                      <TableHead 
                        className="min-w-[150px] cursor-pointer hover:bg-muted/50 transition-colors group"
                        onClick={() => handleSort('period_id')}
                      >
                        <div className="flex items-center gap-2">
                          Kỳ báo cáo
                          {getSortIcon('period_id')}
                        </div>
                      </TableHead>
                      <TableHead 
                        className="min-w-[120px] cursor-pointer hover:bg-muted/50 transition-colors group"
                        onClick={() => handleSort('target_amount')}
                      >
                        <div className="flex items-center gap-2">
                          Số tiền mục tiêu
                          {getSortIcon('target_amount')}
                        </div>
                      </TableHead>
                      <TableHead 
                        className="min-w-[120px] cursor-pointer hover:bg-muted/50 transition-colors group"
                        onClick={() => handleSort('createdAt')}
                      >
                        <div className="flex items-center gap-2">
                          Ngày tạo
                          {getSortIcon('createdAt')}
                        </div>
                      </TableHead>
                      <TableHead className="min-w-[120px] text-right">Thao tác</TableHead>
                    </TableRow>
                  </TableHeader>
                </Table>
                <div className="max-h-[600px] overflow-y-auto">
                  <Table className="w-full" style={{ tableLayout: 'fixed' }}>
                    <TableBody>
                {targets.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">
                      <div className="flex flex-col items-center gap-2">
                        <Target className="h-8 w-8 text-muted-foreground" />
                        <p className="text-muted-foreground">Không có mục tiêu nào</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  targets.map((target) => (
                    <TableRow 
                      key={target.id}
                      className=""
                    >
                      <TableCell>
                        {inlineEdit.editingRowId === target.id ? (
                          <Select
                            value={(inlineEdit.getRowEdits(target.id) as any).cash_flow_type_id?.toString() ?? target.cash_flow_type_id.toString()}
                            onValueChange={(value) => inlineEdit.updateInlineEdit(target.id, 'cash_flow_type_id', parseInt(value))}
                          >
                            <SelectTrigger className="h-8">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {cashFlowTypes.map((type) => (
                                <SelectItem key={type.id} value={type.id.toString()}>
                                  {type.name} ({type.code})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <div
                            className="cursor-pointer hover:text-blue-600"
                            onDoubleClick={() => inlineEdit.startInlineEdit(target)}
                          >
                            <div className="font-medium">{target.CashFlowType?.name || 'N/A'}</div>
                            <div className="text-sm text-muted-foreground">{target.CashFlowType?.code}</div>
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        {inlineEdit.editingRowId === target.id ? (
                          <Select
                            value={(inlineEdit.getRowEdits(target.id) as any).period_id?.toString() ?? target.period_id.toString()}
                            onValueChange={(value) => inlineEdit.updateInlineEdit(target.id, 'period_id', parseInt(value))}
                          >
                            <SelectTrigger className="h-8">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {periods.map((period) => (
                                <SelectItem key={period.id} value={period.id.toString()}>
                                  {period.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <div
                            className="cursor-pointer hover:text-blue-600"
                            onDoubleClick={() => inlineEdit.startInlineEdit(target)}
                          >
                            <div className="font-medium">{target.Period?.name || 'N/A'}</div>
                            <div className="text-sm text-muted-foreground">
                              {target.Period?.start_date && target.Period?.end_date &&
                                `${new Date(target.Period.start_date).toLocaleDateString('vi-VN')} - ${new Date(target.Period.end_date).toLocaleDateString('vi-VN')}`
                              }
                            </div>
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        {inlineEdit.editingRowId === target.id ? (
                          <Input
                            type="number"
                            value={(inlineEdit.getRowEdits(target.id) as any).target_amount ?? target.target_amount}
                            onChange={(e) => inlineEdit.updateInlineEdit(target.id, 'target_amount', e.target.value)}
                            className="h-8"
                          />
                        ) : (
                          <div
                            className="cursor-pointer hover:text-blue-600"
                            onDoubleClick={() => inlineEdit.startInlineEdit(target)}
                          >
                            <div className={`font-medium ${parseFloat(target.target_amount) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                              {parseFloat(target.target_amount) >= 0 ? '+' : ''}{formatCurrency(target.target_amount)}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {parseFloat(target.target_amount) >= 0 ? 'Thu' : 'Chi'}
                            </div>
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        {new Date(target.createdAt).toLocaleDateString('vi-VN')}
                      </TableCell>
                      <TableCell className="text-right">
                        {inlineEdit.editingRowId === target.id ? (
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => inlineEdit.saveInlineEdit(target.id)}
                              disabled={inlineEdit.loading}
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => inlineEdit.cancelInlineEdit(target.id)}
                              disabled={inlineEdit.loading}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => inlineEdit.startInlineEdit(target)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => handleDelete(target.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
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

          {(totalPages > 1 || total > 0) && (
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
                      Hiển thị <span className="font-medium text-foreground">{targets.length}</span> trong tổng số <span className="font-medium text-foreground">{total}</span> mục tiêu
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

      {/* Create Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Thêm mục tiêu dòng tiền mới</DialogTitle>
            <DialogDescription>
              Nhập thông tin mục tiêu dòng tiền mới
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="target_type">Loại mục tiêu *</Label>
              <Select
                value={formData.target_type}
                onValueChange={(value: 'revenue' | 'expense') => setFormData({ ...formData, target_type: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="revenue">Thu (+)</SelectItem>
                  <SelectItem value="expense">Chi (-)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="cash_flow_type_id">Loại dòng tiền *</Label>
              <Select
                value={formData.cash_flow_type_id}
                onValueChange={(value) => setFormData({ ...formData, cash_flow_type_id: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Chọn loại dòng tiền" />
                </SelectTrigger>
                <SelectContent>
                  {cashFlowTypes
                    .filter(type => {
                      // Filter based on target_type
                      if (formData.target_type === 'revenue') {
                        return type.cash_flow_type_target === 'revenue' || !type.cash_flow_type_target; // Show revenue types or types without target specified
                      } else if (formData.target_type === 'expense') {
                        return type.cash_flow_type_target === 'expense' || !type.cash_flow_type_target; // Show expense types or types without target specified
                      }
                      return true; // Show all if no target_type selected
                    })
                    .map((type) => (
                      <SelectItem key={type.id} value={type.id.toString()}>
                        {type.name} ({type.code})
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="period_id">Kỳ báo cáo *</Label>
              <Select
                value={formData.period_id}
                onValueChange={(value) => setFormData({ ...formData, period_id: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Chọn kỳ báo cáo" />
                </SelectTrigger>
                <SelectContent className="max-h-60 overflow-y-auto">
                  {periods.map((period) => (
                    <SelectItem key={period.id} value={period.id.toString()}>
                      {period.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="target_amount">Số tiền mục tiêu *</Label>
              <Input
                id="target_amount"
                type="number"
                value={formData.target_amount}
                onChange={(e) => setFormData({ ...formData, target_amount: e.target.value })}
                placeholder="Nhập số tiền mục tiêu"
              />
              <div className="text-sm text-muted-foreground">
                Số tiền sẽ được {formData.target_type === 'revenue' ? 'lưu dương (+)' : 'lưu âm (-)'}
              </div>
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
              disabled={formLoading || !formData.cash_flow_type_id || !formData.period_id || !formData.target_amount}
            >
              {formLoading ? 'Đang xử lý...' : 'Tạo mới'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Chỉnh sửa mục tiêu dòng tiền</DialogTitle>
            <DialogDescription>
              Cập nhật thông tin mục tiêu dòng tiền
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="edit_target_type">Loại mục tiêu *</Label>
              <Select
                value={editFormData.target_type}
                onValueChange={(value: 'revenue' | 'expense') => setEditFormData({ ...editFormData, target_type: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="revenue">Thu (+)</SelectItem>
                  <SelectItem value="expense">Chi (-)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit_cash_flow_type_id">Loại dòng tiền *</Label>
              <Select
                value={editFormData.cash_flow_type_id}
                onValueChange={(value) => setEditFormData({ ...editFormData, cash_flow_type_id: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Chọn loại dòng tiền" />
                </SelectTrigger>
                <SelectContent>
                  {cashFlowTypes
                    .filter(type => {
                      // Filter based on target_type
                      if (editFormData.target_type === 'revenue') {
                        return type.cash_flow_type_target === 'revenue' || !type.cash_flow_type_target; // Show revenue types or types without target specified
                      } else if (editFormData.target_type === 'expense') {
                        return type.cash_flow_type_target === 'expense' || !type.cash_flow_type_target; // Show expense types or types without target specified
                      }
                      return true; // Show all if no target_type selected
                    })
                    .map((type) => (
                      <SelectItem key={type.id} value={type.id.toString()}>
                        {type.name} ({type.code})
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit_period_id">Kỳ báo cáo *</Label>
              <Select
                value={editFormData.period_id}
                onValueChange={(value) => setEditFormData({ ...editFormData, period_id: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Chọn kỳ báo cáo" />
                </SelectTrigger>
                <SelectContent className="max-h-60 overflow-y-auto">
                  {periods.map((period) => (
                    <SelectItem key={period.id} value={period.id.toString()}>
                      {period.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit_target_amount">Số tiền mục tiêu *</Label>
              <Input
                id="edit_target_amount"
                type="number"
                value={editFormData.target_amount}
                onChange={(e) => setEditFormData({ ...editFormData, target_amount: e.target.value })}
                placeholder="Nhập số tiền mục tiêu"
              />
              <div className="text-sm text-muted-foreground">
                Số tiền sẽ được {editFormData.target_type === 'revenue' ? 'lưu dương (+)' : 'lưu âm (-)'}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsEditDialogOpen(false)}
              disabled={formLoading}
            >
              Hủy
            </Button>
            <Button
              onClick={handleUpdate}
              disabled={formLoading || !editFormData.cash_flow_type_id || !editFormData.period_id || !editFormData.target_amount}
            >
              {formLoading ? 'Đang xử lý...' : 'Cập nhật'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CashFlowTypeTargets;
