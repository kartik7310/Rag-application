import { Worker } from "bullmq";
// import { OpenAIEmbeddings } from "@langchain/openai"; // ihaven't openai api key
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai"; //gemini
import { QdrantVectorStore } from "@langchain/qdrant";
import { Document } from "@langchain/core/documents";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { CharacterTextSplitter } from "@langchain/textsplitters";
const worker = new Worker(
  "file-upload-queue",
  async (job) => {
    if (job.name === "file-upload") {
      const data = JSON.parse(job.data);
      console.log(`JOB:`, data);
      try {
        const loader = new PDFLoader(data.path);
        const docs = await loader.load();

        const textSplitter = new CharacterTextSplitter({ chunkSize: 300, chunkOverlap: 0 });
        const chunkedDocs = await textSplitter.splitDocuments(docs);
        console.log("chunkedDocs", chunkedDocs);

        const embeddings = new GoogleGenerativeAIEmbeddings({
          apiKey:"AIzaSyDKj-nV1qQyvzfLKq8xbGfh2GZzlx4mQ4Y",
          model: "embedding-001",
        });

        const vectorStore = await QdrantVectorStore.fromExistingCollection(embeddings, {
          url: "http://localhost:6333",
          collectionName: "langchainjs-testing",
        });

        await vectorStore.addDocuments(chunkedDocs);
        console.log("vector embeddings created");
      } catch (e) {
        console.error("Error in worker flow:", e);
      }
    }
  },
  { concurrency: 100, connection: { host: "localhost", port: 6379 } }
);
console.log("worker started");
