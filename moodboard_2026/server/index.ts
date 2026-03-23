import express from "express";
import { createServer } from "http";
import path from "path";
import { fileURLToPath } from "url";
import { generateTypographyArt } from "./typographyArt";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const server = createServer(app);

  app.use(express.json({ limit: "10mb" }));

  app.post("/api/typography-art", async (req, res) => {
    try {
      const result = await generateTypographyArt(req.body?.prompt);
      res.status(result.status).json(result.body);
    } catch (error: any) {
      res.status(500).json({ error: String(error?.message || error || "unknown error") });
    }
  });

  const staticPath =
    process.env.NODE_ENV === "production"
      ? path.resolve(__dirname, "public")
      : path.resolve(__dirname, "..", "dist", "public");

  app.use(express.static(staticPath));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(staticPath, "index.html"));
  });

  const port = process.env.PORT || 3000;
  const host = process.env.HOST || "127.0.0.1";
  server.listen(Number(port), host, () => {
    console.log(`Server running on http://${host}:${port}/`);
  });
}

startServer().catch(console.error);
