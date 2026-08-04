import { apiClient } from './client';
import type { CompanyResponseDto, CompanyCreateDto } from '../types';

export const companiesApi = {
  getAll: async (includeInactive = false): Promise<CompanyResponseDto[]> => {
    const response = await apiClient.get<CompanyResponseDto[]>('/company', {
      params: { includeInactive },
    });
    return response.data;
  },

  getById: async (id: number): Promise<CompanyResponseDto> => {
    const response = await apiClient.get<CompanyResponseDto>(`/company/${id}`);
    return response.data;
  },

  create: async (dto: CompanyCreateDto): Promise<CompanyResponseDto> => {
    const response = await apiClient.post<CompanyResponseDto>('/company', dto);
    return response.data;
  },

  update: async (id: number, dto: CompanyCreateDto): Promise<CompanyResponseDto> => {
    const response = await apiClient.put<CompanyResponseDto>(`/company/${id}`, dto);
    return response.data;
  },

  toggleStatus: async (id: number, isActive: boolean): Promise<{ message: string }> => {
    const response = await apiClient.patch<{ message: string }>(`/company/${id}/status`, null, {
      params: { isActive },
    });
    return response.data;
  },

  delete: async (id: number): Promise<{ message: string }> => {
    const response = await apiClient.delete<{ message: string }>(`/company/${id}`);
    return response.data;
  },
};
