import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { VisitorLog, VisitorLogDocument } from './visitor-log.schema';
import * as crypto from 'crypto';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectModel(VisitorLog.name)
    private visitorLogModel: Model<VisitorLogDocument>,
  ) {}

  async logEvent(data: {
    ip: string;
    path: string;
    blogId?: string;
    event: 'page_view' | 'blog_view' | 'blog_click';
    userAgent?: string;
  }): Promise<void> {
    // Hash the IP for privacy
    const sessionId = crypto
      .createHash('sha256')
      .update(data.ip + new Date().toDateString())
      .digest('hex')
      .substring(0, 16);

    await this.visitorLogModel.create({
      sessionId,
      path: data.path,
      blogId: data.blogId || null,
      event: data.event,
      userAgent: data.userAgent || '',
    });
  }

  async getDashboardStats(): Promise<{
    totalVisitors: number;
    totalPageViews: number;
    totalBlogViews: number;
    totalBlogClicks: number;
    recentVisitors: number;
  }> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [totalVisitors, totalPageViews, totalBlogViews, totalBlogClicks, recentVisitors] =
      await Promise.all([
        this.visitorLogModel.distinct('sessionId').then((ids) => ids.length),
        this.visitorLogModel.countDocuments({ event: 'page_view' }).exec(),
        this.visitorLogModel.countDocuments({ event: 'blog_view' }).exec(),
        this.visitorLogModel.countDocuments({ event: 'blog_click' }).exec(),
        this.visitorLogModel
          .distinct('sessionId', { createdAt: { $gte: thirtyDaysAgo } })
          .then((ids) => ids.length),
      ]);

    return {
      totalVisitors,
      totalPageViews,
      totalBlogViews,
      totalBlogClicks,
      recentVisitors,
    };
  }
}
