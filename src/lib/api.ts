import { AuthService } from './auth';

const API_BASE_URL = import.meta.env.VITE_PUBLIC_URL;

class ApiClient {
  private baseURL: string;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...AuthService.getAuthHeaders(),
      ...options.headers,
    };

    const config: RequestInit = {
      ...options,
      headers,
    };

    const response = await fetch(url, config);

    if (!response.ok) {
      // Handle 401 Unauthorized: remove token and reload page
      if (response.status === 401 && AuthService.getToken && AuthService.getToken()) {
        if (AuthService.logout) {
          AuthService.logout();
        }
        window.location.reload();
        throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
      }
      const error = await response.json().catch(() => ({
        message: 'Đã xảy ra lỗi không xác định',
      }));
      throw new Error(error.message || `HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  async get<T>(endpoint: string, params?: Record<string, any>): Promise<T> {
    let cleanParams: Record<string, any> = {};
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          cleanParams[key] = value;
        }
      });
    }
    const url = Object.keys(cleanParams).length > 0 ? `${endpoint}?${new URLSearchParams(cleanParams)}` : endpoint;
    return this.request<T>(url);
  }

  /**
   * Fetch a binary response (Blob) and return both blob and headers.
   */
  async getBlob(endpoint: string, params?: Record<string, any>): Promise<{ blob: Blob; headers: Headers }> {
    let cleanParams: Record<string, any> = {};
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          cleanParams[key] = value;
        }
      });
    }
    const url = Object.keys(cleanParams).length > 0 ? `${endpoint}?${new URLSearchParams(cleanParams)}` : endpoint;
    const fullUrl = url.startsWith('http') || endpoint.startsWith('http') ? (url.startsWith('http') ? url : `${endpoint}`) : `${this.baseURL}${url}`;
    const headers = {
      ...AuthService.getAuthHeaders(),
    } as Record<string, string>;
    const response = await fetch(fullUrl, { headers });
    if (!response.ok) {
      // Try to parse JSON error and include URL/status for easier debugging
      const text = await response.text().catch(() => '');
      try {
        const err = JSON.parse(text);
        throw new Error(`${fullUrl} -> ${err.message || `HTTP error: ${response.status}`}`);
      } catch {
        throw new Error(`${fullUrl} -> ${text || `HTTP error: ${response.status}`}`);
      }
    }
    const blob = await response.blob();
    return { blob, headers: response.headers };
  }

  /**
   * POST a FormData and return binary response (blob) plus headers.
   * Useful for file upload endpoints that may return either JSON (error/result)
   * or a file (report) as binary.
   */
  async postFormDataBlob(endpoint: string, formData: FormData): Promise<{ blob: Blob; headers: Headers }> {
    const fullUrl = endpoint.startsWith('http') ? endpoint : `${this.baseURL}${endpoint}`;
    const headers = {
      // Don't set Content-Type; browser will set multipart/form-data boundary
      ...AuthService.getAuthHeaders(),
    } as Record<string, string>;
    const response = await fetch(fullUrl, { method: 'POST', body: formData, headers });
    if (!response.ok) {
      const text = await response.text().catch(() => '');
      try {
        const err = JSON.parse(text);
        throw new Error(`${fullUrl} -> ${err.message || `HTTP error: ${response.status}`}`);
      } catch {
        throw new Error(`${fullUrl} -> ${text || `HTTP error: ${response.status}`}`);
      }
    }
    const blob = await response.blob();
    return { blob, headers: response.headers };
  }

  /**
   * Best-effort: attempt to send a GET request with a body using XMLHttpRequest.
   * Note: Browsers/proxies often ignore/strip bodies on GET; this is a fallback for APIs that
   * are reachable from tools like Postman but not from standard fetch.
   */
  async sendGetWithBody(endpoint: string, formData: FormData): Promise<{ blob: Blob; headers: Headers }> {
    const fullUrl = `${this.baseURL}${endpoint}`;
    const authHeaders = AuthService.getAuthHeaders() || {};

    return new Promise((resolve, reject) => {
      try {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', fullUrl, true);
        // set auth headers
        Object.entries(authHeaders).forEach(([k, v]) => {
          try { xhr.setRequestHeader(k, String(v)); } catch { /* ignore */ }
        });
        xhr.responseType = 'blob';
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            // build Headers from raw response headers
            const raw = xhr.getAllResponseHeaders();
            const headers = new Headers();
            raw.split('\r\n').forEach(line => {
              const idx = line.indexOf(':');
              if (idx > 0) {
                const name = line.slice(0, idx).trim();
                const value = line.slice(idx + 1).trim();
                headers.append(name, value);
              }
            });
            resolve({ blob: xhr.response, headers });
          } else {
            const reader = new FileReader();
            reader.onload = () => {
              const text = String(reader.result || '');
              reject(new Error(`${fullUrl} -> ${xhr.status} ${xhr.statusText}: ${text}`));
            };
            reader.onerror = () => reject(new Error(`${fullUrl} -> ${xhr.status} ${xhr.statusText}`));
            try { reader.readAsText(xhr.response); } catch { reject(new Error(`${fullUrl} -> ${xhr.status} ${xhr.statusText}`)); }
          }
        };
        xhr.onerror = () => reject(new Error(`${fullUrl} -> Network error`));
        // Send formData as body (non-standard for GET). May be ignored by some browsers/servers.
        xhr.send(formData as any);
      } catch (err) {
        reject(err);
      }
    });
  }

  async post<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async put<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'DELETE',
    });
  }
}

export const apiClient = new ApiClient(API_BASE_URL);

// API Types
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: {
    [key: string]: T[] | {
      currentPage: number;
      totalPages: number;
      totalItems: number;
      itemsPerPage: number;
    };
  };
}

// Entity Types
export interface Department {
  id: number;
  name: string;
  code_department: string;
  composite_code: string;
  address: string;
  address_code: string;
  createdAt: string;
  updatedAt: string;
  CashFlows?: CashFlow[];
}

export interface BudgetType {
  id: number;
  name: string;
  createdAt: string;
  updatedAt: string;
  Budgets?: Budget[];
}

export interface Budget {
  id: number;
  name: string;
  code: string;
  budget_type_id: number;
  department_id?: number;
  target_report: 'revenue' | 'expense';
  position: number;
  BudgetType?: BudgetType;
  createdAt: string;
  updatedAt: string;
  Transactions?: Transaction[];
}

export interface CashFlowType {
  id: number;
  name: string;
  code: string;
  parentId?: number;
  position?: number;
  Parent?: CashFlowType;
  cash_flow_type_target: string;
  children?: CashFlowType[];
  createdAt: string;
  updatedAt: string;
  CashFlows?: CashFlow[];

}

export interface CashFlow {
  id: number;
  name: string;
  code: string;
  deparment_id: number;
  cash_flow_type_id: number;
  Department?: Department;
  CashFlowType?: CashFlowType;
  createdAt: string;
  updatedAt: string;
  Transactions?: Transaction[];
}

export interface Transaction {
  id: number;
  cash_flow_id: number;
  budget_id: number;
  description: string;
  currency_id?: number | null;
  partner_info?: string | null;
  foreign_currency?: string | null;
  exchange_value?: string | null;
  amount: string;
  transaction_day: string;
  is_paid?: boolean;
  have_documents?: boolean;
  CashFlow?: CashFlow;
  Budget?: Budget;
  suggested_code?: string | null;
  Currency?: Currency | null;
  createdAt: string;
  updatedAt: string;
}

export interface CashFlowTypeTarget {
  id: number;
  cash_flow_type_id: number;
  target_amount: string;
  target_date: string;
  CashFlowType?: CashFlowType;
  createdAt: string;
  updatedAt: string;
}



// Dashboard Types
export interface DashboardOverview {
  overview: {
    totalTransactions: number;
    totalAmount: number;
  };
  departmentStats: Array<{
    totalAmount: string;
    transactionCount: string;
    'CashFlow.Department.id': number;
    'CashFlow.Department.name': string;
    'CashFlow.Department.code_department': string;
  }>;
  budgetTypeStats: Array<{
    totalAmount: string;
    transactionCount: string;
    'Budget.BudgetType.id': number;
    'Budget.BudgetType.name': string;
  }>;
}

export interface TrendData {
  period: string;
  totalAmount: string;
  transactionCount: string;
}

// Service Classes
export class DepartmentService {
  static async getAll(params?: { page?: number; limit?: number; search?: string }) {
    return apiClient.get<PaginatedResponse<Department>>('/api/departments', params);
  }

  static async getById(id: number) {
    return apiClient.get<ApiResponse<Department>>(`/api/departments/${id}`);
  }

  static async create(data: Omit<Department, 'id' | 'createdAt' | 'updatedAt'>) {
    return apiClient.post<ApiResponse<Department>>('/api/departments', data);
  }

  static async update(id: number, data: Partial<Department>) {
    return apiClient.put<ApiResponse<Department>>(`/api/departments/${id}`, data);
  }

  static async delete(id: number) {
    return apiClient.delete<ApiResponse<null>>(`/api/departments/${id}`);
  }
}

export class BudgetTypeService {
  static async getAll(params?: { page?: number; limit?: number; search?: string }) {
    return apiClient.get<PaginatedResponse<BudgetType>>('/api/budget-types', params);
  }

  static async getById(id: number) {
    return apiClient.get<ApiResponse<BudgetType>>(`/api/budget-types/${id}`);
  }

  static async create(data: Omit<BudgetType, 'id' | 'createdAt' | 'updatedAt'>) {
    return apiClient.post<ApiResponse<BudgetType>>('/api/budget-types', data);
  }

  static async update(id: number, data: Partial<BudgetType>) {
    return apiClient.put<ApiResponse<BudgetType>>(`/api/budget-types/${id}`, data);
  }

  static async delete(id: number) {
    return apiClient.delete<ApiResponse<null>>(`/api/budget-types/${id}`);
  }
}

export class BudgetService {
  static async getAll(params?: { page?: number; limit?: number; search?: string }) {
    return apiClient.get<PaginatedResponse<Budget>>('/api/budgets', params);
  }

  static async getById(id: number) {
    return apiClient.get<ApiResponse<Budget>>(`/api/budgets/${id}`);
  }

  static async create(data: Omit<Budget, 'id' | 'createdAt' | 'updatedAt'>) {
    return apiClient.post<ApiResponse<Budget>>('/api/budgets', data);
  }

  static async update(id: number, data: Partial<Budget>) {
    return apiClient.put<ApiResponse<Budget>>(`/api/budgets/${id}`, data);
  }

  static async delete(id: number) {
    return apiClient.delete<ApiResponse<null>>(`/api/budgets/${id}`);
  }
}

export class CashFlowTypeService {
  static async getAll(params?: { page?: number; limit?: number; search?: string; parentId?: number | null | string }) {
    return apiClient.get<PaginatedResponse<CashFlowType>>('/api/cash-flow-types', params);
  }

  static async getById(id: number) {
    return apiClient.get<ApiResponse<CashFlowType>>(`/api/cash-flow-types/${id}`);
  }

  static async create(data: Omit<CashFlowType, 'id' | 'createdAt' | 'updatedAt'>) {
    return apiClient.post<ApiResponse<CashFlowType>>('/api/cash-flow-types', data);
  }

  static async update(id: number, data: Partial<CashFlowType>) {
    return apiClient.put<ApiResponse<CashFlowType>>(`/api/cash-flow-types/${id}`, data);
  }

  static async delete(id: number) {
    return apiClient.delete<ApiResponse<null>>(`/api/cash-flow-types/${id}`);
  }
}

export class CashFlowService {
  static async getAll(params?: {
    page?: number;
    limit?: number;
    search?: string;
    deparment_id?: number;
    cash_flow_type_id?: number;
  }) {
    return apiClient.get<PaginatedResponse<CashFlow>>('/api/cash-flows', params);
  }

  static async getById(id: number) {
    return apiClient.get<ApiResponse<CashFlow>>(`/api/cash-flows/${id}`);
  }

  static async create(data: Omit<CashFlow, 'id' | 'createdAt' | 'updatedAt'>) {
    return apiClient.post<ApiResponse<CashFlow>>('/api/cash-flows', data);
  }

  static async update(id: number, data: Partial<CashFlow>) {
    return apiClient.put<ApiResponse<CashFlow>>(`/api/cash-flows/${id}`, data);
  }

  static async delete(id: number) {
    return apiClient.delete<ApiResponse<null>>(`/api/cash-flows/${id}`);
  }
}

export class TransactionService {
  static async getAll(params?: {
    page?: number;
    limit?: number;
    search?: string;
    cash_flow_id?: number;
    budget_id?: number;
    start_date?: string;
    end_date?: string;
    export_excel?: boolean;
  }) {
    return apiClient.get<PaginatedResponse<Transaction>>('/api/transactions', params);
  }

  static async getById(id: number) {
    return apiClient.get<ApiResponse<Transaction>>(`/api/transactions/${id}`);
  }

  static async create(data: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>) {
    return apiClient.post<ApiResponse<Transaction>>('/api/transactions', data);
  }

  static async update(id: number, data: Partial<Transaction>) {
    return apiClient.put<ApiResponse<Transaction>>(`/api/transactions/${id}`, data);
  }

  static async delete(id: number) {
    return apiClient.delete<ApiResponse<null>>(`/api/transactions/${id}`);
  }
  static async getCheckFundBalance(params?: {
    start_date?: string;
    end_date?: string;
  }) {
    return apiClient.get<ApiResponse<any>>('/api/transactions/check-fund-balance', params);
  }
  static async ExportExcel() {
    return apiClient.getBlob('/api/transactions/export-excel');
  }
  static async ImportExcel(file?: File) {
    // If no file provided, call import-excel without body (some backends may trigger import by GET)
    if (!file) {
      return apiClient.getBlob('/api/transactions/import-excel');
    }
    // Build a FormData and attempt to send it as a GET body using the non-standard XHR approach.
    // This mirrors what tools like Postman can do; browsers may ignore bodies on GET, so this is a best-effort.
    const fd = new FormData();
    fd.append('file', file, file.name);
    // Try sendGetWithBody directly to the import endpoint.
    return apiClient.sendGetWithBody('/api/transactions/import-excel', fd);
  }
}

export class DashboardService {
  static async getOverview(params?: {
    start_date?: string;
    end_date?: string;
    deparment_id?: number;
  }) {
    return apiClient.get<ApiResponse<DashboardOverview>>('/api/dashboard/overview', params);
  }

  static async getTransactionTrends(params?: {
    period?: 'day' | 'week' | 'month' | 'year';
    start_date?: string;
    end_date?: string;
    deparment_id?: number;
  }) {
    return apiClient.get<ApiResponse<{ trends: TrendData[]; period: string; summary: any }>>('/api/dashboard/trends', params);
  }

  static async getCashFlowStatsByType(params?: {
    start_date?: string;
    end_date?: string;
    deparment_id?: number;
  }) {
    return apiClient.get<ApiResponse<any>>('/api/dashboard/cashflow-stats', params);
  }

  static async getTopDepartments(params?: {
    limit?: number;
    start_date?: string;
    end_date?: string;
  }) {
    return apiClient.get<ApiResponse<any>>('/api/dashboard/top-departments', params);
  }

  static async getBudgetUtilization(params?: {
    start_date?: string;
    end_date?: string;
    budget_type_id?: number;
  }) {
    return apiClient.get<ApiResponse<any>>('/api/dashboard/budget-utilization', params);
  }
  static async getTransactionStatsByCashFlow(params?: {
    start_date?: string;
    end_date?: string;
    deparment_id?: number;
    cash_flow_type_id?: number;
  }) {
    return apiClient.get<ApiResponse<any>>('/api/dashboard/transaction-stats-by-cashflow', params);
  }
  static async getTransactionStatsByBudget(params?: {
    start_date?: string;
    end_date?: string;
    budget_type_id?: number;
  }) {
    return apiClient.get<ApiResponse<any>>('/api/dashboard/transaction-stats-by-budget', params);
  }
  static async getTransactionStatsByCashFlowMonth(params?: {
    year?: number;
    department_id?: number;
    cash_flow_type_id?: number;
  }) {
    return apiClient.get<ApiResponse<any>>('/api/dashboard/transaction-stats-by-cashflow-month', params);
  }
  static async getTransactionStatsByBudgetMonth(params?: {
    year?: number;
    budget_type_id?: number;
  }) {
    return apiClient.get<ApiResponse<any>>('/api/dashboard/transaction-stats-by-budget-month', params);
  }
}

export interface Period {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  createdAt: string;
  updatedAt: string;
}

export interface PerformanceData {
  cashflow_type: CashFlowType;
  target_amount: number;
  actual_amount: number;
  variance: number;
  variance_percentage: number;
  achievement_rate: number;
}

export interface PerformanceSummary {
  total_target: number;
  total_actual: number;
  total_variance: number;
  total_variance_percentage: number;
  overall_achievement_rate: number;
}

export interface PeriodPerformanceResponse {
  period: Period;
  performance: PerformanceData[];
  summary: PerformanceSummary;
}

export class PeriodService {
  static async getAll(params?: {
    page?: number;
    limit?: number;
    search?: string;
  }) {
    return apiClient.get<ApiResponse<{ periods: Period[]; pagination: any }>>('/api/periods', params);
  }

  static async getById(id: number) {
    return apiClient.get<ApiResponse<Period>>(`/api/periods/${id}`);
  }

  static async create(data: {
    name: string;
    start_date: string;
    end_date: string;
  }) {
    return apiClient.post<ApiResponse<Period>>('/api/periods', data);
  }

  static async update(id: number, data: {
    name: string;
    start_date: string;
    end_date: string;
  }) {
    return apiClient.put<ApiResponse<Period>>(`/api/periods/${id}`, data);
  }

  static async delete(id: number) {
    return apiClient.delete<ApiResponse<void>>(`/api/periods/${id}`);
  }

  static async getPerformance(id: number) {
    return apiClient.get<ApiResponse<PeriodPerformanceResponse>>(`/api/cashflow-type-targets/period/${id}/performance`);
  }
}

export interface CashFlowTypeTarget {
  id: number;
  cash_flow_type_id: number;
  period_id: number;
  target_amount: string;
  createdAt: string;
  updatedAt: string;
  Period?: Period;
  CashFlowType?: CashFlowType;
}

export class CashFlowTypeTargetService {
  static async getAll(params?: {
    page?: number;
    limit?: number;
    search?: string;
    cash_flow_type_id?: number;
    period_id?: number;
  }) {
    return apiClient.get<ApiResponse<{ targets: CashFlowTypeTarget[]; pagination: any }>>('/api/cashflow-type-targets', params);
  }

  static async getById(id: number) {
    return apiClient.get<ApiResponse<CashFlowTypeTarget>>(`/api/cashflow-type-targets/${id}`);
  }

  static async create(data: {
    cash_flow_type_id: number;
    period_id: number;
    target_amount: string;
  }) {
    return apiClient.post<ApiResponse<CashFlowTypeTarget>>('/api/cashflow-type-targets', data);
  }

  static async update(id: number, data: {
    cash_flow_type_id: number;
    period_id: number;
    target_amount: string;
  }) {
    return apiClient.put<ApiResponse<CashFlowTypeTarget>>(`/api/cashflow-type-targets/${id}`, data);
  }

  static async delete(id: number) {
    return apiClient.delete<ApiResponse<void>>(`/api/cashflow-type-targets/${id}`);
  }
}

// Currency interfaces
export interface Currency {
  id: number;
  name: string;
  code: string;
  symbol: string;
  exchange_value: string;
  is_default: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCurrencyRequest {
  name: string;
  code: string;
  symbol: string;
  exchange_value: string;
  is_default?: boolean;
}

export interface UpdateCurrencyRequest {
  name?: string;
  code?: string;
  symbol?: string;
  exchange_value?: string;
  is_default?: boolean;
}

export interface CurrencyListResponse {
  currencies: Currency[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

// Currency service
export class CurrencyService {
  static async getAll(params?: {
    page?: number;
    limit?: number;
    search?: string;
  }) {
    return apiClient.get<ApiResponse<CurrencyListResponse>>('/api/currencies', params);
  }

  static async getById(id: number) {
    return apiClient.get<ApiResponse<Currency>>(`/api/currencies/${id}`);
  }

  static async create(data: CreateCurrencyRequest) {
    return apiClient.post<ApiResponse<Currency>>('/api/currencies', data);
  }

  static async update(id: number, data: UpdateCurrencyRequest) {
    return apiClient.put<ApiResponse<Currency>>(`/api/currencies/${id}`, data);
  }

  static async delete(id: number) {
    return apiClient.delete<ApiResponse<void>>(`/api/currencies/${id}`);
  }
}