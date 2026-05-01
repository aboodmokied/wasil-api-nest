import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findByPhone(phone: string) {
    return this.prisma.user.findUnique({
      where: { phone },
      include: { area: true },
    });
  }

  async findByDeviceId(deviceId: string) {
    return this.prisma.user.findUnique({
      where: { deviceId },
      include: { area: true },
    });
  }

  async findById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      include: { area: true },
    });
  }

  async create(data: { phone?: string; deviceId?: string; isGuest?: boolean }) {
    return this.prisma.user.create({
      data: {
        phone: data.phone,
        deviceId: data.deviceId,
        isGuest: data.isGuest ?? false,
      },
      include: { area: true },
    });
  }

  async updateProfile(
    id: string,
    data: { name?: string; phone?: string; address?: string; areaId?: string; isGuest?: boolean },
  ) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    console.log({
      id,
      data,
      user
    });
    if (!user) throw new NotFoundException('User not found');

    return this.prisma.user.update({
      where: { id },
      data,
      include: { area: true },
    });
  }
}
