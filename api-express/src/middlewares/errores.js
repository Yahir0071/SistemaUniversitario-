export class ErrorAPI extends Error {
    constructor(status, mensaje, errores = []) {
        super(mensaje);

        this.status = status;
        this.errores = errores;
    }
}

export function asyncHandler(funcion) {
    return (req, res, next) => {
        Promise.resolve()
            .then(() => funcion(req, res, next))
            .catch(next);
    };
}

export function rutaNoEncontrada(req, res, next) {
    next(new ErrorAPI(404, 'Ruta no encontrada'));
}

export function manejarErrores(err, req, res, next) {
    const status = err.status || 500;

    if (status >= 500) {
        console.error(err);
    }

    res.status(status).json({
        error: status >= 500
            ? 'Error interno del servidor'
            : err.message,
        errores: err.errores || []
    });
}