import cors from "cors";
import express, { type Request, type Response } from "express";
import fs from "fs";
import { DATA_DIR, POST_FILE } from "./config/consts";
import postRouter from "./routes/posts.route";
const app = express();
const port = process.env.PORT ?? 3000;

app.use(
  cors({
    origin: "*",
    credentials: false,
  }),
);
app.use(express.json());

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

if (!fs.existsSync(POST_FILE)) {
  fs.writeFileSync(POST_FILE, JSON.stringify([], null, 2));
}

app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({ status: "health", service: "blog-api" });
});

app.use("/api/v1/posts", postRouter);
app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
