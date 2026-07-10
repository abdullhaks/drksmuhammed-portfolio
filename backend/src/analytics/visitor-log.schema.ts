import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type VisitorLogDocument = HydratedDocument<VisitorLog>;

@Schema({ timestamps: true })
export class VisitorLog {
  @Prop({ required: true })
  sessionId: string;

  @Prop({ required: true })
  path: string;

  @Prop({ type: Types.ObjectId, ref: 'Blog', default: null })
  blogId: Types.ObjectId | null;

  @Prop({
    enum: ['page_view', 'blog_view', 'blog_click'],
    required: true,
  })
  event: string;

  @Prop({ default: '' })
  userAgent: string;
}

export const VisitorLogSchema = SchemaFactory.createForClass(VisitorLog);
