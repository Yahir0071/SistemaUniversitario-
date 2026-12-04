import {
    leerDB,
    modificarDB,
    siguienteId
} from '../data/database.js';

import { ErrorAPI } from '../middlewares/errores.js';

import {
    validarPedido,
    esHora,
    esFecha
} from '../../../core-js/validadores.js';

import {
    Pedido
} from '../../../core-js/modelos.js';

import {
    crearGeneradorCodigos
} from '../../../core-js/estadisticas.js';

function buscarPedido(db, id) {
    const pedido = db.pedidos.find(
        p => String(p.id) === String(id)
    );

    if (!pedido) {
        throw new ErrorAPI(404, 'Pedido no encontrado');
    }

    return pedido;
}

function verificarPropietario(req, pedido) {
    const esAdmin = req.usuario.rol === 'admin';

    const esPropietario =
        Number(req.usuario.id) === Number(pedido.usuarioId);

    if (!esAdmin && !esPropietario) {
        throw new ErrorAPI(403, 'No tienes acceso a este pedido');
    }
}

function generarCodigo(db) {
    const ultimo = db.pedidos.reduce((maximo, pedido) => {
        const coincidencia = /^PED-(\d+)$/.exec(pedido.codigo);

        return coincidencia
            ? Math.max(maximo, Number(coincidencia[1]))
            : maximo;
    }, 0);

    const contador = Math.max(
        ultimo,
        Number(db.ultimoCodigoPedido || 0)
    );

    const generador = crearGeneradorCodigos('PED', contador);
    const codigo = generador();

    db.ultimoCodigoPedido = contador + 1;

    return codigo;
}

function filtrarPedidos(pedidos, query, incluirUsuario = true) {
    let resultado = [...pedidos];

    const campos = [
        'platoId',
        'estado',
        'codigo',
        'fecha'
    ];
    if (incluirUsuario) campos.push('usuarioId');

    for (const campo of campos) {
        if (query[campo] !== undefined) {
            resultado = resultado.filter(
                p => String(p[campo]) === String(query[campo])
            );
        }
    }

    if (query.fecha_gte) {
        resultado = resultado.filter(
            p => p.fecha >= query.fecha_gte
        );
    }

    if (query.fecha_lte) {
        resultado = resultado.filter(
            p => p.fecha <= query.fecha_lte
        );
    }

    const campo = query._sort;

    if (['id', 'fecha', 'creadoEn', 'codigo'].includes(campo)) {
        const direccion = query._order === 'desc' ? -1 : 1;

        resultado.sort((a, b) => {
            if (a[campo] > b[campo]) return direccion;
            if (a[campo] < b[campo]) return -direccion;
            return 0;
        });
    }

    return resultado;
}

export async function listarPedidos(req, res) {
    const db = await leerDB();

    let pedidos = db.pedidos;

    if (req.usuario.rol !== 'admin') {
        pedidos = pedidos.filter(
            p => Number(p.usuarioId) === Number(req.usuario.id)
        );
    }

    res.json(filtrarPedidos(pedidos, req.query));
}

export async function obtenerPedido(req, res) {
    const db = await leerDB();

    const pedido = buscarPedido(db, req.params.id);

    verificarPropietario(req, pedido);

    res.json(pedido);
}

export async function crearPedido(req, res) {
    const pedido = await modificarDB(db => {
        const datos = req.body;

        const plato = db.platos.find(
            p => Number(p.id) === Number(datos.platoId)
        );

        if (!plato) {
            throw new ErrorAPI(
                404,
                'El plato solicitado no existe'
            );
        }

        if (plato.estado !== 'disponible') {
            throw new ErrorAPI(
                409,
                'El plato figura como agotado'
            );
        }

        const usuarioId = req.usuario.id;

        const usuario = db.usuarios.find(
            u => Number(u.id) === Number(usuarioId)
        );

        if (!usuario) {
            throw new ErrorAPI(404, 'Usuario no encontrado');
        }

        const datosPedido = {
            platoId: plato.id,
            usuarioId,
            fecha: datos.fecha,
            cantidad: Number(datos.cantidad),
            precioUnitario: Number(plato.precio),
            notas: typeof datos.notas === 'string'
                ? datos.notas : '',
            estado: 'pendiente',
            creadoEn: new Date().toISOString()
        };

        const modelo = new Pedido(datosPedido);

        const errores = validarPedido({
            ...datosPedido,
            precioTotal: modelo.precioTotal
        });

        if (
            typeof datos.fecha !== 'string' ||
            !esFecha(datos.fecha)
        ) {
            if (!errores.some(e => e.includes('Fecha'))) {
                errores.push('Fecha inválida');
            }
        }

        if (!esHora(datos.hora)) {
            errores.push('Hora inválida. Utiliza HH:mm');
        }

        if (errores.length > 0) {
            throw new ErrorAPI(
                400,
                'Datos del pedido inválidos',
                errores
            );
        }

        if (
            datos.precioTotal !== undefined &&
            (
                !Number.isFinite(Number(datos.precioTotal)) ||
                Math.abs(
                    Number(datos.precioTotal) - modelo.precioTotal
                ) > 0.01
            )
        ) {
            throw new ErrorAPI(
                409,
                'El precio total no coincide con el precio actual'
            );
        }

        const duplicado = db.pedidos.some(
            p =>
                p.estado !== 'rechazada' &&
                Number(p.usuarioId) === Number(usuarioId) &&
                p.fecha === datos.fecha &&
                (p.hora || p.creadoEn?.slice(11, 16)) === datos.hora
        );

        if (duplicado) {
            throw new ErrorAPI(
                409,
                'Ya tienes un pedido activo para esa fecha y hora'
            );
        }

        const nuevo = {
            ...datosPedido,
            id: siguienteId(db.pedidos),
            codigo: generarCodigo(db),
            hora: datos.hora,
            precioTotal: modelo.precioTotal
        };

        db.pedidos.push(nuevo);

        return nuevo;
    });

    res.status(201).json(pedido);
}

export async function cambiarEstado(req, res) {
    const { estado } = req.body;

    if (!['aprobada', 'rechazada'].includes(estado)) {
        throw new ErrorAPI(
            400,
            'El estado debe ser aprobada o rechazada'
        );
    }

    const pedido = await modificarDB(db => {
        const actual = buscarPedido(db, req.params.id);

        if (actual.estado !== 'pendiente') {
            throw new ErrorAPI(
                409,
                'El pedido ya no está pendiente'
            );
        }

        actual.estado = estado;

        return actual;
    });

    res.json(pedido);
}

export async function cancelarPedido(req, res) {
    await modificarDB(db => {
        const pedido = buscarPedido(db, req.params.id);

        verificarPropietario(req, pedido);

        if (pedido.estado !== 'pendiente') {
            throw new ErrorAPI(
                409,
                'Solo se pueden cancelar pedidos pendientes'
            );
        }

        db.pedidos = db.pedidos.filter(
            p => p.id !== pedido.id
        );
    });

    res.status(204).end();
}

export async function listarPedidosPublicos(req, res) {
    const db = await leerDB();

    const publicos = db.pedidos.map(p => ({
        id: p.id,
        codigo: p.codigo,
        platoId: p.platoId,
        fecha: p.fecha,
        hora: p.hora || p.creadoEn?.slice(11, 16),
        cantidad: p.cantidad,
        precioUnitario: p.precioUnitario,
        precioTotal: p.precioTotal,
        estado: p.estado
    }));

    res.json(filtrarPedidos(publicos, req.query, false));
}