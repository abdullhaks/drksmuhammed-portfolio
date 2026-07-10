import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { HeroSetting, HeroSettingSchema } from './hero-setting.schema';
import { HeroService } from './hero.service';
import { HeroController } from './hero.controller';
import { UploadModule } from '../upload/upload.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: HeroSetting.name, schema: HeroSettingSchema },
    ]),
    UploadModule,
  ],
  controllers: [HeroController],
  providers: [HeroService],
})
export class HeroModule {}
