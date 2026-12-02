import { readFile, writeFile, rename } from 'node:fs/promises';

const rutaDB = new URL('./db.json', import.meta.url);
const temporal = new URL('./db.json.tmp', import.meta.url);

let cola = Promise.resolve();

export async function leerDB() {
    const contenido = await readFile(rutaDB, 'utf8');
    return JSON.parse(contenido);
}

export async function guardarDB(db) {
    await writeFile(
        temporal,
        JSON.stringify(db, null, 2),
        'utf8'
    );

    await rename(temporal, rutaDB);
}

export function modificarDB(operacion) {
    const tarea = cola.then(async () => {
        const db = await leerDB();
        const resultado = await operacion(db);

        await guardarDB(db);

        return resultado;
    });

    cola = tarea.catch(() => {});

    return tarea;
}

export function siguienteId(elementos) {
    return elementos.reduce(
        (maximo, elemento) =>
            Math.max(maximo, Number(elemento.id)),
        0
    ) + 1;
}