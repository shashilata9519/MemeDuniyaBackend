import express from 'express'
import { upload } from '../middleware/upload.js';
import UserController from '../controller/userController.js';
import GlobalMiddleware from '../middleware/globalMiddleware.js';



class UserRouter {
    constructor() {
        this.router = express.Router()
        this.postRoutes()
        this.getRoutes()
        this.deleteRouter()
        this.patchRouter()
    }

    postRoutes() {
        this.router.post("/:userId/follow", GlobalMiddleware.Authenticate, UserController.toggleFollow);

    }
    getRoutes() {

        this.router.get("/profile/:id", GlobalMiddleware.Authenticate, UserController.getProfile);
        this.router.get('/:userId/follow-details',UserController.getFollowerDetail)
    }


    patchRouter() {

    }
    deleteRouter(){
        this.router.delete('/:id',UserController.deleteUserById)
    }
}

export default new UserRouter().router