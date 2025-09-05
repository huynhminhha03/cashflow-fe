import React, { useState, useEffect } from 'react';
import { 
  CurrencyService, 
  Currency
} from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle, 
  AlertDialogTrigger 
} from '../components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../components/ui/dialog';
import { Label } from '../components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import { Badge } from '../components/ui/badge';
import { 
  Pagination, 
  PaginationContent, 
  PaginationEllipsis, 
  PaginationItem, 
  PaginationLink, 
  PaginationNext, 
  PaginationPrevious 
} from '../components/ui/pagination';
import { Edit, Trash2, Plus, Search, Check, X, ChevronUp, ChevronDown } from 'lucide-react';
import { useToast } from '../components/ui/use-toast';
import { useInlineEdit } from '../hooks/useInlineEdit';

const Currencies: React.FC = () => {
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Create dialog state
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [createFormData, setCreateFormData] = useState({
    name: '',
    code: '',
    exchange_value: '1',
    symbol: ''
  });
  const [isCreating, setIsCreating] = useState(false);
  
  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [itemsPerPage] = useState(10);
  
  // Search state
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [sortColumn, setSortColumn] = useState<string>('createdAt');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  
  const { toast } = useToast();

  // Inline edit hook
  const inlineEdit = useInlineEdit<Currency>({
    onUpdate: async (id, data) => {
      return await CurrencyService.update(id, data);
    },
    onSuccess: () => {
      fetchCurrencies();
    }
  });

  const fetchCurrencies = async () => {
    try {
      setLoading(true);
      if (searchTerm) {
        setIsSearching(true);
      }
      
      const params = {
        page: currentPage,
        limit: itemsPerPage,
        ...(searchTerm && { search: searchTerm }),
        sortBy: sortColumn,
        sortOrder: sortDirection,
      };
      
      console.log('Fetching currencies with params:', params); // Debug log
      
      const response = await CurrencyService.getAll(params);
      
      console.log('Currency response:', response); // Debug log
      
      const data = response.data;
      setCurrencies(data.currencies);
      setTotalPages(data.total_pages);
      setTotalItems(data.total);
    } catch (error) {
      console.error('Error fetching currencies:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách tiền tệ",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setIsSearching(false);
    }
  };

  useEffect(() => {
    fetchCurrencies();
  }, [currentPage]);

  // Debounce search effect
  useEffect(() => {
    if (searchTerm === '') {
      setCurrentPage(1);
      fetchCurrencies();
      return;
    }

    const timer = setTimeout(() => {
      setCurrentPage(1); // Reset to first page when searching
      fetchCurrencies();
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Fetch currencies when sort changes
  useEffect(() => {
    fetchCurrencies();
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

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    // Debounce logic will handle the actual search
  };

  const handleDelete = async (id: number) => {
    try {
      await CurrencyService.delete(id);
      toast({
        title: "Thành công",
        description: "Xóa tiền tệ thành công",
      });
      fetchCurrencies();
    } catch (error) {
      console.error('Error deleting currency:', error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa tiền tệ",
        variant: "destructive",
      });
    }
  };

  const handleCreateCurrency = async () => {
    try {
      setIsCreating(true);
      
      // Validate form
      if (!createFormData.name.trim() || !createFormData.code.trim() || !createFormData.symbol.trim()) {
        toast({
          title: "Lỗi",
          description: "Vui lòng điền đầy đủ thông tin",
          variant: "destructive",
        });
        return;
      }

      if (parseFloat(createFormData.exchange_value) <= 0) {
        toast({
          title: "Lỗi",
          description: "Tỷ giá phải lớn hơn 0",
          variant: "destructive",
        });
        return;
      }

      const response = await CurrencyService.create(createFormData);
      
      if (response.success) {
        toast({
          title: "Thành công",
          description: "Tạo tiền tệ thành công",
        });
        
        // Reset form and close dialog
        setCreateFormData({
          name: '',
          code: '',
          exchange_value: '1',
          symbol: ''
        });
        setIsCreateDialogOpen(false);
        
        // Refresh the list
        fetchCurrencies();
      }
    } catch (error) {
      console.error('Error creating currency:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tạo tiền tệ",
        variant: "destructive",
      });
    } finally {
      setIsCreating(false);
    }
  };

  const resetCreateForm = () => {
    setCreateFormData({
      name: '',
      code: '',
      exchange_value: '1',
      symbol: ''
    });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN');
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Quản lý Tiền tệ</h1>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetCreateForm}>
              <Plus className="w-4 h-4 mr-2" />
              Thêm tiền tệ
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Thêm tiền tệ mới</DialogTitle>
              <DialogDescription>
                Nhập thông tin cho tiền tệ mới. Tất cả các trường đều bắt buộc.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="name" className="text-right">
                  Tên tiền tệ
                </Label>
                <Input
                  id="name"
                  value={createFormData.name}
                  onChange={(e) => setCreateFormData(prev => ({ ...prev, name: e.target.value }))}
                  className="col-span-3"
                  placeholder="Ví dụ: Đồng Việt Nam"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="code" className="text-right">
                  Mã tiền tệ
                </Label>
                <Input
                  id="code"
                  value={createFormData.code}
                  onChange={(e) => setCreateFormData(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                  className="col-span-3"
                  placeholder="Ví dụ: VND"
                  maxLength={3}
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="exchange_value" className="text-right">
                  Tỷ giá
                </Label>
                <Input
                  id="exchange_value"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={createFormData.exchange_value}
                  onChange={(e) => setCreateFormData(prev => ({ ...prev, exchange_value: e.target.value }))}
                  className="col-span-3"
                  placeholder="1.0"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="symbol" className="text-right">
                  Ký hiệu
                </Label>
                <Input
                  id="symbol"
                  value={createFormData.symbol}
                  onChange={(e) => setCreateFormData(prev => ({ ...prev, symbol: e.target.value }))}
                  className="col-span-3"
                  placeholder="Ví dụ: ₫"
                  maxLength={5}
                />
              </div>
            </div>
            <DialogFooter>
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setIsCreateDialogOpen(false)}
                disabled={isCreating}
              >
                Hủy
              </Button>
              <Button 
                type="button" 
                onClick={handleCreateCurrency}
                disabled={isCreating}
              >
                {isCreating ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Đang tạo...
                  </>
                ) : (
                  'Tạo tiền tệ'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search and filters */}
      <Card>
        <CardHeader>
          <CardTitle>Tìm kiếm và Lọc</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-2">
            <Search className="w-4 h-4 text-gray-500" />
            <Input
              placeholder="Tìm kiếm theo tên hoặc mã tiền tệ..."
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
              className="max-w-md"
            />
            {isSearching && (
              <div className="flex items-center text-sm text-gray-500">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-900 mr-2"></div>
                Đang tìm kiếm...
              </div>
            )}
          </div>
          <div className="mt-2">
            <p className="text-sm text-gray-500">
              💡 Bạn có thể tìm kiếm theo tên tiền tệ (Đồng Việt Nam) hoặc mã tiền tệ (VND)
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Currencies table */}
      <Card>
        <CardHeader>
          <CardTitle>
            {searchTerm ? 
              `Kết quả tìm kiếm "${searchTerm}"` : 
              `Danh sách Tiền tệ`
            }
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-4">Đang tải...</div>
          ) : currencies.length === 0 ? (
            <div className="text-center py-4 text-gray-500">
              {searchTerm ? 
                `Không tìm thấy tiền tệ nào với từ khóa "${searchTerm}"` : 
                "Không có tiền tệ nào được tìm thấy"
              }
            </div>
          ) : (
            <div className="border rounded-md overflow-hidden">
              <Table className="min-w-[900px]" style={{ tableLayout: 'fixed' }}>
                <colgroup>
                  <col style={{ width: '180px' }} />
                  <col style={{ width: '100px' }} />
                  <col style={{ width: '120px' }} />
                  <col style={{ width: '100px' }} />
                  <col style={{ width: '120px' }} />
                  <col style={{ width: '120px' }} />
                </colgroup>
                <TableHeader className="bg-background shadow-sm">
                  <TableRow>
                    <TableHead 
                      className="min-w-[120px] cursor-pointer hover:bg-muted/50 transition-colors group"
                      onClick={() => handleSort('name')}
                    >
                      <div className="flex items-center gap-2">
                        Tên tiền tệ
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
                      className="min-w-[120px] cursor-pointer hover:bg-muted/50 transition-colors group"
                      onClick={() => handleSort('exchange_value')}
                    >
                      <div className="flex items-center gap-2">
                        Tỷ giá
                        {getSortIcon('exchange_value')}
                      </div>
                    </TableHead>
                    <TableHead 
                      className="min-w-[100px] cursor-pointer hover:bg-muted/50 transition-colors group"
                      onClick={() => handleSort('symbol')}
                    >
                      <div className="flex items-center gap-2">
                        Ký hiệu
                        {getSortIcon('symbol')}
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
                <Table className="min-w-[900px]" style={{ tableLayout: 'fixed' }}>
                  <colgroup>
                    <col style={{ width: '180px' }} />
                    <col style={{ width: '100px' }} />
                    <col style={{ width: '120px' }} />
                    <col style={{ width: '100px' }} />
                    <col style={{ width: '120px' }} />
                    <col style={{ width: '120px' }} />
                  </colgroup>
                  <TableBody>
                  {currencies.map((currency) => {
                    const isEditing = inlineEdit.editingRowId === currency.id;
                    const rowEdits = inlineEdit.getRowEdits(currency.id) as any;
                    
                    return (
                      <TableRow key={currency.id}>
                        <TableCell className="font-medium">
                          {isEditing ? (
                            <Input
                              value={rowEdits?.name ?? currency.name}
                              onChange={(e) => inlineEdit.updateInlineEdit(currency.id, 'name', e.target.value)}
                              className="h-8"
                            />
                          ) : (
                            <span onDoubleClick={() => inlineEdit.startInlineEdit(currency)}>{currency.name}</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {isEditing ? (
                            <Input
                              value={rowEdits?.code ?? currency.code}
                              onChange={(e) => inlineEdit.updateInlineEdit(currency.id, 'code', e.target.value)}
                              className="h-8"
                            />
                          ) : (
                            <Badge variant="secondary" onDoubleClick={() => inlineEdit.startInlineEdit(currency)} className="cursor-pointer">{currency.code}</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-sm">
                          {isEditing ? (
                            <Input
                              type="number"
                              step="0.01"
                              value={rowEdits?.exchange_value ?? currency.exchange_value}
                              onChange={(e) => inlineEdit.updateInlineEdit(currency.id, 'exchange_value', parseFloat(e.target.value) || 0)}
                              className="h-8"
                            />
                          ) : (
                            <span onDoubleClick={() => inlineEdit.startInlineEdit(currency)}>{currency.exchange_value}</span>
                          )}
                        </TableCell>
                        <TableCell className="text-lg">
                          {isEditing ? (
                            <Input
                              value={rowEdits?.symbol ?? currency.symbol}
                              onChange={(e) => inlineEdit.updateInlineEdit(currency.id, 'symbol', e.target.value)}
                              className="h-8"
                            />
                          ) : (
                            <span onDoubleClick={() => inlineEdit.startInlineEdit(currency)}>{currency.symbol}</span>
                          )}
                        </TableCell>
                       
                        <TableCell>{formatDate(currency.createdAt)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end space-x-2">
                            {isEditing ? (
                              <>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => inlineEdit.saveInlineEdit(currency.id)}
                                >
                                  <Check className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => inlineEdit.cancelInlineEdit(currency.id)}
                                >
                                  <X className="w-4 h-4" />
                                </Button>
                              </>
                            ) : (
                              <>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => inlineEdit.startInlineEdit(currency)}
                                >
                                  <Edit className="w-4 h-4" />
                                </Button>
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button variant="outline" size="sm">
                                      <Trash2 className="w-4 h-4" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Xác nhận xóa</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        Bạn có chắc chắn muốn xóa tiền tệ "{currency.name}"? 
                                        Hành động này không thể hoàn tác.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Hủy</AlertDialogCancel>
                                      <AlertDialogAction 
                                        onClick={() => handleDelete(currency.id)}
                                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                      >
                                        Xóa
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-6">
                  <Pagination>
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious 
                          onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                          className={currentPage === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                        />
                      </PaginationItem>
                      
                      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        const pageNumber = i + 1;
                        return (
                          <PaginationItem key={pageNumber}>
                            <PaginationLink
                              onClick={() => setCurrentPage(pageNumber)}
                              isActive={currentPage === pageNumber}
                              className="cursor-pointer"
                            >
                              {pageNumber}
                            </PaginationLink>
                          </PaginationItem>
                        );
                      })}
                      
                      {totalPages > 5 && (
                        <PaginationItem>
                          <PaginationEllipsis />
                        </PaginationItem>
                      )}
                      
                      <PaginationItem>
                        <PaginationNext 
                          onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                          className={currentPage === totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                        />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                </div>
              )}
            

            </div>
          </div>

          )}

       </CardContent>
      </Card>
    </div>
  );
};

export default Currencies;
