import express from "express";
import multer from "multer";
import cors from "cors";
import path from "path";
import { Queue } from 'bullmq';
import { cwd } from "process";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { QdrantVectorStore } from "@langchain/qdrant";
// import { fileURLToPath } from "url";

const queue = new Queue("file-upload-queue", { connection: { host: 'localhost', port: 6379 } }); // Initialize BullMQ queue 

// const __filename = fileURLToPath(import.meta.url);
// const __dirname = path.dirname(__filename);
// console.log("dir name", __dirname);


// Multer storage setup


     
const storage = multer.diskStorage({
destination: (req, file, cb) => {
    cb(null, "uploads/"); // relative folder
  },
    filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + "-" + file.originalname);
  },
});

const upload = multer({ storage });

const app = express();

// Middlewares
app.use(express.json());
app.use(cors({ origin: "http://localhost:3000" }));

// Routes
app.get("/", (_, res) => {
  res.json({ message: "Server running " });
});

app.post("/upload", upload.single("file"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No file uploaded" });
  }
  await queue.add("file-upload", JSON.stringify({  //enqueue events
    filename: req.file.originalname,
    destination: req.file.destination,
    path: req.file.path
  }));
  res.json({
    message: "File uploaded successfully ✅",
    file: req.file,
  });
});

app.get("/chat",async (req,res)=>{
  const query = "You may also want to check grammar"
      const embeddings = new GoogleGenerativeAIEmbeddings({
            apiKey:"AIzaSyDKj-nV1qQyvzfLKq8xbGfh2GZzlx4mQ4Y",
            model: "embedding-001",
          });

   const vectorStore = await QdrantVectorStore.fromExistingCollection(embeddings, {
          url: "http://localhost:6333",
          collectionName: "langchainjs-testing",
        });
      const retriever = vectorStore.asRetriever({
    k: 2,
  });
const results = await retriever.invoke(query);
console.log("result here ", results);
res.json({results: results });



})
// Start server
const PORT = 8080;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
