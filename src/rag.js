import { OpenAI } from 'langchain/llms/openai';
import { ChatOpenAI } from '@langchain/openai';
import { RecursiveCharacterTextSplitter } from 'langchain/text_splitter';
import { OpenAIEmbeddings } from '@langchain/openai';
import { Chroma } from '@langchain/community/vectorstores/chroma';
import { MemoryVectorStore } from 'langchain/vectorstores/memory';
import { RetrievalQAChain } from 'langchain/chains';
import fs from 'fs';
import path from 'path';
import ora from 'ora';
import dotenv from 'dotenv';

dotenv.config();

export class PodcastRAG {
  constructor(collectionName = 'podcast-transcripts') {
    this.collectionName = collectionName;
    this.embeddings = new OpenAIEmbeddings({
      openAIApiKey: process.env.OPENAI_API_KEY,
    });
    
    this.llm = new ChatOpenAI({
      openAIApiKey: process.env.OPENAI_API_KEY,
      modelName: 'gpt-3.5-turbo',
      temperature: 0,
    });

    this.vectorStore = null;
    this.textSplitter = new RecursiveCharacterTextSplitter({
      chunkSize: 1000,
      chunkOverlap: 200,
    });
  }

  async initialize() {
    try {
      // Inizializza Chroma
      this.vectorStore = await Chroma.fromTexts(
        [''],
        [{ source: 'init' }],
        this.embeddings,
        {
          collectionName: this.collectionName,
          url: 'http://localhost:8000', // Chroma server URL
        }
      );
      console.log('✅ RAG system inizializzato');
    } catch (error) {
      console.log('⚠️  Chroma server non disponibile. Usando memoria temporanea.');
      // Fallback: usa MemoryVectorStore invece di Chroma in-memory
      this.vectorStore = new MemoryVectorStore(this.embeddings);
    }
  }

  async addTranscription(transcriptionPath, metadata = {}) {
    const spinner = ora('Aggiungo trascrizione al RAG...').start();
    
    try {
      // Leggi la trascrizione
      const text = fs.readFileSync(transcriptionPath, 'utf8');
      
      // Dividi in chunks
      const chunks = await this.textSplitter.splitText(text);
      spinner.text = `Diviso in ${chunks.length} chunks`;

      // Prepara i metadata per ogni chunk
      const metadatas = chunks.map((_, index) => ({
        source: transcriptionPath,
        chunk: index,
        ...metadata,
      }));

      // Aggiungi al vector store
      if (!this.vectorStore) {
        await this.initialize();
      }

      await this.vectorStore.addDocuments(
        chunks.map((chunk, i) => ({
          pageContent: chunk,
          metadata: metadatas[i],
        }))
      );

      spinner.succeed(`Aggiunti ${chunks.length} chunks al RAG`);
      return chunks.length;

    } catch (error) {
      spinner.fail(`Errore: ${error.message}`);
      throw error;
    }
  }

  async query(question, k = 4) {
    const spinner = ora('Cerco risposta...').start();
    
    try {
      if (!this.vectorStore) {
        await this.initialize();
      }

      // Crea la catena QA
      const chain = RetrievalQAChain.fromLLM(
        this.llm,
        this.vectorStore.asRetriever({ k }),
        {
          returnSourceDocuments: true,
        }
      );

      // Esegui la query
      const response = await chain.call({
        query: question,
      });

      spinner.succeed('Risposta trovata');

      return {
        answer: response.text,
        sourceDocuments: response.sourceDocuments || [],
      };

    } catch (error) {
      spinner.fail(`Errore: ${error.message}`);
      throw error;
    }
  }

  async searchSimilar(query, k = 5) {
    try {
      if (!this.vectorStore) {
        await this.initialize();
      }

      const results = await this.vectorStore.similaritySearch(query, k);
      
      return results.map(doc => ({
        content: doc.pageContent,
        metadata: doc.metadata,
      }));

    } catch (error) {
      console.error('Errore ricerca:', error);
      return [];
    }
  }

  // Metodo per salvare/caricare il vector store (se usi ChromaDB persistente)
  async saveVectorStore(savePath) {
    console.log('ℹ️  Il salvataggio persistente richiede ChromaDB server');
    // Implementazione futura per salvare su disco
  }

  async loadVectorStore(loadPath) {
    console.log('ℹ️  Il caricamento persistente richiede ChromaDB server');
    // Implementazione futura per caricare da disco
  }

  // Utility per gestire conversazioni multi-turno
  createConversationChain() {
    // Puoi implementare ConversationalRetrievalQAChain per mantenere il contesto
    console.log('ℹ️  Conversazioni multi-turno non ancora implementate');
  }
}