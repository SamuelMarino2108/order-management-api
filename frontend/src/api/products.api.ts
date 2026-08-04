import { apiClient } from './client';
import type {
  ProductResponseDto,
  ProductCreateDto,
  ProductUpdateDto,
  ProductHistoryDto,
} from '../types';

export const productsApi = {
  getAll: async (): Promise<ProductResponseDto[]> => {
    const response = await apiClient.get<ProductResponseDto[]>('/product');
    return response.data;
  },

  getById: async (id: number): Promise<ProductResponseDto> => {
    const response = await apiClient.get<ProductResponseDto>(`/product/${id}`);
    return response.data;
  },

  create: async (dto: ProductCreateDto): Promise<ProductResponseDto> => {
    const response = await apiClient.post<ProductResponseDto>('/product', dto);
    return response.data;
  },

  update: async (id: number, dto: ProductUpdateDto): Promise<ProductResponseDto> => {
    const response = await apiClient.put<ProductResponseDto>(`/product/${id}`, dto);
    return response.data;
  },

  delete: async (id: number): Promise<{ message: string }> => {
    const response = await apiClient.delete<{ message: string }>(`/product/${id}`);
    return response.data;
  },

  getHistory: async (id: number): Promise<ProductHistoryDto[]> => {
    const response = await apiClient.get<ProductHistoryDto[]>(`/product/${id}/history`);
    return response.data;
  },
};
