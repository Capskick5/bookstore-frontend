import React from 'react';
import Navbar from './Navbar';
import Chatbot from './Chatbot';

const Layout = ({ children }) => {
  return (
    <div className="layout-wrapper">
      <Navbar />
      <main className="main-content">
        <div className="container">
          {children}
        </div>
      </main>
      <footer className="footer">
        <div className="footer-container">
          <p>&copy; {new Date().getFullYear()} BookVerse. Dự án SBA301 - Nâng cao độ tin cậy của chatbot nhà sách bằng RAG.</p>
        </div>
      </footer>
      <Chatbot />
    </div>
  );
};

export default Layout;
