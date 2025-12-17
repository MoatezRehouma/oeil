import {Injectable} from '@angular/core';
import {environment} from '../../../environments/environment';
import {HttpClient} from '@angular/common/http';
import {TokenService} from './token.service';
import {UserService} from './user.service';
import {lastValueFrom, Observable, tap} from 'rxjs';
import {TokenResponse} from '../../shared/payload/response/token-response';
import {AccessTokenResponse} from '../../shared/payload/response/access-token-response';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly AUTH_URL = `${environment.API_AUTH}/auth`;
  private isInitialized: boolean = false;
  private initializationPromise: Promise<void> | null = null;

  constructor(
    private readonly http: HttpClient,
    private readonly tokenService: TokenService,
    private readonly userService: UserService,
  ) {
  }

  initialize(): Promise<void> {
    if (this.isInitialized) {
      return Promise.resolve();
    }
    if (this.initializationPromise) {
      return this.initializationPromise;
    }
    this.initializationPromise = lastValueFrom(this.refreshToken())
      .then(() => {
        this.isInitialized = true;
      })
      .catch(() => {
        this.isInitialized = false;
      })
      .finally(() => {
        this.initializationPromise = null;
      });
    return this.initializationPromise;
  }

  login(request: {
    username: string;
    password: string;
  }): Observable<TokenResponse> {
    const loginUrl = `${this.AUTH_URL}/login`;
    return this.http
      .post<TokenResponse>(loginUrl, request, {withCredentials: true})
      .pipe(
        tap((response) => {
          this.handleAccessToken(response.accessToken);
        }),
      );
  }

  refreshToken(): Observable<AccessTokenResponse> {
    const refreshTokenUrl = `${this.AUTH_URL}/refresh-token`;
    return this.http
      .post<TokenResponse>(refreshTokenUrl, {}, {withCredentials: true})
      .pipe(
        tap((response) => {
          this.handleAccessToken(response.accessToken);
        }),
      );
  }

  logout(): Observable<void> {
    const logoutUrl = `${this.AUTH_URL}/logout`;
    return this.http
      .post<void>(logoutUrl, {}, {withCredentials: true})
      .pipe(tap(() => this.clearCurrentUser()));
  }

  clearCookies(): Observable<void> {
    const clearCookiesUrl = `${this.AUTH_URL}/clear-cookies`;
    this.clearCurrentUser();
    return this.http.post<void>(clearCookiesUrl, {}, {withCredentials: true});
  }

  private clearCurrentUser(): void {
    this.tokenService.clearToken();
    this.userService.clearCurrentUser();
    localStorage.clear();
  }

  private handleAccessToken(accessToken: string) {
    this.tokenService.saveToken(accessToken);
    this.userService.setCurrentUserFromToken(accessToken);
  }
}
