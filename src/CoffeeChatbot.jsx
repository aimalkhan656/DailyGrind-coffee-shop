import React, { useEffect, useRef, useState } from "react";
import { MessageCircle, X, Send, Coffee, Wifi, WifiOff } from "lucide-react";
import { getBridgeUrl } from "./network.js";

const welcome = {
  role: "bot",
  text: "Hi! Welcome to Daily Grind ☕ I can show the menu, help you add items, and place your order. Try saying “menu” or “2 cappuccinos”.",
};

export default function CoffeeChatbot({ menuItems = [] }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([welcome]);
  const [input, setInput] = useState("");
  const [connected, setConnected] = useState(false);
  const socketRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    const socket = new WebSocket(getBridgeUrl());
    socketRef.current = socket;
    socket.onopen = () => setConnected(true);
    socket.onclose = () => setConnected(false);
    socket.onerror = () => setConnected(false);
    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        setMessages((previous) => [...previous, {
          role: "bot",
          text: data.message || "Sorry, I couldn't understand that.",
          orderId: data.orderId,
        }]);
      } catch {
        setMessages((previous) => [...previous, { role: "bot", text: "I received an unreadable response from the server." }]);
      }
    };
    return () => {
      socket.close();
      socketRef.current = null;
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  function sendMessage(text = input) {
    const clean = text.trim();
    if (!clean) return;
    setMessages((previous) => [...previous, { role: "user", text: clean }]);
    setInput("");
    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) {
      setMessages((previous) => [...previous, {
        role: "bot",
        text: "I'm not connected to the coffee shop server yet. Please make sure the C# TCP server and Node bridge are running on the host computer.",
      }]);
      return;
    }
    socketRef.current.send(JSON.stringify({
      type: "chat",
      text: clean,
      menu: menuItems.map(({ id, name, price, category }) => ({ id, name, price, category })),
    }));
  }

  return (
    <div className="chatbot-widget">
      {open && (
        <section className="chatbot-panel" aria-label="Daily Grind chatbot">
          <header className="chatbot-header">
            <div className="chatbot-avatar"><Coffee size={19} /></div>
            <div className="chatbot-title">
              <strong>Daily Grind Assistant</strong>
              <span><i className={connected ? "chat-status online" : "chat-status"} /> {connected ? "Connected to shop server" : "Server disconnected"}</span>
            </div>
            <button className="chat-close" onClick={() => setOpen(false)} aria-label="Close chatbot"><X size={19} /></button>
          </header>

          <div className="chatbot-messages">
            {messages.map((message, index) => (
              <div className={`chat-message ${message.role}`} key={index}>
                <div className="chat-bubble">{message.text}</div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          <div className="chatbot-quick-actions">
            <button onClick={() => sendMessage("menu")}>View menu</button>
            <button onClick={() => sendMessage("help")}>Help</button>
          </div>
          <form className="chatbot-input-row" onSubmit={(event) => { event.preventDefault(); sendMessage(); }}>
            <input value={input} onChange={(event) => setInput(event.target.value)} placeholder="Type your coffee order..." aria-label="Chat message" />
            <button type="submit" disabled={!input.trim()} aria-label="Send message"><Send size={17} /></button>
          </form>
        </section>
      )}
      <button className="chatbot-launcher" onClick={() => setOpen((value) => !value)} aria-label={open ? "Close chat" : "Open chat"}>
        {open ? <X size={23} /> : <MessageCircle size={23} />}
        {!open && <span>Order with chatbot</span>}
      </button>
    </div>
  );
}
