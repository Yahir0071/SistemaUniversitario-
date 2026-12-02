import { Router } from 'express';

import {
    listarPedidos,
    obtenerPedido,
    crearPedido,
    cambiarEstado,
    cancelarPedido,
    listarPedidosPublicos
} from '../controllers/pedidos.controller.js';

import {
    verificarToken,
    soloAdmin
} from '../middlewares/auth.js';

import { asyncHandler } from '../middlewares/errores.js';

const router = Router();

router.get(
    '/publicos',
    asyncHandler(listarPedidosPublicos)
);

router.get(
    '/',
    verificarToken,
    asyncHandler(listarPedidos)
);

router.get(
    '/:id',
    verificarToken,
    asyncHandler(obtenerPedido)
);

router.post(
    '/',
    verificarToken,
    asyncHandler(crearPedido)
);

router.patch(
    '/:id',
    verificarToken,
    soloAdmin,
    asyncHandler(cambiarEstado)
);

router.delete(
    '/:id',
    verificarToken,
    asyncHandler(cancelarPedido)
);

export default router;