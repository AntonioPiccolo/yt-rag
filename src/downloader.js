import ytdl from 'ytdl-core';
import youtubedl from 'youtube-dl-exec';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import ora from 'ora';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export class PodcastDownloader {
  constructor(outputDir = 'downloads') {
    this.outputDir = path.join(path.dirname(__dirname), outputDir);
    if (!fs.existsSync(this.outputDir)) {
      fs.mkdirSync(this.outputDir, { recursive: true });
    }
  }

  async searchAndDownload(searchQuery, podcastName) {
    const spinner = ora(`Cerco: ${searchQuery}`).start();
    
    try {
      // Cerca su YouTube
      const searchUrl = `ytsearch1:${searchQuery}`;
      
      // Ottieni informazioni sul video
      const info = await youtubedl(searchUrl, {
        dumpSingleJson: true,
        noCheckCertificates: true,
        noWarnings: true,
        preferFreeFormats: true,
      });

      if (!info || !info.id) {
        spinner.fail('Nessun risultato trovato');
        return null;
      }

      spinner.text = `Trovato: ${info.title}`;
      
      // Prepara il nome del file
      const safeTitle = info.title.replace(/[^\w\s-]/g, '').trim();
      const filename = `${podcastName}_${safeTitle}.mp3`;
      const filepath = path.join(this.outputDir, filename);

      spinner.text = 'Download in corso...';

      // Scarica l'audio
      await youtubedl(info.webpage_url || info.url, {
        output: filepath,
        extractAudio: true,
        audioFormat: 'mp3',
        audioQuality: 0,
        noCheckCertificates: true,
      });

      spinner.succeed(`Audio salvato: ${filename}`);
      return filepath;

    } catch (error) {
      spinner.fail(`Errore: ${error.message}`);
      
      // Prova con ytdl-core come fallback
      try {
        spinner.start('Provo metodo alternativo...');
        const searchResults = await this.searchYouTube(searchQuery);
        
        if (searchResults && searchResults.length > 0) {
          const videoUrl = `https://www.youtube.com/watch?v=${searchResults[0].videoId}`;
          return await this.downloadWithYtdlCore(videoUrl, podcastName);
        }
      } catch (fallbackError) {
        spinner.fail('Download fallito con entrambi i metodi');
      }
      
      return null;
    }
  }

  async downloadWithYtdlCore(videoUrl, podcastName) {
    const spinner = ora('Download con metodo alternativo...').start();
    
    try {
      const info = await ytdl.getInfo(videoUrl);
      const title = info.videoDetails.title.replace(/[^\w\s-]/g, '').trim();
      const filename = `${podcastName}_${title}.mp3`;
      const filepath = path.join(this.outputDir, filename);

      const audio = ytdl(videoUrl, { 
        quality: 'highestaudio',
        filter: 'audioonly' 
      });

      const writeStream = fs.createWriteStream(filepath);
      
      return new Promise((resolve, reject) => {
        audio.pipe(writeStream);
        
        audio.on('error', (error) => {
          spinner.fail(`Errore download: ${error.message}`);
          reject(error);
        });

        writeStream.on('finish', () => {
          spinner.succeed(`Audio salvato: ${filename}`);
          resolve(filepath);
        });

        writeStream.on('error', (error) => {
          spinner.fail(`Errore scrittura: ${error.message}`);
          reject(error);
        });
      });

    } catch (error) {
      spinner.fail(`Errore: ${error.message}`);
      throw error;
    }
  }

  async searchYouTube(query) {
    // Implementazione semplificata della ricerca
    // In produzione useresti YouTube Data API
    try {
      const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
      // Per ora restituiamo un array vuoto
      // Potresti implementare uno scraping della pagina o usare le API
      return [];
    } catch (error) {
      console.error('Errore ricerca:', error);
      return [];
    }
  }

  async downloadDirectUrl(audioUrl, filename) {
    const filepath = path.join(this.outputDir, filename);
    const spinner = ora('Download diretto...').start();

    try {
      const response = await fetch(audioUrl);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const buffer = await response.buffer();
      fs.writeFileSync(filepath, buffer);

      spinner.succeed(`File salvato: ${filename}`);
      return filepath;
    } catch (error) {
      spinner.fail(`Errore: ${error.message}`);
      return null;
    }
  }
}