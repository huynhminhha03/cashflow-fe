import { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, CreditCard } from 'lucide-react';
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
import { BudgetTypeService, type BudgetType } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

const BudgetTypes = () => {
  const [budgetTypes, setBudgetTypes] = useState<BudgetType[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingBudgetType, setEditingBudgetType] = useState<BudgetType | null>(null);
  const [formData, setFormData] = useState({
    name: '',
  });
  const { toast } = useToast();

  const fetchBudgetTypes = async () => {
    try {
      setLoading(true);
      const response = await BudgetTypeService.getAll({
        page,
        limit: itemsPerPage,
        search: search || undefined,
      });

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
          if ('itemsPerPage' in pagination) {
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

  useEffect(() => {
    fetchBudgetTypes();
  }, [page]);

  // Debounce search effect
  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1); // Reset to first page when searching
      fetchBudgetTypes();
    }, 500);

    return () => clearTimeout(timer);
  }, [search]);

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
      setFormData({ name: '' });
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
    setFormData({ name: budgetType.name });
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

  const resetForm = () => {
    setEditingBudgetType(null);
    setFormData({ name: '' });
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
                  <TableHead>Tên loại ngân sách</TableHead>
                  <TableHead>Ngày tạo</TableHead>
                  <TableHead>Ngày cập nhật</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {budgetTypes.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8">
                      <div className="flex flex-col items-center gap-2">
                        <CreditCard className="h-8 w-8 text-muted-foreground" />
                        <p className="text-muted-foreground">Không có loại ngân sách nào</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  budgetTypes.map((budgetType) => (
                    <TableRow key={budgetType.id}>
                      <TableCell className="font-medium">{budgetType.name}</TableCell>
                      <TableCell>
                        {new Date(budgetType.createdAt).toLocaleDateString('vi-VN')}
                      </TableCell>
                      <TableCell>
                        {new Date(budgetType.updatedAt).toLocaleDateString('vi-VN')}
                      </TableCell>
                      <TableCell className="text-right">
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
                    Hiển thị <span className="font-medium text-foreground">{budgetTypes.length}</span> trong tổng số <span className="font-medium text-foreground">{total}</span> loại ngân sách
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