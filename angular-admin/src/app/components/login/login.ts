import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  templateUrl: './login.html',
})
export class Login {
  private readonly auth = inject(AuthService);
  protected correo = '';
  protected password = '';
  protected readonly cargando = signal(false);
  protected readonly error = signal('');

  protected cargarDemo() {
    this.correo = 'admin1@utp.edu.pe';
    this.password = 'admin123';
    this.error.set('');
  }

  protected iniciarSesion() {
    if (this.cargando()) return;
    this.cargando.set(true);
    this.error.set('');

    this.auth.login(this.correo, this.password).pipe(
      finalize(() => this.cargando.set(false)),
    ).subscribe({
      error: (error: Error) => {
        if (error instanceof HttpErrorResponse) {
          this.error.set(error.status === 401
            ? 'Correo o contraseña incorrectos.'
            : error.error?.error || 'No se pudo iniciar sesión. Comprueba la conexión con la API.');
          return;
        }
        this.error.set(error.message);
      },
    });
  }
}
