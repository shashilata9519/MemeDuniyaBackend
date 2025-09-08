import express from 'express'
import mongoose from 'mongoose'
import dotenv from 'dotenv'
import MemesRouter from './router/memesRouter.js'
import cors from "cors"
import authRouter from './router/authRouter.js'
import userRouter from './router/userRouter.js'
import morgan from 'morgan'
import fs from 'fs'
import path from 'path'
import { createServer } from "http"   // 👈 Needed for socket.io
import { Server as SocketIOServer } from "socket.io"
import notificationRouter from './router/notificationRouter.js'

dotenv.config({ path: `.env.${process.env.NODE_ENV || 'development'}` })

class Server {
    constructor() {
        this.app = express()
        this.httpServer = createServer(this.app)  // 👈 Create HTTP server
        this.io = new SocketIOServer(this.httpServer, {
            cors: {
                origin: "*", // change to your frontend domain
                methods: ["GET", "POST"]
            }
        })

        this.database()
        this.config()
        this.logger()
        this.sockets();
        this.router()
        this.errorHandler()

    }

    logger() {
        const logDir = path.join(process.cwd(), 'logs');
        if (!fs.existsSync(logDir)) {
            fs.mkdirSync(logDir);
        }
        const accessLogStream = fs.createWriteStream(path.join(logDir, 'access.log'), { flags: 'a' });
        this.app.use(morgan('combined', { stream: accessLogStream }));
    }

    config() {
        this.app.use(cors());
        this.app.use(express.json());
        this.app.use(express.urlencoded({ extended: true }));
        // pass io instance to controllers
        this.app.use((req, res, next) => {
            req.io = this.io;
            next();
        });
    }

    router() {
        this.app.use('/api', MemesRouter)
        this.app.use('/auth', authRouter)
        this.app.use('/user', userRouter)
        this.app.use('/notifications', notificationRouter);
    }

    async database() {
        try {
            await mongoose.connect(process.env.MONGO_URI)
            console.log("✅ Database connected")
        } catch (error) {
            console.log("❌ DB error", error.message)
            process.exit(1);
        }
    }

    errorHandler() {
        this.app.use((err, req, res, next) => {
            const statusCode = res.statusCode !== 200 ? res.statusCode : 500;
            res.status(statusCode).json({
                message: err.message || "Internal Server Error",
                stack: process.env.NODE_ENV === "production" ? null : err.stack,
            });
        })
    }

    sockets() {
        this.io.on('connection', (socket) => {
            console.log('✅ Socket connected:', socket.id);

            // join user-specific room (use auth in real-world apps)
            socket.on('register', (userId) => {
                socket.join(userId);
                console.log(`📌 User ${userId} joined room`);
            });

            socket.on('disconnect', () => {
                console.log('❌ Socket disconnected:', socket.id);
            });
        });
    }

    listen(port) {
        this.httpServer.listen(port, () => {
            console.log(`🚀 Server running on port ${port}`)
        })
    }
}

export default new Server()
