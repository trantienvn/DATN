export type UserRole = 'ADMIN' | 'TEACHER' | 'STUDENT';

export interface PublicUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
  user: PublicUser;
}

export interface ApiResponse<T> {
  data: T;
}
