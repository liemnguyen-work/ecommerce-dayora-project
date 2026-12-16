/**
 * Khởi tạo React, bộ định tuyến, ngữ cảnh xác thực và các kiểu trình bày dùng chung.
 */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './lib/auth.tsx';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/800.css';
import './index.css';
import './admin.css';
import './cart.css';

const root = document.getElementById('root');

if (!root) {
  throw new Error('Không tìm thấy phần tử root');
}

createRoot(root).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
