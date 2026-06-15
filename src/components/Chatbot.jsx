import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { MessageSquare, X, Send, Sparkles, AlertCircle, FileText } from 'lucide-react';

const Chatbot = () => {
  const { isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      content: 'Xin chào! Tôi là trợ lý AI BookVerse. Tôi có thể gợi ý sách, tra cứu chính sách giao hàng hoặc trả lời thắc mắc của bạn dựa trên cơ sở dữ liệu nhà sách. Bạn cần giúp gì?',
      sources: []
    }
  ]);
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

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput('');
    
    // Add user message to UI
    const newUserMsgObj = {
      id: Date.now().toString(),
      role: 'user',
      content: userMessage
    };
    setMessages(prev => [...prev, newUserMsgObj]);
    setLoading(true);

    try {
      if (isAuthenticated) {
        // Send to Spring Boot AI Integration
        const response = await api.post('/ai/chat', {
          message: userMessage,
          conversationId: conversationId
        });

        // Backend will return { id, conversationId, content, sources, recommendations }
        setMessages(prev => [
          ...prev,
          {
            id: response.data.id || Date.now().toString(),
            role: 'assistant',
            content: response.data.content || response.data.answer,
            sources: response.data.sources || [],
            recommendations: response.data.recommendations || []
          }
        ]);
        
        if (response.data.conversationId) {
          setConversationId(response.data.conversationId);
        }
      } else {
        // Mock assistant responses for unauthenticated guests (RAG Demo mode)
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

          setMessages(prev => [
            ...prev,
            {
              id: Date.now().toString(),
              role: 'assistant',
              content: responseContent,
              sources: sources
            }
          ]);
        }, 800);
      }
    } catch (error) {
      console.error('AI chat failed:', error);
      setMessages(prev => [
        ...prev,
        {
          id: Date.now().toString(),
          role: 'assistant',
          content: 'Không thể kết nối đến máy chủ AI. Vui lòng kiểm tra lại dịch vụ Spring Boot và RAG FastAPI.',
          error: true
        }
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
            <button onClick={() => setIsOpen(false)} className="chatbot-close-btn">
              <X size={18} />
            </button>
          </div>

          <div className="chatbot-messages">
            {messages.map((msg) => (
              <div key={msg.id} className={`chat-message ${msg.role}`}>
                <div className="message-bubble">
                  <p>{msg.content}</p>
                  
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="message-sources">
                      <span className="sources-label">Nguồn tham khảo:</span>
                      <ul className="sources-list">
                        {msg.sources.map((src, idx) => (
                          <li key={idx} className="source-item">
                            <FileText size={10} />
                            <span>{src.title || src.documentName} {src.page ? `(Trang ${src.page})` : ''}</span>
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
