import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Edit, Trash2, Calendar, Eye, TrendingUp, TrendingDown, Check, X, ChevronUp, ChevronDown } from 'lucide-react';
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
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  PeriodService,
  type Period,
  type PeriodPerformanceResponse,
  type PerformanceData
} from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { useInlineEdit } from '@/hooks/useInlineEdit';

const Periods = () => {
  const [periods, setPeriods] = useState<Period[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [year, setYear] = useState('all');
  const [yearSearch, setYearSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [isPerformanceDialogOpen, setIsPerformanceDialogOpen] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<Period | null>(null);
  const [performanceData, setPerformanceData] = useState<PeriodPerformanceResponse | null>(null);
  const navigate = useNavigate();
  const [loadingPerformance, setLoadingPerformance] = useState(false);
  const { toast } = useToast();

  // Form dialog states
  const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
  const [editingPeriod, setEditingPeriod] = useState<Period | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    start_date: '',
    end_date: '',
  });
  const [formLoading, setFormLoading] = useState(false);
  const [sortColumn, setSortColumn] = useState<string>('createdAt');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Inline edit hook
  const inlineEdit = useInlineEdit<Period>({
    onUpdate: async (id, data) => {
      // Ensure required fields are present
      const updateData = {
        name: data.name || '',
        start_date: data.start_date || '',
        end_date: data.end_date || '',
      };
      return await PeriodService.update(id, updateData);
    },
    onSuccess: () => {
      fetchPeriods();
    }
  });

  // Form handlers
  const openCreateDialog = () => {
    setEditingPeriod(null);
    setFormData({
      name: '',
      start_date: '',
      end_date: '',
    });
    setIsFormDialogOpen(true);
  };

  const openEditDialog = (period: Period) => {
    setEditingPeriod(period);
    setFormData({
      name: period.name,
      start_date: period.start_date,
      end_date: period.end_date,
    });
    setIsFormDialogOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim() || !formData.start_date || !formData.end_date) {
      toast({
        title: "Lỗi",
        description: "Vui lòng điền đầy đủ thông tin",
        variant: "destructive",
      });
      return;
    }

    if (new Date(formData.start_date) >= new Date(formData.end_date)) {
      toast({
        title: "Lỗi",
        description: "Ngày kết thúc phải sau ngày bắt đầu",
        variant: "destructive",
      });
      return;
    }

    try {
      setFormLoading(true);
      const submitData = {
        name: formData.name.trim(),
        start_date: formData.start_date,
        end_date: formData.end_date,
      };

      if (editingPeriod) {
        // Update existing period
        const response = await PeriodService.update(editingPeriod.id, submitData);
        if (response.success) {
          toast({
            title: "Thành công",
            description: "Cập nhật kỳ mục tiêu thành công",
          });
          setIsFormDialogOpen(false);
          fetchPeriods();
        }
      } else {
        // Create new period
        const response = await PeriodService.create(submitData);
        if (response.success) {
          toast({
            title: "Thành công",
            description: "Tạo kỳ mục tiêu thành công",
          });
          setIsFormDialogOpen(false);
          fetchPeriods();
        }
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

  const fetchPeriods = async () => {
    try {
      setLoading(true);
      const params: any = {
        page,
        limit: itemsPerPage === 0 ? undefined : itemsPerPage, // Khi itemsPerPage = 0, không gửi limit để lấy tất cả
        search: search || undefined,
        sortBy: sortColumn,
        sortOrder: sortDirection,
      };
      if (year && year !== 'all') params.year = parseInt(year);
      const response = await PeriodService.getAll(params);
      if (response.success) {
        const periodData = response.data.periods;
        setPeriods(Array.isArray(periodData) ? periodData : []);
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
        description: "Không thể tải danh sách kỳ mục tiêu",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchPerformanceData = async (periodId: number) => {
    try {
      setLoadingPerformance(true);
      const response = await PeriodService.getPerformance(periodId);
      if (response.success) {
        setPerformanceData(response.data);
      }
    } catch (error) {
      toast({
        title: "Lỗi",
        description: "Không thể tải dữ liệu hiệu suất",
        variant: "destructive",
      });
    } finally {
      setLoadingPerformance(false);
    }
  };

  const handleViewPerformance = (period: Period) => {
    setSelectedPeriod(period);
    setIsPerformanceDialogOpen(true);
    fetchPerformanceData(period.id);
  };

  // Fetch periods when page changes
  useEffect(() => {
    fetchPeriods();
  }, [page]);

  // Fetch periods when itemsPerPage changes
  useEffect(() => {
    if (page !== 1) {
      setPage(1); // Reset to first page when changing items per page
    }
    fetchPeriods();
  }, [itemsPerPage]);

  // Debounce search effect - chỉ gọi khi search hoặc year thay đổi
  useEffect(() => {
    if (search === '' && (year === 'all' || !year)) {
      setPage(1);
      fetchPeriods();
      return;
    }
    const timer = setTimeout(() => {
      setPage(1);
      fetchPeriods();
    }, 500);
    return () => clearTimeout(timer);
  }, [search, year]);

  // Fetch periods when sort changes
  useEffect(() => {
    fetchPeriods();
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
    if (!confirm('Bạn có chắc chắn muốn xóa kỳ mục tiêu này?')) return;

    try {
      const response = await PeriodService.delete(id);
      if (response.success) {
        toast({
          title: "Thành công",
          description: "Xóa kỳ mục tiêu thành công",
        });
        fetchPeriods();
      }
    } catch (error) {
      toast({
        title: "Lỗi",
        description: error instanceof Error ? error.message : "Đã xảy ra lỗi",
        variant: "destructive",
      });
    }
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

  const formatPeriodDuration = (startDate: string, endDate: string) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // +1 to include both start and end date
    return `${diffDays} ngày`;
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

  const formatPercentage = (percentage: number) => {
    return `${percentage.toFixed(2)}%`;
  };

  const getVarianceColor = (variance: number) => {
    if (variance > 0) return 'text-green-600';
    if (variance < 0) return 'text-red-600';
    return 'text-gray-600';
  };

  const getAchievementColor = (rate: number) => {
    if (rate >= 80) return 'bg-green-100 text-green-800';
    if (rate >= 50) return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Quản lý Kỳ mục tiêu</h1>
          <p className="text-muted-foreground">
            Quản lý các kỳ mục tiêu tài chính trong hệ thống
          </p>
        </div>
        <Button onClick={openCreateDialog}>
          <Plus className="h-4 w-4 mr-2" />
          Thêm kỳ mục tiêu
        </Button>
      </div>

      {/* Performance Dialog */}
      <Dialog open={isPerformanceDialogOpen} onOpenChange={setIsPerformanceDialogOpen}>
        <DialogContent className="sm:max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Hiệu suất thực hiện - {selectedPeriod?.name}
            </DialogTitle>
            <DialogDescription>
              Thống kê hiệu suất thực hiện mục tiêu từ {selectedPeriod && new Date(selectedPeriod.start_date).toLocaleDateString('vi-VN')}
              đến {selectedPeriod && new Date(selectedPeriod.end_date).toLocaleDateString('vi-VN')}
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-auto">
            {loadingPerformance ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                <p className="text-muted-foreground mt-2">Đang tải dữ liệu hiệu suất...</p>
              </div>
            ) : performanceData ? (
              <div className="space-y-6">
                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">Tổng mục tiêu</p>
                          <p className="text-2xl font-bold">{formatCurrency(performanceData.summary.total_target)}</p>
                        </div>
                        <TrendingUp className="h-8 w-8 text-blue-500" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">Thực hiện</p>
                          <p className="text-2xl font-bold">{formatCurrency(performanceData.summary.total_actual)}</p>
                        </div>
                        <TrendingUp className="h-8 w-8 text-green-500" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">Chênh lệch</p>
                          <p className={`text-2xl font-bold ${getVarianceColor(performanceData.summary.total_variance)}`}>
                            {formatCurrency(performanceData.summary.total_variance)}
                          </p>
                        </div>
                        {performanceData.summary.total_variance >= 0 ?
                          <TrendingUp className="h-8 w-8 text-green-500" /> :
                          <TrendingDown className="h-8 w-8 text-red-500" />
                        }
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">Tỷ lệ đạt được</p>
                          <p className="text-2xl font-bold">{formatPercentage(performanceData.summary.overall_achievement_rate)}</p>
                        </div>
                        <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getAchievementColor(performanceData.summary.overall_achievement_rate)}`}>
                          {performanceData.summary.overall_achievement_rate >= 80 ? 'Tốt' :
                            performanceData.summary.overall_achievement_rate >= 50 ? 'Trung bình' : 'Cần cải thiện'}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Performance Table */}
                <Card>
                  <CardHeader>
                    <CardTitle>Chi tiết hiệu suất theo từng dòng tiền</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-96">
                      <Table>
                        <TableHeader className="sticky top-0 bg-background">
                          <TableRow>
                            <TableHead className="w-48">Loại dòng tiền</TableHead>
                            <TableHead>Mã</TableHead>
                            <TableHead className="text-right">Mục tiêu</TableHead>
                            <TableHead className="text-right">Thực hiện</TableHead>
                            <TableHead className="text-right">Chênh lệch</TableHead>
                            <TableHead className="text-right">% Chênh lệch</TableHead>
                            <TableHead className="text-right">Tỷ lệ đạt</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {performanceData.performance.map((item) => (
                            <TableRow
                              key={item.cashflow_type.id}
                              className="cursor-pointer hover:bg-primary/10"
                              onClick={() => {
                                if (selectedPeriod) {
                                  navigate(`/transactions?period_id=${selectedPeriod.id}&cash_flow_type_id=${item.cashflow_type.id}`);
                                }
                              }}
                            >
                              <TableCell className="font-medium">
                                <div className="flex items-center gap-1">
                                  {item.cashflow_type.parentId && <span className="text-muted-foreground">↳</span>}
                                  <span className={item.cashflow_type.parentId ? 'text-sm' : 'font-semibold'}>
                                    {item.cashflow_type.name}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <span className="inline-flex items-center px-2 py-1 rounded text-xs font-mono bg-gray-100 text-gray-800">
                                  {item.cashflow_type.code}
                                </span>
                              </TableCell>
                              <TableCell className="text-right font-mono">
                                {formatCurrency(item.target_amount)}
                              </TableCell>
                              <TableCell className="text-right font-mono">
                                {formatCurrency(item.actual_amount)}
                              </TableCell>
                              <TableCell className={`text-right font-mono ${getVarianceColor(item.variance)}`}>
                                {formatCurrency(item.variance)}
                              </TableCell>
                              <TableCell className={`text-right font-mono ${getVarianceColor(item.variance_percentage)}`}>
                                {formatPercentage(item.variance_percentage)}
                              </TableCell>
                              <TableCell className="text-right">
                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getAchievementColor(item.achievement_rate)}`}>
                                  {formatPercentage(item.achievement_rate)}
                                </span>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground">Không có dữ liệu hiệu suất</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Create/Update Form Dialog */}
      <Dialog open={isFormDialogOpen} onOpenChange={setIsFormDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingPeriod ? 'Cập nhật kỳ mục tiêu' : 'Thêm kỳ mục tiêu mới'}
            </DialogTitle>
            <DialogDescription>
              {editingPeriod 
                ? 'Cập nhật thông tin kỳ mục tiêu' 
                : 'Tạo kỳ mục tiêu mới trong hệ thống'
              }
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Tên kỳ mục tiêu *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Nhập tên kỳ mục tiêu"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="start_date">Ngày bắt đầu *</Label>
              <Input
                id="start_date"
                type="date"
                value={formData.start_date}
                onChange={(e) => setFormData(prev => ({ ...prev, start_date: e.target.value }))}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="end_date">Ngày kết thúc *</Label>
              <Input
                id="end_date"
                type="date"
                value={formData.end_date}
                onChange={(e) => setFormData(prev => ({ ...prev, end_date: e.target.value }))}
                required
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsFormDialogOpen(false)}
                disabled={formLoading}
              >
                Hủy
              </Button>
              <Button type="submit" disabled={formLoading}>
                {formLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    {editingPeriod ? 'Đang cập nhật...' : 'Đang tạo...'}
                  </>
                ) : (
                  editingPeriod ? 'Cập nhật' : 'Tạo mới'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Danh sách kỳ mục tiêu
          </CardTitle>
          <CardDescription>
            Tổng cộng {total} kỳ mục tiêu{totalPages > 1 ? ` - Trang ${page}/${totalPages}` : ''}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-2 mb-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Tìm kiếm kỳ mục tiêu..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8"
              />
            </div>
            <div className="relative w-40">
              <Label htmlFor="year" className="sr-only">Năm</Label>
              <Select value={year} onValueChange={setYear}>
                <SelectTrigger>
                  <SelectValue placeholder="Tất cả năm" />
                </SelectTrigger>
                <SelectContent>
                  <div className="px-2 py-1">
                    <Input
                      placeholder="Tìm năm..."
                      value={yearSearch}
                      onChange={(e) => setYearSearch(e.target.value)}
                      onKeyDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      className="h-8"
                    />
                  </div>
                  <SelectItem value="all">Tất cả năm</SelectItem>
                  {Array.from({ length: 21 }, (_, i) => (new Date().getFullYear() - 10 + i).toString())
                    .filter(y => !yearSearch || y.includes(yearSearch))
                    .map(y => (
                      <SelectItem key={y} value={y}>{y}</SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              <p className="text-muted-foreground mt-2">Đang tải...</p>
            </div>
          ) : (
            <div className="border rounded-md overflow-x-auto">
              <div className="min-w-[750px]">
                <Table className="w-full" style={{ tableLayout: 'fixed' }}>
                  <TableHeader className="bg-background shadow-sm">
                    <TableRow>
                      <TableHead 
                        className="min-w-[150px] cursor-pointer hover:bg-muted/50 transition-colors group"
                        onClick={() => handleSort('name')}
                      >
                        <div className="flex items-center gap-2">
                          Tên kỳ mục tiêu
                          {getSortIcon('name')}
                        </div>
                      </TableHead>
                      <TableHead 
                        className="min-w-[120px] cursor-pointer hover:bg-muted/50 transition-colors group"
                        onClick={() => handleSort('start_date')}
                      >
                        <div className="flex items-center gap-2">
                          Ngày bắt đầu
                          {getSortIcon('start_date')}
                        </div>
                      </TableHead>
                      <TableHead 
                        className="min-w-[120px] cursor-pointer hover:bg-muted/50 transition-colors group"
                        onClick={() => handleSort('end_date')}
                      >
                        <div className="flex items-center gap-2">
                          Ngày kết thúc
                          {getSortIcon('end_date')}
                        </div>
                      </TableHead>
                      <TableHead className="min-w-[120px]">Thời gian</TableHead>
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
                {periods.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      <div className="flex flex-col items-center gap-2">
                        <Calendar className="h-8 w-8 text-muted-foreground" />
                        <p className="text-muted-foreground">Không có kỳ mục tiêu nào</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  periods.map((period) => (
                    <TableRow key={period.id}>
                      <TableCell className="font-medium">
                        {inlineEdit.editingRowId === period.id ? (
                          <Input
                            value={(inlineEdit.getRowEdits(period.id) as any).name ?? period.name}
                            onChange={(e) => inlineEdit.updateInlineEdit(period.id, 'name', e.target.value)}
                            className="h-8"
                          />
                        ) : (
                          <span
                            className="cursor-pointer hover:text-blue-600"
                            onDoubleClick={() => inlineEdit.startInlineEdit(period)}
                          >
                            {period.name}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        {inlineEdit.editingRowId === period.id ? (
                          <Input
                            type="date"
                            value={(inlineEdit.getRowEdits(period.id) as any).start_date ?? period.start_date}
                            onChange={(e) => inlineEdit.updateInlineEdit(period.id, 'start_date', e.target.value)}
                            className="h-8"
                          />
                        ) : (
                          <span
                            className="cursor-pointer hover:text-blue-600"
                            onDoubleClick={() => inlineEdit.startInlineEdit(period)}
                          >
                            {new Date(period.start_date).toLocaleDateString('vi-VN')}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        {inlineEdit.editingRowId === period.id ? (
                          <Input
                            type="date"
                            value={(inlineEdit.getRowEdits(period.id) as any).end_date ?? period.end_date}
                            onChange={(e) => inlineEdit.updateInlineEdit(period.id, 'end_date', e.target.value)}
                            className="h-8"
                          />
                        ) : (
                          <span
                            className="cursor-pointer hover:text-blue-600"
                            onDoubleClick={() => inlineEdit.startInlineEdit(period)}
                          >
                            {new Date(period.end_date).toLocaleDateString('vi-VN')}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {formatPeriodDuration(
                            inlineEdit.editingRowId === period.id
                              ? ((inlineEdit.getRowEdits(period.id) as any).start_date ?? period.start_date)
                              : period.start_date,
                            inlineEdit.editingRowId === period.id
                              ? ((inlineEdit.getRowEdits(period.id) as any).end_date ?? period.end_date)
                              : period.end_date
                          )}
                        </span>
                      </TableCell>
                      <TableCell>
                        {new Date(period.createdAt).toLocaleDateString('vi-VN')}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleViewPerformance(period)}
                            title="Xem hiệu suất"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          {inlineEdit.editingRowId === period.id ? (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => inlineEdit.saveInlineEdit(period.id)}
                                disabled={inlineEdit.loading}
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => inlineEdit.cancelInlineEdit(period.id)}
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
                                onClick={() => openEditDialog(period)}
                                title="Chỉnh sửa chi tiết"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => handleDelete(period.id)}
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
                      Hiển thị <span className="font-medium text-foreground">{periods.length}</span> trong tổng số <span className="font-medium text-foreground">{total}</span> kỳ mục tiêu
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

export default Periods;
