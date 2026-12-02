import { leerDB } from '../data/database.js';

import {
    pedidosPorEstado,
    ventasPorPlato,
    categoriasUnicas,
    rankingPlatos
} from '../../../core-js/estadisticas.js';

export async function obtenerEstadisticas(req, res) {
    const db = await leerDB();

    res.json({
        totalPlatos: db.platos.length,
        totalPedidos: db.pedidos.length,
        porEstado: pedidosPorEstado(db.pedidos),
        ventasPorPlato: Object.fromEntries(
            ventasPorPlato(db.pedidos)
        ),
        categorias: categoriasUnicas(db.platos),
        ranking: rankingPlatos(db.pedidos)
    });
}