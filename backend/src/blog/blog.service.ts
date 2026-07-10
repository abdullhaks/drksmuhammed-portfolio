import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Blog, BlogDocument } from './blog.schema';
import { CreateBlogDto, UpdateBlogDto } from './dto/blog.dto';

@Injectable()
export class BlogService {
  constructor(
    @InjectModel(Blog.name) private blogModel: Model<BlogDocument>,
  ) { }

  // ── Admin CRUD ────────────────────────────────────────────────

  async create(dto: CreateBlogDto): Promise<BlogDocument> {
    const slug = dto.slug || this.generateSlug(dto.title);

    // Check slug uniqueness
    const existing = await this.blogModel.findOne({ slug }).exec();
    if (existing) {
      throw new ConflictException(`Blog with slug "${slug}" already exists`);
    }

    const blog = new this.blogModel({
      ...dto,
      slug,
      publishedAt: dto.status === 'published' ? new Date() : null,
    });

    return blog.save();
  }

  async update(id: string, dto: UpdateBlogDto): Promise<BlogDocument> {
    if (dto.slug) {
      const existing = await this.blogModel
        .findOne({ slug: dto.slug, _id: { $ne: id } })
        .exec();
      if (existing) {
        throw new ConflictException(
          `Blog with slug "${dto.slug}" already exists`,
        );
      }
    }

    const blog = await this.blogModel
      .findByIdAndUpdate(id, { $set: dto }, { new: true })
      .exec();

    if (!blog) {
      throw new NotFoundException('Blog not found');
    }

    return blog;
  }

  async delete(id: string): Promise<BlogDocument> {
    const blog = await this.blogModel.findByIdAndDelete(id).exec();
    if (!blog) {
      throw new NotFoundException('Blog not found');
    }
    return blog;
  }

  async publish(id: string): Promise<BlogDocument> {
    const blog = await this.blogModel
      .findByIdAndUpdate(
        id,
        { status: 'published', publishedAt: new Date() },
        { new: true },
      )
      .exec();

    if (!blog) {
      throw new NotFoundException('Blog not found');
    }
    return blog;
  }

  async unpublish(id: string): Promise<BlogDocument> {
    const blog = await this.blogModel
      .findByIdAndUpdate(
        id,
        { status: 'draft', publishedAt: null },
        { new: true },
      )
      .exec();

    if (!blog) {
      throw new NotFoundException('Blog not found');
    }
    return blog;
  }

  async findAllAdmin(
    page: number = 1,
    limit: number = 10,
    search?: string,
  ): Promise<{ blogs: BlogDocument[]; total: number; pages: number }> {
    const skip = (page - 1) * limit;
    const filter: any = {};
    if (search && search.trim() !== '') {
      const escapedSearch = search.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
      filter.$or = [
        { title: { $regex: escapedSearch, $options: 'i' } },
        { slug: { $regex: escapedSearch, $options: 'i' } },
      ];
    }

    const [blogs, total] = await Promise.all([
      this.blogModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.blogModel.countDocuments(filter).exec(),
    ]);

    return { blogs, total, pages: Math.ceil(total / limit) };
  }

  // ── Public Endpoints ──────────────────────────────────────────

  async findPublished(
    page: number = 1,
    limit: number = 10,
    tag?: string,
    search?: string,
    sortBy: 'latest' | 'views' = 'latest',
  ): Promise<{
    blogs: BlogDocument[];
    total: number;
    pages: number;
  }> {
    const skip = (page - 1) * limit;
    const filter: any = { status: 'published' };
    if (tag) {
      filter.tags = { $in: [tag] };
    }
    if (search && search.trim() !== '') {
      const escapedSearch = search.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
      filter.$or = [
        { title: { $regex: escapedSearch, $options: 'i' } },
        { slug: { $regex: escapedSearch, $options: 'i' } },
      ];
    }

    const sortOption: any = {};
    if (sortBy === 'views') {
      sortOption.views = -1;
      sortOption.publishedAt = -1;
    } else {
      sortOption.publishedAt = -1;
    }

    const [blogs, total] = await Promise.all([
      this.blogModel
        .find(filter)
        .sort(sortOption)
        .skip(skip)
        .limit(limit)
        .select('-content') // Don't send full content in listing
        .exec(),
      this.blogModel.countDocuments(filter).exec(),
    ]);

    return { blogs, total, pages: Math.ceil(total / limit) };
  }

  async findBySlug(slug: string): Promise<BlogDocument> {
    const blog = await this.blogModel
      .findOne({ slug, status: 'published' })
      .exec();

    if (!blog) {
      throw new NotFoundException('Blog not found');
    }

    // Increment views atomically
    await this.blogModel
      .findByIdAndUpdate(blog._id, { $inc: { views: 1 } })
      .exec();

    return blog;
  }

  async trackClick(slug: string): Promise<void> {
    const result = await this.blogModel
      .findOneAndUpdate(
        { slug, status: 'published' },
        { $inc: { clicks: 1 } },
      )
      .exec();

    if (!result) {
      throw new NotFoundException('Blog not found');
    }
  }

  async findById(id: string): Promise<BlogDocument> {
    const blog = await this.blogModel.findById(id).exec();
    if (!blog) {
      throw new NotFoundException('Blog not found');
    }
    return blog;
  }

  // ── Helpers ───────────────────────────────────────────────────

  private generateSlug(title: string): string {
    return title
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  async getStats(): Promise<{
    totalBlogs: number;
    publishedBlogs: number;
    totalViews: number;
    totalClicks: number;
    topByViews: BlogDocument[];
    topByClicks: BlogDocument[];
  }> {
    const [
      totalBlogs,
      publishedBlogs,
      viewsAgg,
      clicksAgg,
      topByViews,
      topByClicks,
    ] = await Promise.all([
      this.blogModel.countDocuments().exec(),
      this.blogModel.countDocuments({ status: 'published' }).exec(),
      this.blogModel.aggregate([
        { $group: { _id: null, total: { $sum: '$views' } } },
      ]),
      this.blogModel.aggregate([
        { $group: { _id: null, total: { $sum: '$clicks' } } },
      ]),
      this.blogModel
        .find()
        .sort({ views: -1 })
        .limit(5)
        .select('title slug views clicks status')
        .exec(),
      this.blogModel
        .find()
        .sort({ clicks: -1 })
        .limit(5)
        .select('title slug views clicks status')
        .exec(),
    ]);

    return {
      totalBlogs,
      publishedBlogs,
      totalViews: viewsAgg[0]?.total || 0,
      totalClicks: clicksAgg[0]?.total || 0,
      topByViews,
      topByClicks,
    };
  }
}
