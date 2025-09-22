import OpenAI from 'openai';
import fs from 'fs';
import path from 'path';
import ora from 'ora';
import dotenv from 'dotenv';

dotenv.config();

export class AudioTranscriber {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  async transcribeAudio(audioPath, language = 'it') {
    const spinner = ora('Trascrivo audio con Whisper...').start();
    
    try {
      // Verifica che il file esista
      if (!fs.existsSync(audioPath)) {
        throw new Error(`File non trovato: ${audioPath}`);
      }

      // Leggi il file audio
      const audioFile = fs.createReadStream(audioPath);
      
      // Usa Whisper API di OpenAI
      const response = await this.openai.audio.transcriptions.create({
        file: audioFile,
        model: 'whisper-1',
        language: language,
        response_format: 'verbose_json',
      });

      spinner.succeed('Trascrizione completata');

      // Formatta il risultato
      const result = {
        text: response.text,
        segments: response.segments || [],
        language: response.language || language,
        duration: response.duration,
      };

      return result;

    } catch (error) {
      spinner.fail(`Errore trascrizione: ${error.message}`);
      
      // Se l'API key non è valida, suggerisci alternative
      if (error.message.includes('API key')) {
        console.log('\n💡 Suggerimento: Assicurati di aver configurato OPENAI_API_KEY nel file .env');
        console.log('In alternativa, puoi usare whisper.cpp localmente.');
      }
      
      throw error;
    }
  }

  async saveTranscription(transcription, outputPath) {
    try {
      // Salva il testo completo
      fs.writeFileSync(outputPath, transcription.text, 'utf8');
      console.log(`✅ Trascrizione salvata: ${outputPath}`);

      // Salva i segmenti con timestamp
      if (transcription.segments && transcription.segments.length > 0) {
        const segmentsPath = outputPath.replace('.txt', '_segments.txt');
        const segmentsContent = transcription.segments
          .map(seg => `[${this.formatTime(seg.start)} - ${this.formatTime(seg.end)}] ${seg.text}`)
          .join('\n');
        
        fs.writeFileSync(segmentsPath, segmentsContent, 'utf8');
        console.log(`✅ Segmenti salvati: ${segmentsPath}`);
      }

      return { textPath: outputPath, segmentsPath: outputPath.replace('.txt', '_segments.txt') };

    } catch (error) {
      console.error('❌ Errore nel salvataggio:', error.message);
      throw error;
    }
  }

  formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const secs = (seconds % 60).toFixed(2);
    return `${minutes}:${secs.padStart(5, '0')}`;
  }

  // Metodo alternativo usando whisper locale (richiede whisper.cpp installato)
  async transcribeWithLocalWhisper(audioPath, language = 'it') {
    console.log('ℹ️  Questo metodo richiede whisper.cpp installato localmente');
    console.log('Installa con: brew install whisper-cpp (macOS) o segui le istruzioni su GitHub');
    
    // Implementazione placeholder per whisper locale
    // In produzione, useresti child_process per eseguire whisper.cpp
    throw new Error('Whisper locale non implementato. Usa OPENAI_API_KEY per ora.');
  }

  // Divide la trascrizione in chunk per il RAG
  splitIntoChunks(text, chunkSize = 1000, overlap = 200) {
    const chunks = [];
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
    
    let currentChunk = '';
    let currentLength = 0;

    for (const sentence of sentences) {
      if (currentLength + sentence.length > chunkSize && currentChunk) {
        chunks.push(currentChunk.trim());
        
        // Mantieni overlap
        const words = currentChunk.split(' ');
        const overlapWords = Math.floor(words.length * (overlap / chunkSize));
        currentChunk = words.slice(-overlapWords).join(' ') + ' ' + sentence;
        currentLength = currentChunk.length;
      } else {
        currentChunk += sentence;
        currentLength += sentence.length;
      }
    }

    if (currentChunk) {
      chunks.push(currentChunk.trim());
    }

    return chunks;
  }
}