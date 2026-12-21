'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import MuiDrawer from '@mui/material/Drawer';
import { X, SendHorizontal, ArrowRight, Sparkles, RotateCcw } from 'lucide-react';
import { apiClient } from '@/config/client';
import { searchService } from '@/services/search/searchService';
import { AppRoute } from '@/routes';

interface ChatProduct {
  id: string;
  name: string;
  category: string;
  price: number;
  image: string;
}

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  query?: string;
  products?: ChatProduct[];
  quickPrompts?: string[];
}

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'welcome',
    sender: 'ai',
    text: "Hi! I'm Meeo AI. Tell me what you're looking for and I'll find the best products for you.",
    quickPrompts: ['Nike sneakers', 'Yoga mat', 'Phone stand', 'STEM tiles'],
  },
];

export const MeeoAiSearchWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping, isOpen]);

  const sendMessage = async (rawText: string) => {
    const query = rawText.trim();
    if (!query || isTyping) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: query,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      let aiAnswer = '';
      let products: ChatProduct[] = [];

      // 1. Call Meeo RAG AI Gateway (/api/v1/ai/chat/customer) & fuzzy catalog search in parallel
      const [aiResult, searchResult] = await Promise.allSettled([
        apiClient.post<{
          answer?: string;
          sources?: Array<{
            id?: string | number;
            content?: string;
            score?: number;
            metadata?: Record<string, any>;
          }>;
        }>('/ai/chat/customer', { query, top_k: 5 }),
        searchService.search({ q: query, limit: 4 }),
      ]);

      if (aiResult.status === 'fulfilled' && aiResult.value?.data?.answer) {
        aiAnswer = aiResult.value.data.answer.trim();

        // Extract product cards from RAG sources if metadata contains product info
        const sourceProducts = (aiResult.value.data.sources ?? [])
          .map((s) => s.metadata)
          .filter((m): m is Record<string, any> => Boolean(m && (m.slug || m.productId || m.id) && (m.name || m.title)))
          .slice(0, 4)
          .map((m) => ({
            id: String(m.slug || m.productId || m.id || m.source_id),
            name: String(m.name || m.title),
            category: String(m.categoryName || m.category || m.brand || m.brandName || 'Recommended'),
            price: Number(m.min_price ?? m.price ?? m.startingPrice ?? 0),
            image: String(m.image_url || m.thumbnail || m.thumbnailUrl || m.image || '/assets/meeo-icon.svg'),
          }));

        if (sourceProducts.length > 0) {
          products = sourceProducts;
        }
      }

      // Attach fuzzy catalog product cards when available (or as fallback if AI gateway is offline)
      if (
        products.length === 0 &&
        searchResult.status === 'fulfilled' &&
        searchResult.value?.success &&
        searchResult.value.data?.items?.length
      ) {
        products = searchResult.value.data.items.slice(0, 4).map((raw: any) => ({
          id: raw.slug || raw.id,
          name: raw.name || raw.title || 'Product',
          category: raw.brand?.name || raw.category?.name || raw.brandName || 'Product',
          price: Number(raw.startingPrice ?? raw.salePrice ?? raw.basePrice ?? 0),
          image: raw.thumbnail || raw.thumbnailUrl || '/assets/meeo-icon.svg',
        }));
      }

      const aiMsg: ChatMessage =
        aiAnswer || products.length > 0
          ? {
              id: `ai-${Date.now()}`,
              sender: 'ai',
              text:
                aiAnswer ||
                `Here ${products.length === 1 ? 'is a match' : `are ${products.length} matches`} I found for "${query}":`,
              ...(products.length > 0 ? { query, products } : {}),
            }
          : {
              id: `ai-${Date.now()}`,
              sender: 'ai',
              text: `I couldn't find an exact match for "${query}". Try asking for one of these instead:`,
              quickPrompts: ['Electronics', 'Yoga mat', 'Phone stand', 'STEM tiles'],
            };

      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: 'Sorry, I had trouble reaching the catalog right now. Please try again.',
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleResetChat = () => {
    setMessages(INITIAL_MESSAGES);
    setInput('');
  };

  return (
    <>
      {/* Floating Bottom-Right Meeo AI Trigger */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-40 group flex items-center gap-2.5 p-1.5 sm:pr-4 rounded-full bg-[#FAF8F5]/95 backdrop-blur-md border border-[#8C5338]/30 hover:border-[#8C5338] shadow-[0_12px_32px_rgba(45,38,33,0.16)] hover:shadow-[0_16px_40px_rgba(140,83,56,0.24)] transition-all duration-300 hover:-translate-y-0.5 cursor-pointer"
        aria-label="Open Meeo AI Assistant"
        title="Chat with Meeo AI"
      >
        <div className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-full overflow-hidden bg-[#F3EFEA] border border-[#E8E2DA] shrink-0">
          <img
            src="/assets/meeo-ai.gif"
            alt="Meeo AI"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="hidden sm:flex flex-col text-left">
          <span className="text-xs font-bold text-[#2D2621] group-hover:text-[#8C5338] transition-colors flex items-center gap-1">
            <span>Meeo AI</span>
            <Sparkles className="w-3 h-3 text-[#C27838]" />
          </span>
          <span className="text-[11px] text-[#786C64]">Ask for products</span>
        </div>
      </button>

      {/* Meeo Theme Chat Drawer */}
      <MuiDrawer
        anchor="right"
        open={isOpen}
        onClose={() => setIsOpen(false)}
        transitionDuration={280}
        disableScrollLock={true}
        slotProps={{
          paper: {
            sx: {
              width: { xs: '100%', sm: 440 },
              backgroundColor: '#FAF8F5',
              color: '#2D2621',
              backgroundImage: 'none',
              borderTopLeftRadius: { xs: 0, sm: '1.5rem' },
              borderBottomLeftRadius: { xs: 0, sm: '1.5rem' },
              borderLeft: '1px solid #E8E2DA',
              boxShadow: '0 24px 64px rgba(45, 38, 33, 0.22)',
              display: 'flex',
              flexDirection: 'column',
            },
          },
          backdrop: {
            sx: {
              backdropFilter: 'blur(4px)',
              backgroundColor: 'rgba(45, 38, 33, 0.35)',
            },
          },
        }}
      >
        {/* Chat Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E8E2DA] bg-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 rounded-full overflow-hidden bg-[#F3EFEA] border border-[#E8E2DA] shrink-0">
              <img
                src="/assets/meeo-ai.gif"
                alt="Meeo AI"
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-0.5 right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
            </div>
            <div>
              <h3 className="font-serif text-base font-bold text-[#2D2621] leading-tight flex items-center gap-1.5">
                <span>Meeo AI</span>
                <Sparkles className="w-3.5 h-3.5 text-[#C27838]" />
              </h3>
              <p className="text-[11px] text-[#786C64]">Online · Shopping Assistant</p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleResetChat}
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#786C64] hover:text-[#2D2621] hover:bg-[#F3EFEA] transition-colors cursor-pointer"
              aria-label="Reset chat"
              title="New chat"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#786C64] hover:text-[#2D2621] hover:bg-[#F3EFEA] transition-colors cursor-pointer"
              aria-label="Close chat"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>

        {/* Chat Messages Thread */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[88%] px-4 py-2.5 text-sm leading-relaxed shadow-2xs ${
                  msg.sender === 'user'
                    ? 'bg-[#8C5338] text-white rounded-2xl rounded-tr-sm'
                    : 'bg-white text-[#2D2621] border border-[#E8E2DA] rounded-2xl rounded-tl-sm'
                }`}
              >
                <p>{msg.text}</p>

                {/* Inline Product Cards in AI Reply */}
                {msg.products && msg.products.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {msg.products.map((product) => (
                      <Link
                        key={product.id}
                        href={AppRoute.PRODUCT(product.id)}
                        onClick={() => setIsOpen(false)}
                        className="flex items-center gap-3 p-2 rounded-xl bg-[#FAF8F5] hover:bg-[#F3EFEA] border border-[#E8E2DA] transition-colors group"
                      >
                        <div className="relative w-11 h-11 rounded-lg bg-white border border-[#E8E2DA] overflow-hidden shrink-0">
                          <Image
                            src={product.image}
                            alt={product.name}
                            fill
                            sizes="44px"
                            className="object-contain p-1"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-bold text-[#2D2621] group-hover:text-[#8C5338] truncate">
                            {product.name}
                          </div>
                          <div className="text-[11px] text-[#786C64] flex items-center gap-1.5">
                            <span className="truncate">{product.category}</span>
                            {product.price > 0 && (
                              <>
                                <span>•</span>
                                <span className="font-semibold text-[#2D2621]">
                                  ₹{product.price.toLocaleString('en-IN')}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-[#786C64] group-hover:text-[#8C5338] shrink-0" />
                      </Link>
                    ))}

                    {msg.query && (
                      <Link
                        href={AppRoute.CATEGORY_WITH_QUERY(msg.query)}
                        onClick={() => setIsOpen(false)}
                        className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-[#8C5338] hover:underline"
                      >
                        <span>View all results for &quot;{msg.query}&quot;</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    )}
                  </div>
                )}
              </div>

              {/* Quick Prompt Chips */}
              {msg.quickPrompts && msg.quickPrompts.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2 max-w-[90%]">
                  {msg.quickPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      className="px-3 py-1.5 rounded-full bg-[#EFEAE4] hover:bg-[#8C5338] hover:text-white text-xs font-medium text-[#2D2621] border border-[#E8E2DA] transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {/* Typing Indicator */}
          {isTyping && (
            <div className="flex items-start">
              <div className="bg-white border border-[#E8E2DA] rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-1.5 shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-[#8C5338]/60 animate-bounce [animation-delay:-0.2s]" />
                <span className="w-2 h-2 rounded-full bg-[#8C5338]/60 animate-bounce [animation-delay:-0.1s]" />
                <span className="w-2 h-2 rounded-full bg-[#8C5338]/60 animate-bounce" />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Chat Input Composer */}
        <form
          onSubmit={handleSubmit}
          className="px-4 py-3 border-t border-[#E8E2DA] bg-white shrink-0 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Meeo AI to find a product..."
            className="flex-1 h-10 px-4 rounded-full bg-[#FAF8F5] text-sm text-[#2D2621] placeholder:text-[#786C64] border border-[#E8E2DA] focus:border-[#8C5338] focus:outline-none transition-colors"
          />
          <button
            type="submit"
            disabled={!input.trim() || isTyping}
            className="w-10 h-10 rounded-full bg-[#8C5338] hover:bg-[#72422C] disabled:opacity-45 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-2xs"
            aria-label="Send message"
          >
            <SendHorizontal className="w-4.5 h-4.5" />
          </button>
        </form>
      </MuiDrawer>
    </>
  );
};
