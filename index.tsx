/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import { GoogleGenAI, Chat } from '@google/genai';
import { useEffect, useState, useRef } from 'react';
import ReactDOM from 'react-dom/client';

const ChatMessage = ({ message }) => {
  return (
    <div className={`message ${message.role}`}>
      <p>{message.text}</p>
    </div>
  );
};

function App() {
  const [userInput, setUserInput] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [chat, setChat] = useState(null);
  const chatHistoryRef = useRef(null);

  useEffect(() => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const chatSession = ai.chats.create({
      model: 'gemini-2.5-flash',
    });
    setChat(chatSession);
  }, []);

  useEffect(() => {
    // Scroll to the bottom of the chat history when new messages are added
    if (chatHistoryRef.current) {
      chatHistoryRef.current.scrollTop = chatHistoryRef.current.scrollHeight;
    }
  }, [chatHistory]);


  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!userInput.trim() || loading || !chat) return;

    setLoading(true);
    const userMessage = { role: 'user', text: userInput };
    setChatHistory(prev => [...prev, userMessage]);
    setUserInput('');

    try {
      const responseStream = await chat.sendMessageStream({ message: userInput });

      let modelResponse = '';
      setChatHistory(prev => [...prev, { role: 'model', text: '...' }]);

      for await (const chunk of responseStream) {
        modelResponse += chunk.text;
        setChatHistory(prev => {
          const newHistory = [...prev];
          newHistory[newHistory.length - 1].text = modelResponse;
          return newHistory;
        });
      }
    } catch (error) {
      console.error('Error sending message:', error);
      setChatHistory(prev => [...prev, { role: 'model', text: 'Sorry, something went wrong.' }]);
    } finally {
      setLoading(false);
    }
  };


  return (
    <div id="app-container">
      <div id="chat-window">
        <div id="chat-history" ref={chatHistoryRef}>
          {chatHistory.length === 0 && <p className="empty-chat">Start the conversation!</p>}
          {chatHistory.map((msg, index) => (
            <ChatMessage key={index} message={msg} />
          ))}
        </div>
        <form id="chat-form" onSubmit={handleSendMessage}>
          <input
            type="text"
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            placeholder="Type your message..."
            aria-label="User message input"
            disabled={loading}
          />
          <button type="submit" disabled={loading} aria-label="Send message">
            {loading ? 'Thinking...' : 'Send'}
          </button>
        </form>
      </div>
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
