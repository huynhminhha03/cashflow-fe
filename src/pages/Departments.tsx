import { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, Building2 } from 'lucide-react';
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
  const [editingRowId, setEditingRowId] = useState<number | null>(null);
  const [rowEdits, setRowEdits] = useState<Record<number, Partial<Department>>>({});
  const [formData, setFormData] = useState({
    name: '',
    code_department: '',
    composite_code: '',
    address: '',
    address_code: '',
  });
  const { toast } = useToast();

  const fetchDepartments = async () => {
    try {
      setLoading(true);
      const params: any = { page };
      // If user selected a positive itemsPerPage, use it. If they selected 0 ("Tất cả")
      // and we already know the total, request total so the backend returns all items.
      // Fallback: if total is not known yet, omit limit and let backend decide.
      if (itemsPerPage > 0) {
        params.limit = itemsPerPage;
      } else if (itemsPerPage === 0 && total > 0) {
        // request all known items
        params.limit = total;
      }
      if (search) params.search = search;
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

  // Inline editing handlers (double-click to edit)
  const handleStartInlineEdit = (department: Department) => {
    setEditingRowId(department.id);
    setRowEdits((s) => ({
      ...s,
      [department.id]: {
        name: department.name,
        code_department: department.code_department,
        composite_code: department.composite_code,
        address: department.address,
        address_code: department.address_code,
      },
    }));
  };

  const handleInlineChange = (id: number, field: keyof Department, value: any) => {
    setRowEdits((s) => ({
      ...s,
      [id]: { ...(s[id] || {}), [field]: value },
    }));
  };

  const handleInlineCancel = (id: number) => {
    setEditingRowId((cur) => (cur === id ? null : cur));
    setRowEdits((s) => {
      const copy = { ...s };
      delete copy[id];
      return copy;
    });
  };

  const handleInlineSave = async (id: number) => {
    const edits = rowEdits[id];
    if (!edits) return;
    try {
      setLoading(true);
      const response: any = await DepartmentService.update(id, edits);
      if (response.success) {
        // update local list with returned item if present
        const updated = (response.data && (response.data.department || response.data.department)) || edits;
        setDepartments((prev) => prev.map((d) => (d.id === id ? { ...d, ...(updated as any) } : d)));
        setEditingRowId(null);
        setRowEdits((s) => {
          const copy = { ...s };
          delete copy[id];
          return copy;
        });
        toast({ title: 'Thành công', description: 'Cập nhật phòng ban thành công' });
      }
    } catch (error) {
      toast({ title: 'Lỗi', description: error instanceof Error ? error.message : 'Đã xảy ra lỗi', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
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
                  <Label htmlFor="composite_code">Mã tổng hợp</Label>
                  <Input
                    id="composite_code"
                    value={formData.composite_code}
                    onChange={(e) => setFormData({ ...formData, composite_code: e.target.value })}
                    placeholder="Ví dụ: ACC-HQ-001"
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
                      <TableHead className="min-w-[160px]">Tên phòng ban</TableHead>
                      <TableHead className="min-w-[120px]">Mã địa chỉ</TableHead>
                      <TableHead className="min-w-[120px]">Mã phòng ban</TableHead>
                      <TableHead className="min-w-[140px]">Mã tổng hợp</TableHead>
                      <TableHead className="min-w-[200px]">Địa chỉ</TableHead>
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
                        <TableRow key={dept.id} onDoubleClick={() => handleStartInlineEdit(dept)}>
                          <TableCell className="font-medium">
                            {editingRowId === dept.id ? (
                              <Input
                                value={(rowEdits[dept.id]?.name as string) ?? dept.name}
                                onChange={(e) => handleInlineChange(dept.id, 'name', e.target.value)}
                              />
                            ) : (
                              dept.name
                            )}
                          </TableCell>
                          <TableCell>
                            {editingRowId === dept.id ? (
                              <Input
                                value={(rowEdits[dept.id]?.address_code as string) ?? dept.address_code}
                                onChange={(e) => handleInlineChange(dept.id, 'address_code', e.target.value)}
                              />
                            ) : (
                              dept.address_code
                            )}
                          </TableCell>
                          <TableCell>
                            {editingRowId === dept.id ? (
                              <Input
                                value={(rowEdits[dept.id]?.code_department as string) ?? dept.code_department}
                                onChange={(e) => handleInlineChange(dept.id, 'code_department', e.target.value)}
                              />
                            ) : (
                              dept.code_department
                            )}
                          </TableCell>
                          <TableCell>
                            {editingRowId === dept.id ? (
                              <Input
                                value={(rowEdits[dept.id]?.composite_code as string) ?? dept.composite_code}
                                onChange={(e) => handleInlineChange(dept.id, 'composite_code', e.target.value)}
                              />
                            ) : (
                              dept.composite_code
                            )}
                          </TableCell>
                          <TableCell>
                            {editingRowId === dept.id ? (
                              <Input
                                value={(rowEdits[dept.id]?.address as string) ?? dept.address}
                                onChange={(e) => handleInlineChange(dept.id, 'address', e.target.value)}
                              />
                            ) : (
                              dept.address
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            {editingRowId === dept.id ? (
                              <div className="flex items-center justify-end gap-2">
                                <Button size="sm" onClick={() => handleInlineSave(dept.id)}>Lưu</Button>
                                <Button size="sm" variant="outline" onClick={() => handleInlineCancel(dept.id)}>Hủy</Button>
                              </div>
                            ) : (
                              <div className="flex items-center justify-end gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleEdit(dept)}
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
                      Hiển thị <span className="font-medium text-foreground">{departments.length}</span> trong tổng số <span className="font-medium text-foreground">{total}</span> phòng ban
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

export default Departments;