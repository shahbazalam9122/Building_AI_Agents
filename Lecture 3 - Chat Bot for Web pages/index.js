//// Final

import 'dotenv/config';
import axios from 'axios';
import * as cheerio from 'cheerio';
import OpenAI from 'openai';
import { ChromaClient } from 'chromadb';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

const openai = new OpenAI({
  apiKey: GEMINI_API_KEY,
  baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
});

const chromaClient = new ChromaClient({
  host: 'localhost',
  port: 8000,
  ssl: false,
});

const heartbeat = await chromaClient.heartbeat();
console.log('ChromaDB connected:', heartbeat);

// New collection name so old empty/#head records don't pollute search results
const WEB_COLLECTION = 'WEB_SCAPED_DATA_COLLECTION_V2';

const noOpEmbeddingFunction = {
  generate: async () => {
    throw new Error('Embeddings are generated via Gemini and passed manually.');
  },
};

const collection = await chromaClient.getOrCreateCollection({
  name: WEB_COLLECTION,
  embeddingFunction: noOpEmbeddingFunction,
});

const SKIP_PATHS = [
  '/customer/',
  '/checkout/',
  '/wishlist/',
  '/catalogsearch/',
  '/sendfriend/',
  '/contacts/',
];

async function scrapeWebpage(url) {
  const { data } = await axios.get(url, { timeout: 15000 });
  const $ = cheerio.load(data);

  const pageHead =
    $('head title').text().trim() ||
    $('meta[name="description"]').attr('content') ||
    '';

  // 1. Collect internal links BEFORE removing nav/header
  const internalLinks = new Set();
  const baseOrigin = new URL(url).origin;

  $('a').each((_, el) => {
    const link = $(el).attr('href');
    if (
      !link ||
      link.startsWith('#') ||
      link.startsWith('mailto:') ||
      link.startsWith('tel:') ||
      link.startsWith('javascript:')
    ) {
      return;
    }

    try {
      const resolved = new URL(link, url);
      resolved.hash = '';

      // Skip external sites, filtered/sorted query URLs, and account/cart pages
      if (resolved.origin !== baseOrigin) return;
      if (resolved.search) return;
      if (SKIP_PATHS.some((p) => resolved.pathname.includes(p))) return;

      internalLinks.add(resolved.href);
    } catch {
      // ignore malformed URLs
    }
  });

  // 2. Strip noisy layout/script elements before extracting page text
  $('script, style, noscript, svg, header, footer, nav, form').remove();

  const mainText = $('main, .main-container, #maincontent')
    .text()
    .replace(/\s+/g, ' ')
    .trim();
  const pageBody =
    mainText.length > 50
      ? mainText
      : $('body').text().replace(/\s+/g, ' ').trim();

  return {
    head: pageHead,
    body: pageBody,
    internalLinks: Array.from(internalLinks),
  };
}

async function generateVectorEmbedding({ text }) {
  const embedding = await openai.embeddings.create({
    model: 'gemini-embedding-001',
    input: text,
    encoding_format: 'float',
  });
  return embedding.data[0].embedding;
}

async function insertIntoDB({ id, embedding, document, url, head = '' }) {
  await collection.upsert({
    ids: [id],
    embeddings: [embedding],
    documents: [document],
    metadatas: [{ url, head }],
  });
}

function chunkText(text, chunkSize = 300, overlap = 50) {
  if (!text || chunkSize <= 0) return [];
  const words = text.split(/\s+/);
  const chunks = [];
  const step = Math.max(1, chunkSize - overlap);

  for (let i = 0; i < words.length; i += step) {
    chunks.push(words.slice(i, i + chunkSize).join(' '));
    if (i + chunkSize >= words.length) break;
  }
  return chunks;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Breadth-first crawl so category & product pages are reached quickly
async function ingest(startUrl, maxPages = 15) {
  const queue = [startUrl.split('#')[0]];
  const visited = new Set();

  while (queue.length > 0 && visited.size < maxPages) {
    const cleanUrl = queue.shift();
    if (visited.has(cleanUrl)) continue;
    visited.add(cleanUrl);

    console.log(`Ingesting (${visited.size}/${maxPages}) --- ${cleanUrl}`);

    try {
      const { head, body, internalLinks } = await scrapeWebpage(cleanUrl);
      const bodyChunks = chunkText(body, 300, 50);

      for (let i = 0; i < bodyChunks.length; i++) {
        const docText = `Page Title: ${head}\nURL: ${cleanUrl}\nContent: ${bodyChunks[i]}`;
        const embedding = await generateVectorEmbedding({ text: docText });
        await insertIntoDB({
          id: `${cleanUrl}#chunk-${i}`,
          embedding,
          document: docText,
          url: cleanUrl,
          head,
        });
        await sleep(300);
      }

      console.log(`Ingested ${bodyChunks.length} chunks --- ${cleanUrl}`);

      for (const link of internalLinks) {
        if (!visited.has(link) && !queue.includes(link)) {
          queue.push(link);
        }
      }
    } catch (err) {
      console.error(`Failed to ingest ${cleanUrl}:`, err.message);
    }
  }
}

async function chat(question = '') {
  const questionEmbedding = await generateVectorEmbedding({ text: question });

  const collectionResult = await collection.query({
    nResults: 8,
    queryEmbeddings: [questionEmbedding],
  });

  const documents = (collectionResult.documents[0] || []).filter(Boolean);
  const metadatas = collectionResult.metadatas[0] || [];
  const urls = [...new Set(metadatas.map((m) => m?.url).filter(Boolean))];

  console.log(`Retrieved ${documents.length} chunks from:`, urls);

  const response = await openai.chat.completions.create({
    model: 'gemini-3.5-flash-lite',
    messages: [
      {
        role: 'system',
        content:
          'You are an AI support agent answering questions on behalf of a website. Answer strictly using the Retrieved Context provided. Include relevant product names, prices, and page URLs when available.',
      },
      {
        role: 'user',
        content: `Query: ${question}\n\nURLs:\n${urls.join('\n')}\n\nRetrieved Context:\n${documents.join('\n---\n')}`,
      },
    ],
  });

  console.log(`\n💻 : ${response.choices[0].message.content}`);
}

const existingCount = await collection.count();
console.log('Chunks currently in DB:', existingCount);

if (existingCount === 0) {
  await ingest('https://demo.mahocommerce.com/default/', 15);
}

await chat('Which product is highly demanded');