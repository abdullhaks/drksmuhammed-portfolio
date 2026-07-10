import {
  Controller,
  Get,
  Put,
  Delete,
  UseGuards,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { HeroService } from './hero.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller()
export class HeroController {
  constructor(private heroService: HeroService) {}

  // Public - portfolio fetches this
  @Get('hero-image')
  async getHeroImage() {
    return this.heroService.getHeroImage();
  }

  // Admin - set hero image
  @Put('admin/hero-image')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  async setHeroImage(@UploadedFile() file: Express.Multer.File) {
    return this.heroService.setHeroImage(file);
  }

  // Admin - reset to default
  @Delete('admin/hero-image')
  @UseGuards(JwtAuthGuard)
  async resetHeroImage() {
    return this.heroService.resetToDefault();
  }
}
