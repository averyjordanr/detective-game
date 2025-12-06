import { useState, useEffect, useRef } from 'react';
import { useGameStore, selectCharacter, selectCollectedEvidence } from '../../stores/game.store';
import { gameApi } from '../../services/api';
import {
  sendInterrogationMessage,
  removeInterrogationListeners,
} from '../../services/socket';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, Package, User, Loader2 } from 'lucide-react';

interface ChatMessage {
  id: string;
  role: 'player' | 'character';
  content: string;
  timestamp: Date;
  emotionalState?: string;
}

export default function InterrogationModal() {
  const {
    caseData,
    gameState,
    sessionId,
    activeInterrogation,
    endInterrogation,
  } = useGameStore();

  const character = useGameStore(selectCharacter(activeInterrogation || ''));
  const collectedEvidence = useGameStore(selectCollectedEvidence);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [showEvidence, setShowEvidence] = useState(false);
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Cleanup socket listeners
  useEffect(() => {
    return () => {
      removeInterrogationListeners();
    };
  }, []);

  if (!character || !sessionId || !gameState) return null;

  const characterState = gameState.characterStates[character.id];

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: `msg_${Date.now()}`,
      role: 'player',
      content: inputValue.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);
    setIsTyping(true);

    try {
      // Use WebSocket for real-time response
      sendInterrogationMessage(
        character.id,
        userMessage.content,
        () => setIsTyping(true),
        (response) => {
          setIsTyping(false);
          setIsLoading(false);

          const characterMessage: ChatMessage = {
            id: `msg_${Date.now()}`,
            role: 'character',
            content: response.response,
            timestamp: new Date(),
            emotionalState: response.emotionalState,
          };

          setMessages((prev) => [...prev, characterMessage]);

          if (response.suggestedFollowUps) {
            setSuggestedQuestions(response.suggestedFollowUps);
          }
        }
      );
    } catch (error) {
      // Fallback to REST API if WebSocket fails
      try {
        const response = await gameApi.sendMessage(
          sessionId,
          character.id,
          userMessage.content
        );

        const characterMessage: ChatMessage = {
          id: `msg_${Date.now()}`,
          role: 'character',
          content: response.data.response.characterResponse,
          timestamp: new Date(),
          emotionalState: response.data.response.emotionalState,
        };

        setMessages((prev) => [...prev, characterMessage]);

        if (response.data.response.suggestedFollowUps) {
          setSuggestedQuestions(response.data.response.suggestedFollowUps);
        }
      } catch (err) {
        console.error('Failed to send message:', err);
      } finally {
        setIsLoading(false);
        setIsTyping(false);
      }
    }
  };

  const handlePresentEvidence = async (evidenceId: string) => {
    setShowEvidence(false);
    setIsLoading(true);

    try {
      const response = await gameApi.presentEvidence(
        sessionId,
        character.id,
        evidenceId
      );

      const evidence = collectedEvidence.find((e) => e.id === evidenceId);

      const playerMessage: ChatMessage = {
        id: `msg_${Date.now()}_player`,
        role: 'player',
        content: `*presents ${evidence?.name}*`,
        timestamp: new Date(),
      };

      const characterMessage: ChatMessage = {
        id: `msg_${Date.now()}_char`,
        role: 'character',
        content: response.data.response.characterResponse,
        timestamp: new Date(),
        emotionalState: response.data.response.emotionalState,
      };

      setMessages((prev) => [...prev, playerMessage, characterMessage]);

      if (response.data.response.suggestedFollowUps) {
        setSuggestedQuestions(response.data.response.suggestedFollowUps);
      }
    } catch (error) {
      console.error('Failed to present evidence:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSuggestedQuestion = (question: string) => {
    setInputValue(question);
    inputRef.current?.focus();
  };

  // Emotional state indicator
  const emotionColors: Record<string, string> = {
    calm: 'bg-blue-500',
    nervous: 'bg-yellow-500',
    defensive: 'bg-orange-500',
    hostile: 'bg-red-500',
    cooperative: 'bg-green-500',
    breaking: 'bg-purple-500',
  };

  return (
    <div className="fixed inset-0 bg-noir-950/90 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-2xl h-[80vh] flex flex-col panel overflow-hidden"
      >
        {/* Header */}
        <div className="panel-header flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="character-portrait bg-noir-700 flex items-center justify-center">
              <User className="w-6 h-6 text-noir-500" />
            </div>
            <div>
              <h2 className="font-serif text-lg text-gold-400">
                {character.name}
              </h2>
              <div className="flex items-center gap-2 text-xs text-noir-500">
                <span>{character.occupation}</span>
                {characterState && (
                  <div className="flex items-center gap-1">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        emotionColors[
                          messages[messages.length - 1]?.emotionalState || 'calm'
                        ]
                      }`}
                    />
                    <span className="capitalize">
                      {messages[messages.length - 1]?.emotionalState || 'calm'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
          <button
            onClick={endInterrogation}
            className="text-noir-400 hover:text-noir-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-auto p-4 space-y-4 custom-scrollbar">
          {/* Initial description */}
          {messages.length === 0 && (
            <div className="text-center text-noir-500 py-8">
              <p className="mb-4">{character.description}</p>
              <p className="text-sm italic">Begin your interrogation...</p>
            </div>
          )}

          {/* Chat messages */}
          <AnimatePresence>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`chat-message ${msg.role}`}
              >
                <p>{msg.content}</p>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Typing indicator */}
          {isTyping && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="chat-message character"
            >
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-noir-500 rounded-full animate-bounce" />
                <span
                  className="w-2 h-2 bg-noir-500 rounded-full animate-bounce"
                  style={{ animationDelay: '0.1s' }}
                />
                <span
                  className="w-2 h-2 bg-noir-500 rounded-full animate-bounce"
                  style={{ animationDelay: '0.2s' }}
                />
              </div>
            </motion.div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Questions */}
        {suggestedQuestions.length > 0 && (
          <div className="px-4 pb-2 flex flex-wrap gap-2">
            {suggestedQuestions.map((q, i) => (
              <button
                key={i}
                onClick={() => handleSuggestedQuestion(q)}
                className="text-xs px-2 py-1 bg-noir-800 rounded hover:bg-noir-700 text-noir-400 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {/* Input Area */}
        <div className="p-4 border-t border-noir-700">
          {/* Evidence Panel */}
          {showEvidence && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-4 p-3 bg-noir-800 rounded"
            >
              <p className="text-sm text-noir-400 mb-2">Present evidence:</p>
              <div className="flex flex-wrap gap-2">
                {collectedEvidence.map((evidence) => (
                  <button
                    key={evidence.id}
                    onClick={() => handlePresentEvidence(evidence.id)}
                    className="px-3 py-1 text-sm bg-gold-900/30 border border-gold-500/30 rounded hover:bg-gold-900/50 transition-colors"
                  >
                    {evidence.name}
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          <div className="flex gap-2">
            <button
              onClick={() => setShowEvidence(!showEvidence)}
              className={`btn-ghost p-2 ${showEvidence ? 'text-gold-400' : ''}`}
              title="Present evidence"
            >
              <Package className="w-5 h-5" />
            </button>

            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder="Ask a question..."
              className="input flex-1"
              disabled={isLoading}
            />

            <button
              onClick={handleSendMessage}
              disabled={!inputValue.trim() || isLoading}
              className="btn-primary px-4 disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
