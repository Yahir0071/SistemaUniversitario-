import { Router } from 'express';

import {
    obtenerEstadisticas
} from '../controllers/estadisticas.controller.js';

import {
    verificarToken
} from '../middlewares/auth.js';

import { asyncHandler } from '../middlewares/errores.js';

const router = Router();

router.get(
    '/',
    verificarToken,
    asyncHandler(obtenerEstadisticas)
);

export default router;