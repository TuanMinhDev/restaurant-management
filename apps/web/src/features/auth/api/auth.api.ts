import type {
  ChangePasswordInput,
  CurrentUser,
  LoginInput,
  RegisterInput,
  UpdateProfileInput,
} from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const authApi = {
  getMe: () => http.get<CurrentUser | null>('/auth/me'),
  login: (input: LoginInput) => http.post('/auth/login', input),
  register: (input: RegisterInput) => http.post('/auth/register', input),
  logout: () => http.post('/auth/logout'),
  updateProfile: (input: UpdateProfileInput) => http.put('/auth/me', input),
  changePassword: (input: ChangePasswordInput) => http.put('/auth/me/password', input),
};
