# Podcast RAG System - Node.js

Sistema per scaricare podcast, trascriverli e creare un RAG (Retrieval-Augmented Generation) per interrogare il contenuto.

## 🚀 Funzionalità

- **📥 Download Podcast**: Cerca e scarica episodi podcast da YouTube
- **📝 Trascrizione**: Converte audio in testo usando OpenAI Whisper
- **🔍 RAG System**: Crea un database vettoriale per interrogare il contenuto con LangChain
- **💬 Interfaccia CLI**: Menu interattivo user-friendly

## 📋 Prerequisiti

- Node.js 18+ 
- ffmpeg installato (`brew install ffmpeg` su macOS)
- OpenAI API key

## 🛠️ Installazione

1. Clona il repository e naviga nella cartella:
```bash
cd podcast-rag-node
```

2. Installa le dipendenze:
```bash
npm install
```

3. Configura le variabili d'ambiente:
```bash
cp .env.example .env
```

4. Aggiungi la tua OpenAI API key nel file `.env`:
```
OPENAI_API_KEY=sk-...
```

## 🎮 Utilizzo

Avvia l'applicazione:
```bash
npm start
```

### Menu principale:

1. **📥 Scarica un nuovo podcast**
   - Inserisci nome podcast e titolo episodio
   - Il sistema cerca su YouTube e scarica l'audio MP3
   - Opzione per trascrivere immediatamente

2. **📝 Trascrivi un file audio esistente**
   - Fornisci il percorso del file audio
   - Scegli la lingua (default: italiano)
   - La trascrizione viene salvata come file .txt

3. **🔍 Interroga il RAG**
   - Fai domande sul contenuto dei podcast trascritti
   - Ricevi risposte contestualizzate con le fonti

4. **📚 Mostra tutti i documenti**
   - Visualizza tutti i documenti nel database RAG

## 📁 Struttura del progetto

```
podcast-rag-node/
├── src/
│   ├── index.js       # CLI principale
│   ├── downloader.js  # Download podcast
│   ├── transcriber.js # Trascrizione audio
│   └── rag.js         # Sistema RAG con LangChain
├── downloads/         # Audio scaricati
├── package.json
├── .env.example
└── README.md
```

## 🔧 Configurazione avanzata

### ChromaDB (opzionale)
Per persistenza del vector store:
```bash
# Installa e avvia ChromaDB
pip install chromadb
chroma run --host localhost --port 8000
```

### Modelli Whisper locali
Per usare Whisper offline invece dell'API OpenAI:
```bash
# Installa whisper.cpp
brew install whisper-cpp
```

## 📝 Note

- Il sistema cerca podcast su YouTube (alternativa legale a Spotify)
- La trascrizione usa l'API Whisper di OpenAI (a pagamento)
- Il RAG usa GPT-3.5-turbo per generare risposte
- I file audio sono salvati in `downloads/`
- Le trascrizioni sono salvate accanto ai file audio

## 🐛 Troubleshooting

**Errore API Key**: Assicurati di aver configurato `OPENAI_API_KEY` nel `.env`

**Errore download**: Verifica che ffmpeg sia installato

**ChromaDB non disponibile**: Il sistema funziona anche senza, usando memoria temporanea

## 📜 Licenza

ISC