import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Response } from 'express';

@Injectable()
export class CookieService {
  private readonly isProduction: boolean;
  private readonly cookieDomain: string;

  constructor(private configService: ConfigService) {
    this.isProduction =
      this.configService.get<string>('NODE_ENV') === 'production';
    this.cookieDomain =
      this.configService.get<string>('COOKIE_DOMAIN') || '';
  }

  setAccessTokenCookie(res: Response, token: string): void {
    res.cookie('access_token', token, {
      httpOnly: true,
      secure: this.isProduction,
      sameSite: this.isProduction ? 'none' : 'lax',
      ...(this.cookieDomain && { domain: this.cookieDomain }),
      path: '/',
      maxAge: 15 * 60 * 1000, // 15 minutes
    });
  }

  setRefreshTokenCookie(res: Response, token: string): void {
    res.cookie('refresh_token', token, {
      httpOnly: true,
      secure: this.isProduction,
      sameSite: this.isProduction ? 'none' : 'lax',
      ...(this.cookieDomain && { domain: this.cookieDomain }),
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });
  }

  clearCookies(res: Response): void {
    const options = {
      httpOnly: true,
      secure: this.isProduction,
      sameSite: (this.isProduction ? 'none' : 'lax') as 'none' | 'lax',
      ...(this.cookieDomain && { domain: this.cookieDomain }),
      path: '/',
    };
    res.clearCookie('access_token', options);
    res.clearCookie('refresh_token', options);
  }
}
