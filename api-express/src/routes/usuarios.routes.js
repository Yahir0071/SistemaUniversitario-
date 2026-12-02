import { Router } from 'express';

import {
    obtenerUsuario,
    listarUsuarios
} from '../controllers/usuarios.controller.js';

import {
    verificarToken,
    soloAdmin
} from '../middlewares/auth.js';

import { asyncHandler } from '../middlewares/errores.js';

const router = Router();

router.get(
    '/',
    verificarToken,
    soloAdmin,
    asyncHandler(listarUsuarios)
);

router.get(
    '/:id',
    verificarToken,
    asyncHandler(obtenerUsuario)
);

export default router;