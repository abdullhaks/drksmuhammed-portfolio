import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type HeroSettingDocument = HydratedDocument<HeroSetting>;

@Schema({ timestamps: true })
export class HeroSetting {
  @Prop({ default: '' })
  imageUrl: string;

  @Prop({ default: '' })
  publicId: string;

  @Prop({ default: true })
  isDefault: boolean;
}

export const HeroSettingSchema = SchemaFactory.createForClass(HeroSetting);
