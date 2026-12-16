import express from 'express';
import cookieParser from 'cookie-parser';
import configRoutes from './routes/index.js';
import { setupSockets } from './sockets/index.js';

const app = express();

app.use(express.json());
app.use(cookieParser());

/*
Middleware functions go here
*/

configRoutes(app);

app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    console.error(err);
    res.status(err.status ?? 500).json({ error: err.status ? err.message : "Internal server error" });
});

const server = app.listen(3000, () => {
    console.log("We've now got a server!");
    console.log("Your routes will be running on http://localhost:3000");
});

setupSockets(server);