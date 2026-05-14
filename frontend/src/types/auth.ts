export type AuthUser = {
  id: number;
  email: string;
  username: string;
  createdAt?: string;
};

export type AuthResponse = {
  user: AuthUser;
  accessToken: string;
};

export type LoginRequest = {
  email: string;
  password: string;
};

export type RegisterRequest = {
  email: string;
  username: string;
  password: string;
};

export type FindAccountRequest = {
  keyword: string;
};

export type FindAccountResponse = {
  found: boolean;
  user?: {
    id: number;
    email: string;
    username: string;
    createdAt?: string;
  };
};

export type ChangePasswordRequest = {
  currentPassword: string;
  newPassword: string;
};

export type DeleteAccountRequest = {
  password: string;
};
