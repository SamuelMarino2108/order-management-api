import { apiClient } from './client';
import type {
  OrderResponseDto,
  OrderCreateDto,
  OrderUpdateDto,
  OrderHistoryDto,
  PaginatedResult,
} from '../types';

export interface OrderFilterParams {
  companyId?: number | '';
  isClosed?: boolean | '';
  searchId?: string;
  page?: number;
  pageSize?: number;
}

export const ordersApi = {
  getOrders: async (params?: OrderFilterParams): Promise<PaginatedResult<OrderResponseDto>> => {
    const cleanParams: Record<string, unknown> = {};
    if (params?.companyId !== undefined && params.companyId !== '') cleanParams.companyId = params.companyId;
    if (params?.isClosed !== undefined && params.isClosed !== '') cleanParams.isClosed = params.isClosed;
    if (params?.searchId && params.searchId.trim() !== '') cleanParams.searchId = params.searchId.trim();
    if (params?.page) cleanParams.page = params.page;
    if (params?.pageSize) cleanParams.pageSize = params.pageSize;

    const response = await apiClient.get<PaginatedResult<OrderResponseDto>>('/order', {
      params: cleanParams,
    });
    return response.data;
  },

  getAll: async (params?: OrderFilterParams): Promise<PaginatedResult<OrderResponseDto>> => {
    return ordersApi.getOrders(params);
  },

  getById: async (id: number): Promise<OrderResponseDto> => {
    const response = await apiClient.get<OrderResponseDto>(`/order/${id}`);
    return response.data;
  },

  create: async (dto: OrderCreateDto): Promise<OrderResponseDto[]> => {
    const response = await apiClient.post<OrderResponseDto[]>('/order', dto);
    return response.data;
  },

  update: async (id: number, dto: OrderUpdateDto): Promise<OrderResponseDto> => {
    const response = await apiClient.put<OrderResponseDto>(`/order/${id}`, dto);
    return response.data;
  },

  getHistory: async (id: number): Promise<OrderHistoryDto[]> => {
    const response = await apiClient.get<OrderHistoryDto[]>(`/order/${id}/history`);
    return response.data;
  },

  exportSingle: async (id: number, confirmExportOpen = false): Promise<Blob> => {
    const response = await apiClient.get(`/order/${id}/export`, {
      params: confirmExportOpen ? { confirmExportOpen: true } : undefined,
      responseType: 'blob',
    });
    return response.data as Blob;
  },

  exportExcel: async (
    params?: Omit<OrderFilterParams, 'page' | 'pageSize'> & { confirmExportOpen?: boolean }
  ): Promise<Blob> => {
    const cleanParams: Record<string, unknown> = {};
    if (params?.companyId !== undefined && params.companyId !== '') cleanParams.companyId = params.companyId;
    if (params?.isClosed !== undefined && params.isClosed !== '') cleanParams.isClosed = params.isClosed;
    if (params?.searchId && params.searchId.trim() !== '') cleanParams.searchId = params.searchId.trim();
    if (params?.confirmExportOpen !== undefined) cleanParams.confirmExportOpen = params.confirmExportOpen;

    const response = await apiClient.get('/order/export', {
      params: cleanParams,
      responseType: 'blob',
    });
    return response.data as Blob;
  },
};
