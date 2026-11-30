
export type UserRole = "admin" | "manufacturer" | "customer";

export interface AuthUser {
  id: string;
  name?: string;
  email: string;
  role: UserRole;
}

export interface JwtPayload {
  id: string;
  email: string;
  role: UserRole;
}
