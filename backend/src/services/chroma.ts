import { ChromaClient, Collection } from 'chromadb';
import { generateEmbedding } from './ollama';
import dotenv from 'dotenv';

dotenv.config();

const CHROMA_URL = process.env.CHROMA_URL || 'http://localhost:8000';
const COLLECTION_NAME = 'agrifriend_memories';

let client: ChromaClient;
let collection: Collection | null = null;

function getClient(): ChromaClient {
  if (!client) {
    client = new ChromaClient({ path: CHROMA_URL });
  }
  return client;
}

async function getOrCreateCollection(): Promise<Collection> {
  if (collection) return collection;

  const chromaClient = getClient();
  
  try {
    collection = await chromaClient.getOrCreateCollection({
      name: COLLECTION_NAME,
      metadata: { 
        description: 'AgriFriend farming memory embeddings',
        created: new Date().toISOString(),
      },
    });
    console.log(`✅ ChromaDB collection '${COLLECTION_NAME}' ready`);
  } catch (error) {
    console.error('ChromaDB connection error:', error);
    throw new Error('Failed to connect to ChromaDB');
  }

  return collection;
}

export interface MemoryEntry {
  userId: string;
  content: string;
  metadata?: Record<string, any>;
}

export interface MemorySearchResult {
  id: string;
  content: string;
  userId: string;
  metadata: Record<string, any>;
  distance: number;
}

export async function storeMemory(entry: MemoryEntry): Promise<string> {
  try {
    const col = await getOrCreateCollection();
    const embedding = await generateEmbedding(entry.content);
    
    const id = `${entry.userId}_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    
    await col.add({
      ids: [id],
      embeddings: [embedding],
      metadatas: [{
        userId: entry.userId,
        content: entry.content,
        ...entry.metadata,
        timestamp: new Date().toISOString(),
      }],
    });

    return id;
  } catch (error) {
    console.error('Memory storage error:', error);
    throw new Error('Failed to store memory');
  }
}

export async function searchMemories(
  query: string,
  userId: string,
  limit: number = 5
): Promise<MemorySearchResult[]> {
  try {
    const col = await getOrCreateCollection();
    const queryEmbedding = await generateEmbedding(query);

    const results = await col.query({
      queryEmbeddings: [queryEmbedding],
      nResults: limit,
      where: { userId },
    });

    if (!results.ids[0] || results.ids[0].length === 0) {
      return [];
    }

    return results.ids[0].map((id: string, index: number) => ({
      id,
      content: results.metadatas[0][index]?.content as string || '',
      userId: results.metadatas[0][index]?.userId as string || userId,
      metadata: results.metadatas[0][index] as Record<string, any> || {},
      distance: results.distances?.[0]?.[index] || 0,
    }));
  } catch (error) {
    console.error('Memory search error:', error);
    return [];
  }
}

export async function deleteUserMemories(userId: string): Promise<void> {
  try {
    const col = await getOrCreateCollection();
    await col.delete({
      where: { userId },
    });
    console.log(`Deleted memories for user ${userId}`);
  } catch (error) {
    console.error('Memory deletion error:', error);
  }
}

export async function getMemoryStats(): Promise<{
  totalMemories: number;
  uniqueUsers: number;
}> {
  try {
    const col = await getOrCreateCollection();
    const count = await col.count();
    
    // Get unique users from collection
    const allData = await col.get();
    const uniqueUsers = new Set(
      allData.metadatas?.map(m => m?.userId).filter(Boolean) || []
    );

    return {
      totalMemories: count,
      uniqueUsers: uniqueUsers.size,
    };
  } catch (error) {
    console.error('Memory stats error:', error);
    return { totalMemories: 0, uniqueUsers: 0 };
  }
}

export async function initializeCollection(): Promise<void> {
  await getOrCreateCollection();
}

export default {
  storeMemory,
  searchMemories,
  deleteUserMemories,
  getMemoryStats,
  initializeCollection,
};
