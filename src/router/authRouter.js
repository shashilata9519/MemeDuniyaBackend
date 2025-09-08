import express from 'express'
import { upload } from '../middleware/upload.js';
import AuthController from '../controller/authController.js';
import globalMiddleware from '../middleware/globalMiddleware.js'


class AuthRouter {
    constructor() {
        this.router = express.Router()
        this.postRoutes()
        this.getRoutes()
        this.patchRouter()
    }

    postRoutes() {
        this.router.post('/signup', AuthController.Signup)
        this.router.post('/login', AuthController.Login)
    }
    getRoutes() {
        // this.router.get('/getMeme', MemeController.GetMemes)
        // this.router.get('/getTrendingMeme', MemeController.GetTrendingMemes)

        // // Get meme by ID
        

    }


    patchRouter() {
        this.router.patch(
            "/profile",
            globalMiddleware.Authenticate,
            upload.single("image"), // optional avatar upload
            AuthController.UpdateProfile
        );
    }
}

export default new AuthRouter().router