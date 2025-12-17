import {Injectable} from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class TokenService {
  private accessToken: string | null = null;

  saveToken(token: string): void {
    this.accessToken = token;
  }

  getToken(): string | null {
    return this.accessToken;
  }

  hasToken(): boolean {
    return !!this.getToken();
  }

  clearToken(): void {
    this.accessToken = null;
  }

  decryptToken<T = any>(token: string): T {
    try {
      const payload = token.split('.')[1];
      return JSON.parse(atob(payload));
    } catch {
      throw new Error('Invalid token format.');
    }
  }
}
