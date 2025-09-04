import { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, TrendingUp, Filter } from 'lucide-react';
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
  CashFlowService, 
  DepartmentService, 
  CashFlowTypeService, 
  type CashFlow, 
  type Department, 
  type CashFlowType 
} from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

const CashFlows = () => {
  const [cashFlows, setCashFlows] = useState<CashFlow[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [cashFlowTypes, setCashFlowTypes] = useState<CashFlowType[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCashFlow, setEditingCashFlow] = useState<CashFlow | null>(null);
  const [filters, setFilters] = useState({
    deparment_id: '',
    cash_flow_type_id: '',
  });
  const [departmentSearch, setDepartmentSearch] = useState('');
  const [cashFlowTypeSearch, setCashFlowTypeSearch] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    deparment_id: '',
    cash_flow_type_id: '',
  });
  const { toast } = useToast();

  const fetchCashFlows = async () => {
    try {
      setLoading(true);
      const params: any = {
        page,
        limit: itemsPerPage,
        search: search || undefined,
      };

      // Add filters
      if (filters.deparment_id) params.deparment_id = parseInt(filters.deparment_id);
      if (filters.cash_flow_type_id) params.cash_flow_type_id = parseInt(filters.cash_flow_type_id);

      const response = await CashFlowService.getAll(params);

      if (response.success) {
        const cashFlowData = response.data.cashFlows || response.data.cashFlow;
        setCashFlows(Array.isArray(cashFlowData) ? cashFlowData : []);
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
        description: "Không thể tải danh sách dòng tiền",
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

  // Fetch cash flows when page changes
 

  // Debounce search effect - chỉ gọi khi search thay đổi
  useEffect(() => {
    if (search === '') {
      setPage(1);
      fetchCashFlows();
      return;
    }
    
    const timer = setTimeout(() => {
      setPage(1); // Reset to first page when searching
      fetchCashFlows();
    }, 500);

    return () => clearTimeout(timer);
  }, [search]);

  // Fetch cash flows when page or filters change
  useEffect(() => {
    fetchCashFlows();
  }, [page, filters]);

  // Fetch reference data chỉ 1 lần khi component mount
  useEffect(() => {
    fetchDepartments();
    fetchCashFlowTypes();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const submitData = {
        ...formData,
        deparment_id: parseInt(formData.deparment_id),
        cash_flow_type_id: parseInt(formData.cash_flow_type_id),
      };

      if (editingCashFlow) {
        const response = await CashFlowService.update(editingCashFlow.id, submitData);
        if (response.success) {
          toast({
            title: "Thành công",
            description: "Cập nhật dòng tiền thành công",
          });
        }
      } else {
        const response = await CashFlowService.create(submitData);
        if (response.success) {
          toast({
            title: "Thành công",
            description: "Tạo dòng tiền thành công",
          });
        }
      }
      
      setIsDialogOpen(false);
      setEditingCashFlow(null);
      setFormData({
        name: '',
        code: '',
        deparment_id: '',
        cash_flow_type_id: '',
      });
      fetchCashFlows();
    } catch (error) {
      toast({
        title: "Lỗi",
        description: error instanceof Error ? error.message : "Đã xảy ra lỗi",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (cashFlow: CashFlow) => {
    setEditingCashFlow(cashFlow);
    setFormData({
      name: cashFlow.name,
      code: cashFlow.code,
      deparment_id: cashFlow.deparment_id.toString(),
      cash_flow_type_id: cashFlow.cash_flow_type_id.toString(),
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa dòng tiền này?')) return;
    
    try {
      const response = await CashFlowService.delete(id);
      if (response.success) {
        toast({
          title: "Thành công",
          description: "Xóa dòng tiền thành công",
        });
        fetchCashFlows();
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
    setEditingCashFlow(null);
    setFormData({
      name: '',
      code: '',
      deparment_id: '',
      cash_flow_type_id: '',
    });
  };

  const clearFilters = () => {
    setFilters({
      deparment_id: '',
      cash_flow_type_id: '',
    });
    setDepartmentSearch('');
    setCashFlowTypeSearch('');
  };

  // Helper functions for search filtering
  const filterDepartments = (departments: Department[], search: string) => {
    if (!search) return departments;
    return departments.filter(dept =>
      dept.name?.toLowerCase().includes(search.toLowerCase())
    );
  };

  const filterCashFlowTypes = (types: CashFlowType[], search: string) => {
    if (!search) return types;
    return types.filter(type =>
      type.name?.toLowerCase().includes(search.toLowerCase()) ||
      type.code?.toLowerCase().includes(search.toLowerCase())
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
          <h1 className="text-3xl font-bold">Quản lý Dòng tiền</h1>
          <p className="text-muted-foreground">
            Quản lý các dòng tiền theo phòng ban và loại dòng tiền
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="h-4 w-4 mr-2" />
              Thêm dòng tiền
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <form onSubmit={handleSubmit}>
              <DialogHeader>
                <DialogTitle>
                  {editingCashFlow ? 'Sửa dòng tiền' : 'Thêm dòng tiền mới'}
                </DialogTitle>
                <DialogDescription>
                  {editingCashFlow 
                    ? 'Cập nhật thông tin dòng tiền' 
                    : 'Nhập thông tin để tạo dòng tiền mới'}
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="name">Tên dòng tiền</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Ví dụ: Thu nhập từ bán hàng trực tiếp"
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="code">Mã dòng tiền</Label>
                  <Input
                    id="code"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    placeholder="Ví dụ: CF-DIRECT-SALES"
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="deparment_id">Phòng ban</Label>
                  <Select value={formData.deparment_id} onValueChange={(value) => setFormData({ ...formData, deparment_id: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Chọn phòng ban" />
                    </SelectTrigger>
                    <SelectContent>
                      {departments.map((dept) => (
                        <SelectItem key={dept.id} value={dept.id.toString()}>
                          {dept.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="cash_flow_type_id">Loại dòng tiền</Label>
                  <Select value={formData.cash_flow_type_id} onValueChange={(value) => setFormData({ ...formData, cash_flow_type_id: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Chọn loại dòng tiền" />
                    </SelectTrigger>
                    <SelectContent>
                      {cashFlowTypes.map((type) => (
                        <SelectItem key={type.id} value={type.id.toString()}>
                          {type.name} ({type.code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button type="submit">
                  {editingCashFlow ? 'Cập nhật' : 'Tạo mới'}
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
            <div className="grid gap-2">
              <Label htmlFor="filter_department">Phòng ban</Label>
              <Select value={filters.deparment_id || "all"} onValueChange={(value) => setFilters({ ...filters, deparment_id: value === "all" ? "" : value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Tất cả phòng ban" />
                </SelectTrigger>
                <SelectContent>
                  <div className="p-2">
                    <Input
                      placeholder="Tìm kiếm phòng ban..."
                      value={departmentSearch}
                      onChange={(e) => setDepartmentSearch(e.target.value)}
                      onKeyDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      className="mb-2"
                    />
                  </div>
                  <SelectItem value="all">Tất cả phòng ban</SelectItem>
                  {filterDepartments(departments, departmentSearch).map((dept) => (
                    <SelectItem key={dept.id} value={dept.id.toString()}>
                      {dept.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="filter_cash_flow_type">Loại dòng tiền</Label>
              <Select value={filters.cash_flow_type_id || "all"} onValueChange={(value) => setFilters({ ...filters, cash_flow_type_id: value === "all" ? "" : value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Tất cả loại dòng tiền" />
                </SelectTrigger>
                <SelectContent>
                  <div className="p-2">
                    <Input
                      placeholder="Tìm kiếm loại dòng tiền..."
                      value={cashFlowTypeSearch}
                      onChange={(e) => setCashFlowTypeSearch(e.target.value)}
                      onKeyDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      className="mb-2"
                    />
                  </div>
                  <SelectItem value="all">Tất cả loại dòng tiền</SelectItem>
                  {filterCashFlowTypes(cashFlowTypes, cashFlowTypeSearch).map((type) => (
                    <SelectItem key={type.id} value={type.id.toString()}>
                      {type.name} ({type.code})
                    </SelectItem>
                  ))}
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
            Danh sách dòng tiền
          </CardTitle>
          <CardDescription>
            Tổng cộng {total} dòng tiền{totalPages > 1 ? ` - Trang ${page}/${totalPages}` : ''}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-2 mb-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Tìm kiếm dòng tiền..."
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
                    <col style={{ width: '120px' }} />
                    <col style={{ width: '120px' }} />
                  </colgroup>
                  <TableHeader className="bg-background shadow-sm">
                    <TableRow>
                      <TableHead className="min-w-[150px]">Tên dòng tiền</TableHead>
                      <TableHead className="min-w-[120px]">Mã dòng tiền</TableHead>
                      <TableHead className="min-w-[120px]">Phòng ban</TableHead>
                      <TableHead className="min-w-[150px]">Loại dòng tiền</TableHead>
                      <TableHead className="min-w-[120px]">Ngày tạo</TableHead>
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
                      <col style={{ width: '120px' }} />
                      <col style={{ width: '120px' }} />
                    </colgroup>
                    <TableBody>
                {cashFlows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      <div className="flex flex-col items-center gap-2">
                        <TrendingUp className="h-8 w-8 text-muted-foreground" />
                        <p className="text-muted-foreground">Không có dòng tiền nào</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  cashFlows.map((cashFlow) => (
                    <TableRow key={cashFlow.id}>
                      <TableCell className="font-medium">{cashFlow.name}</TableCell>
                      <TableCell>{cashFlow.code}</TableCell>
                      <TableCell>{cashFlow.Department?.name || 'N/A'}</TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{cashFlow.CashFlowType?.name || 'N/A'}</div>
                          <div className="text-sm text-muted-foreground">{cashFlow.CashFlowType?.code}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {new Date(cashFlow.createdAt).toLocaleDateString('vi-VN')}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEdit(cashFlow)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDelete(cashFlow.id)}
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
                      Hiển thị <span className="font-medium text-foreground">{cashFlows.length}</span> trong tổng số <span className="font-medium text-foreground">{total}</span> dòng tiền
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

export default CashFlows;