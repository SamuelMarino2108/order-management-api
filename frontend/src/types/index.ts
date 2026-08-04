export type UserRole = 'admin' | 'normal' | 0 | 1;

export interface CompanyResponseDto {
  id: number;
  name: string;
  isActive: boolean;
  createdAt?: string;
}

export interface CompanyCreateDto {
  name: string;
}

export interface UserResponseDto {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  createdById?: number | null;
  companies: CompanyResponseDto[];
}

export interface UserCreateDto {
  fullName: string;
  email: string;
  password: string;
  role: number | string;
  companyIds: number[];
}

export interface UserUpdateDto {
  fullName: string;
  email: string;
  password?: string;
  role: number | string;
  companyIds: number[];
}

export interface ProductResponseDto {
  id: number;
  type: string;
  code: string;
  name: string;
  unit: string;
  isActive: boolean;
  createdAt: string;
  createdById: number;
  creatorName: string;
}

export interface ProductCreateDto {
  type: string;
  code: string;
  name: string;
  unit: string;
}

export interface ProductUpdateDto {
  type: string;
  code: string;
  name: string;
  unit: string;
}

export interface ProductHistoryDto {
  id: number;
  productId: number;
  changedField: string;
  oldValue: string | null;
  newValue: string | null;
  changedById: number;
  changedByUsername: string;
  changedAt: string;
}

export interface OrderItemResponseDto {
  id: number;
  productId: number;
  productCode: string;
  productName: string;
  productType: string;
  productUnit: string;
  quantity: number;
}

export interface OrderResponseDto {
  id: number;
  companyId: number;
  companyName: string;
  createdById: number;
  creatorName: string;
  createdAt: string;
  isClosed: boolean;
  items: OrderItemResponseDto[];
}

export interface OrderItemCreateDto {
  productId: number;
  quantity: number;
}

export interface OrderCreateDto {
  companyIds: number[];
  items: OrderItemCreateDto[];
}

export interface OrderUpdateDto {
  items: OrderItemCreateDto[];
}

export interface OrderHistoryDto {
  id: number;
  orderId: number;
  changedField: string;
  oldValue: string | null;
  newValue: string | null;
  changedById: number;
  changedByUsername: string;
  changedAt: string;
}

export interface MonthYearOrderCountDto {
  year: number;
  month: number;
  monthName: string;
  orderCount: number;
}

export interface ProductOrderCountDto {
  productId: number;
  productCode: string;
  productName: string;
  totalQuantityOrdered: number;
}

export interface DashboardSummaryDto {
  companyId: number;
  companyName: string;
  ordersHistory: MonthYearOrderCountDto[];
  topProducts: ProductOrderCountDto[];
}

export interface GlobalStatsDto {
  totalOrders: number;
  openOrders: number;
  closedOrders: number;
  activeCompanies: number;
  activeUsers: number;
}

export interface PaginatedResult<T> {
  totalItems: number;
  page: number;
  pageSize: number;
  totalPages: number;
  data: T[];
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface LoginResponseDto {
  token: string;
  user: UserResponseDto;
}

export interface ApiError {
  message?: string;
  contact?: string;
  requiresConfirmation?: boolean;
}
