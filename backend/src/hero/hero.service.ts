import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { HeroSetting, HeroSettingDocument } from './hero-setting.schema';
import { UploadService } from '../upload/upload.service';

@Injectable()
export class HeroService {
  constructor(
    @InjectModel(HeroSetting.name)
    private heroSettingModel: Model<HeroSettingDocument>,
    private uploadService: UploadService,
  ) {}

  async getHeroImage(): Promise<{
    imageUrl: string | null;
    isDefault: boolean;
  }> {
    const setting = await this.heroSettingModel.findOne().exec();
    if (!setting || setting.isDefault) {
      return { imageUrl: null, isDefault: true };
    }
    return { imageUrl: setting.imageUrl, isDefault: false };
  }

  async setHeroImage(
    file: Express.Multer.File,
  ): Promise<{ imageUrl: string; publicId: string }> {
    // Delete old image if exists
    const existing = await this.heroSettingModel.findOne().exec();
    if (existing && existing.publicId) {
      await this.uploadService.deleteImage(existing.publicId);
    }

    // Upload new image
    const result = await this.uploadService.uploadImage(file, 'hero');

    // Upsert singleton
    await this.heroSettingModel.findOneAndUpdate(
      {},
      {
        imageUrl: result.url,
        publicId: result.publicId,
        isDefault: false,
      },
      { upsert: true, new: true },
    );

    return { imageUrl: result.url, publicId: result.publicId };
  }

  async resetToDefault(): Promise<{ message: string }> {
    const existing = await this.heroSettingModel.findOne().exec();
    if (existing && existing.publicId) {
      await this.uploadService.deleteImage(existing.publicId);
    }

    await this.heroSettingModel.findOneAndUpdate(
      {},
      { imageUrl: '', publicId: '', isDefault: true },
      { upsert: true },
    );

    return { message: 'Hero image reset to default' };
  }
}
