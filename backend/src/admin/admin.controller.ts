import {
  Controller,
  Patch,
  Body,
  UseGuards,
  Req,
  HttpCode,
  HttpStatus,
  UsePipes,
  BadRequestException,
} from '@nestjs/common';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { z } from 'zod';
import * as bcrypt from 'bcrypt';

const updatePasswordSchema = z.object({
  oldPassword: z.string({ error: 'Old password is required' }).min(1, 'Old password is required'),
  newPassword: z
    .string({ error: 'New password is required' })
    .min(6, 'New password must be at least 6 characters'),
});

@Controller('admin/profile')
@UseGuards(JwtAuthGuard)
export class AdminController {
  constructor(private adminService: AdminService) {}

  @Patch('password')
  @HttpCode(HttpStatus.OK)
  @UsePipes(new ZodValidationPipe(updatePasswordSchema))
  async updatePassword(
    @Req() req: any,
    @Body() body: z.infer<typeof updatePasswordSchema>,
  ) {
    const adminId = req.user.id;
    const admin = await this.adminService.findById(adminId);
    if (!admin) {
      throw new BadRequestException('Admin not found');
    }

    const isMatch = await bcrypt.compare(body.oldPassword, admin.passwordHash);
    if (!isMatch) {
      throw new BadRequestException('Old password is incorrect');
    }

    const newPasswordHash = await bcrypt.hash(body.newPassword, 12);
    await this.adminService.updatePasswordHash(adminId, newPasswordHash);

    return { message: 'Password updated successfully' };
  }
}
