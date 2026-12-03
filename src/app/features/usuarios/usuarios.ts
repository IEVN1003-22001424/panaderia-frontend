import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { UsuariosAdminService } from '../../core/services/usuarios-admin.service';
import { UsuarioAdmin } from '../../core/models/usuario.model';

type Filtro = 'todos' | 'activos' | 'inactivos';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './usuarios.html'
})
export class Usuarios implements OnInit {
  private readonly api = inject(UsuariosAdminService);
  readonly usuarios = signal<UsuarioAdmin[]>([]);
  readonly cargando = signal(false);
  readonly procesandoId = signal<number | null>(null);
  readonly error = signal('');
  readonly mensaje = signal('');
  readonly busqueda = signal('');
  readonly filtro = signal<Filtro>('todos');

  readonly filtrados = computed(() => {
    const q = this.busqueda().trim().toLocaleLowerCase();
    return this.usuarios().filter(u => {
      if (this.filtro() === 'activos' && !u.activo) return false;
      if (this.filtro() === 'inactivos' && u.activo) return false;
      return `${u.nombre} ${u.apellidos} ${u.correo} ${u.roles.join(' ')}`
        .toLocaleLowerCase().includes(q);
    });
  });
  readonly activos = computed(() => this.usuarios().filter(u => u.activo).length);
  readonly clientes = computed(() => this.usuarios().filter(u => u.roles.includes('cliente')).length);

  ngOnInit(): void { this.cargar(); }

  cargar(): void {
    this.cargando.set(true);
    this.error.set('');
    this.api.listar().subscribe({
      next: r => { this.usuarios.set(r.usuarios || []); this.cargando.set(false); },
      error: e => {
        this.cargando.set(false);
        this.error.set(e.error?.message || 'No se pudieron consultar los usuarios.');
      }
    });
  }

  cambiarEstado(u: UsuarioAdmin): void {
    if (this.procesandoId() !== null || u.roles.includes('administrador')) return;
    this.error.set('');
    this.mensaje.set('');
    this.procesandoId.set(u.id);
    this.api.cambiarEstado(u.id, !u.activo).subscribe({
      next: r => {
        this.usuarios.update(lista => lista.map(x => x.id === u.id ? { ...x, activo: r.usuario.activo } : x));
        this.procesandoId.set(null);
        this.mensaje.set(r.message || 'Estado actualizado.');
      },
      error: e => {
        this.procesandoId.set(null);
        this.error.set(e.error?.message || 'No se pudo actualizar el usuario.');
      }
    });
  }
}
