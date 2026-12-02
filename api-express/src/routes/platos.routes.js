import { Router } from 'express';

import {
    listarPlatos,
    obtenerPlato,
    crearPlato,
    actualizarPlato,
    eliminarPlato
} from '../controllers/platos.controller.js';

import {
    verificarToken,
    soloAdmin
} from '../middlewares/auth.js';

import { asyncHandler } from '../middlewares/errores.js';

const router = Router();

router.get('/', asyncHandler(listarPlatos));

router.get('/:id', asyncHandler(obtenerPlato));

router.post(
    '/',
    verificarToken,
    soloAdmin,
    asyncHandler(crearPlato)
);

router.put(
    '/:id',
    verificarToken,
    soloAdmin,
    asyncHandler(actualizarPlato)
);

router.delete(
    '/:id',
    verificarToken,
    soloAdmin,
    asyncHandler(eliminarPlato)
);

export default router;