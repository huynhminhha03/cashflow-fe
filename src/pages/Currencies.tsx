import React, { useState, useEffect } from 'react';
import { 
  CurrencyService, 
  Currency, 
  CreateCurrencyRequest, 
  UpdateCurrencyRequest 
} from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '../components/ui/dialog';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import { Badge } from '../components/ui/badge';
import { Switch } from '../components/ui/switch';
import { 
  Pagination, 
  PaginationContent, 
  PaginationEllipsis, 
  PaginationItem, 
  PaginationLink, 
  PaginationNext, 
  PaginationPrevious 
} from '../components/ui/pagination';
import { Edit, Trash2, Plus, Search } from 'lucide-react';
import { useToast } from '../components/ui/use-toast';

const Currencies: React.FC = () => {
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCurrency, setEditingCurrency] = useState<Currency | null>(null);
  
  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [itemsPerPage] = useState(10);
  
  // Search state
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  
  // Form states
  const [formData, setFormData] = useState<CreateCurrencyRequest>({
    name: '',
    code: '',
    symbol: '',
    exchange_value: ''
  });
  
  const { toast } = useToast();

  const fetchCurrencies = async () => {
    try {
      setLoading(true);
      if (searchTerm) {
        setIsSearching(true);
      }
      
      const params = {
        page: currentPage,
        limit: itemsPerPage,
        ...(searchTerm && { search: searchTerm })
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

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    // Debounce logic will handle the actual search
  };

  const resetForm = () => {
    setFormData({
      name: '',
      code: '',
      symbol: '',
      exchange_value: '',
      is_default: false
    });
    setEditingCurrency(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      if (editingCurrency) {
        // Update existing currency
        await CurrencyService.update(editingCurrency.id, formData);
        toast({
          title: "Thành công",
          description: "Cập nhật tiền tệ thành công",
        });
      } else {
        // Create new currency
        await CurrencyService.create(formData);
        toast({
          title: "Thành công",
          description: "Tạo tiền tệ mới thành công",
        });
      }
      
      setIsDialogOpen(false);
      resetForm();
      fetchCurrencies();
    } catch (error) {
      console.error('Error saving currency:', error);
      toast({
        title: "Lỗi",
        description: editingCurrency ? "Không thể cập nhật tiền tệ" : "Không thể tạo tiền tệ mới",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (currency: Currency) => {
    setEditingCurrency(currency);
    setFormData({
      name: currency.name,
      code: currency.code,
      symbol: currency.symbol,
      exchange_value: currency.exchange_value
    });
    setIsDialogOpen(true);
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN');
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Quản lý Tiền tệ</h1>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => resetForm()}>
              <Plus className="w-4 h-4 mr-2" />
              Thêm tiền tệ
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingCurrency ? 'Chỉnh sửa tiền tệ' : 'Thêm tiền tệ mới'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="name">Tên tiền tệ *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ví dụ: Đồng Việt Nam"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="code">Mã tiền tệ *</Label>
                <Input
                  id="code"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  placeholder="Ví dụ: VND"
                  required
                  maxLength={3}
                />
              </div>
              <div>
                <Label htmlFor="exchange_value">Tỷ giá *</Label>
                <Input
                  id="exchange_value"
                  type="number"
                  step="any"
                  value={formData.exchange_value}
                  onChange={(e) => setFormData({ ...formData, exchange_value: e.target.value })}
                  placeholder="Ví dụ: 1.00"
                  required
                />
              </div>
              <div>
                <Label htmlFor="symbol">Ký hiệu *</Label>
                <Input
                  id="symbol"
                  value={formData.symbol}
                  onChange={(e) => setFormData({ ...formData, symbol: e.target.value })}
                  placeholder="Ví dụ: ₫"
                  required
                />
              </div>
              
              <div className="flex justify-end space-x-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsDialogOpen(false)}
                >
                  Hủy
                </Button>
                <Button type="submit">
                  {editingCurrency ? 'Cập nhật' : 'Tạo mới'}
                </Button>
              </div>
            </form>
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
                    <TableHead className="min-w-[120px]">Tên tiền tệ</TableHead>
                    <TableHead className="min-w-[100px]">Mã</TableHead>
                    <TableHead className="min-w-[120px]">Tỷ giá</TableHead>
                    <TableHead className="min-w-[100px]">Ký hiệu</TableHead>
                    <TableHead className="min-w-[120px]">Ngày tạo</TableHead>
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
                  {currencies.map((currency) => (
                    <TableRow key={currency.id}>
                      <TableCell className="font-medium">{currency.name}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{currency.code}</Badge>
                      </TableCell>
                      <TableCell className="text-sm">{currency.exchange_value}</TableCell>
                      <TableCell className="text-lg">{currency.symbol}</TableCell>
                     
                      <TableCell>{formatDate(currency.createdAt)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEdit(currency)}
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
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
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
