import { Router } from "express";
import { PostController } from "../controller/posts.controller";

const router = Router();

const postController = new PostController();

router.get("/", postController.getAll);
router.post("/", postController.create);

export default router;
