const { Pinecone } = require('@pinecone-database/pinecone');
const config = require('../../config/env');
const AppError = require('../../utils/AppError');

let pineconeClient = null;

const isPineconeConfigured = () =>
  Boolean(config.pineconeApiKey && config.pineconeApiKey.trim() && config.pineconeIndexName);

const getIndex = () => {
  if (!isPineconeConfigured()) {
    throw new AppError(
      'Vector database is not configured. Please set PINECONE_API_KEY and PINECONE_INDEX_NAME in backend/.env.',
      503
    );
  }

  if (!pineconeClient) {
    pineconeClient = new Pinecone({ apiKey: config.pineconeApiKey });
  }

  return pineconeClient.index(config.pineconeIndexName);
};

const upsertVectors = async (vectors) => {
  if (!vectors || vectors.length === 0) return;
  const index = getIndex();

  try {
    const batchSize = 50;
    for (let i = 0; i < vectors.length; i += batchSize) {
      await index.upsert(vectors.slice(i, i + batchSize));
    }
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('Failed to store document vectors in Pinecone.', 503);
  }
};

const queryVectors = async (embedding, topK = 4) => {
  const index = getIndex();
  try {
    const result = await index.query({
      vector: embedding,
      topK,
      includeMetadata: true,
    });
    return result?.matches || [];
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('Vector search service (Pinecone) is currently unavailable.', 503);
  }
};

const deleteVectors = async (ids) => {
  if (!ids || ids.length === 0 || !isPineconeConfigured()) return;
  try {
    const index = getIndex();
    await index.deleteMany(ids);
  } catch (error) {
    console.warn('Failed to delete vectors from Pinecone:', error.message);
  }
};

module.exports = {
  isPineconeConfigured,
  upsertVectors,
  queryVectors,
  deleteVectors,
};
