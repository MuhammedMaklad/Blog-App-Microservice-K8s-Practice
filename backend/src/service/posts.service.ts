import fs from "fs";
import { POST_FILE } from "../config/consts";
import { Post } from "../models/post";

class PostService {
  posts: Post[];
  constructor() {
    try {
      const data = fs.readFileSync(POST_FILE, "utf-8");
      this.posts = JSON.parse(data) as Post[];
    } catch {
      this.posts = [];
    }
  }

  getAll(): Post[] {
    return [...this.posts];
  }

  create(title: string, content: string): Post {
    const newPost: Post = {
      id: Date.now().toString(),
      title,
      content,
      timestamp: new Date().toISOString(),
    };
    this.posts.push(newPost);

    fs.writeFileSync(POST_FILE, JSON.stringify(this.posts, null, 2));
    return newPost;
  }
}

export default PostService;
