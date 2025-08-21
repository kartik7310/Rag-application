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
      /*
//path:data.path
read the pdf from path
make chunk the pdf
all the openai embeding for every chunk
store the chunk into vc database (qurdrant db )


    */
      //load the pdf
      const loader = new PDFLoader(data.path);
      const docs = await loader.load();
      console.log("docs is here", docs);

      // const textSplitter = new CharacterTextSplitter({
      //   chunkSize: 300,
      //   chunkOverlap: 0,
      // });
      // const texts = await textSplitter.splitText(docs);
      // console.log("text is here", texts);

      // initialize Gemini embeddings
      const embeddings = new GoogleGenerativeAIEmbeddings({
        apiKey: process.env.GEMINI_API_KEY,
        model: "embedding-001",
      });

      //vector embeding
      const client = new QdrantClient("http://localhost:6333");

      const vectorStore = await QdrantVectorStore.fromDocuments(
        docs,
        embeddings,
        {
          client,
          collectionName: "pdf-collection",
        }
      );

      console.log("vector embeddings created",vectorStore);

    }
  },
  { concurrency: 100, connection: { host: "localhost", port: 6379 } }
);
console.log("worker is started here");
