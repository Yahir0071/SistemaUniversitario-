import bcrypt from 'bcryptjs';

import { leerDB } from '../data/database.js';
import { firmarToken } from '../middlewares/auth.js';
import { ErrorAPI } from '../middlewares/errores.js';

import {
    esCorreoUTP
} from '../../../core-js/validadores.js';

import {
    Usuario
} from '../../../core-js/modelos.js';

export async function login(req, res) {
    const { correo, password } = req.body;

    if (
        typeof correo !== 'string' ||
        typeof password !== 'string' ||
        !esCorreoUTP(correo.trim()) ||
        !password
    ) {
        throw new ErrorAPI(400, 'Credenciales inválidas');
    }

    const db = await leerDB();

    const usuario = db.usuarios.find(
        u => u.correo.toLowerCase() ===
            correo.trim().toLowerCase()
    );

    if (!usuario) {
        throw new ErrorAPI(
            401,
            'Correo o contraseña incorrectos'
        );
    }

    const coincide = await bcrypt.compare(
        password,
        usuario.password
    );

    if (!coincide) {
        throw new ErrorAPI(
            401,
            'Correo o contraseña incorrectos'
        );
    }

    const token = firmarToken(usuario);

    const perfil = new Usuario(usuario).perfilPublico();

    res.json({
        token,
        usuario: perfil
    });
}