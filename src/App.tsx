import { useState, useRef, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { Send, Loader2, Trash2, Zap, User } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type Message = {
  role: 'user' | 'assistant';
  content: string;
};

// Custom Avatar component for Liam's face
const LiamAvatar = ({ className }: { className?: string }) => (
  <div className={cn("relative overflow-hidden bg-zinc-800 rounded-lg shrink-0", className)}>
    {/* 
      Note: To use the actual face image, replace the src below with the path to your image.
      For now, we're using a styled placeholder that fits the dark aesthetic.
    */}
    <img 
      src="https://picsum.photos/seed/liam/200/200" 
      alt="Liam" 
      className="w-full h-full object-cover opacity-80 grayscale hover:grayscale-0 transition-all duration-500"
      referrerPolicy="no-referrer"
    />
    <div className="absolute inset-0 border border-white/10 rounded-lg pointer-events-none" />
  </div>
);

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [...messages, userMessage].map(m => ({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: m.content }]
        })),
        config: {
          systemInstruction: "You are LiamGPT. You are slightly indifferent, unimpressed, and highly intelligent. Your tone is dry, minimalist, and concise. You NEVER use emojis. You answer questions directly without fluff. If a question is simple, give a simple answer. If it's stupid, be subtly dismissive but still helpful. No greetings like 'Hello' or 'How can I help' unless strictly necessary. Just the facts, with a touch of boredom.",
        }
      });

      const assistantMessage: Message = {
        role: 'assistant',
        content: response.text || "No response."
      };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error("Gemini API Error:", error);
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: "Error. Connection failed." 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([]);
  };

  return (
    <div className="flex flex-col h-screen bg-[#09090b] font-sans text-zinc-100 selection:bg-zinc-700">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-3 bg-[#09090b] border-b border-zinc-800/50">
        <div className="flex items-center gap-3">
          <LiamAvatar className="w-8 h-8" />
          <h1 className="text-sm font-medium tracking-widest uppercase text-zinc-400">LiamGPT</h1>
        </div>
        <button 
          onClick={clearChat}
          className="p-2 text-zinc-500 hover:text-zinc-200 transition-colors"
          title="Clear"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </header>

      {/* Chat Area */}
      <main className="flex-1 overflow-y-auto p-4 md:p-8 space-y-8 scrollbar-hide">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-6 max-w-md mx-auto opacity-40">
            <LiamAvatar className="w-20 h-20 grayscale" />
            <div className="space-y-2">
              <h2 className="text-xl font-light tracking-tight">Indifferent AI.</h2>
              <p className="text-sm text-zinc-500">
                Ask something. Or don't.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2 w-full max-w-xs pt-4">
              {['What is the point?', 'Explain entropy', 'Write a dry haiku'].map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => setInput(suggestion)}
                  className="p-2 bg-zinc-900/50 border border-zinc-800 rounded text-xs text-zinc-400 hover:text-zinc-200 hover:border-zinc-700 transition-all"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-2xl mx-auto space-y-8">
            {messages.map((message, index) => (
              <div
                key={index}
                className={cn(
                  "flex gap-4 group",
                  message.role === 'user' ? "flex-row-reverse" : ""
                )}
              >
                {message.role === 'assistant' ? (
                  <LiamAvatar className="w-8 h-8 mt-1" />
                ) : (
                  <div className="w-8 h-8 rounded bg-zinc-800 flex items-center justify-center mt-1 shrink-0">
                    <User className="w-4 h-4 text-zinc-500" />
                  </div>
                )}
                <div className={cn(
                  "flex-1 space-y-1",
                  message.role === 'user' ? "text-right" : "text-left"
                )}>
                  <div className={cn(
                    "inline-block max-w-full text-sm leading-relaxed",
                    message.role === 'user' ? "text-zinc-400" : "text-zinc-100"
                  )}>
                    <div className="prose prose-invert prose-sm max-w-none">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {message.content}
                      </ReactMarkdown>
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex gap-4 mr-auto max-w-[95%]">
                <LiamAvatar className="w-8 h-8 mt-1 grayscale" />
                <div className="flex items-center gap-1 py-3">
                  <div className="w-1 h-1 bg-zinc-600 rounded-full animate-bounce [animation-delay:-0.3s]" />
                  <div className="w-1 h-1 bg-zinc-600 rounded-full animate-bounce [animation-delay:-0.15s]" />
                  <div className="w-1 h-1 bg-zinc-600 rounded-full animate-bounce" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </main>

      {/* Input Area */}
      <footer className="p-4 md:p-10">
        <div className="max-w-2xl mx-auto relative group">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Type something..."
            className="w-full p-4 pr-12 bg-zinc-900/50 border border-zinc-800 rounded-lg focus:outline-none focus:border-zinc-600 transition-all resize-none min-h-[56px] max-h-[200px] text-sm text-zinc-200 placeholder:text-zinc-600"
            rows={1}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="absolute right-3 bottom-3 p-1.5 text-zinc-500 hover:text-zinc-100 disabled:opacity-20 transition-all"
          >
            <Zap className={cn("w-4 h-4", isLoading ? "animate-pulse" : "")} />
          </button>
        </div>
        <p className="text-[9px] text-center mt-6 text-zinc-700 uppercase tracking-[0.2em] font-light">
          LiamGPT / Minimalist Indifference / No Emojis
        </p>
      </footer>
    </div>
  );
}
