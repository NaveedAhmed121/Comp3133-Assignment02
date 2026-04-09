import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { map, tap } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface User {
  _id: string;
  username: string;
  email: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly STORAGE_KEY = 'currentUser';

  constructor(private http: HttpClient, private router: Router) {}

  isLoggedIn(): boolean {
    return !!localStorage.getItem(this.STORAGE_KEY);
  }

  getUser(): User | null {
    const raw = localStorage.getItem(this.STORAGE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  }

  login(usernameOrEmail: string, password: string): Observable<User> {
    const query = `
      query Login($input: LoginInput!) {
        login(input: $input) { _id username email }
      }
    `;
    return this.http
      .post<{ data: { login: User } }>(environment.graphqlUri, {
        query,
        variables: { input: { usernameOrEmail, password } },
      })
      .pipe(
        map((res) => {
          if (!res.data?.login) throw new Error('Invalid credentials');
          return res.data.login;
        }),
        tap((user) => localStorage.setItem(this.STORAGE_KEY, JSON.stringify(user)))
      );
  }

  signup(username: string, email: string, password: string): Observable<User> {
    const query = `
      mutation Signup($input: SignupInput!) {
        signup(input: $input) { _id username email }
      }
    `;
    return this.http
      .post<{ data: { signup: User } }>(environment.graphqlUri, {
        query,
        variables: { input: { username, email, password } },
      })
      .pipe(
        map((res) => {
          if (!res.data?.signup) throw new Error('Signup failed');
          return res.data.signup;
        }),
        tap((user) => localStorage.setItem(this.STORAGE_KEY, JSON.stringify(user)))
      );
  }

  logout(): void {
    localStorage.removeItem(this.STORAGE_KEY);
    this.router.navigate(['/login']);
  }
}
