import { Injectable, NotFoundException } from '@nestjs/common';
import { User } from './entities/user.entity';
import { randomUUID } from 'crypto';

@Injectable()
export class UsersService {
  private users: User[] = [];

  async findByPhone(phone: string): Promise<User | undefined> {
    return this.users.find((u) => u.phone === phone);
  }

  async findById(id: string): Promise<User | undefined> {
    return this.users.find((u) => u.id === id);
  }

  async create(data: { phone: string }): Promise<User> {
    const newUser: User = {
      id: randomUUID(),
      phone: data.phone,
      isVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.push(newUser);
    return newUser;
  }

  async updateProfile(id: string, updateData: { username?: string; address?: string }): Promise<User> {
    const userIndex = this.users.findIndex((u) => u.id === id);
    if (userIndex === -1) {
      throw new NotFoundException('User not found');
    }

    const updatedUser = {
      ...this.users[userIndex],
      ...updateData,
      updatedAt: new Date(),
    };

    this.users[userIndex] = updatedUser;
    return updatedUser;
  }
}
