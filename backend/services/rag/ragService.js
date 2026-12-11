const crypto = require('crypto');
const geminiService = require('../ai/geminiService');
const pineconeService = require('./pineconeService');
const { chunkText } = require('./documentProcessor');
const { getCache, setCache } = require('../cache/redisClient');
const AppError = require('../../utils/AppError');

const SIMILARITY_THRESHOLD = 0.35;
const RAG_CACHE_TTL_SECONDS = 300;

const indexKnowledgeDocument = async (doc) => {
  if (!geminiService.isGeminiConfigured() || !pineconeService.isPineconeConfigured()) {
    doc.chunkCount = chunkText(doc.content).length;
    doc.isIndexed = false;
    doc.vectorIds = [];
    return {
      indexed: false,
      reason: 'GEMINI_API_KEY or PINECONE_API_KEY is not configured. Document saved to MongoDB only.',
    };
  }

  const chunks = chunkText(doc.content);
  const vectors = [];
  const vectorIds = [];

  for (let i = 0; i < chunks.length; i += 1) {
    const vectorId = `${doc._id}_chunk_${i}`;
    const embedding = await geminiService.generateEmbedding(chunks[i]);
    vectorIds.push(vectorId);
    vectors.push({
      id: vectorId,
      values: embedding,
      metadata: {
        documentId: String(doc._id),
        title: doc.title,
        category: doc.category,
        chunkIndex: i,
        text: chunks[i],
      },
    });
  }

  await pineconeService.upsertVectors(vectors);

  doc.chunkCount = chunks.length;
  doc.vectorIds = vectorIds;
  doc.isIndexed = true;

  return {
    indexed: true,
    chunkCount: chunks.length,
  };
};

const removeDocumentVectors = async (vectorIds) => {
  await pineconeService.deleteVectors(vectorIds);
};

const answerTroubleshootingQuestion = async (question) => {
  const normalized = question.trim().toLowerCase();
  const cacheKey = `kb:rag:${crypto.createHash('sha256').update(normalized).digest('hex').slice(0, 16)}`;

  const cached = await getCache(cacheKey);
  if (cached) {
    return { ...cached, cached: true };
  }

  if (!geminiService.isGeminiConfigured()) {
    throw new AppError(
      'AI Troubleshooting Assistant requires GEMINI_API_KEY to be configured in backend/.env.',
      503
    );
  }

  if (!pineconeService.isPineconeConfigured()) {
    throw new AppError(
      'Knowledge base vector search requires PINECONE_API_KEY and PINECONE_INDEX_NAME in backend/.env.',
      503
    );
  }

  const queryEmbedding = await geminiService.generateEmbedding(question);
  const matches = await pineconeService.queryVectors(queryEmbedding, 4);

  const relevantChunks = matches
    .filter((m) => (m.score ?? 0) >= SIMILARITY_THRESHOLD && m.metadata?.text)
    .map((m) => ({
      documentId: m.metadata.documentId,
      title: m.metadata.title || 'Untitled Guide',
      category: m.metadata.category || 'Other',
      text: m.metadata.text,
      score: Number((m.score || 0).toFixed(3)),
    }));

  if (relevantChunks.length === 0) {
    return {
      noRelevantDocs: true,
      answer:
        'I could not find any matching troubleshooting documentation in the IT knowledge base for your issue. Please create a support ticket so an IT technician can assist you directly.',
      steps: [
        'Click "Create Ticket" to submit your issue to the IT Helpdesk team.',
        'Include any error messages, device model, and steps you already tried.',
      ],
      suggestedCategory: 'Other',
      suggestedPriority: 'Medium',
      shouldEscalate: true,
      escalationReason: 'No relevant troubleshooting guide was found in the knowledge base.',
      sources: [],
      cached: false,
    };
  }

  const aiResult = await geminiService.generateTroubleshootingAnswer({
    question,
    retrievedChunks: relevantChunks,
  });

  // Deduplicate sources by documentId + title
  const seenSources = new Set();
  const sources = [];
  for (const chunk of relevantChunks) {
    const key = `${chunk.documentId}:${chunk.title}`;
    if (!seenSources.has(key)) {
      seenSources.add(key);
      sources.push({
        documentId: chunk.documentId,
        title: chunk.title,
        category: chunk.category,
        score: chunk.score,
        excerpt: chunk.text.slice(0, 180) + (chunk.text.length > 180 ? '...' : ''),
      });
    }
  }

  const responsePayload = {
    noRelevantDocs: false,
    ...aiResult,
    sources,
    cached: false,
  };

  await setCache(cacheKey, responsePayload, RAG_CACHE_TTL_SECONDS);
  return responsePayload;
};

module.exports = {
  indexKnowledgeDocument,
  removeDocumentVectors,
  answerTroubleshootingQuestion,
};
