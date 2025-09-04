import { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, Target, Filter } from 'lucide-react';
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
  CashFlowTypeTargetService,
  CashFlowTypeService,
  PeriodService,
  type CashFlowTypeTarget,
  type CashFlowType,
  type Period
} from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

const CashFlowTypeTargets = () => {
  // State cho hiển thị số tiền đã format
  const [targetAmountDisplay, setTargetAmountDisplay] = useState('');
  const [moneyType, setMoneyType] = useState<'revenue' | 'expense'>('revenue'); // Thu hoặc Chi
  const [targets, setTargets] = useState<CashFlowTypeTarget[]>([]);
  const [cashFlowTypes, setCashFlowTypes] = useState<CashFlowType[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTarget, setEditingTarget] = useState<CashFlowTypeTarget | null>(null);
  const [filters, setFilters] = useState({
    cash_flow_type_id: 'all',
    period_id: 'all',
  });
  const [formData, setFormData] = useState({
    cash_flow_type_id: '',
    period_id: '',
    target_amount: '',
  });
  const [cashFlowTypeSearch, setCashFlowTypeSearch] = useState('');
  const [periodSearch, setPeriodSearch] = useState('');
  const [filterCashFlowTypeSearch, setFilterCashFlowTypeSearch] = useState('');
  const [filterPeriodSearch, setFilterPeriodSearch] = useState('');
  const { toast } = useToast();

  // Khi mở dialog, đồng bộ lại giá trị hiển thị
  useEffect(() => {
    setTargetAmountDisplay(
      formData.target_amount
        ? formData.target_amount.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
        : ''
    );
  }, [formData.target_amount, isDialogOpen]);

  const fetchTargets = async () => {
    try {
      setLoading(true);
      const params: any = {
        page,
        limit: itemsPerPage,
        search: search || undefined,
      };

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
          if ('itemsPerPage' in pagination) {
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      // Tính toán target_amount với dấu phù hợp
      const baseAmount = formData.target_amount ? parseFloat(formData.target_amount) : 0;
      const finalAmount = moneyType === 'expense' ? -Math.abs(baseAmount) : Math.abs(baseAmount);

      const submitData = {
        cash_flow_type_id: parseInt(formData.cash_flow_type_id),
        period_id: parseInt(formData.period_id),
        target_amount: finalAmount.toString(),
      };

      if (editingTarget) {
        const response = await CashFlowTypeTargetService.update(editingTarget.id, submitData);
        if (response.success) {
          toast({
            title: "Thành công",
            description: "Cập nhật mục tiêu dòng tiền thành công",
          });
        }
      } else {
        const response = await CashFlowTypeTargetService.create(submitData);
        if (response.success) {
          toast({
            title: "Thành công",
            description: "Tạo mục tiêu dòng tiền thành công",
          });
        }
      }

      setIsDialogOpen(false);
      setEditingTarget(null);
      setFormData({
        cash_flow_type_id: '',
        period_id: '',
        target_amount: '',
      });
      fetchTargets();
    } catch (error) {
      toast({
        title: "Lỗi",
        description: error instanceof Error ? error.message : "Đã xảy ra lỗi",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (target: CashFlowTypeTarget) => {
    setEditingTarget(target);

    // Phân tích target_amount để xác định loại thu/chi
    const targetValue = parseFloat(target.target_amount);
    setMoneyType(targetValue >= 0 ? 'revenue' : 'expense');

    setFormData({
      cash_flow_type_id: target.cash_flow_type_id.toString(),
      period_id: target.period_id.toString(),
      target_amount: Math.abs(targetValue).toString(), // Lưu giá trị tuyệt đối
    });

    // Format lại số tiền hiển thị
    setTargetAmountDisplay(
      Math.abs(targetValue).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')
    );

    setIsDialogOpen(true);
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

  const resetForm = () => {
    setEditingTarget(null);
    setFormData({
      cash_flow_type_id: '',
      period_id: '',
      target_amount: '',
    });
    setTargetAmountDisplay('');
    setMoneyType('revenue'); // Reset về thu
    setCashFlowTypeSearch('');
    setPeriodSearch('');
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
  // Khi mở dialog, đồng bộ lại giá trị hiển thị
  useEffect(() => {
    setTargetAmountDisplay(
      formData.target_amount
        ? formData.target_amount.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
        : ''
    );
  }, [formData.target_amount, isDialogOpen]);

  const formatCurrency = (amount: string | number) => {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(numAmount);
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
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="h-4 w-4 mr-2" />
              Thêm mục tiêu
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <form onSubmit={handleSubmit}>
              <DialogHeader>
                <DialogTitle>
                  {editingTarget ? 'Sửa mục tiêu dòng tiền' : 'Thêm mục tiêu dòng tiền mới'}
                </DialogTitle>
                <DialogDescription>
                  {editingTarget
                    ? 'Cập nhật thông tin mục tiêu dòng tiền'
                    : 'Nhập thông tin để tạo mục tiêu dòng tiền mới'}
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
                  <Label htmlFor="cash_flow_type_id">Loại dòng tiền</Label>
                  <Select value={formData.cash_flow_type_id} onValueChange={(value) => setFormData({ ...formData, cash_flow_type_id: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Chọn loại dòng tiền" />
                    </SelectTrigger>
                    <SelectContent>
                      <div className="px-2 py-1">
                        <Input
                          placeholder="Tìm kiếm loại dòng tiền..."
                          value={cashFlowTypeSearch}
                          onChange={(e) => setCashFlowTypeSearch(e.target.value)}
                          onKeyDown={(e) => e.stopPropagation()}
                          onClick={(e) => e.stopPropagation()}
                          className="h-8"
                        />
                      </div>
                      {filterCashFlowTypes(cashFlowTypes, cashFlowTypeSearch)
                        .filter(type => type.cash_flow_type_target === moneyType || String(type.id) === formData.cash_flow_type_id)
                        .map((type) => (
                          <SelectItem key={type.id} value={type.id.toString()}>
                            {type.name} ({type.code})
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="period_id">Kỳ báo cáo</Label>
                  <Select value={formData.period_id} onValueChange={(value) => setFormData({ ...formData, period_id: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Chọn kỳ báo cáo" />
                    </SelectTrigger>
                    <SelectContent>
                      <div className="px-2 py-1">
                        <Input
                          placeholder="Tìm kiếm kỳ báo cáo..."
                          value={periodSearch}
                          onChange={(e) => setPeriodSearch(e.target.value)}
                          onKeyDown={(e) => e.stopPropagation()}
                          onClick={(e) => e.stopPropagation()}
                          className="h-8"
                        />
                      </div>
                      <div className="max-h-60 overflow-y-auto">
                        {filterPeriods(periods, periodSearch).map((period) => (
                          <SelectItem key={period.id} value={period.id.toString()}>
                            {period.name}
                          </SelectItem>
                        ))}
                      </div>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="target_amount">Số tiền mục tiêu</Label>
                  <div className="relative">
                    <Input
                      id="target_amount"
                      type="text"
                      inputMode="numeric"
                      value={targetAmountDisplay}
                      onChange={e => {
                        // Chỉ lấy số, bỏ ký tự khác
                        let raw = e.target.value.replace(/\D/g, '');
                        // Format kiểu 1.000.000
                        let formatted = raw.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
                        setTargetAmountDisplay(formatted);
                        setFormData({ ...formData, target_amount: raw });
                      }}
                      placeholder="Nhập số tiền mục tiêu"
                      required
                      className={`pl-8 ${moneyType === 'expense' ? 'border-red-200 focus:border-red-400' : 'border-green-200 focus:border-green-400'}`}
                    />
                    <div className={`absolute left-3 top-1/2 transform -translate-y-1/2 font-medium ${moneyType === 'expense' ? 'text-red-600' : 'text-green-600'}`}>
                      {moneyType === 'expense' ? '-' : '+'}
                    </div>
                  </div>
                  {targetAmountDisplay && (
                    <p className={`text-sm ${moneyType === 'expense' ? 'text-red-600' : 'text-green-600'}`}>
                      Kết quả: {moneyType === 'expense' ? '-' : '+'}{targetAmountDisplay} VND
                    </p>
                  )}
                </div>

              </div>
              <DialogFooter>
                <Button type="submit">
                  {editingTarget ? 'Cập nhật' : 'Tạo mới'}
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
                      <TableHead className="min-w-[150px]">Loại dòng tiền</TableHead>
                      <TableHead className="min-w-[150px]">Kỳ báo cáo</TableHead>
                      <TableHead className="min-w-[120px]">Số tiền mục tiêu</TableHead>
                      <TableHead className="min-w-[120px]">Ngày tạo</TableHead>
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
                    <TableRow key={target.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{target.CashFlowType?.name || 'N/A'}</div>
                          <div className="text-sm text-muted-foreground">{target.CashFlowType?.code}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{target.Period?.name || 'N/A'}</div>
                          <div className="text-sm text-muted-foreground">
                            {target.Period?.start_date && target.Period?.end_date &&
                              `${new Date(target.Period.start_date).toLocaleDateString('vi-VN')} - ${new Date(target.Period.end_date).toLocaleDateString('vi-VN')}`
                            }
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className={`font-medium ${parseFloat(target.target_amount) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {parseFloat(target.target_amount) >= 0 ? '+' : ''}{formatCurrency(target.target_amount)}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {parseFloat(target.target_amount) >= 0 ? 'Thu' : 'Chi'}
                        </div>
                      </TableCell>
                      <TableCell>
                        {new Date(target.createdAt).toLocaleDateString('vi-VN')}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEdit(target)}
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
                  <div className="flex items-center gap-4">
                    <div className="text-sm text-muted-foreground">
                      Hiển thị <span className="font-medium text-foreground">{targets.length}</span> trong tổng số <span className="font-medium text-foreground">{total}</span> mục tiêu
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

export default CashFlowTypeTargets;
