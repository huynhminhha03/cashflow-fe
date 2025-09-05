import { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, CreditCard, ChevronUp, ChevronDown } from 'lucide-react';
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
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { BudgetTypeService, type BudgetType } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { useInlineEdit } from '@/hooks/useInlineEdit';

const BudgetTypes = () => {
  const [budgetTypes, setBudgetTypes] = useState<BudgetType[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [reportFilter, setReportFilter] = useState<string>('all');
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingBudgetType, setEditingBudgetType] = useState<BudgetType | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    budget_type_report: 'expense',
    position: 0,
  });
  const { toast } = useToast();

  // Sort state
  const [sortColumn, setSortColumn] = useState<string>('createdAt');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Initialize inline editing hook
  const inlineEdit = useInlineEdit<BudgetType>({
    onUpdate: async (id, data) => {
      const response = await BudgetTypeService.update(id, data);
      if (response.success) {
        // Update local state
        const updated = ((response.data as any)?.budgetType || (response.data as any)?.budgetTypes) || data;
        setBudgetTypes((prev) => prev.map((b) => (b.id === id ? { ...b, ...(updated as any) } : b)));
      }
      return response;
    },
  });

  const fetchBudgetTypes = async () => {
    try {
      setLoading(true);
  const params: any = { page };
  if (itemsPerPage > 0) {
    params.limit = itemsPerPage;
  }
  // When itemsPerPage is 0 ("Tất cả"), don't send limit parameter to get all items
  if (search) params.search = search;
  if (reportFilter && reportFilter !== 'all') params.budget_type_report = reportFilter;
  params.sortBy = sortColumn;
  params.sortOrder = sortDirection;
  const response = await BudgetTypeService.getAll(params);

      if (response.success) {
        const budgetTypeData = response.data.budgetTypes || response.data.budgetType;
        setBudgetTypes(Array.isArray(budgetTypeData) ? budgetTypeData : []);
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
        description: "Không thể tải danh sách loại ngân sách",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Debounce search effect
  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(page); // Reset to first page when searching
      fetchBudgetTypes();
    }, 500);

    return () => clearTimeout(timer);
  }, [search, page]);

  // Refetch when report filter changes
  useEffect(() => {
    setPage(1);
    fetchBudgetTypes();
  }, [reportFilter]);

  // Refetch when itemsPerPage changes (user updated limit)
  useEffect(() => {
    setPage(1);
    fetchBudgetTypes();
  }, [itemsPerPage]);

  // Refetch when sort changes
  useEffect(() => {
    fetchBudgetTypes();
  }, [sortColumn, sortDirection]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingBudgetType) {
        const response = await BudgetTypeService.update(editingBudgetType.id, formData);
        if (response.success) {
          toast({
            title: "Thành công",
            description: "Cập nhật loại ngân sách thành công",
          });
        }
      } else {
        const response = await BudgetTypeService.create(formData);
        if (response.success) {
          toast({
            title: "Thành công",
            description: "Tạo loại ngân sách thành công",
          });
        }
      }
      setIsDialogOpen(false);
      setEditingBudgetType(null);
      setFormData({ name: '', budget_type_report: 'expense', position: 0 });
      fetchBudgetTypes();
    } catch (error) {
      toast({
        title: "Lỗi",
        description: error instanceof Error ? error.message : "Đã xảy ra lỗi",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (budgetType: BudgetType) => {
    setEditingBudgetType(budgetType);
    setFormData({
      name: budgetType.name,
      budget_type_report: (budgetType as any).budget_type_report ?? 'expense',
      position: (budgetType as any).position ?? 0,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa loại ngân sách này?')) return;

    try {
      const response = await BudgetTypeService.delete(id);
      if (response.success) {
        toast({
          title: "Thành công",
          description: "Xóa loại ngân sách thành công",
        });
        fetchBudgetTypes();
      }
    } catch (error) {
      toast({
        title: "Lỗi",
        description: error instanceof Error ? error.message : "Đã xảy ra lỗi",
        variant: "destructive",
      });
    }
  };

  // Inline editing handlers (double-click to edit)
  const resetForm = () => {
    setEditingBudgetType(null);
    setFormData({ name: '', budget_type_report: 'expense', position: 0 });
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
          <h1 className="text-3xl font-bold">Quản lý Loại ngân sách</h1>
          <p className="text-muted-foreground">
            Quản lý các loại ngân sách trong hệ thống
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="h-4 w-4 mr-2" />
              Thêm loại ngân sách
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <form onSubmit={handleSubmit}>
              <DialogHeader>
                <DialogTitle>
                  {editingBudgetType ? 'Sửa loại ngân sách' : 'Thêm loại ngân sách mới'}
                </DialogTitle>
                <DialogDescription>
                  {editingBudgetType
                    ? 'Cập nhật thông tin loại ngân sách'
                    : 'Nhập thông tin để tạo loại ngân sách mới'}
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="name">Tên loại ngân sách</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Ví dụ: Ngân sách hoạt động"
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="budget_type_report">Loại báo cáo</Label>
                  <Select
                    value={formData.budget_type_report}
                    onValueChange={(value) => setFormData({ ...formData, budget_type_report: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Chọn loại báo cáo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="revenue">Doanh thu</SelectItem>
                      <SelectItem value="expense">Chi phí</SelectItem>
                      <SelectItem value="all">Tất cả</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="position">Vị trí (position)</Label>
                  <Input
                    id="position"
                    type="number"
                    value={formData.position}
                    onChange={(e) => setFormData({ ...formData, position: Number(e.target.value) })}
                    placeholder="Ví dụ: 1"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit">
                  {editingBudgetType ? 'Cập nhật' : 'Tạo mới'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Danh sách loại ngân sách
          </CardTitle>
          <CardDescription>
            Tổng cộng {total} loại ngân sách{totalPages > 1 ? ` - Trang ${page}/${totalPages}` : ''}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-2 mb-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Tìm kiếm loại ngân sách..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8"
              />
            </div>
            <div className="w-44">
              <Select value={reportFilter} onValueChange={(v) => setReportFilter(v)}>
                <SelectTrigger className="w-full h-8">
                  <SelectValue placeholder="Loại báo cáo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả</SelectItem>
                  <SelectItem value="revenue">Doanh thu</SelectItem>
                  <SelectItem value="expense">Chi phí</SelectItem>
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
              <div className="min-w-[800px]">
                <Table className="w-full" style={{ tableLayout: 'fixed' }}>
                  <colgroup>
                    <col style={{ width: '180px' }} />
                    <col style={{ width: '120px' }} />
                    <col style={{ width: '100px' }} />
                    <col style={{ width: '120px' }} />
                    <col style={{ width: '140px' }} />
                    <col style={{ width: '120px' }} />
                  </colgroup>
                  <TableHeader className="bg-background shadow-sm">
                    <TableRow>
                      <TableHead 
                        className="min-w-[180px] cursor-pointer hover:bg-muted/50 select-none"
                        onClick={() => handleSort('name')}
                      >
                        <div className="flex items-center gap-2">
                          Tên loại ngân sách
                          {getSortIcon('name')}
                        </div>
                      </TableHead>
                      <TableHead 
                        className="min-w-[120px] cursor-pointer hover:bg-muted/50 select-none"
                        onClick={() => handleSort('budget_type_report')}
                      >
                        <div className="flex items-center gap-2">
                          Loại báo cáo
                          {getSortIcon('budget_type_report')}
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
                        className="min-w-[140px] cursor-pointer hover:bg-muted/50 select-none"
                        onClick={() => handleSort('updatedAt')}
                      >
                        <div className="flex items-center gap-2">
                          Ngày cập nhật
                          {getSortIcon('updatedAt')}
                        </div>
                      </TableHead>
                      <TableHead className="min-w-[120px] text-right">Thao tác</TableHead>
                    </TableRow>
                  </TableHeader>
                </Table>
                <div className="max-h-[600px] overflow-y-auto" style={{ scrollbarGutter: 'stable' }}>
                  <Table className="w-full" style={{ tableLayout: 'fixed' }}>
                    <colgroup>
                      <col style={{ width: '180px' }} />
                      <col style={{ width: '120px' }} />
                      <col style={{ width: '100px' }} />
                      <col style={{ width: '120px' }} />
                      <col style={{ width: '140px' }} />
                      <col style={{ width: '120px' }} />
                    </colgroup>
                    <TableBody>
                    {budgetTypes.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8">
                          <div className="flex flex-col items-center gap-2">
                            <CreditCard className="h-8 w-8 text-muted-foreground" />
                            <p className="text-muted-foreground">Không có loại ngân sách nào</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      budgetTypes.map((budgetType) => (
                        <TableRow key={budgetType.id} onDoubleClick={() => inlineEdit.startInlineEdit(budgetType)}>
                          <TableCell className="font-medium">
                            {inlineEdit.editingRowId === budgetType.id ? (
                              <Input
                                value={(inlineEdit.getRowEdits(budgetType.id) as any).name ?? budgetType.name}
                                onChange={(e) => inlineEdit.updateInlineEdit(budgetType.id, 'name' as keyof BudgetType, e.target.value)}
                              />
                            ) : (
                              budgetType.name
                            )}
                          </TableCell>
                          <TableCell>
                            {inlineEdit.editingRowId === budgetType.id ? (
                              <Select
                                value={(inlineEdit.getRowEdits(budgetType.id) as any)?.budget_type_report ?? (budgetType as any).budget_type_report ?? 'expense'}
                                onValueChange={(value) => inlineEdit.updateInlineEdit(budgetType.id, 'budget_type_report' as keyof BudgetType, value)}
                              >
                                <SelectTrigger className="w-full">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="revenue">Doanh thu</SelectItem>
                                  <SelectItem value="expense">Chi phí</SelectItem>
                                  <SelectItem value="all">Tất cả</SelectItem>
                                </SelectContent>
                              </Select>
                            ) : (
                              (budgetType as any).budget_type_report === 'revenue' ? 'Doanh thu' : (budgetType as any).budget_type_report === 'expense' ? 'Chi phí' : 'Tất cả'
                            )}
                          </TableCell>
                          <TableCell>
                            {inlineEdit.editingRowId === budgetType.id ? (
                              <Input
                                type="number"
                                value={(inlineEdit.getRowEdits(budgetType.id) as any)?.position ?? (budgetType as any).position ?? 0}
                                onChange={(e) => inlineEdit.updateInlineEdit(budgetType.id, 'position' as keyof BudgetType, Number(e.target.value))}
                              />
                            ) : (
                              (budgetType as any).position ?? 0
                            )}
                          </TableCell>
                          <TableCell>
                            {new Date(budgetType.createdAt).toLocaleDateString('vi-VN')}
                          </TableCell>
                          <TableCell>
                            {new Date(budgetType.updatedAt).toLocaleDateString('vi-VN')}
                          </TableCell>
                          <TableCell className="text-right">
                            {inlineEdit.editingRowId === budgetType.id ? (
                              <div className="flex items-center justify-end gap-2">
                                <Button size="sm" onClick={() => inlineEdit.saveInlineEdit(budgetType.id)}>Lưu</Button>
                                <Button size="sm" variant="outline" onClick={() => inlineEdit.cancelInlineEdit(budgetType.id)}>Hủy</Button>
                              </div>
                            ) : (
                              <div className="flex items-center justify-end gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleEdit(budgetType)}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => handleDelete(budgetType.id)}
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

          {totalPages >= 1 && (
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
                      Hiển thị <span className="font-medium text-foreground">{budgetTypes.length}</span> trong tổng số <span className="font-medium text-foreground">{total}</span> loại ngân sách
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
    </div>
  );
};

export default BudgetTypes;