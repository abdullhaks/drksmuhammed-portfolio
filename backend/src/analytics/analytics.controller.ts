import {
  Controller,
  Post,
  Get,
  Body,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import type { Request } from 'express';
import { AnalyticsService } from './analytics.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller()
export class AnalyticsController {
  constructor(private analyticsService: AnalyticsService) {}

  @Post('analytics/track')
  @HttpCode(HttpStatus.OK)
  async trackEvent(
    @Body()
    body: {
      path: string;
      blogId?: string;
      event: 'page_view' | 'blog_view' | 'blog_click';
    },
    @Req() req: Request,
  ) {
    const ip =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0] ||
      req.ip ||
      'unknown';

    await this.analyticsService.logEvent({
      ip,
      path: body.path,
      blogId: body.blogId,
      event: body.event,
      userAgent: req.headers['user-agent'],
    });

    return { message: 'Event tracked' };
  }

  @Get('admin/analytics')
  @UseGuards(JwtAuthGuard)
  async getDashboardStats() {
    return this.analyticsService.getDashboardStats();
  }
}
