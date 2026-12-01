import { useUI } from "../utils/ui";
import { ContentImage } from "./ContentImage";
import { ArrowUpRight, Bot, MessageSquarePlus, Send, Sparkles, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { FormEvent } from 'react';
import {
  sendChatMessage,
  recommendationToContent,
  type ChatApiResponse,
  type ChatContextPayload,
  type ChatTurnPayload,
  type RecommendationApiResponse,
  type ChatCitation,
} from '../api/backend';
import type { KWaveContent, Language } from '../types/content';
import { citedAnswerSegments } from '../utils/chatCitations';
import { displayText } from '../utils/displayText';

type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  suggestions?: RecommendationApiResponse[];
  citations?: ChatCitation[];
  retry?: { message: string; history: ChatTurnPayload[]; conversationToken: string };
};

type ChatWidgetProps = {
  isOpen: boolean;
  language: Language;
  contextItem: KWaveContent | null;
  allContent: KWaveContent[];
  onOpenChange: (isOpen: boolean) => void;
  onClearContext: () => void;
  onOpenContent: (item: KWaveContent) => void;
};

const copyByLanguage = {
  en: {
    welcome: 'Ask me about Korean movies, dramas, songs, or artists. I will search the K-Wave catalog for you.',
    placeholder: 'Ask about K-culture',
    context: 'Asking about',
    thinking: 'Searching the K-Wave catalog...',
    error: 'The guide is unavailable. Please try your question again.',
    newChat: 'Start a new chat',
    prompts: ['Recommend a drama and its OST', 'Show me K-POP groups', 'What should I watch first?'],
  },
  zh: {
    welcome: '可以询问韩国影视、歌曲或艺人，我会搜索 K-Wave 目录。',
    placeholder: '询问韩国文化',
    context: '正在询问',
    thinking: '正在搜索 K-Wave 目录...',
    error: '暂时无法连接，请重试您的问题。',
    newChat: '开始新对话',
    prompts: ['推荐电视剧和 OST', '推荐 K-POP 组合', '有什么值得看的作品？'],
  },
  ja: {
    welcome: '韓国の映画、ドラマ、楽曲、アーティストについて質問できます。',
    placeholder: '韓国文化について質問',
    context: 'この作品について',
    thinking: 'K-Wave を検索中...',
    error: '接続できませんでした。もう一度お試しください。',
    newChat: '新しいチャット',
    prompts: ['ドラマと OST をおすすめして', 'K-POP グループを教えて', 'おすすめの作品は？'],
  },
} satisfies Record<Language, Record<string, string | string[]>>;

export function ChatWidget({
  isOpen,
  language,
  contextItem,
  allContent,
  onOpenChange,
  onClearContext,
  onOpenContent,
}: ChatWidgetProps) {
  const t = useUI();
  const copy = copyByLanguage[language];
  const [messages, setMessages] = useState<ChatMessage[]>([welcomeMessage(language)]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef(onOpenChange);
  closeRef.current = onOpenChange;
  const activeControllerRef = useRef<AbortController | null>(null);
  const conversationTokenRef = useRef('');
  const contextId = contextItem?.id;

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus({ preventScroll: true });
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); closeRef.current(false); return; }
    };
    document.addEventListener('keydown', keydown);
    return () => {
      document.removeEventListener('keydown', keydown);
      window.requestAnimationFrame(() => { if (previous?.isConnected) previous.focus({ preventScroll: true }); });
    };
  }, [isOpen]);

  useEffect(() => {
    activeControllerRef.current?.abort();
    activeControllerRef.current = null;
    conversationTokenRef.current = '';
    setMessages(contextId ? [] : [welcomeMessage(language)]);
    setInput('');
    setIsSending(false);
  }, [contextId, language]);

  useEffect(() => () => { activeControllerRef.current?.abort(); }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, isSending]);

  const contextPayload = useMemo(() => (contextItem ? toChatContext(contextItem) : undefined), [contextItem]);

  const submit = async (event?: FormEvent, prompt?: string, retry?: ChatMessage) => {
    event?.preventDefault();
    const message = (prompt ?? input).trim();
    if (!message || isSending) {
      return;
    }

    const userMessage: ChatMessage = { id: createId(), role: 'user', text: message };
    const history = retry?.retry?.history ?? toHistory(messages);
    const conversationToken = retry?.retry?.conversationToken ?? conversationTokenRef.current;
    setMessages((current) => retry ? current.filter(item => item.id !== retry.id) : [...current, userMessage]);
    setInput('');
    setIsSending(true);

    const controller = new AbortController();
    activeControllerRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 65000);
    try {
      const response = await sendChatMessage({ message, language, context: contextPayload, history, conversationToken }, controller.signal);
      if (controller.signal.aborted || activeControllerRef.current !== controller) return;
      conversationTokenRef.current = response.conversationToken ?? '';
      setMessages((current) => [...current, toAssistantMessage(response)]);
    } catch {
      if (activeControllerRef.current !== controller) {
        return;
      }
      setMessages((current) => [...current, { id: createId(), role: 'assistant', text: copy.error, retry: { message, history, conversationToken } }]);
    } finally {
      window.clearTimeout(timeoutId);
      if (activeControllerRef.current === controller) {
        activeControllerRef.current = null;
        setIsSending(false);
      }
    }
  };

  const resetConversation = () => {
    conversationTokenRef.current = '';
    activeControllerRef.current?.abort();
    activeControllerRef.current = null;
    setMessages(contextItem ? [] : [welcomeMessage(language)]);
    setInput('');
    setIsSending(false);
  };

  const openSuggestion = (suggestion: RecommendationApiResponse) => {
    const item = resolveSuggestion(suggestion, allContent);
    if (!item) {
      return;
    }
    onOpenChange(false);
    onOpenContent(item);
  };

  return createPortal(
    <>
      {isOpen ? (
        <section
          ref={panelRef}
          role="dialog"
          tabIndex={-1}
          className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] left-3 right-3 z-[60] flex h-[min(68dvh,40rem)] min-h-[22rem] flex-col overflow-hidden rounded-lg border border-ink/10 bg-paper shadow-soft md:bottom-6 md:left-auto md:right-6 md:h-[38rem] md:w-[24rem]"
          aria-label={t("Ask K-Wave chat")}
        >
          <header className="flex h-16 shrink-0 items-center gap-3 border-b border-ink/10 bg-white px-4">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-ink text-citron">
              <Bot className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-black text-ink">{t("Ask K-Wave")}</h2>
              <p className="text-xs font-semibold text-sea">{t("K-Video · K-POP")}</p>
            </div>
            <span className="rounded-full bg-ink/5 px-2.5 py-1 text-[11px] font-black uppercase text-ink/55">
              {language}
            </span>
            <button
              className="grid h-9 w-9 place-items-center rounded-full text-ink/55 transition hover:bg-ink/5 hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
              onClick={resetConversation}
              disabled={contextItem ? messages.length === 0 : messages.length === 1}
              aria-label={copy.newChat as string}
              title={copy.newChat as string}
            >
              <MessageSquarePlus className="h-5 w-5" />
            </button>
            <button
              className="grid h-9 w-9 place-items-center rounded-full text-ink/55 transition hover:bg-ink/5 hover:text-ink"
              onClick={() => onOpenChange(false)}
              aria-label={t("Close chat")}
            >
              <X className="h-5 w-5" />
            </button>
          </header>

          {contextItem ? (
            <div className="flex shrink-0 items-center gap-3 border-b border-ink/10 bg-citron/20 px-4 py-2.5">
              <ContentImage className="h-10 w-10 rounded-lg object-cover" src={contextItem.imageUrl} alt="" />
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-black uppercase text-ink/40">{copy.context as string}</p>
                <p className="truncate text-xs font-black text-ink">{contextItem.title}</p>
              </div>
              <button className="grid h-8 w-8 place-items-center rounded-full hover:bg-white" onClick={onClearContext} aria-label={t("Clear context")}>
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : null}

          <div ref={scrollRef} className="scrollbar-hide flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4">
            {messages.map((message) => (
              <ChatBubble key={message.id} message={message} onOpenSuggestion={openSuggestion} onRetry={() => void submit(undefined, message.retry?.message, message)} isSending={isSending} />
            ))}
            {!contextItem && messages.length === 1 ? (
              <div className="flex flex-wrap gap-2">
                {(copy.prompts as string[]).map((prompt) => (
                  <button
                    key={prompt}
                    className="rounded-full border border-ink/10 bg-white px-3 py-2 text-left text-xs font-bold leading-5 text-ink/65 transition hover:border-sea hover:text-sea"
                    onClick={() => void submit(undefined, prompt)}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            ) : null}
            {isSending ? (
              <div className="flex items-center gap-2 text-xs font-semibold text-ink/45">
                <Sparkles className="h-4 w-4 animate-pulse text-coral" />
                {copy.thinking as string}
              </div>
            ) : null}
          </div>

          <form className="flex shrink-0 items-end gap-2 border-t border-ink/10 bg-white p-3" onSubmit={(event) => void submit(event)}>
            <textarea
              className="max-h-28 min-h-11 flex-1 resize-none rounded-lg border border-ink/10 bg-paper px-3 py-3 text-sm leading-5 text-ink outline-none placeholder:text-ink/35 focus:border-sea"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  void submit();
                }
              }}
              placeholder={copy.placeholder as string}
              rows={1}
              maxLength={800}
            />
            <button
              className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-coral text-white transition hover:bg-ink disabled:cursor-not-allowed disabled:opacity-40"
              type="submit"
              disabled={!input.trim() || isSending}
              aria-label={t("Send message")}
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      ) : null}
    </>, document.body
  );
}

function ChatBubble({ message, onOpenSuggestion, onRetry, isSending }: { message: ChatMessage; onOpenSuggestion: (item: RecommendationApiResponse) => void; onRetry: () => void; isSending: boolean }) {
  const t = useUI();
  const [expanded, setExpanded] = useState(false);
  const isUser = message.role === 'user';
  return (
    <div className={isUser ? 'ml-10' : 'mr-4'}>
      <div className={`whitespace-pre-line break-words rounded-lg px-3.5 py-3 text-sm leading-6 ${isUser ? 'bg-ink text-white' : 'bg-white text-ink/70'}`}>
        {citedAnswerSegments(message.text, isUser ? [] : message.citations).map((segment, index) => segment.url
          ? <a key={index} href={segment.url} target="_blank" rel="noopener noreferrer" title={segment.title} aria-label={`Source: ${segment.title}`} className="font-bold text-sea underline underline-offset-2">{segment.text}</a>
          : <span key={index}>{isUser ? segment.text : displayText(segment.text, false)}</span>)}
      </div>
      {message.retry && <div role="alert"><button type="button" disabled={isSending} onClick={onRetry} className="min-h-11 text-sm font-bold text-sea disabled:opacity-40">{t('Try again')}</button></div>}
      {message.suggestions && message.suggestions.length > 0 ? (
        <div className="mt-2 space-y-2">
          {message.suggestions.slice(0, expanded ? undefined : 3).map((suggestion) => (
            <button
              key={suggestion.id}
              className="flex w-full items-center gap-3 rounded-lg border border-ink/10 bg-white p-2 text-left transition hover:border-coral/40"
              onClick={() => onOpenSuggestion(suggestion)}
            >
              <ContentImage className="h-12 w-12 rounded-lg object-cover" src={suggestion.imageUrl || ''} alt="" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-black text-ink">{suggestion.title}</span>
                <span className="mt-1 block truncate text-[11px] font-semibold text-sea">{suggestion.subtitle}</span>
              </span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-ink/40" />
            </button>
          ))}
          {message.suggestions.length > 3 && <button type="button" onClick={() => setExpanded(value => !value)} className="min-h-11 text-xs font-bold text-sea">{t(expanded ? 'Show less' : 'View more')}</button>}
        </div>
      ) : null}
    </div>
  );
}

function welcomeMessage(language: Language): ChatMessage {
  return { id: 'welcome', role: 'assistant', text: copyByLanguage[language].welcome };
}

function toAssistantMessage(response: ChatApiResponse): ChatMessage {
  return { id: createId(), role: 'assistant', text: response.answer, suggestions: response.suggestions, citations: response.citations };
}

function toHistory(messages: ChatMessage[]): ChatTurnPayload[] {
  return messages
    .filter((message) => message.id !== 'welcome' && !message.retry)
    .slice(-6)
    .map((message) => ({ role: message.role, content: message.text }));
}

function toChatContext(item: KWaveContent): ChatContextPayload {
  const numericId = getNumericId(item.id);
  return {
    contentType: item.kind === 'food' && item.recipeId ? 'recipe' : item.kind,
    domainId: item.kind === 'food' && item.recipeId ? item.recipeId : Number.isFinite(numericId) ? numericId : undefined,
    contentId: item.contentId,
    title: item.title,
  };
}

function resolveSuggestion(suggestion: RecommendationApiResponse, allContent: KWaveContent[]): KWaveContent | undefined {
  return (
    allContent.find((item) => item.id === suggestion.id) ??
    allContent.find((item) => item.contentId === suggestion.contentId && matchesType(item, suggestion.contentType)) ?? recommendationToContent(suggestion)
  );
}

function matchesType(item: KWaveContent, type: RecommendationApiResponse['contentType']): boolean {
  return item.kind === type || (type === 'idol' && item.kind === 'idol');
}



function createId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function getNumericId(id: string): number {
  const parts = id.split('-');
  return Number(parts[parts.length - 1]);
}
