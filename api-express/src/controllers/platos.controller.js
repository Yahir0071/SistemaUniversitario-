import {
    leerDB,
    modificarDB,
    siguienteId
} from '../data/database.js';

import { ErrorAPI } from '../middlewares/errores.js';

import {
    validarPlato
} from '../../../core-js/validadores.js';

function buscarPlato(db, id) {
    const plato = db.platos.find(
        p => String(p.id) === String(id)
    );

    if (!plato) {
        throw new ErrorAPI(404, 'Plato no encontrado');
    }

    return plato;
}

function prepararPlato(datos) {
    const plato = {
        nombre: typeof datos.nombre === 'string'
            ? datos.nombre.trim() : '',
        categoria: typeof datos.categoria === 'string'
            ? datos.categoria.trim() : '',
        precio: Number(datos.precio),
        ingredientes: datos.ingredientes,
        estado: datos.estado,
        ...(datos.imagen !== undefined
            ? { imagen: typeof datos.imagen === 'string' ? datos.imagen.trim() : '' }
            : {})
    };

    const errores = validarPlato(plato);

    if (
        Array.isArray(plato.ingredientes) &&
        !plato.ingredientes.every(i => typeof i === 'string')
    ) {
        errores.push('Los ingredientes deben ser cadenas');
    }

    if (errores.length > 0) {
        throw new ErrorAPI(
            400,
            'Datos del plato inválidos',
            errores
        );
    }

    return plato;
}

export async function listarPlatos(req, res) {
    const db = await leerDB();

    let platos = db.platos;

    const { categoria, q, estado } = req.query;

    if (categoria) {
        platos = platos.filter(
            p => p.categoria === categoria
        );
    }

    if (estado) {
        platos = platos.filter(
            p => p.estado === estado
        );
    }

    if (q) {
        const busqueda = String(q).toLowerCase();

        platos = platos.filter(p =>
            p.nombre.toLowerCase().includes(busqueda) ||
            p.categoria.toLowerCase().includes(busqueda)
        );
    }

    res.json(platos);
}

export async function obtenerPlato(req, res) {
    const db = await leerDB();

    res.json(buscarPlato(db, req.params.id));
}

export async function crearPlato(req, res) {
    const datos = prepararPlato(req.body);

    const plato = await modificarDB(db => {
        const nuevo = {
            id: siguienteId(db.platos),
            ...datos
        };

        db.platos.push(nuevo);

        return nuevo;
    });

    res.status(201).json(plato);
}

export async function actualizarPlato(req, res) {
    const datos = prepararPlato(req.body);

    const plato = await modificarDB(db => {
        const existente = buscarPlato(db, req.params.id);

        Object.assign(existente, datos);

        return existente;
    });

    res.json(plato);
}

export async function eliminarPlato(req, res) {
    await modificarDB(db => {
        const plato = buscarPlato(db, req.params.id);

        const tienePedidos = db.pedidos.some(
            p => Number(p.platoId) === Number(plato.id)
        );

        if (tienePedidos) {
            throw new ErrorAPI(
                409,
                'No se puede eliminar un plato con pedidos asociados'
            );
        }

        db.platos = db.platos.filter(
            p => p.id !== plato.id
        );
    });

    res.status(204).end();
}