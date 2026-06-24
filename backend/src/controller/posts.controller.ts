import { Request, Response } from "express";
import PostService from "../service/posts.service";

export class PostController {
  private postService: PostService;

  constructor() {
    this.postService = new PostService();
  }

  getAll = (req: Request, res: Response) => {
    const posts = this.postService.getAll();
    return res.status(200).json({
      msg: "retrieve all posts",
      data: posts,
    });
  };
  create = (
    req: Request<
      {},
      {},
      {
        title: string;
        content: string;
      }
    >,
    res: Response,
  ) => {
    const { title, content } = req.body;
    if (!title || !content) {
      res.status(400).json({
        msg: "invalid post data",
      });
      return;
    }
    const newPost = this.postService.create(title, content);
    res.status(201).json({
      msg: "post created",
      data: newPost,
    });
  };
}
