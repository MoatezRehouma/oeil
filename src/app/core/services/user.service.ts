import {Injectable} from '@angular/core';
import {BehaviorSubject, Observable} from 'rxjs';
import {TokenService} from './token.service';
import {UserConnected} from '../../shared/payload/dto/user-connected';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private readonly _isLoggedInSubject: BehaviorSubject<boolean> =
    new BehaviorSubject<boolean>(false);
  public isLoggedIn$: Observable<boolean> =
    this._isLoggedInSubject.asObservable();

  constructor(private readonly tokenService: TokenService) {
  }

  private _currentUser: UserConnected | null = null;

  get currentUser(): UserConnected {
    return <UserConnected>this._currentUser;
  }

  setCurrentUserFromToken(token: string): void {
    if (!token) {
      this._currentUser = null;
      this._isLoggedInSubject.next(false);
      return;
    }
    const {sub, firstName, lastName, isVerified, personId, roles} =
      this.tokenService.decryptToken(token);
    this._currentUser = {
      id: sub,
      firstName,
      lastName,
      isVerified,
      personId,
      roles,
    };
    this._isLoggedInSubject.next(true);
  }

  isLoggedIn(): boolean {
    return this._isLoggedInSubject.value;
  }

  clearCurrentUser(): void {
    this._currentUser = null;
    this._isLoggedInSubject.next(false);
  }
}


