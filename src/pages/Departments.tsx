import { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, Building2, Check, X, ChevronUp, ChevronDown } from 'lucide-react';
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
import { DepartmentService, type Department } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { useInlineEdit } from '@/hooks/useInlineEdit';

const Departments = () => {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<Department | null>(null);
  const [sortColumn, setSortColumn] = useState<string>('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [formData, setFormData] = useState({
    name: '',
    code_department: '',
    composite_code: '',
    address: '',
    address_code: '',
  });
  const { toast } = useToast();

  // Inline edit hook
  const inlineEdit = useInlineEdit<Department>({
    onUpdate: async (id, data) => {
      return await DepartmentService.update(id, data);
    },
    onSuccess: () => {
      fetchDepartments();
    }
  });

  const fetchDepartments = async () => {
    try {
      setLoading(true);
      const params: any = { page };
      // Khi itemsPerPage = 0, không gửi limit để lấy tất cả
      if (itemsPerPage > 0) {
        params.limit = itemsPerPage;
      }
      if (search) params.search = search;
      // Add sort parameters
      params.sortBy = sortColumn;
      params.sortOrder = sortDirection;
      const response = await DepartmentService.getAll(params);

      if (response.success) {
        const departmentData = response.data.departments || response.data.department;
        setDepartments(Array.isArray(departmentData) ? departmentData : []);
        const pagination = response.data.pagination;
        if (pagination && typeof pagination === 'object') {
          if ('totalItems' in pagination) {
            setTotal(pagination.totalItems);
          }
          if ('totalPages' in pagination) {
            setTotalPages(pagination.totalPages);
          }
          // Nếu đang ở chế độ "Tất cả", giữ nguyên itemsPerPage = 0
          if ('itemsPerPage' in pagination && itemsPerPage !== 0) {
            setItemsPerPage(pagination.itemsPerPage);
          }
        }
      }
    } catch (error) {
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách phòng ban",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Refetch when itemsPerPage changes (user updated limit)
  useEffect(() => {
    setPage(1);
    fetchDepartments();
  }, [itemsPerPage]);

  // Refetch when sort changes
  useEffect(() => {
    fetchDepartments();
  }, [sortColumn, sortDirection]);

  const handleSort = (column: string) => {
    if (sortColumn === column) {
      // Toggle direction if same column
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      // Set new column with asc direction
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const getSortIcon = (column: string) => {
    if (sortColumn !== column) {
      return <ChevronUp className="h-4 w-4 opacity-30" />;
    }
    return sortDirection === 'asc' ? 
      <ChevronUp className="h-4 w-4" /> : 
      <ChevronDown className="h-4 w-4" />;
  };


  // Debounce search effect
  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(page); // Reset to first page when searching
      fetchDepartments();
    }, 500);

    return () => clearTimeout(timer);
  }, [search, page]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingDepartment) {
        const response = await DepartmentService.update(editingDepartment.id, formData);
        if (response.success) {
          toast({
            title: "Thành công",
            description: "Cập nhật phòng ban thành công",
          });
        }
      } else {
        const response = await DepartmentService.create(formData);
        if (response.success) {
          toast({
            title: "Thành công",
            description: "Tạo phòng ban thành công",
          });
        }
      }

      setIsDialogOpen(false);
      setEditingDepartment(null);
      setFormData({
        name: '',
        code_department: '',
        composite_code: '',
        address: '',
        address_code: '',
      });
      fetchDepartments();
    } catch (error) {
      toast({
        title: "Lỗi",
        description: error instanceof Error ? error.message : "Đã xảy ra lỗi",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (department: Department) => {
    setEditingDepartment(department);
    setFormData({
      name: department.name,
      code_department: department.code_department,
      composite_code: department.composite_code,
      address: department.address,
      address_code: department.address_code,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa phòng ban này?')) return;

    try {
      const response = await DepartmentService.delete(id);
      if (response.success) {
        toast({
          title: "Thành công",
          description: "Xóa phòng ban thành công",
        });
        fetchDepartments();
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
    setEditingDepartment(null);
    setFormData({
      name: '',
      code_department: '',
      composite_code: '',
      address: '',
      address_code: '',
    });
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
          <h1 className="text-3xl font-bold">Quản lý Phòng ban</h1>
          <p className="text-muted-foreground">
            Quản lý thông tin các phòng ban trong công ty
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="h-4 w-4 mr-2" />
              Thêm phòng ban
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <form onSubmit={handleSubmit}>
              <DialogHeader>
                <DialogTitle>
                  {editingDepartment ? 'Sửa phòng ban' : 'Thêm phòng ban mới'}
                </DialogTitle>
                <DialogDescription>
                  {editingDepartment
                    ? 'Cập nhật thông tin phòng ban'
                    : 'Nhập thông tin để tạo phòng ban mới'}
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="name">Tên phòng ban</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Ví dụ: Phòng Kế toán"
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="code_department">Mã phòng ban</Label>
                  <Input
                    id="code_department"
                    value={formData.code_department}
                    onChange={(e) => setFormData({ ...formData, code_department: e.target.value })}
                    placeholder="Ví dụ: ACC001"
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="address">Địa chỉ</Label>
                  <Input
                    id="address"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="Ví dụ: 123 Nguyễn Văn Linh, Q7, TP.HCM"
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="address_code">Mã địa chỉ</Label>
                  <Input
                    id="address_code"
                    value={formData.address_code}
                    onChange={(e) => setFormData({ ...formData, address_code: e.target.value })}
                    placeholder="Ví dụ: HCM-Q7-001"
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="composite_code">Mã tổng hợp</Label>
                  <Input
                    id="composite_code"
                    value={formData.composite_code}
                    onChange={(e) => setFormData({ ...formData, composite_code: e.target.value })}
                    placeholder="Ví dụ: ACC-HQ-001"
                    required
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit">
                  {editingDepartment ? 'Cập nhật' : 'Tạo mới'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Danh sách phòng ban
          </CardTitle>
          <CardDescription>
            Tổng cộng {total} phòng ban{totalPages > 1 ? ` - Trang ${page}/${totalPages}` : ''}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-2 mb-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Tìm kiếm phòng ban..."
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
              <div className="min-w-[860px]">
                {/* Header table (fixed) */}
                <Table className="w-full" style={{ tableLayout: 'fixed' }}>
                  <colgroup>
                    <col style={{ width: '160px' }} />
                    <col style={{ width: '120px' }} />
                    <col style={{ width: '120px' }} />
                    <col style={{ width: '140px' }} />
                    <col style={{ width: '200px' }} />
                    <col style={{ width: '120px' }} />
                  </colgroup>
                  <TableHeader className="bg-background shadow-sm">
                    <TableRow>
                      <TableHead 
                        className="min-w-[160px] cursor-pointer hover:bg-muted/50 select-none"
                        onClick={() => handleSort('name')}
                      >
                        <div className="flex items-center gap-2">
                          Tên phòng ban
                          {getSortIcon('name')}
                        </div>
                      </TableHead>
                      <TableHead 
                        className="min-w-[120px] cursor-pointer hover:bg-muted/50 select-none"
                        onClick={() => handleSort('address_code')}
                      >
                        <div className="flex items-center gap-2">
                          Mã địa chỉ
                          {getSortIcon('address_code')}
                        </div>
                      </TableHead>
                      <TableHead 
                        className="min-w-[120px] cursor-pointer hover:bg-muted/50 select-none"
                        onClick={() => handleSort('code_department')}
                      >
                        <div className="flex items-center gap-2">
                          Mã phòng ban
                          {getSortIcon('code_department')}
                        </div>
                      </TableHead>
                      <TableHead 
                        className="min-w-[140px] cursor-pointer hover:bg-muted/50 select-none"
                        onClick={() => handleSort('composite_code')}
                      >
                        <div className="flex items-center gap-2">
                          Mã tổng hợp
                          {getSortIcon('composite_code')}
                        </div>
                      </TableHead>
                      <TableHead 
                        className="min-w-[200px] cursor-pointer hover:bg-muted/50 select-none"
                        onClick={() => handleSort('address')}
                      >
                        <div className="flex items-center gap-2">
                          Địa chỉ
                          {getSortIcon('address')}
                        </div>
                      </TableHead>
                      <TableHead className="min-w-[120px] text-right">Thao tác</TableHead>
                    </TableRow>
                  </TableHeader>
                </Table>

                {/* Body table (scrollable) */}
                <div className="max-h-[600px] overflow-y-auto" style={{ scrollbarGutter: 'stable' }}>
                  <Table className="w-full" style={{ tableLayout: 'fixed' }}>
                    <colgroup>
                      <col style={{ width: '160px' }} />
                      <col style={{ width: '120px' }} />
                      <col style={{ width: '120px' }} />
                      <col style={{ width: '140px' }} />
                      <col style={{ width: '200px' }} />
                      <col style={{ width: '120px' }} />
                    </colgroup>
                    <TableBody>
                    {departments.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8">
                          <div className="flex flex-col items-center gap-2">
                            <Building2 className="h-8 w-8 text-muted-foreground" />
                            <p className="text-muted-foreground">Không có phòng ban nào</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      departments.map((dept) => (
                        <TableRow key={dept.id}>
                          <TableCell className="font-medium">
                            {inlineEdit.editingRowId === dept.id ? (
                              <Input
                                value={(inlineEdit.getRowEdits(dept.id) as any).name ?? dept.name}
                                onChange={(e) => inlineEdit.updateInlineEdit(dept.id, 'name', e.target.value)}
                                className="h-8"
                              />
                            ) : (
                              <span
                                className="cursor-pointer hover:text-blue-600"
                                onDoubleClick={() => inlineEdit.startInlineEdit(dept)}
                              >
                                {dept.name}
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            {inlineEdit.editingRowId === dept.id ? (
                              <Input
                                value={(inlineEdit.getRowEdits(dept.id) as any).address_code ?? dept.address_code}
                                onChange={(e) => inlineEdit.updateInlineEdit(dept.id, 'address_code', e.target.value)}
                                className="h-8"
                              />
                            ) : (
                              <span
                                className="cursor-pointer hover:text-blue-600"
                                onDoubleClick={() => inlineEdit.startInlineEdit(dept)}
                              >
                                {dept.address_code}
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            {inlineEdit.editingRowId === dept.id ? (
                              <Input
                                value={(inlineEdit.getRowEdits(dept.id) as any).code_department ?? dept.code_department}
                                onChange={(e) => inlineEdit.updateInlineEdit(dept.id, 'code_department', e.target.value)}
                                className="h-8"
                              />
                            ) : (
                              <span
                                className="cursor-pointer hover:text-blue-600"
                                onDoubleClick={() => inlineEdit.startInlineEdit(dept)}
                              >
                                {dept.code_department}
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            {inlineEdit.editingRowId === dept.id ? (
                              <Input
                                value={(inlineEdit.getRowEdits(dept.id) as any).composite_code ?? dept.composite_code}
                                onChange={(e) => inlineEdit.updateInlineEdit(dept.id, 'composite_code', e.target.value)}
                                className="h-8"
                              />
                            ) : (
                              <span
                                className="cursor-pointer hover:text-blue-600"
                                onDoubleClick={() => inlineEdit.startInlineEdit(dept)}
                              >
                                {dept.composite_code}
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            {inlineEdit.editingRowId === dept.id ? (
                              <Input
                                value={(inlineEdit.getRowEdits(dept.id) as any).address ?? dept.address}
                                onChange={(e) => inlineEdit.updateInlineEdit(dept.id, 'address', e.target.value)}
                                className="h-8"
                              />
                            ) : (
                              <span
                                className="cursor-pointer hover:text-blue-600"
                                onDoubleClick={() => inlineEdit.startInlineEdit(dept)}
                              >
                                {dept.address}
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            {inlineEdit.editingRowId === dept.id ? (
                              <div className="flex items-center justify-end gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => inlineEdit.saveInlineEdit(dept.id)}
                                  disabled={inlineEdit.loading}
                                >
                                  <Check className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => inlineEdit.cancelInlineEdit(dept.id)}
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
                                  onClick={() => inlineEdit.startInlineEdit(dept)}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => handleDelete(dept.id)}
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
                      Hiển thị <span className="font-medium text-foreground">{departments.length}</span> trong tổng số <span className="font-medium text-foreground">{total}</span> phòng ban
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

export default Departments;