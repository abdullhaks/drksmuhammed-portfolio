import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type BlogDocument = HydratedDocument<Blog>;

@Schema({ timestamps: true })
export class Blog {
  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true, index: true })
  slug: string;

  @Prop({ required: true, trim: true })
  excerpt: string;

  @Prop({ required: true })
  content: string; // Markdown content

  @Prop({
    type: { url: String, publicId: String },
    required: true,
  })
  thumbnail: { url: string; publicId: string };

  @Prop({
    type: [{ url: String, publicId: String, position: Number }],
    default: [],
  })
  contentImages: { url: string; publicId: string; position: number }[];

  @Prop({ type: [String], default: [] })
  tags: string[];

  @Prop({ enum: ['draft', 'published'], default: 'draft' })
  status: string;

  @Prop({ default: 0 })
  views: number;

  @Prop({ default: 0 })
  clicks: number;

  @Prop({ type: Date, default: null })
  publishedAt: Date | null;
}

export const BlogSchema = SchemaFactory.createForClass(Blog);
