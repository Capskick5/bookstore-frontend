import { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { MessageSquare, X, Send, Sparkles, AlertCircle, FileText, History, Trash2, Plus } from 'lucide-react';

const WELCOME_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  content: 'Xin chào! Tôi là trợ lý AI BookVerse. Tôi có thể gợi ý sách, tra cứu chính sách giao hàng hoặc trả lời thắc mắc của bạn dựa trên cơ sở dữ liệu nhà sách. Bạn cần giúp gì?',
  sources: [],
};

const Chatbot = () => {
  const { isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadConversations = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await api.get('/ai/conversations', { params: { page: 0, size: 20 } });
      setConversations(res.data?.content || []);
    } catch (err) {
      console.warn('Failed to load conversations:', err);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isOpen && isAuthenticated && showHistory) {
      loadConversations();
    }
  }, [isOpen, isAuthenticated, showHistory, loadConversations]);

  const startNewConversation = () => {
    setConversationId(null);
    setMessages([WELCOME_MESSAGE]);
    setShowHistory(false);
  };

  const loadConversation = async (id) => {
    try {
      const res = await api.get(`/ai/conversations/${id}/messages`, { params: { page: 0, size: 100 } });
      const loaded = (res.data?.content || []).map((msg) => ({
        id: msg.id,
        role: msg.role,
        content: msg.content,
        sources: msg.sources || [],
      }));
      setConversationId(id);
      setMessages(loaded.length ? loaded : [WELCOME_MESSAGE]);
      setShowHistory(false);
    } catch (err) {
      console.error('Failed to load conversation:', err);
    }
  };

  const deleteConversation = async (id, e) => {
    e.stopPropagation();
    try {
      await api.delete(`/ai/conversations/${id}`);
      if (conversationId === id) {
        startNewConversation();
      }
      loadConversations();
    } catch (err) {
      console.error('Failed to delete conversation:', err);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput('');

    const newUserMsgObj = {
      id: Date.now().toString(),
      role: 'user',
      content: userMessage,
    };
    setMessages((prev) => [...prev, newUserMsgObj]);
    setLoading(true);

    try {
      if (isAuthenticated) {
        const response = await api.post('/ai/chat', {
          message: userMessage,
          conversationId: conversationId,
        });

        setMessages((prev) => [
          ...prev,
          {
            id: response.data.id || Date.now().toString(),
            role: 'assistant',
            content: response.data.content || response.data.answer,
            sources: response.data.sources || [],
            recommendations: response.data.recommendations || [],
          },
        ]);

        if (response.data.conversationId) {
          setConversationId(response.data.conversationId);
        }
      } else {
        setTimeout(() => {
          let responseContent = 'Xin lỗi, bạn cần đăng nhập để sử dụng đầy đủ dịch vụ Chatbot RAG của BookVerse.';
          let sources = [];

          if (userMessage.toLowerCase().includes('giao hàng') || userMessage.toLowerCase().includes('ship')) {
            responseContent = 'Nhà sách BookVerse áp dụng phí giao hàng cố định là 30.000 VND toàn quốc. Tuy nhiên, đơn hàng có giá trị thanh toán thực tế (sau khi đã áp dụng mã giảm giá/điểm thưởng) từ 300.000 VND trở lên sẽ được miễn phí giao hàng hoàn toàn.';
            sources = [{ title: 'Chính sách vận chuyển', page: 1 }];
          } else if (userMessage.toLowerCase().includes('điểm') || userMessage.toLowerCase().includes('loyalty')) {
            responseContent = 'Hệ thống điểm thưởng BookVerse cho phép tích lũy: Cứ 10.000 VND chi tiêu = 1 điểm tích lũy. Khi mua hàng, bạn có thể tiêu điểm với giá trị quy đổi 1 điểm = 100 VND (tối đa giảm 20% giá trị đơn hàng). Điểm thưởng sẽ được cộng khi đơn hàng chuyển sang trạng thái "ĐÃ GIAO" (DELIVERED).';
            sources = [{ title: 'Quy định tích điểm', page: 2 }];
          } else if (userMessage.toLowerCase().includes('vouchers') || userMessage.toLowerCase().includes('khuyến mãi')) {
            responseContent = 'Admin có thể tạo các voucher loại GIẢM TIỀN MẶT (FIXED), GIẢM PHẦN TRĂM (PERCENT) hoặc MIỄN PHÍ SHIP (SHIP). Các voucher này không được cộng dồn trong một đơn hàng và áp dụng các điều kiện về giá trị đơn tối thiểu (min_order) và giới hạn lượt dùng.';
            sources = [{ title: 'Điều khoản sử dụng Voucher', page: 1 }];
          }

          setMessages((prev) => [
            ...prev,
            {
              id: Date.now().toString(),
              role: 'assistant',
              content: responseContent,
              sources: sources,
            },
          ]);
        }, 800);
      }
    } catch (error) {
      console.error('AI chat failed:', error);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          role: 'assistant',
          content: 'Không thể kết nối đến máy chủ AI. Vui lòng kiểm tra lại dịch vụ Spring Boot và RAG FastAPI.',
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`chatbot-widget ${isOpen ? 'open' : 'closed'}`}>
      {isOpen ? (
        <div className="chatbot-panel">
          <div className="chatbot-header">
            <div className="chatbot-title">
              <Sparkles size={16} className="text-primary-500 animate-pulse" />
              <span>BookVerse Assistant</span>
            </div>
            <div className="flex items-center gap-1">
              {isAuthenticated && (
                <>
                  <button onClick={startNewConversation} className="chatbot-close-btn" title="Cuộc trò chuyện mới">
                    <Plus size={16} />
                  </button>
                  <button onClick={() => setShowHistory(!showHistory)} className="chatbot-close-btn" title="Lịch sử">
                    <History size={16} />
                  </button>
                </>
              )}
              <button onClick={() => setIsOpen(false)} className="chatbot-close-btn">
                <X size={18} />
              </button>
            </div>
          </div>

          {showHistory && isAuthenticated ? (
            <div className="chatbot-messages p-2">
              <p className="text-xs text-gray-500 mb-2 px-2">Lịch sử hội thoại</p>
              {conversations.length === 0 ? (
                <p className="text-sm text-gray-400 px-2">Chưa có hội thoại nào.</p>
              ) : (
                conversations.map((conv) => (
                  <div
                    key={conv.id}
                    className="flex items-center justify-between p-2 rounded hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer text-sm"
                    onClick={() => loadConversation(conv.id)}
                  >
                    <span className="truncate flex-1">{conv.title || `Hội thoại #${conv.id}`}</span>
                    <button
                      onClick={(e) => deleteConversation(conv.id, e)}
                      className="text-red-400 hover:text-red-600 ml-2"
                      title="Xóa"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="chatbot-messages">
              {!isAuthenticated && (
                <div className="text-xs bg-amber-50 text-amber-800 p-2 mx-2 mb-2 rounded">
                  Đăng nhập để dùng RAG đầy đủ và lưu lịch sử chat.
                </div>
              )}
              {messages.map((msg) => (
                <div key={msg.id} className={`chat-message ${msg.role}`}>
                  <div className="message-bubble">
                    <p>{msg.content}</p>

                    {msg.recommendations && msg.recommendations.length > 0 && (
                      <div className="message-sources mt-2">
                        <span className="sources-label">Gợi ý sách:</span>
                        <ul className="sources-list">
                          {msg.recommendations.map((book) => (
                            <li key={book.id} className="source-item">
                              <Link to={`/books/${book.id}`} className="text-primary-600 hover:underline">
                                {book.title} — {book.author} ({book.price?.toLocaleString('vi-VN')} đ)
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {msg.sources && msg.sources.length > 0 && (
                      <div className="message-sources">
                        <span className="sources-label">Nguồn tham khảo:</span>
                        <ul className="sources-list">
                          {msg.sources.map((src, idx) => (
                            <li key={idx} className="source-item">
                              <FileText size={10} />
                              <span>
                                {src.title || src.documentName} {src.page ? `(Trang ${src.page})` : ''}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {msg.error && (
                      <div className="message-error">
                        <AlertCircle size={12} />
                        <span>Lỗi kết nối</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="chat-message assistant">
                  <div className="message-bubble loading-dots">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}

          {!showHistory && (
            <form onSubmit={handleSend} className="chatbot-input-form">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Hỏi về sách, vận chuyển, điểm thưởng..."
                disabled={loading}
                className="chatbot-input"
              />
              <button type="submit" disabled={loading || !input.trim()} className="chatbot-send-btn">
                <Send size={16} />
              </button>
            </form>
          )}
        </div>
      ) : (
        <button onClick={() => setIsOpen(true)} className="chatbot-toggle-btn" title="Trợ lý AI BookVerse">
          <MessageSquare size={24} />
          <span className="chatbot-pulse"></span>
        </button>
      )}
    </div>
  );
};

export default Chatbot;
