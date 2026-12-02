import jwt from 'jsonwebtoken';
import { randomBytes } from 'node:crypto';

const SECRETO =
    process.env.JWT_SECRETO ||
    randomBytes(32).toString('hex');

export function firmarToken(usuario) {
    return jwt.sign(
        {
            id: usuario.id,
            rol: usuario.rol
        },
        SECRETO,
        {
            expiresIn: '2h',
            algorithm: 'HS256'
        }
    );
}

export function verificarToken(req, res, next) {
    const [tipo, token] =
        (req.headers.authorization || '').split(' ');

    if (tipo !== 'Bearer' || !token) {
        return res.status(401).json({
            error: 'Token requerido'
        });
    }

    try {
        req.usuario = jwt.verify(token, SECRETO, {
            algorithms: ['HS256']
        });

        next();

    } catch {
        return res.status(401).json({
            error: 'Token inválido o vencido'
        });
    }
}

export function soloAdmin(req, res, next) {
    if (req.usuario?.rol !== 'admin') {
        return res.status(403).json({
            error: 'Acceso exclusivo para administradores'
        });
    }

    next();
}