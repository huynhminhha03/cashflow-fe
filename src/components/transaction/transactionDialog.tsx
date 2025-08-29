import React from 'react';
import { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, Receipt, Filter, Calendar, Eye } from 'lucide-react';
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
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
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
import { Textarea } from '@/components/ui/textarea';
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
    TransactionService,
    CashFlowService,
    CashFlowTypeService,
    BudgetService,
    BudgetTypeService,
    DepartmentService,
    CurrencyService,
    PeriodService,
    type Transaction,
    type CashFlow,
    type Budget,
    type BudgetType,
    type Department,
    type Currency
} from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { useLocation, useNavigate } from 'react-router-dom';

interface TransactionDialogProps {
    trigger?: React.ReactNode;
    // optional controlled open state
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    // allow passing initial filters/search/page when opened from other pages
    initialFilters?: Partial<{
        start_date: string;
        end_date: string;
        cash_flow_id: string;
        budget_id: string;
        deparment_id: string;
        cash_flow_type_id: string;
        budget_type_id: string;
        limit: string;
        period_id: string;
        is_paid: string;
        have_documents: string;
        is_revenue: string;
        amount_min: string;
        amount_max: string;
        currency_id: string;
    }>;
    initialSearch?: string;
    initialPage?: number;
}

const TransactionDialog = ({ trigger, open: openProp, onOpenChange, initialFilters, initialSearch, initialPage }: TransactionDialogProps) => {
    const [openDialog, setOpenDialog] = useState(false);
    const location = useLocation();
    const navigate = useNavigate();
    const [totalAmount, setTotalAmount] = useState(0);
    const [periods, setPeriods] = useState([]);
    const [filterPeriodSearch, setFilterPeriodSearch] = useState('');
    const [viewingTransaction, setViewingTransaction] = useState<Transaction | null>(null);
    const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [cashFlows, setCashFlows] = useState<CashFlow[]>([]);
    const [cashFlowTypes, setCashFlowTypes] = useState<any[]>([]);
    const [budgets, setBudgets] = useState<Budget[]>([]);
    const [budgetTypes, setBudgetTypes] = useState<BudgetType[]>([]);
    const [departments, setDepartments] = useState<Department[]>([]);
    const [loading, setLoading] = useState(true);
    const [currencies, setCurrencies] = useState<Currency[]>([]);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

    const defaultFilters = {
        start_date: '',
        end_date: '',
        cash_flow_id: 'all',
        budget_id: 'all',
        deparment_id: 'all',
        cash_flow_type_id: 'all',
        budget_type_id: 'all',
        limit: '',
        period_id: 'all',
        is_paid: 'all',
        have_documents: 'all',
        is_revenue: 'all',
        amount_min: '',
        amount_max: '',
        currency_id: 'all',
    };

    const [filters, setFilters] = useState(defaultFilters);
    const [formData, setFormData] = useState({
        cash_flow_id: '',
        budget_id: '',
        currency_id: '',
        partner_info: '',
        description: '',
        foreign_currency: '',
        exchange_value: '',
        amount: '',
        transaction_day: '',
        is_paid: 'true',
        have_documents: 'false',
    });

    // UI states
    const [currencySearch, setCurrencySearch] = useState('');
    const [openCashFlowPopover, setOpenCashFlowPopover] = useState(false);
    const [openBudgetPopover, setOpenBudgetPopover] = useState(false);
    const [openFilterCashFlowPopover, setOpenFilterCashFlowPopover] = useState(false);
    const [openFilterBudgetPopover, setOpenFilterBudgetPopover] = useState(false);
    const [cashFlowSearch, setCashFlowSearch] = useState('');
    const [budgetSearch, setBudgetSearch] = useState('');
    const [filterCashFlowSearch, setFilterCashFlowSearch] = useState('');
    const [filterBudgetSearch, setFilterBudgetSearch] = useState('');
    const [filterBudgetTypeSearch, setFilterBudgetTypeSearch] = useState('');
    const [filterDepartmentSearch, setFilterDepartmentSearch] = useState('');
    const { toast } = useToast();

    // SIMPLE CONTROLLED OPEN STATE
    useEffect(() => {
        if (typeof openProp === 'boolean') {
            console.log('Dialog open changed to:', openProp);
            setOpenDialog(openProp);
        }
    }, [openProp]);

    const handleOpenChange = (val: boolean) => {
        setOpenDialog(val);
        if (onOpenChange) onOpenChange(val);
    };

    // SIMPLE FILTER APPLICATION
    useEffect(() => {
        console.log('=== FILTER APPLICATION EFFECT ===');
        console.log('initialFilters:', initialFilters);
        console.log('openDialog:', openDialog);

        if (!openDialog) return; // Only apply when dialog is open

        // Apply initialFilters if provided
        if (initialFilters && Object.keys(initialFilters).length > 0) {
            console.log('Applying initialFilters:', initialFilters);
            const newFilters = { ...defaultFilters };
            Object.entries(initialFilters).forEach(([key, value]) => {
                if (value !== undefined && value !== null && value !== '') {
                    (newFilters as any)[key] = String(value);
                    console.log(`Applied filter ${key}: ${value}`);
                }
            });
            setFilters(newFilters);
        }

        // Apply initialSearch and initialPage
        if (initialSearch !== undefined) {
            console.log('Setting search:', initialSearch);
            setSearch(String(initialSearch));
        }
        if (initialPage !== undefined && !isNaN(Number(initialPage))) {
            console.log('Setting page:', initialPage);
            setPage(Number(initialPage));
        }

        console.log('=== FILTER APPLICATION COMPLETE ===');
    }, [openDialog, initialFilters, initialSearch, initialPage]);

    // FETCH TRANSACTIONS
    const fetchTransactions = async () => {
        try {
            console.log('=== FETCHING TRANSACTIONS ===');
            console.log('Current filters:', filters);
            console.log('Current search:', search);
            console.log('Current page:', page);
            console.log('Current itemsPerPage:', itemsPerPage);

            setLoading(true);
            const params: any = {
                page,
                limit: itemsPerPage,
                search: search || undefined,
            };

            console.log('Base params before filters:', params);

            // Add filters to params
            Object.entries(filters).forEach(([key, value]) => {
                if (value && value !== 'all' && value !== '' && key !== 'limit') { // Skip 'limit' field to avoid conflict with pagination limit
                    if (key.includes('_id') || key === 'period_id') {
                        params[key] = parseInt(String(value));
                    } else if (key === 'is_paid' || key === 'have_documents' || key === 'is_revenue') {
                        if (value !== 'all') params[key] = value === 'true';
                    } else if (key === 'amount_min' || key === 'amount_max') {
                        params[key] = parseFloat(String(value));
                    } else {
                        params[key] = value;
                    }
                    console.log(`Added param ${key}:`, params[key]);
                }
            });

            console.log('Final API params:', params);
            console.log('*** LIMIT PARAMETER IS:', params.limit, typeof params.limit);

            const response = await TransactionService.getAll(params);
            console.log('API Response:', response);

            if (response.success) {
                const transactionData = response.data.transactions || response.data.transaction;
                const transactionArray = Array.isArray(transactionData) ? transactionData : [];
                console.log('Number of transactions returned:', transactionArray.length);
                setTransactions(transactionArray);

                if ('totalAmount' in response.data && typeof response.data.totalAmount === 'number') {
                    setTotalAmount(response.data.totalAmount);
                } else {
                    setTotalAmount(0);
                }

                const pagination = response.data.pagination;
                if (pagination && typeof pagination === 'object') {
                    if ('totalItems' in pagination) {
                        setTotal(pagination.totalItems);
                        setTotalPages(Math.ceil(pagination.totalItems / itemsPerPage));
                    }
                } else {
                    setTotal(0);
                    setTotalPages(0);
                }
            }
        } catch (error) {
            console.error('Error fetching transactions:', error);
            toast({
                title: "Lỗi",
                description: "Không thể tải danh sách giao dịch",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    // TRIGGER FETCH WHEN NEEDED
    useEffect(() => {
        if (openDialog) {
            console.log('Dialog opened, fetching transactions');
            fetchTransactions();
        }
    }, [openDialog, filters, search, page, itemsPerPage]);

    // Update totalPages when itemsPerPage changes
    useEffect(() => {
        if (total > 0) {
            setTotalPages(Math.ceil(total / itemsPerPage));
        }
    }, [total, itemsPerPage]);

    // Fetch reference data once
    useEffect(() => {
        const fetchReferenceData = async () => {
            try {
                const [
                    cashFlowsRes,
                    cashFlowTypesRes,
                    budgetsRes,
                    budgetTypesRes,
                    departmentsRes,
                    currenciesRes,
                    periodsRes
                ] = await Promise.all([
                    CashFlowService.getAll({ limit: 1000 }),
                    CashFlowTypeService.getAll({ limit: 1000 }),
                    BudgetService.getAll({ limit: 1000 }),
                    BudgetTypeService.getAll({ limit: 1000 }),
                    DepartmentService.getAll({ limit: 1000 }),
                    CurrencyService.getAll({ limit: 1000 }),
                    PeriodService.getAll({ limit: 1000 })
                ]);

                if (cashFlowsRes.success && Array.isArray(cashFlowsRes.data.cashFlows)) setCashFlows(cashFlowsRes.data.cashFlows);
                if (cashFlowTypesRes.success && Array.isArray(cashFlowTypesRes.data.cashFlowTypes)) setCashFlowTypes(cashFlowTypesRes.data.cashFlowTypes);
                if (budgetsRes.success && Array.isArray(budgetsRes.data.budgets)) setBudgets(budgetsRes.data.budgets);
                if (budgetTypesRes.success && Array.isArray(budgetTypesRes.data.budgetTypes)) setBudgetTypes(budgetTypesRes.data.budgetTypes);
                if (departmentsRes.success && Array.isArray(departmentsRes.data.departments)) setDepartments(departmentsRes.data.departments);
                if (currenciesRes.success && Array.isArray(currenciesRes.data.currencies)) setCurrencies(currenciesRes.data.currencies);
                if (periodsRes.success && Array.isArray(periodsRes.data.periods)) setPeriods(periodsRes.data.periods);
            } catch (error) {
                console.error('Error fetching reference data:', error);
            }
        };

        fetchReferenceData();
    }, []);

    // Helper functions
    const formatCurrency = (amount: string | number) => {
        const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND',
        }).format(numAmount);
    };

    const clearFilters = () => {
        setFilters(defaultFilters);
        setSearch('');
        setPage(1);
    };

    const handlePageChange = (newPage: number) => {
        if (newPage >= 1 && newPage <= totalPages) {
            setPage(newPage);
        }
    };

    return (
        <Dialog open={openDialog} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
                {trigger}
            </DialogTrigger>

            <DialogContent className="w-[90vw] max-w-[1200px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        <VisuallyHidden>Quản lý giao dịch</VisuallyHidden>
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-4">
                    {/* Search and filters
                    <div className="flex gap-4 items-center">
                        <div className="flex-1">
                            <Input
                                placeholder="Tìm kiếm giao dịch..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                        <Button
                            variant="outline"
                            onClick={clearFilters}
                        >
                            Xóa bộ lọc
                        </Button>
                    </div> */}

                    {/* Total amount */}
                    <div className="flex items-center justify-between w-full">
                        {totalAmount && (
                            <div className="p-3 bg-green-50 rounded-lg">
                                <p className="text-sm font-medium text-green-800">
                                    Tổng tiền: {formatCurrency(totalAmount)}
                                </p>
                            </div>
                        )}
                        <div className="flex items-center">
                            <Button
                                variant="outline"
                                size="sm"
                                className="ml-2"
                                onClick={() => {
                                    // Build query string from current filters
                                    const params = new URLSearchParams();
                                    Object.entries(filters).forEach(([key, value]) => {
                                        if (value && value !== 'all' && value !== '') {
                                            params.set(key, value);
                                        }
                                    });
                                    if (search) params.set('search', search);
                                    if (page) params.set('page', String(page));
                                    navigate(`/transactions?${params.toString()}`);
                                }}
                            >
                                Xem chi tiết
                            </Button>
                        </div>
                    </div>

                    {/* Transactions table */}
                    <div className="border rounded-lg">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Mô tả</TableHead>
                                    <TableHead>Số tiền</TableHead>
                                    <TableHead>Ngày giao dịch</TableHead>
                                    <TableHead>Trạng thái</TableHead>

                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loading ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center py-8">
                                            Đang tải...
                                        </TableCell>
                                    </TableRow>
                                ) : transactions.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center py-8">
                                            Không có dữ liệu
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    transactions.map((transaction) => (
                                        <TableRow key={transaction.id}>
                                            <TableCell>
                                                <div>
                                                    <p className="font-medium">{transaction.description || 'Không có mô tả'}</p>
                                                    <p className="text-sm text-muted-foreground">
                                                        {transaction.partner_info}
                                                    </p>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <span className={`font-medium ${parseFloat(transaction.amount || '0') >= 0 ? 'text-green-600' : 'text-red-600'
                                                    }`}>
                                                    {formatCurrency(transaction.amount || 0)}
                                                </span>
                                            </TableCell>
                                            <TableCell>{transaction.transaction_day}</TableCell>
                                            <TableCell>
                                                <span className={`px-2 py-1 rounded-full text-xs ${transaction.is_paid ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                                                    }`}>
                                                    {transaction.is_paid ? 'Đã thanh toán' : 'Chưa thanh toán'}
                                                </span>
                                            </TableCell>

                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>

                    {/* Pagination */}
                    <div className="flex flex-col items-center gap-3">
                        <div className="flex items-center gap-2">
                            <span className="text-sm text-muted-foreground">Số giao dịch hiển thị:</span>
                            <Input
                                className="w-20"
                                value={String(itemsPerPage)}
                                onChange={(e) => {
                                    const raw = e.target.value.replace(/[^0-9]/g, '');
                                    const newLimit = raw === '' ? 10 : parseInt(raw);
                                    setItemsPerPage(newLimit);
                                    setPage(1); // Reset to page 1 when changing limit
                                }}
                                inputMode="numeric"
                            />
                        </div>

                        {totalPages > 1 && (
                            <Pagination>
                                <PaginationContent>
                                    <PaginationItem>
                                        <PaginationPrevious
                                            href="#"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                if (page > 1) handlePageChange(page - 1);
                                            }}
                                            className={page <= 1 ? 'pointer-events-none opacity-50' : ''}
                                        />
                                    </PaginationItem>

                                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                        const pageNum = Math.max(1, page - 2) + i;
                                        if (pageNum > totalPages) return null;
                                        return (
                                            <PaginationItem key={pageNum}>
                                                <PaginationLink
                                                    href="#"
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        handlePageChange(pageNum);
                                                    }}
                                                    isActive={pageNum === page}
                                                >
                                                    {pageNum}
                                                </PaginationLink>
                                            </PaginationItem>
                                        );
                                    })}

                                    <PaginationItem>
                                        <PaginationNext
                                            href="#"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                if (page < totalPages) handlePageChange(page + 1);
                                            }}
                                            className={page >= totalPages ? 'pointer-events-none opacity-50' : ''}
                                        />
                                    </PaginationItem>
                                </PaginationContent>
                            </Pagination>
                        )}
                    </div>

                    {/* Summary */}
                    <div className="text-sm text-muted-foreground text-center">
                        Hiển thị {Math.min((page - 1) * itemsPerPage + 1, total)} - {Math.min(page * itemsPerPage, total)} / {total} giao dịch
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default TransactionDialog;
