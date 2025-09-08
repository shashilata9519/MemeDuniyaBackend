import express from 'express'
import MemeController from '../controller/memesController.js'
import { upload } from '../middleware/upload.js';
import GlobalMiddleware from '../middleware/globalMiddleware.js';


class MemesRouter {
    constructor() {
        this.router = express.Router()
        this.postRoutes()
        this.getRoutes()
        this.deleteRoutes()
        this.patchRouter()
    }

    postRoutes() {
        this.router.post('/createMeme', GlobalMiddleware.Authenticate,upload.single("file"), MemeController.CreatePost)
        this.router.post('/seed', MemeController.Seed)
        // this.router.post("/:memeId/comment",GlobalMiddleware.Authenticate, MemeController.AddComment);

        this.router.post("/:memeId/save", GlobalMiddleware.Authenticate,MemeController.savedToggle);
        this.router.post("/:memeId/:type", GlobalMiddleware.Authenticate, MemeController.AddCommentOrReply);
        

    }
    getRoutes() {
        this.router.get('/getMeme', MemeController.GetMemes)
        this.router.get('/getTrendingMeme', MemeController.GetTrendingMemes)
        // this.router.get("/search", MemeController.searchMemes);


        // Get meme by ID
        this.router.get("/memes/:id", MemeController.GetMemeById);
        this.router.get("/userMeme", GlobalMiddleware.Authenticate,MemeController.getMemesByUser);
        this.router.get("/userlikes", GlobalMiddleware.Authenticate,MemeController.getLikedMemesByUser);
        this.router.get("/userSaved", GlobalMiddleware.Authenticate,MemeController.getSavedMemesByUser);

    }

    deleteRoutes() {

        // Delete all memes
        this.router.delete("/memes", MemeController.DeleteAllMemes);

        // Delete meme by ID
        this.router.delete("/memes/:id", MemeController.DeleteMemeById);
    }
    patchRouter() {
        this.router.patch("/updateMemes/:id", upload.single("image"), MemeController.UpdateMeme)
        this.router.patch("/:memeId/like", GlobalMiddleware.Authenticate, MemeController.ToggleLike);
    }
}

export default new MemesRouter().router