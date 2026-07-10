import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  UsePipes,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { BlogService } from './blog.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe.js';
import { createBlogSchema, updateBlogSchema } from './dto/blog.dto.js';

@Controller()
export class BlogController {
  constructor(private blogService: BlogService) { }

  // ── Public Endpoints ──────────────────────────────────────────

  @Get('blogs')
  async getPublishedBlogs(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('tag') tag?: string,
    @Query('search') search?: string,
    @Query('sortBy') sortBy?: 'latest' | 'views',
  ) {
    return this.blogService.findPublished(
      Number(page) || 1,
      Number(limit) || 10,
      tag,
      search,
      sortBy || 'latest',
    );
  }

  @Get('blogs/:slug')
  async getBlogBySlug(@Param('slug') slug: string) {
    return this.blogService.findBySlug(slug);
  }

  @Post('blogs/:slug/click')
  @HttpCode(HttpStatus.OK)
  async trackClick(@Param('slug') slug: string) {
    await this.blogService.trackClick(slug);
    return { message: 'Click tracked' };
  }

  // ── Admin Endpoints ───────────────────────────────────────────

  @Get('admin/blogs')
  @UseGuards(JwtAuthGuard)
  async getAdminBlogs(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
  ) {
    return this.blogService.findAllAdmin(
      Number(page) || 1,
      Number(limit) || 10,
      search,
    );
  }

  @Get('admin/blogs/:id')
  @UseGuards(JwtAuthGuard)
  async getAdminBlogById(@Param('id') id: string) {
    return this.blogService.findById(id);
  }

  @Post('admin/blogs')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ZodValidationPipe(createBlogSchema))
  async createBlog(@Body() body: any) {
    return this.blogService.create(body);
  }

  @Patch('admin/blogs/:id')
  @UseGuards(JwtAuthGuard)
  async updateBlog(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateBlogSchema)) body: any,
  ) {
    return this.blogService.update(id, body);
  }

  @Delete('admin/blogs/:id')
  @UseGuards(JwtAuthGuard)
  async deleteBlog(@Param('id') id: string) {
    return this.blogService.delete(id);
  }

  @Patch('admin/blogs/:id/publish')
  @UseGuards(JwtAuthGuard)
  async publishBlog(@Param('id') id: string) {
    return this.blogService.publish(id);
  }

  @Patch('admin/blogs/:id/unpublish')
  @UseGuards(JwtAuthGuard)
  async unpublishBlog(@Param('id') id: string) {
    return this.blogService.unpublish(id);
  }

  // ── Dashboard ─────────────────────────────────────────────────

  @Get('admin/dashboard')
  @UseGuards(JwtAuthGuard)
  async getDashboard() {
    return this.blogService.getStats();
  }
}
