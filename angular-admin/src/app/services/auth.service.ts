import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs';
import { Usuario } from '../models/interfaces';
import { API_URL } from './api';

const TOKEN_KEY = 'foodcampus_admin_token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly sesion = signal(localStorage.getItem(TOKEN_KEY));
  readonly token = this.sesion.asReadonly();

  login(correo: string, password: string) {
    return this.http.post<{ token: string; usuario: Usuario }>(`${API_URL}/auth/login`, {
      correo: correo.trim().toLowerCase(),
      password,
    }).pipe(
      map(({ token, usuario }) => {
        if (usuario.rol !== 'admin') {
          throw new Error('El panel requiere una cuenta de administrador.');
        }
        localStorage.setItem(TOKEN_KEY, token);
        this.sesion.set(token);
      }),
    );
  }

  logout() {
    localStorage.removeItem(TOKEN_KEY);
    this.sesion.set(null);
  }
}
