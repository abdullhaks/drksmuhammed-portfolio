import {
  Injectable,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { AdminService } from '../admin/admin.service';
import { CookieService } from './services/cookie.service';
import { Response } from 'express';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private adminService: AdminService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private cookieService: CookieService,
  ) {}

  async login(email: string, password: string, res: Response) {
    const admin = await this.adminService.findByEmail(email);
    if (!admin) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(password, admin.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const tokens = await this.generateTokens(
      admin._id.toString(),
      admin.email,
    );

    // Store hashed refresh token in DB
    const refreshTokenHash = await bcrypt.hash(tokens.refreshToken, 10);
    await this.adminService.updateRefreshToken(
      admin._id.toString(),
      refreshTokenHash,
    );

    // Set cookies
    this.cookieService.setAccessTokenCookie(res, tokens.accessToken);
    this.cookieService.setRefreshTokenCookie(res, tokens.refreshToken);

    return {
      admin: { id: admin._id, email: admin.email },
      accessToken: tokens.accessToken, // Fallback for header-based auth
    };
  }

  async refresh(userId: string, refreshToken: string, res: Response) {
    const admin = await this.adminService.findById(userId);
    if (!admin || !admin.refreshTokenHash) {
      throw new UnauthorizedException('Access denied');
    }

    const isRefreshValid = await bcrypt.compare(
      refreshToken,
      admin.refreshTokenHash,
    );
    if (!isRefreshValid) {
      throw new UnauthorizedException('Access denied');
    }

    // Rotate tokens
    const tokens = await this.generateTokens(
      admin._id.toString(),
      admin.email,
    );

    const newRefreshTokenHash = await bcrypt.hash(tokens.refreshToken, 10);
    await this.adminService.updateRefreshToken(
      admin._id.toString(),
      newRefreshTokenHash,
    );

    // Set new cookies
    this.cookieService.setAccessTokenCookie(res, tokens.accessToken);
    this.cookieService.setRefreshTokenCookie(res, tokens.refreshToken);

    return {
      admin: { id: admin._id, email: admin.email },
      accessToken: tokens.accessToken,
    };
  }

  async logout(userId: string, res: Response) {
    // Revoke refresh token in DB
    await this.adminService.updateRefreshToken(userId, null);
    // Clear cookies
    this.cookieService.clearCookies(res);
    return { message: 'Logged out successfully' };
  }

  private async generateTokens(userId: string, email: string) {
    const payload = { sub: userId, email };

    const accessExpiry = this.configService.get<string>('ACCESS_TOKEN_EXPIRY') || '15m';
    const refreshExpiry = this.configService.get<string>('REFRESH_TOKEN_EXPIRY') || '7d';

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>('ACCESS_TOKEN_SECRET'),
        expiresIn: accessExpiry as any,
      }),
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>('REFRESH_TOKEN_SECRET'),
        expiresIn: refreshExpiry as any,
      }),
    ]);

    return { accessToken, refreshToken };
  }
}
