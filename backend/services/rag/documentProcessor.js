const { PDFParse } = require('pdf-parse');
const AppError = require('../../utils/AppError');

const extractTextFromFile = async (file) => {
  if (!file || !file.buffer) {
    throw new AppError('No file provided for text extraction.', 400);
  }

  if (file.mimetype === 'text/plain') {
    const text = file.buffer.toString('utf-8').trim();
    if (!text) {
      throw new AppError('The uploaded text file is empty.', 400);
    }
    return text;
  }

  if (file.mimetype === 'application/pdf') {
    let parser;
    try {
      parser = new PDFParse({ data: file.buffer });
      const result = await parser.getText();
      const text = (result?.text || '').trim();
      if (!text) {
        throw new AppError('Could not extract readable text from the uploaded PDF.', 400);
      }
      return text;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to parse PDF document. Ensure it is a valid, unencrypted PDF.', 400);
    } finally {
      if (parser && typeof parser.destroy === 'function') {
        try {
          await parser.destroy();
        } catch {
          // ignore cleanup errors
        }
      }
    }
  }

  throw new AppError('Unsupported file format. Only PDF and TXT files are supported.', 400);
};

const chunkText = (text, chunkSize = 800, overlap = 150) => {
  const cleaned = (text || '').replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!cleaned) return [];

  if (cleaned.length <= chunkSize) {
    return [cleaned];
  }

  const chunks = [];
  let start = 0;

  while (start < cleaned.length) {
    let end = Math.min(start + chunkSize, cleaned.length);

    if (end < cleaned.length) {
      const lastParagraph = cleaned.lastIndexOf('\n\n', end);
      const lastSentence = cleaned.lastIndexOf('. ', end);
      if (lastParagraph > start + chunkSize * 0.4) {
        end = lastParagraph + 2;
      } else if (lastSentence > start + chunkSize * 0.4) {
        end = lastSentence + 2;
      }
    }

    const slice = cleaned.slice(start, end).trim();
    if (slice) {
      chunks.push(slice);
    }

    if (end >= cleaned.length) break;
    start = Math.max(end - overlap, start + 1);
  }

  return chunks;
};

module.exports = {
  extractTextFromFile,
  chunkText,
};
