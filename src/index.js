import inquirer from 'inquirer';
import { PodcastDownloader } from './downloader.js';
import { AudioTranscriber } from './transcriber.js';
import { PodcastRAG } from './rag.js';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

class PodcastRAGCLI {
  constructor() {
    this.downloader = new PodcastDownloader();
    this.transcriber = new AudioTranscriber();
    this.rag = new PodcastRAG();
  }

  async run() {
    console.log('\n🎙️  === Podcast RAG System ===\n');

    // Verifica API key
    if (!process.env.OPENAI_API_KEY) {
      console.log('⚠️  ATTENZIONE: OPENAI_API_KEY non configurata nel file .env');
      console.log('La trascrizione e il RAG richiederanno questa chiave.\n');
    }

    while (true) {
      const { action } = await inquirer.prompt([
        {
          type: 'list',
          name: 'action',
          message: 'Cosa vuoi fare?',
          choices: [
            { name: '📥 Scarica un nuovo podcast', value: 'download' },
            { name: '📝 Trascrivi un file audio esistente', value: 'transcribe' },
            { name: '🔍 Interroga il RAG', value: 'query' },
            { name: '📚 Mostra tutti i documenti', value: 'list' },
            { name: '❌ Esci', value: 'exit' },
          ],
        },
      ]);

      switch (action) {
        case 'download':
          await this.downloadPodcast();
          break;
        case 'transcribe':
          await this.transcribeAudio();
          break;
        case 'query':
          await this.queryRAG();
          break;
        case 'list':
          await this.listDocuments();
          break;
        case 'exit':
          console.log('\n👋 Arrivederci!\n');
          process.exit(0);
      }
    }
  }

  async downloadPodcast() {
    const { podcastName, episodeTitle } = await inquirer.prompt([
      {
        type: 'input',
        name: 'podcastName',
        message: 'Nome del podcast:',
        validate: (input) => input.length > 0,
      },
      {
        type: 'input',
        name: 'episodeTitle',
        message: 'Titolo episodio:',
        validate: (input) => input.length > 0,
      },
    ]);

    const searchQuery = `${podcastName} ${episodeTitle}`;
    console.log(`\n🔍 Cerco: ${searchQuery}\n`);

    const audioFile = await this.downloader.searchAndDownload(searchQuery, podcastName);

    if (audioFile) {
      console.log(`\n✅ Audio salvato: ${audioFile}\n`);

      const { transcribeNow } = await inquirer.prompt([
        {
          type: 'confirm',
          name: 'transcribeNow',
          message: 'Vuoi trascrivere subito l\'audio?',
          default: true,
        },
      ]);

      if (transcribeNow) {
        await this.performTranscription(audioFile);
      }
    }
  }

  async transcribeAudio() {
    const { audioPath } = await inquirer.prompt([
      {
        type: 'input',
        name: 'audioPath',
        message: 'Percorso del file audio:',
        validate: (input) => {
          if (!fs.existsSync(input)) {
            return 'File non trovato!';
          }
          return true;
        },
      },
    ]);

    await this.performTranscription(audioPath);
  }

  async performTranscription(audioPath) {
    const { language } = await inquirer.prompt([
      {
        type: 'input',
        name: 'language',
        message: 'Lingua audio (it/en/es/fr...):',
        default: 'it',
      },
    ]);

    try {
      const transcription = await this.transcriber.transcribeAudio(audioPath, language);
      
      const outputPath = audioPath.replace(/\.[^.]+$/, '_transcription.txt');
      await this.transcriber.saveTranscription(transcription, outputPath);

      const { addToRAG } = await inquirer.prompt([
        {
          type: 'confirm',
          name: 'addToRAG',
          message: 'Vuoi aggiungere la trascrizione al RAG?',
          default: true,
        },
      ]);

      if (addToRAG) {
        const metadata = {
          audioFile: path.basename(audioPath),
          language: language,
          timestamp: new Date().toISOString(),
        };

        await this.rag.addTranscription(outputPath, metadata);
      }
    } catch (error) {
      console.error('\n❌ Errore nella trascrizione:', error.message);
    }
  }

  async queryRAG() {
    const { question } = await inquirer.prompt([
      {
        type: 'input',
        name: 'question',
        message: 'Fai una domanda sui podcast:',
        validate: (input) => input.length > 0,
      },
    ]);

    try {
      const response = await this.rag.query(question);
      
      console.log('\n📖 Risposta:');
      console.log('─'.repeat(50));
      console.log(response.answer);
      console.log('─'.repeat(50));

      if (response.sourceDocuments.length > 0) {
        const { showSources } = await inquirer.prompt([
          {
            type: 'confirm',
            name: 'showSources',
            message: 'Vuoi vedere le fonti?',
            default: false,
          },
        ]);

        if (showSources) {
          console.log('\n📑 Fonti:');
          response.sourceDocuments.forEach((doc, i) => {
            console.log(`\n[${i + 1}] ${doc.metadata.source}`);
            console.log(`Chunk: ${doc.metadata.chunk}`);
            console.log(`Testo: ${doc.pageContent.substring(0, 200)}...`);
          });
        }
      }
    } catch (error) {
      console.error('\n❌ Errore nella query:', error.message);
    }
  }

  async listDocuments() {
    try {
      const documents = await this.rag.searchSimilar('', 20);
      
      if (documents.length === 0) {
        console.log('\n📭 Nessun documento nel RAG\n');
        return;
      }

      const sources = [...new Set(documents.map(doc => doc.metadata.source))];
      
      console.log('\n📚 Documenti nel RAG:');
      console.log('─'.repeat(50));
      sources.forEach((source, i) => {
        const chunks = documents.filter(doc => doc.metadata.source === source).length;
        console.log(`${i + 1}. ${source} (${chunks} chunks)`);
      });
      console.log('─'.repeat(50));
    } catch (error) {
      console.error('\n❌ Errore:', error.message);
    }
  }
}

// Avvia l'applicazione
const cli = new PodcastRAGCLI();
cli.run().catch(console.error);