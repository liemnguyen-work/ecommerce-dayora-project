/**
 * Cấu hình biên dịch giao diện, React và Tailwind CSS bằng Vite.
 */

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
plugins: [react(), tailwindcss()],
})
