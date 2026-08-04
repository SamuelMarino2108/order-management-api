import { apiClient } from './client';
import type { LoginDto, LoginResponseDto } from '../types';

export const authApi = {
  login: async (dto: LoginDto): Promise<LoginResponseDto> => {
    const response = await apiClient.post<LoginResponseDto>('/auth/login', dto);
    return response.data;
  },
};
