import { defineConfig } from 'vite';
// 町（index.html）と、3Dのクエスト（play.html）の2ページを作る
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 900, rollupOptions: { input: { index: 'index.html', play: 'play.html' } } } });
