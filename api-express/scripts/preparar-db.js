import { readFile } from 'node:fs/promises';
import bcrypt from 'bcryptjs';
import { guardarDB, leerDB } from '../src/data/database.js';

const origen = new URL('../../api-mock/db.json', import.meta.url);
const esHash = (password) => /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(password);

async function prepararDB() {
    let db;
    let necesitaGuardar = false;

    try {
        db = await leerDB();
    } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        db = JSON.parse(await readFile(origen, 'utf8'));
        necesitaGuardar = true;
    }

    for (const usuario of db.usuarios) {
        if (!esHash(usuario.password)) {
            usuario.password = await bcrypt.hash(usuario.password, 10);
            necesitaGuardar = true;
        }
    }

    if (necesitaGuardar) {
        await guardarDB(db);
    }

    console.log('Base de datos preparada correctamente.');
}

prepararDB().catch(error => {
    console.error(error);
    process.exitCode = 1;
});