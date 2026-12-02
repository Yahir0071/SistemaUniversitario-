import express from 'express';
import cors from 'cors';

import authRoutes from './routes/auth.routes.js';
import platosRoutes from './routes/platos.routes.js';
import pedidosRoutes from './routes/pedidos.routes.js';
import usuariosRoutes from './routes/usuarios.routes.js';
import estadisticasRoutes from './routes/estadisticas.routes.js';

import {
    registrarPeticion
} from './middlewares/logger.js';

import {
    rutaNoEncontrada,
    manejarErrores
} from './middlewares/errores.js';

const app = express();

const PORT = Number(
    process.env.FOODCAMPUS_PORT || 3000
);

app.use(registrarPeticion);
app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.json({
        nombre: 'FoodCampus API',
        version: '5.0',
        estado: 'En funcionamiento'
    });
});

app.use('/auth', authRoutes);
app.use('/platos', platosRoutes);
app.use('/pedidos', pedidosRoutes);
app.use('/usuarios', usuariosRoutes);
app.use('/estadisticas', estadisticasRoutes);

app.use(rutaNoEncontrada);
app.use(manejarErrores);

app.listen(PORT, () => {
    console.log(
        `FoodCampus API en http://localhost:${PORT}`
    );
});