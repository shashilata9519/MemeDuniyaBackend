import express from 'express'
import notificationController from '../controller/notificationController.js'
import GlobalMiddleware from '../middleware/globalMiddleware.js'
class NotificationRouter {
    constructor() {
        this.router = express.Router()
        this.postRoutes()
        this.getRoutes()
        this.patchRouter()
    }

    postRoutes() {
        this.router.post('/', notificationController.createNotification);

    }
    getRoutes() {
        this.router.get('/', GlobalMiddleware.Authenticate, notificationController.getNotifications);


    }


    patchRouter() {
        this.router.patch('/:id/read', notificationController.markAsRead);

    }
}


export default new NotificationRouter().router
