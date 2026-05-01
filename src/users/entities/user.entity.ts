import { UserRole } from '@prisma/client';

export class User {
  id: string;
  name?: string;
  phone?: string;
  address?: string;
  deviceId?: string;
  isGuest: boolean;
  areaId?: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}
