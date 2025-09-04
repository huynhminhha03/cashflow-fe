import { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, ArrowLeftRight, Eye, ChevronRight, Home, Check, X, ChevronUp, ChevronDown } from 'lucide-react';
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
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { CashFlowTypeService, type CashFlowType } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from '@/locales';
import { useInlineEdit } from '@/hooks/useInlineEdit';


const CashFlowTypes = () => {
  const { t } = useTranslation();
  const [cashFlowTypes, setCashFlowTypes] = useState<CashFlowType[]>([]);
  const [allCashFlowTypes, setAllCashFlowTypes] = useState<CashFlowType[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [currentParent, setCurrentParent] = useState<CashFlowType | null>(null);
  const [breadcrumbPath, setBreadcrumbPath] = useState<CashFlowType[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [sortColumn, setSortColumn] = useState<string>('createdAt');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    cash_flow_type_target: 'all' as 'all' | 'revenue' | 'expense',
    parentId: null as number | null,
  });
  const [formLoading, setFormLoading] = useState(false);
  const { toast } = useToast();

  // Inline edit hook
  const inlineEdit = useInlineEdit<CashFlowType>({
    onUpdate: async (id, data) => {
      return await CashFlowTypeService.update(id, data);
    },
    onSuccess: () => {
      fetchCashFlowTypes();
      toast({
        title: "Thành công",
        description: "Cập nhật loại dòng tiền thành công",
      });
    }
  });

  const handleCreate = async () => {
    try {
      setFormLoading(true);
      const response = await CashFlowTypeService.create({
        ...formData,
        parentId: formData.parentId || (currentParent ? currentParent.id : null),
      });
      
      if (response.success) {
        toast({
          title: "Thành công",
          description: "Tạo loại dòng tiền thành công",
        });
        setIsDialogOpen(false);
        resetForm();
        fetchCashFlowTypes();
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
      cash_flow_type_target: 'all',
      parentId: currentParent ? currentParent.id : null,
    });
  };

  const openCreateDialog = () => {
    resetForm();
    setIsDialogOpen(true);
  };

  const fetchCashFlowTypes = async () => {
    try {
      setLoading(true);
      const parentId = currentParent ? currentParent.id.toString() : 'null';
      const params: any = {
        page,
        limit: itemsPerPage === 0 ? undefined : itemsPerPage, // Khi itemsPerPage = 0, không gửi limit để lấy tất cả
        search: search || undefined,
        parentId, // Lấy items theo parentId hiện tại
        sortBy: sortColumn,
        sortOrder: sortDirection,
      };
      const response = await CashFlowTypeService.getAll(params);

      if (response.success) {
        const cashFlowTypeData = response.data.cashFlowTypes || [];
        setCashFlowTypes(Array.isArray(cashFlowTypeData) ? cashFlowTypeData : []);
        console.log('Fetched cash flow types:', cashFlowTypeData);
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
        description: "Không thể tải danh sách loại dòng tiền",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchAllCashFlowTypes = async () => {
    try {
      const response = await CashFlowTypeService.getAll({ limit: 1000 });
      if (response.success) {
        const cashFlowTypeData = response.data.cashFlowTypes || response.data.cashFlowType;
        setAllCashFlowTypes(Array.isArray(cashFlowTypeData) ? cashFlowTypeData : []);
      }
    } catch (error) {
      console.error("Lỗi tải dữ liệu", error);
    }
  };



  // Fetch all data chỉ 1 lần khi component mount
  useEffect(() => {
    fetchAllCashFlowTypes();
  }, []);


  // Debounce search effect
  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1); // Reset to first page when searching
      fetchCashFlowTypes();
    }, 500);

    return () => clearTimeout(timer);
  }, [search]);

  // Fetch cash flow types when page, currentParent, or itemsPerPage change
  useEffect(() => {
    fetchCashFlowTypes();
  }, [page, currentParent, itemsPerPage]);

  // Fetch cash flow types when itemsPerPage changes
  useEffect(() => {
    if (page !== 1) {
      setPage(1);
    }
    fetchCashFlowTypes();
  }, [itemsPerPage]);

  // Fetch cash flow types when sort changes
  useEffect(() => {
    fetchCashFlowTypes();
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
    if (!confirm('Bạn có chắc chắn muốn xóa loại dòng tiền này?')) return;

    try {
      const response = await CashFlowTypeService.delete(id);
      if (response.success) {
        toast({
          title: "Thành công",
          description: "Xóa loại dòng tiền thành công",
        });
        fetchCashFlowTypes();
      }
    } catch (error) {
      toast({
        title: "Lỗi",
        description: error instanceof Error ? error.message : "Đã xảy ra lỗi",
        variant: "destructive",
      });
    }
  };

  const handleViewDetail = async (cashFlowType: CashFlowType) => {
    // Điều hướng đến children của item được click
    setCurrentParent(cashFlowType);
    setBreadcrumbPath([...breadcrumbPath, cashFlowType]);
    setPage(1); // Reset về trang đầu
  };

  const handleBreadcrumbClick = (index: number) => {
    if (index === -1) {
      // Click vào Home - về root
      setCurrentParent(null);
      setBreadcrumbPath([]);
    } else {
      // Click vào một item trong breadcrumb
      const newPath = breadcrumbPath.slice(0, index + 1);
      setCurrentParent(newPath[newPath.length - 1]);
      setBreadcrumbPath(newPath);
    }
    setPage(1);
  };

  const toggleExpanded = (id: number) => {
    // Removed tree functionality - now only showing root items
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

  // Tạo danh sách parent options dựa trên context hiện tại
  const getParentOptions = () => {
    if (!currentParent) {
      // Nếu đang ở root, chỉ hiển thị option "Không có (Loại gốc)"
      return [];
    } else {
      // Nếu đang ở một level con, hiển thị:
      // 1. Các items cùng level (siblings)
      // 2. Parent hiện tại
      // 3. Các ancestors
      const options = [];

      // Thêm các ancestor từ breadcrumb
      breadcrumbPath.forEach(ancestor => {
        options.push(ancestor);
      });

      // Thêm các siblings (items cùng level)
      const currentParentId = currentParent.parentId;
      const siblings = allCashFlowTypes.filter(type =>
        type.parentId === currentParentId && type.id !== currentParent.id
      );
      siblings.forEach(sibling => {
        if (!options.find(opt => opt.id === sibling.id)) {
          options.push(sibling);
        }
      });

      return options;
    }
  };

  const parentOptions = getParentOptions();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Quản lý Loại dòng tiền</h1>
          <p className="text-muted-foreground">
            Quản lý các loại dòng tiền trong hệ thống
          </p>
        </div>
        <Button onClick={openCreateDialog}>
          <Plus className="h-4 w-4 mr-2" />
          Thêm loại dòng tiền
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ArrowLeftRight className="h-5 w-5" />
            Danh sách loại dòng tiền
          </CardTitle>
          <CardDescription>
            Tổng cộng {total} loại dòng tiền{totalPages > 1 ? ` - Trang ${page}/${totalPages}` : ''}
          </CardDescription>

          {/* Breadcrumb */}
          <div className="mt-4">
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink
                    onClick={() => handleBreadcrumbClick(-1)}
                    className="cursor-pointer hover:text-primary flex items-center gap-1"
                  >
                    <Home className="h-4 w-4" />
                    Gốc
                  </BreadcrumbLink>
                </BreadcrumbItem>
                {breadcrumbPath.map((item, index) => (
                  <>
                    <BreadcrumbSeparator key={`sep-${index}`}>
                      <ChevronRight className="h-4 w-4" />
                    </BreadcrumbSeparator>
                    <BreadcrumbItem key={item.id}>
                      {index === breadcrumbPath.length - 1 ? (
                        <BreadcrumbPage className="font-medium">
                          {item.name}
                        </BreadcrumbPage>
                      ) : (
                        <BreadcrumbLink
                          onClick={() => handleBreadcrumbClick(index)}
                          className="cursor-pointer hover:text-primary"
                        >
                          {item.name}
                        </BreadcrumbLink>
                      )}
                    </BreadcrumbItem>
                  </>
                ))}
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-2 mb-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Tìm kiếm loại dòng tiền..."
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
              <div className="min-w-[760px]">
                <Table className="w-full" style={{ tableLayout: 'fixed' }}>
                  <colgroup>
                    <col style={{ width: '150px' }} />
                    <col style={{ width: '100px' }} />
                    <col style={{ width: '150px' }} />
                    <col style={{ width: '120px' }} />
                    <col style={{ width: '120px' }} />
                  </colgroup>
                  <TableHeader className="bg-background shadow-sm">
                    <TableRow>
                      <TableHead 
                        className="min-w-[150px] cursor-pointer hover:bg-muted/50 transition-colors group"
                        onClick={() => handleSort('name')}
                      >
                        <div className="flex items-center gap-2">
                          Tên loại dòng tiền
                          {getSortIcon('name')}
                        </div>
                      </TableHead>
                      <TableHead 
                        className="min-w-[100px] cursor-pointer hover:bg-muted/50 transition-colors group"
                        onClick={() => handleSort('code')}
                      >
                        <div className="flex items-center gap-2">
                          Mã
                          {getSortIcon('code')}
                        </div>
                      </TableHead>
                      <TableHead 
                        className="min-w-[150px] cursor-pointer hover:bg-muted/50 transition-colors group"
                        onClick={() => handleSort('cash_flow_type_target')}
                      >
                        <div className="flex items-center gap-2">
                          Mục đích dòng tiền
                          {getSortIcon('cash_flow_type_target')}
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
                <div className="max-h-[600px] overflow-y-auto" style={{ scrollbarGutter: 'stable' }}>
                  <Table className="w-full" style={{ tableLayout: 'fixed' }}>
                    <colgroup>
                      <col style={{ width: '150px' }} />
                      <col style={{ width: '100px' }} />
                      <col style={{ width: '150px' }} />
                      <col style={{ width: '120px' }} />
                      <col style={{ width: '120px' }} />
                    </colgroup>
                    <TableBody>
                {cashFlowTypes.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">
                      <div className="flex flex-col items-center gap-2">
                        <ArrowLeftRight className="h-8 w-8 text-muted-foreground" />
                        <p className="text-muted-foreground">Không có loại dòng tiền nào</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  cashFlowTypes.map((cashFlowType) => (
                    <TableRow key={cashFlowType.id}>
                      <TableCell className="font-medium">
                        {inlineEdit.editingRowId === cashFlowType.id ? (
                          <Input
                            value={(inlineEdit.getRowEdits(cashFlowType.id) as any).name ?? cashFlowType.name}
                            onChange={(e) => inlineEdit.updateInlineEdit(cashFlowType.id, 'name', e.target.value)}
                            className="h-8"
                          />
                        ) : (
                          <span
                            className="font-medium text-blue-600 hover:text-blue-800 cursor-pointer hover:underline"
                            onClick={() => handleViewDetail(cashFlowType)}
                          >
                            {cashFlowType.name}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        {inlineEdit.editingRowId === cashFlowType.id ? (
                          <Input
                            value={(inlineEdit.getRowEdits(cashFlowType.id) as any).code ?? cashFlowType.code}
                            onChange={(e) => inlineEdit.updateInlineEdit(cashFlowType.id, 'code', e.target.value)}
                            className="h-8"
                          />
                        ) : (
                          <span
                            className="cursor-pointer hover:text-blue-600"
                            onDoubleClick={() => inlineEdit.startInlineEdit(cashFlowType)}
                          >
                            {cashFlowType.code}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        {inlineEdit.editingRowId === cashFlowType.id ? (
                          <Select
                            value={(inlineEdit.getRowEdits(cashFlowType.id) as any).cash_flow_type_target ?? cashFlowType.cash_flow_type_target}
                            onValueChange={(value) => inlineEdit.updateInlineEdit(cashFlowType.id, 'cash_flow_type_target', value)}
                          >
                            <SelectTrigger className="h-8">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="all">Tất cả</SelectItem>
                              <SelectItem value="revenue">Thu</SelectItem>
                              <SelectItem value="expense">Chi</SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <span
                            className="cursor-pointer hover:text-blue-600"
                            onDoubleClick={() => inlineEdit.startInlineEdit(cashFlowType)}
                          >
                            {cashFlowType.cash_flow_type_target === 'all' ? 'Tất cả' :
                              cashFlowType.cash_flow_type_target === 'revenue' ? 'Thu' :
                                cashFlowType.cash_flow_type_target === 'expense' ? 'Chi' :
                                  (cashFlowType.cash_flow_type_target ? String(cashFlowType.cash_flow_type_target) : 'N/A')}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        {new Date(cashFlowType.createdAt).toLocaleDateString('vi-VN')}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleViewDetail(cashFlowType)}
                            title="Xem chi tiết"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          {inlineEdit.editingRowId === cashFlowType.id ? (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => inlineEdit.saveInlineEdit(cashFlowType.id)}
                                disabled={inlineEdit.loading}
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => inlineEdit.cancelInlineEdit(cashFlowType.id)}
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
                                onClick={() => inlineEdit.startInlineEdit(cashFlowType)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => handleDelete(cashFlowType.id)}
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
                      Hiển thị <span className="font-medium text-foreground">{cashFlowTypes.length}</span> trong tổng số <span className="font-medium text-foreground">{total}</span> loại dòng tiền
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

      {/* Create Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Thêm loại dòng tiền mới</DialogTitle>
            <DialogDescription>
              Thêm loại dòng tiền {currentParent ? `vào "${currentParent.name}"` : 'ở cấp gốc'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Tên loại dòng tiền *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Nhập tên loại dòng tiền"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="code">Mã loại dòng tiền *</Label>
              <Input
                id="code"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                placeholder="Nhập mã loại dòng tiền"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="cash_flow_type_target">Mục đích dòng tiền *</Label>
              <Select
                value={formData.cash_flow_type_target}
                onValueChange={(value: 'all' | 'revenue' | 'expense') => setFormData({ ...formData, cash_flow_type_target: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả</SelectItem>
                  <SelectItem value="revenue">Thu</SelectItem>
                  <SelectItem value="expense">Chi</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Parent Selection */}
            <div className="grid gap-2">
              <Label>Loại dòng tiền cha</Label>
              <Select
                value={formData.parentId?.toString() || 'null'}
                onValueChange={(value) => setFormData({ ...formData, parentId: value === 'null' ? null : parseInt(value) })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Chọn loại dòng tiền cha" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="null">Không có (Loại gốc)</SelectItem>
                  {getParentOptions().map((option) => (
                    <SelectItem key={option.id} value={option.id.toString()}>
                      {option.name} ({option.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="text-sm text-muted-foreground">
                {currentParent ? `Mặc định sẽ tạo dưới "${currentParent.name}"` : 'Mặc định sẽ tạo ở cấp gốc'}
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
              disabled={formLoading || !formData.name || !formData.code}
            >
              {formLoading ? 'Đang xử lý...' : 'Tạo mới'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CashFlowTypes;