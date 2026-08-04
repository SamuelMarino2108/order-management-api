import { apiClient } from './client';
import type {
  DashboardSummaryDto,
  GlobalStatsDto,
  OrderResponseDto,
  OrderHistoryDto,
  PaginatedResult,
} from '../types';
import type { OrderFilterParams } from './orders.api';

export const adminApi = {
  getGlobalStats: async (): Promise<GlobalStatsDto> => {
    const response = await apiClient.get<GlobalStatsDto>('/admin/stats');
    return response.data;
  },

  getCompanySummary: async (companyId: number): Promise<DashboardSummaryDto> => {
    const response = await apiClient.get<DashboardSummaryDto>(`/admin/summary/${companyId}`);
    return response.data;
  },

  getOrders: async (params?: OrderFilterParams): Promise<PaginatedResult<OrderResponseDto>> => {
    const cleanParams: Record<string, unknown> = {};
    if (params?.companyId !== undefined && params.companyId !== '') cleanParams.companyId = params.companyId;
    if (params?.isClosed !== undefined && params.isClosed !== '') cleanParams.isClosed = params.isClosed;
    if (params?.searchId && params.searchId.trim() !== '') cleanParams.searchId = params.searchId.trim();
    if (params?.page) cleanParams.page = params.page;
    if (params?.pageSize) cleanParams.pageSize = params.pageSize;

    const response = await apiClient.get<PaginatedResult<OrderResponseDto>>('/admin/orders', {
      params: cleanParams,
    });
    return response.data;
  },

  getOrderHistory: async (orderId: number): Promise<OrderHistoryDto[]> => {
    const response = await apiClient.get<OrderHistoryDto[]>(`/admin/orders/${orderId}/history`);
    return response.data;
  },

  exportSingleOrder: async (id: number, confirmExportOpen = false): Promise<Blob> => {
    const response = await apiClient.get(`/admin/orders/${id}/export`, {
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

    const response = await apiClient.get('/admin/export', {
      params: cleanParams,
      responseType: 'blob',
    });
    return response.data as Blob;
  },
};
