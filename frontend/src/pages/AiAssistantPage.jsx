import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Bot,
  Send,
  Loader2,
  Sparkles,
  BookOpen,
  AlertTriangle,
  PlusCircle,
  CheckCircle2,
  User,
} from 'lucide-react';
import { aiService } from '../services/helpdeskService';
import { useToast } from '../context/ToastContext';

const SUGGESTED_QUESTIONS = [
  'My laptop cannot connect to campus Wi-Fi.',
  'The office printer shows offline and jobs are stuck in queue.',
  'I cannot sign in to my university email account.',
  'How do I request or install licensed software on my computer?',
];

export default function AiAssistantPage() {
  const toast = useToast();
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [aiStatus, setAiStatus] = useState(null);

  useEffect(() => {
    aiService
      .getStatus()
      .then((res) => setAiStatus(res.data))
      .catch(() => setAiStatus(null));
  }, []);

  const sendQuestion = async (text) => {
    const trimmed = (text || question).trim();
    if (!trimmed || loading) return;

    const userMsg = { id: Date.now(), role: 'user', text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setQuestion('');
    setLoading(true);

    try {
      const { data } = await aiService.chat(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'assistant',
          data,
        },
      ]);
    } catch (err) {
      const errorMsg =
        err.response?.data?.message ||
        'AI assistant is currently unavailable. Please try again or create a support ticket.';
      toast.error(errorMsg);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'error',
          text: errorMsg,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <Bot className="w-6 h-6 text-blue-600" />
            AI Troubleshooting Assistant
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Powered by Retrieval-Augmented Generation (Gemini + Pinecone Knowledge Base)
          </p>
        </div>

        <Link
          to="/tickets/new"
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-xl"
        >
          <PlusCircle className="w-4 h-4" />
          Create Support Ticket
        </Link>
      </div>

      {aiStatus && !aiStatus.ready && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-sm text-amber-900">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">AI Services Partially Configured</p>
            <p className="mt-0.5 text-amber-800">
              {!aiStatus.geminiConfigured && 'GEMINI_API_KEY is not set. '}
              {!aiStatus.pineconeConfigured && 'PINECONE_API_KEY / PINECONE_INDEX_NAME is not set. '}
              Configure these credentials in <code className="font-mono">backend/.env</code> to
              enable live RAG troubleshooting.
            </p>
          </div>
        </div>
      )}

      {/* Chat Container */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col min-h-[500px] max-h-[680px]">
        <div className="flex-1 p-5 overflow-y-auto space-y-5">
          {messages.length === 0 ? (
            <div className="py-10 text-center space-y-5">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Describe your technical issue
                </h2>
                <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                  I will search our verified IT knowledge base and provide step-by-step
                  troubleshooting instructions.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-2xl mx-auto text-left">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendQuestion(q)}
                    className="p-3 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 text-xs font-medium text-slate-700 transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="flex items-start gap-2.5 max-w-xl">
                      <div className="px-4 py-3 rounded-2xl rounded-tr-sm bg-blue-600 text-white text-sm">
                        {msg.text}
                      </div>
                      <div className="p-2 rounded-full bg-slate-100 text-slate-600 shrink-0">
                        <User className="w-4 h-4" />
                      </div>
                    </div>
                  </div>
                );
              }

              if (msg.role === 'error') {
                return (
                  <div key={msg.id} className="flex items-start gap-2.5 max-w-xl">
                    <div className="p-2 rounded-full bg-red-50 text-red-600 shrink-0">
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                    <div className="px-4 py-3 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-800">
                      {msg.text}
                    </div>
                  </div>
                );
              }

              const res = msg.data;
              return (
                <div key={msg.id} className="flex items-start gap-3 max-w-2xl">
                  <div className="p-2 rounded-full bg-blue-50 text-blue-600 shrink-0 mt-1">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl rounded-tl-sm p-4 space-y-3 text-sm">
                    <p className="text-slate-900 leading-relaxed">{res.answer}</p>

                    {res.steps?.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                          Recommended Steps
                        </p>
                        <ol className="space-y-1.5">
                          {res.steps.map((step, i) => (
                            <li key={i} className="flex items-start gap-2 text-slate-700">
                              <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                              <span>{step}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2 pt-1">
                      <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-white border border-slate-200 text-slate-700">
                        Suggested Category: <strong>{res.suggestedCategory}</strong>
                      </span>
                      <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-white border border-slate-200 text-slate-700">
                        Suggested Priority: <strong>{res.suggestedPriority}</strong>
                      </span>
                    </div>

                    {res.shouldEscalate && (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3">
                        <div className="text-xs text-amber-900">
                          <span className="font-semibold">Escalation Recommended: </span>
                          {res.escalationReason || 'Create a ticket for direct IT support.'}
                        </div>
                        <Link
                          to="/tickets/new"
                          className="shrink-0 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
                        >
                          Create Ticket
                        </Link>
                      </div>
                    )}

                    {res.sources?.length > 0 && (
                      <div className="pt-2 border-t border-slate-200">
                        <p className="text-xs font-semibold text-slate-600 flex items-center gap-1.5 mb-2">
                          <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                          Retrieved Knowledge Base Sources
                        </p>
                        <div className="space-y-1.5">
                          {res.sources.map((src, idx) => (
                            <div
                              key={idx}
                              className="p-2.5 rounded-xl bg-white border border-slate-200 text-xs"
                            >
                              <div className="flex items-center justify-between font-semibold text-slate-800">
                                <span>{src.title}</span>
                                <span className="text-blue-600">
                                  Match: {Math.round(src.score * 100)}%
                                </span>
                              </div>
                              <p className="text-slate-500 mt-1">{src.excerpt}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {loading && (
            <div className="flex items-center gap-2.5 text-sm text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
              Searching knowledge base &amp; generating troubleshooting steps...
            </div>
          )}
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuestion();
          }}
          className="p-4 border-t border-slate-200 flex gap-2"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Describe your IT problem (e.g., My Wi-Fi keeps dropping)..."
            maxLength={1000}
            className="flex-1 px-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            Ask AI
          </button>
        </form>
      </div>
    </div>
  );
}
