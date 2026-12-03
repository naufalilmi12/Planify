export interface AuthCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials extends AuthCredentials {
  confirmPassword: string;
}

export interface AuthActionResult {
  success: boolean;
  message: string;
  code?: string;
}

export type FirebaseConnectionStatus = 'checking' | 'connected' | 'unconfigured' | 'offline';
