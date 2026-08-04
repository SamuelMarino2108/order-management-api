import { apiClient } from './client';
import type { UserResponseDto, UserCreateDto, UserUpdateDto } from '../types';

export const usersApi = {
  getAll: async (): Promise<UserResponseDto[]> => {
    const response = await apiClient.get<UserResponseDto[]>('/user');
    return response.data;
  },

  getById: async (id: number): Promise<UserResponseDto> => {
    const response = await apiClient.get<UserResponseDto>(`/user/${id}`);
    return response.data;
  },

  create: async (dto: UserCreateDto): Promise<UserResponseDto> => {
    const response = await apiClient.post<UserResponseDto>('/user', dto);
    return response.data;
  },

  update: async (id: number, dto: UserUpdateDto): Promise<UserResponseDto> => {
    const response = await apiClient.put<UserResponseDto>(`/user/${id}`, dto);
    return response.data;
  },

  toggleStatus: async (id: number, isActive: boolean): Promise<{ message: string }> => {
    const response = await apiClient.patch<{ message: string }>(`/user/${id}/status`, null, {
      params: { isActive },
    });
    return response.data;
  },

  delete: async (id: number, confirmPassword?: string): Promise<{ message: string }> => {
    const response = await apiClient.delete<{ message: string }>(`/user/${id}`, {
      params: confirmPassword ? { confirmPassword } : undefined,
    });
    return response.data;
  },
};
