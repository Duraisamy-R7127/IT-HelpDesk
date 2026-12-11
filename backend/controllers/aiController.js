const { answerTroubleshootingQuestion } = require('../services/rag/ragService');
const { isGeminiConfigured } = require('../services/ai/geminiService');
const { isPineconeConfigured } = require('../services/rag/pineconeService');

const chatWithAssistant = async (req, res, next) => {
  try {
    const { question } = req.body;
    const result = await answerTroubleshootingQuestion(question);

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

const getAiStatus = async (req, res) => {
  res.status(200).json({
    success: true,
    geminiConfigured: isGeminiConfigured(),
    pineconeConfigured: isPineconeConfigured(),
    ready: isGeminiConfigured() && isPineconeConfigured(),
  });
};

module.exports = {
  chatWithAssistant,
  getAiStatus,
};
