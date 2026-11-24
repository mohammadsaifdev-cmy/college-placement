import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import {
  getUserConversations,
  getConversationDetails,
  getConversationMessages,
  sendMessage,
  markConversationMessagesAsRead
} from '../../services/messageService';

export default function Messages() {
  const { user } = useAuth();
  const { conversationId } = useParams();
  const navigate = useNavigate();

  const [conversations, setConversations] = useState([]);
  const [selectedConv, setSelectedConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [convLoading, setConvLoading] = useState(true);
  const [sendLoading, setSendLoading] = useState(false);
  const [error, setError] = useState(null);

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // 1. Fetch conversations list
  const loadConversations = () => {
    getUserConversations({ limit: 50 })
      .then((data) => {
        setConversations(data.conversations || []);
        setConvLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load conversations:', err);
        setError(err.response?.data?.message || 'Failed to load conversations.');
        setConvLoading(false);
      });
  };

  useEffect(() => {
    loadConversations();
    // Poll every 8 seconds for conversation updates
    const interval = setInterval(loadConversations, 8000);
    return () => clearInterval(interval);
  }, []);

  // 2. Select conversation from URL param or select first
  useEffect(() => {
    let isMounted = true;

    if (conversationId) {
      Promise.all([
        getConversationDetails(conversationId),
        getConversationMessages(conversationId, { limit: 100 })
      ])
        .then(([detailsData, messagesData]) => {
          if (!isMounted) return;
          setSelectedConv(detailsData.conversation);
          setMessages(messagesData.messages || []);
          setError(null);
          markConversationMessagesAsRead(conversationId).catch(() => {});
          setTimeout(scrollToBottom, 80);
        })
        .catch((err) => {
          if (!isMounted) return;
          console.error('Error fetching conversation details or messages:', err);
          setError('Conversation not found or access denied.');
        });
    } else if (conversations.length > 0 && typeof window !== 'undefined' && window.innerWidth >= 768) {
      navigate(`/messages/${conversations[0]._id}`, { replace: true });
    }

    return () => {
      isMounted = false;
    };
  }, [conversationId, conversations, navigate]);

  // Periodic poll for active conversation messages
  useEffect(() => {
    if (!conversationId) return;

    const interval = setInterval(() => {
      getConversationMessages(conversationId, { limit: 100 })
        .then((data) => {
          const fresh = data.messages || [];
          setMessages(fresh);
          // Mark any new incoming messages as read
          markConversationMessagesAsRead(conversationId).catch(() => {});
        })
        .catch(() => {});
    }, 6000);

    return () => clearInterval(interval);
  }, [conversationId]);

  const handleSendMessage = async (e) => {
    if (e) e.preventDefault();
    if (!inputText.trim() || !conversationId || sendLoading) return;

    const text = inputText.trim();
    setInputText('');
    setSendLoading(true);

    try {
      const res = await sendMessage(conversationId, text);
      const newMsg = res.data || res.message;
      setMessages((prev) => [...prev, newMsg]);
      setSendLoading(false);
      setTimeout(scrollToBottom, 50);
      loadConversations();
    } catch (err) {
      console.error('Failed to send message:', err);
      alert(err.response?.data?.message || 'Failed to send message.');
      setInputText(text); // restore input
      setSendLoading(false);
    }
  };

  const getOtherParticipant = (conv) => {
    if (!conv?.participants || !user) return { name: 'Recruitment Contact', role: '' };
    const other = conv.participants.find((p) => (p._id || p) !== user.id && (p._id || p) !== user._id);
    return other || conv.participants[0] || { name: 'Recruiter', role: 'recruiter' };
  };

  const formatTime = (dateString) => {
    if (!dateString) return '';
    try {
      const d = new Date(dateString);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8 py-3 sm:py-6">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden flex flex-col md:flex-row h-[calc(100dvh-120px)] min-h-[500px] max-h-[820px]">
        {/* Left Pane: Conversations List */}
        <div
          className={`${
            conversationId ? 'hidden md:flex' : 'flex'
          } w-full md:w-80 lg:w-96 border-r border-slate-200 flex-col bg-slate-50/50 flex-shrink-0 h-full`}
        >
          <div className="p-3.5 sm:p-4 border-b border-slate-200 bg-white">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">Direct Messages</h2>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
              Placement interviews & candidate inquiries
            </p>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {convLoading ? (
              <div className="p-8 text-center text-xs text-slate-400">Loading chats...</div>
            ) : conversations.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                <div className="text-2xl mb-2">💬</div>
                <p className="font-medium text-slate-700">No active conversations</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Conversations are initiated by recruiters for candidate applications.
                </p>
              </div>
            ) : (
              conversations.map((conv) => {
                const other = getOtherParticipant(conv);
                const isSelected = selectedConv?._id === conv._id;

                return (
                  <button
                    key={conv._id}
                    onClick={() => navigate(`/messages/${conv._id}`)}
                    className={`w-full text-left p-3 sm:p-3.5 transition flex items-start gap-2.5 sm:gap-3 cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50/80 border-r-2 border-blue-600'
                        : 'hover:bg-slate-100/70 bg-white'
                    }`}
                  >
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs sm:text-sm flex-shrink-0 shadow-xs">
                      {other.name ? other.name.charAt(0).toUpperCase() : 'U'}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <h4 className="text-xs font-bold text-slate-900 truncate">{other.name}</h4>
                        {conv.lastMessage?.sentAt && (
                          <span className="text-[10px] text-slate-400 flex-shrink-0">
                            {formatTime(conv.lastMessage.sentAt)}
                          </span>
                        )}
                      </div>

                      <p className="text-[11px] font-medium text-blue-700 truncate mt-0.5">
                        {conv.company?.companyName} • {conv.job?.title}
                      </p>

                      <div className="flex items-center justify-between gap-1 mt-1">
                        <p className="text-xs text-slate-500 truncate max-w-[170px] sm:max-w-[200px]">
                          {conv.lastMessage?.text || 'Conversation initiated'}
                        </p>
                        {conv.unreadCount > 0 && (
                          <span className="px-1.5 py-0.2 bg-blue-600 text-white rounded-full text-[10px] font-bold flex-shrink-0">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Pane: Message Thread */}
        <div
          className={`${
            !conversationId ? 'hidden md:flex' : 'flex'
          } flex-1 flex-col bg-slate-50/20 h-full overflow-hidden`}
        >
          {selectedConv ? (
            <>
              {/* Header */}
              {(() => {
                const other = getOtherParticipant(selectedConv);
                return (
                  <div className="px-3 sm:px-6 py-3 sm:py-4 bg-white border-b border-slate-200 flex items-center justify-between flex-shrink-0">
                    <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                      {/* Back button on mobile */}
                      <button
                        onClick={() => navigate('/messages')}
                        className="md:hidden p-1.5 -ml-1 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 flex-shrink-0 cursor-pointer"
                        title="Back to conversations"
                        aria-label="Back to conversations"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                        </svg>
                      </button>

                      <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-xs sm:text-sm flex-shrink-0">
                        {other.name ? other.name.charAt(0).toUpperCase() : 'U'}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 sm:gap-2">
                          <h3 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                            {other.name}
                          </h3>
                          <span className="capitalize px-1.5 py-0.2 bg-slate-100 text-slate-600 rounded text-[10px] font-semibold border border-slate-200 flex-shrink-0">
                            {other.role}
                          </span>
                        </div>
                        <p className="text-[11px] sm:text-xs text-slate-500 truncate">
                          {selectedConv.company?.companyName} — {selectedConv.job?.title}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Message History */}
              <div className="flex-1 p-3 sm:p-6 overflow-y-auto space-y-3">
                {error && (
                  <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl">
                    {error}
                  </div>
                )}
                {messages.length === 0 ? (
                  <div className="p-12 text-center text-slate-400 text-xs">
                    No messages yet. Send a message to start the conversation.
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMe =
                      (msg.sender?._id || msg.sender) === user?.id ||
                      (msg.sender?._id || msg.sender) === user?._id;

                    return (
                      <div
                        key={msg._id}
                        className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[85%] sm:max-w-md px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-2xl text-xs leading-relaxed shadow-2xs break-words ${
                            isMe
                              ? 'bg-blue-600 text-white rounded-br-xs'
                              : 'bg-white text-slate-800 border border-slate-200 rounded-bl-xs'
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                        </div>
                        <div className="flex items-center gap-1 mt-1 text-[10px] text-slate-400 px-1">
                          <span>{formatTime(msg.createdAt)}</span>
                          {isMe && (
                            <span className="text-[10px]">
                              {msg.isRead ? ' • Read' : ' • Sent'}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input Box */}
              <form
                onSubmit={handleSendMessage}
                className="p-2.5 sm:p-4 bg-white border-t border-slate-200 flex items-center gap-2 sm:gap-3 flex-shrink-0"
              >
                <input
                  type="text"
                  placeholder="Type a message..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  disabled={sendLoading}
                  className="flex-1 min-w-0 px-3 sm:px-4 py-2 sm:py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition"
                />
                <button
                  type="submit"
                  disabled={sendLoading || !inputText.trim()}
                  className="px-3.5 sm:px-5 py-2 sm:py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold rounded-xl text-xs shadow-xs transition cursor-pointer flex items-center gap-1.5 flex-shrink-0"
                >
                  <span>{sendLoading ? 'Sending...' : 'Send'}</span>
                  <svg className="w-3.5 h-3.5 hidden xs:inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center text-2xl mb-3 text-slate-500">
                💬
              </div>
              <h3 className="text-sm font-semibold text-slate-700">Select a Conversation</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm">
                Choose a candidate or recruiter thread from the left pane to view message history and send replies.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
