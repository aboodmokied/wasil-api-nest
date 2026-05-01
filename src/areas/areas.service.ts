import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AreasService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.area.findMany({
      orderBy: [{ city: 'asc' }, { name: 'asc' }],
    });
  }

  async findById(id: string) {
    return this.prisma.area.findUnique({ where: { id } });
  }
}
