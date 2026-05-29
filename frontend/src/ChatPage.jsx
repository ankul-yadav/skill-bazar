import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { apiGetConversations, apiGetMessages } from './api';

const STYLES = `
  .chat-bubble-me   { background:linear-gradient(135deg,#FF6B35,#FF3D00); color:white; border-radius:18px 18px 4px 18px; padding:10px 14px; max-width:76%; font-size:13px; word-break:break-word; }
  .chat-bubble-them { background:#1e1e2e; color:#ddd; border-radius:18px 18px 18px 4px; padding:10px 14px; max-width:76%; font-size:13px; word-break:break-word; }
  .read-tick { font-size:10px; opacity:0.6; margin-top:3px; text-align:right; }
  .typing-dot { width:6px; height:6px; border-radius:50%; background:#FF6B35; animation:typingBounce 1.2s infinite; }
  .typing-dot:nth-child(2) { animation-delay:0.2s; }
  .typing-dot:nth-child(3) { animation-delay:0.4s; }
  @keyframes typingBounce { 0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-6px)} }
  .online-dot { width:9px; height:9px; background:#38ef7d; border-radius:50%; border:2px solid #0A0A0D; flex-shrink:0; }
  .offline-dot { width:9px; height:9px; background:#555; border-radius:50%; border:2px solid #0A0A0D; flex-shrink:0; }
  .conv-item { display:flex; align-items:center; gap:12px; padding:14px; border-radius:14px; cursor:pointer; transition:background 0.2s; border:1px solid transparent; }
  .conv-item:hover { background:#13131A; border-color:#1e1e2e; }
  .input-field { background:#1a1a24; border:1px solid #2a2a3a; color:#F0EDE8; font-family:'Sora',sans-serif; font-size:13px; padding:10px 14px; border-radius:10px; outline:none; width:100%; transition:border 0.2s; }
  .input-field:focus { border-color:#FF6B35; }
  .skeleton { background:linear-gradient(90deg,#1a1a24 25%,#222230 50%,#1a1a24 75%); background-size:200% 100%; animation:shimmer 1.4s infinite; border-radius:8px; }
  @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
`;

export default function ChatPage({ socket, onlineUsers, onBack }) {
  const { user } = useAuth();

  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv]       = useState(null); // { partner }
  const [messages, setMessages]           = useState([]);
  const [input, setInput]                 = useState('');
  const [loading, setLoading]             = useState(true);
  const [msgLoading, setMsgLoading]       = useState(false);
  const [isTyping, setIsTyping]           = useState(false);   // partner typing
  const [typingTimer, setTypingTimer]     = useState(null);
  const chatEndRef = useRef(null);

  // ── Load conversations ────────────────────────────────────────
  useEffect(() => {
    setLoading(true);
    apiGetConversations()
      .then(r => setConversations(r.data.conversations || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // ── Open a conversation ───────────────────────────────────────
  const openConversation = async (conv) => {
    setActiveConv(conv);
    setMsgLoading(true);
    try {
      const res = await apiGetMessages(conv.partner._id);
      setMessages(res.data.messages || []);
      // Mark messages as read via socket
      socket?.emit('mark_read', { senderId: conv.partner._id });
      // Reset unread count in list
      setConversations(prev =>
        prev.map(c => c.partner._id === conv.partner._id ? { ...c, unreadCount: 0 } : c)
      );
    } catch {}
    setMsgLoading(false);
    setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
  };

  // ── Receive real-time messages ────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    const handleReceive = (data) => {
      const msg = data.message;

      // If chat is open with this person → append message
      if (activeConv && msg.sender._id === activeConv.partner._id) {
        setMessages(prev => [...prev, msg]);
        socket.emit('mark_read', { senderId: msg.sender._id });
        setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
      }

      // Update conversation list (last message + unread)
      setConversations(prev => {
        const exists = prev.find(c => c.partner._id === msg.sender._id);
        if (exists) {
          return prev.map(c =>
            c.partner._id === msg.sender._id
              ? { ...c, lastMessage: msg.text, time: msg.createdAt, unreadCount: activeConv?.partner._id === msg.sender._id ? 0 : c.unreadCount + 1 }
              : c
          );
        }
        // New conversation
        return [{ partner: msg.sender, lastMessage: msg.text, time: msg.createdAt, unreadCount: 1 }, ...prev];
      });
    };

    const handleSent = (data) => {
      // Confirm sent message (already optimistically added)
    };

    const handleTyping     = (data) => { if (activeConv && data.userId === activeConv.partner._id) setIsTyping(true); };
    const handleStopTyping = (data) => { if (activeConv && data.userId === activeConv.partner._id) setIsTyping(false); };

    socket.on('receive_message', handleReceive);
    socket.on('message_sent',    handleSent);
    socket.on('user_typing',     handleTyping);
    socket.on('user_stop_typing',handleStopTyping);

    return () => {
      socket.off('receive_message', handleReceive);
      socket.off('message_sent',    handleSent);
      socket.off('user_typing',     handleTyping);
      socket.off('user_stop_typing',handleStopTyping);
    };
  }, [socket, activeConv]);

  // Scroll to bottom when messages change
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ── Send message ──────────────────────────────────────────────
  const sendMessage = () => {
    if (!input.trim() || !activeConv || !socket) return;
    const text = input.trim();
    setInput('');

    // Optimistic update — show immediately
    const optimistic = {
      _id:      Date.now().toString(),
      sender:   { _id: user._id, name: user.name },
      receiver: { _id: activeConv.partner._id },
      text,
      createdAt: new Date().toISOString(),
      pending:   true,
    };
    setMessages(prev => [...prev, optimistic]);

    // Update conversation list
    setConversations(prev =>
      prev.map(c => c.partner._id === activeConv.partner._id ? { ...c, lastMessage: text, time: new Date().toISOString() } : c)
    );

    // Send via socket (no REST call needed)
    socket.emit('send_message', { receiverId: activeConv.partner._id, text });

    // Stop typing indicator
    socket.emit('typing_stop', { receiverId: activeConv.partner._id });
  };

  // ── Typing indicator ──────────────────────────────────────────
  const handleInputChange = (e) => {
    setInput(e.target.value);
    if (!activeConv || !socket) return;

    socket.emit('typing_start', { receiverId: activeConv.partner._id });

    // Stop typing after 1.5s of inactivity
    clearTimeout(typingTimer);
    const timer = setTimeout(() => {
      socket.emit('typing_stop', { receiverId: activeConv.partner._id });
    }, 1500);
    setTypingTimer(timer);
  };

  const isOnline = (userId) => onlineUsers.includes(userId);

  // ════════════════════════════════════════════════════════════════
  // RENDER
  // ════════════════════════════════════════════════════════════════
  return (
    <div style={{ fontFamily:"'Sora',sans-serif", color:'#F0EDE8', height:'100%' }}>
      <style>{STYLES}</style>

      {/* ── Conversation List ── */}
      {!activeConv && (
        <div style={{ padding:'18px' }}>
          <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:20 }}>
            {onBack && <button onClick={onBack} style={{ background:'none', border:'1px solid #2a2a3a', color:'#aaa', padding:'8px 14px', borderRadius:10, cursor:'pointer', fontFamily:"'Sora',sans-serif", fontSize:13 }}>← Back</button>}
            <h2 style={{ fontSize:20, fontWeight:800 }}>Messages 💬</h2>
          </div>

          {loading ? (
            [1,2,3].map(i => (
              <div key={i} style={{ display:'flex', gap:12, padding:'14px 0', borderBottom:'1px solid #1e1e2e' }}>
                <div className="skeleton" style={{ width:46, height:46, borderRadius:'50%', flexShrink:0 }}/>
                <div style={{ flex:1 }}>
                  <div className="skeleton" style={{ height:13, marginBottom:8, width:'60%' }}/>
                  <div className="skeleton" style={{ height:11, width:'80%' }}/>
                </div>
              </div>
            ))
          ) : conversations.length === 0 ? (
            <div style={{ textAlign:'center', padding:60, color:'#555' }}>
              <div style={{ fontSize:48, marginBottom:16 }}>💬</div>
              <p style={{ marginBottom:8 }}>No conversations yet.</p>
              <p style={{ fontSize:12 }}>Order a gig to start chatting with a seller!</p>
            </div>
          ) : (
            conversations.map(conv => (
              <div key={conv.partner._id} className="conv-item" onClick={() => openConversation(conv)}>
                {/* Avatar */}
                <div style={{ position:'relative', flexShrink:0 }}>
                  <div style={{ width:46, height:46, background:'linear-gradient(135deg,#FF6B35,#FF3D00)', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:20 }}>👤</div>
                  <div style={{ position:'absolute', bottom:1, right:1 }} className={isOnline(conv.partner._id) ? 'online-dot' : 'offline-dot'}/>
                </div>

                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:3 }}>
                    <span style={{ fontWeight:700, fontSize:14 }}>{conv.partner.name}</span>
                    <span style={{ fontSize:11, color:'#555' }}>
                      {conv.time ? new Date(conv.time).toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' }) : ''}
                    </span>
                  </div>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                    <p style={{ fontSize:12, color:'#666', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', maxWidth:'75%' }}>
                      {conv.lastMessage || 'Tap to chat'}
                    </p>
                    {conv.unreadCount > 0 && (
                      <span style={{ background:'#FF6B35', color:'white', borderRadius:'50%', width:20, height:20, display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, fontWeight:700, flexShrink:0 }}>
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ── Active Chat ── */}
      {activeConv && (
        <div style={{ display:'flex', flexDirection:'column', height:'calc(100vh - 130px)' }}>

          {/* Header */}
          <div style={{ padding:'12px 18px', display:'flex', alignItems:'center', gap:12, borderBottom:'1px solid #1e1e2e', background:'#0A0A0D', position:'sticky', top:0, zIndex:10 }}>
            <button onClick={() => { setActiveConv(null); setMessages([]); setIsTyping(false); }}
              style={{ background:'none', border:'none', color:'#aaa', cursor:'pointer', fontSize:20 }}>←</button>

            <div style={{ position:'relative' }}>
              <div style={{ width:40, height:40, background:'linear-gradient(135deg,#FF6B35,#FF3D00)', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18 }}>👤</div>
              <div style={{ position:'absolute', bottom:1, right:1 }} className={isOnline(activeConv.partner._id) ? 'online-dot' : 'offline-dot'}/>
            </div>

            <div>
              <p style={{ fontWeight:700, fontSize:14 }}>{activeConv.partner.name}</p>
              <p style={{ fontSize:11, color: isOnline(activeConv.partner._id) ? '#38ef7d' : '#555' }}>
                {isTyping ? '✍️ typing...' : isOnline(activeConv.partner._id) ? '● Online' : '○ Offline'}
              </p>
            </div>
          </div>

          {/* Messages */}
          <div style={{ flex:1, overflowY:'auto', padding:'16px 18px', display:'flex', flexDirection:'column', gap:10 }}>
            {msgLoading ? (
              [1,2,3].map(i => (
                <div key={i} style={{ display:'flex', justifyContent: i%2===0 ? 'flex-end':'flex-start' }}>
                  <div className="skeleton" style={{ width:'60%', height:44, borderRadius:14 }}/>
                </div>
              ))
            ) : messages.map((msg, i) => {
              const isMine = msg.sender._id === user._id || msg.sender === user._id;
              return (
                <div key={msg._id || i} style={{ display:'flex', flexDirection:'column', alignItems: isMine ? 'flex-end':'flex-start' }}>
                  <div className={isMine ? 'chat-bubble-me' : 'chat-bubble-them'} style={{ opacity: msg.pending ? 0.7 : 1 }}>
                    <p>{msg.text}</p>
                  </div>
                  <p style={{ fontSize:10, color:'#444', marginTop:3, padding:'0 4px' }}>
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })}
                    {isMine && <span style={{ marginLeft:4 }}>{msg.pending ? ' ⏳' : ' ✓✓'}</span>}
                  </p>
                </div>
              );
            })}

            {/* Typing indicator */}
            {isTyping && (
              <div style={{ display:'flex', alignItems:'center', gap:6, padding:'8px 14px', background:'#1e1e2e', borderRadius:'18px 18px 18px 4px', width:'fit-content' }}>
                {[1,2,3].map(i => <div key={i} className="typing-dot" style={{ animationDelay:`${(i-1)*0.2}s` }}/>)}
              </div>
            )}

            <div ref={chatEndRef}/>
          </div>

          {/* Input */}
          <div style={{ padding:'12px 18px', borderTop:'1px solid #1e1e2e', display:'flex', gap:8, background:'#0A0A0D' }}>
            <input
              className="input-field"
              placeholder="Type a message..."
              value={input}
              onChange={handleInputChange}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
              style={{ flex:1 }}
            />
            <button
              onClick={sendMessage}
              disabled={!input.trim()}
              style={{ background:'linear-gradient(135deg,#FF6B35,#FF3D00)', color:'white', border:'none', padding:'10px 18px', borderRadius:10, cursor:'pointer', fontFamily:"'Sora',sans-serif", fontWeight:600, fontSize:13, opacity: input.trim() ? 1 : 0.5 }}>
              Send
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
