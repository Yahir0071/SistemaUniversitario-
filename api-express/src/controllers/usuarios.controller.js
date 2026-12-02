import { leerDB } from '../data/database.js';
import { ErrorAPI } from '../middlewares/errores.js';

import {
    Usuario
} from '../../../core-js/modelos.js';

export async function obtenerUsuario(req, res) {
    const id = req.params.id;

    if (
        req.usuario.rol !== 'admin' &&
        String(req.usuario.id) !== String(id)
    ) {
        throw new ErrorAPI(
            403,
            'No tienes permiso para consultar este perfil'
        );
    }

    const db = await leerDB();

    const usuario = db.usuarios.find(
        u => String(u.id) === String(id)
    );

    if (!usuario) {
        throw new ErrorAPI(404, 'Usuario no encontrado');
    }

    res.json(new Usuario(usuario).perfilPublico());
}

export async function listarUsuarios(req, res) {
    const db = await leerDB();

    res.json(
        db.usuarios.map(
            u => new Usuario(u).perfilPublico()
        )
    );
}