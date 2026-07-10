import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { Admin, AdminDocument } from './admin.schema';

@Injectable()
export class AdminService implements OnModuleInit {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    @InjectModel(Admin.name) private adminModel: Model<AdminDocument>,
  ) { }

  async onModuleInit() {
    await this.seedAdmin();
  }

  private async seedAdmin() {
    const existingAdmin = await this.adminModel.findOne().exec();
    if (!existingAdmin) {
      const passwordHash = await bcrypt.hash('admin@123', 12);
      await this.adminModel.create({
        email: 'admin@drksmuhammed.com',
        passwordHash,
      });
      this.logger.log('✅ Default admin seeded: admin@drksmuhammed.com / admin@123');
    }
  }

  async findByEmail(email: string): Promise<AdminDocument | null> {
    return this.adminModel.findOne({ email: email.toLowerCase() }).exec();
  }

  async findById(id: string): Promise<AdminDocument | null> {
    return this.adminModel.findById(id).exec();
  }

  async updateRefreshToken(
    adminId: string,
    refreshTokenHash: string | null,
  ): Promise<void> {
    await this.adminModel
      .findByIdAndUpdate(adminId, { refreshTokenHash })
      .exec();
  }

  async updatePasswordHash(
    adminId: string,
    newPasswordHash: string,
  ): Promise<void> {
    await this.adminModel
      .findByIdAndUpdate(adminId, { passwordHash: newPasswordHash })
      .exec();
  }
}
