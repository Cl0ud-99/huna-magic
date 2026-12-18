import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

// 相对 base：GitHub Pages 的 /huna-magic/ 子路径与本地 dev / preview 都能正确加载资源。
export default defineConfig({
  base: './',
  build: {
    // three 包是单个引擎模块（约 600 kB，gzip 约 150 kB），无法再细拆；阈值只为它放宽，游戏代码仍远低于此
    chunkSizeWarningLimit: 700,
    rolldownOptions: {
      input: {
        game: fileURLToPath(new URL('./index.html', import.meta.url)),
        campaign: fileURLToPath(new URL('./campaign.html', import.meta.url)),
        classroom: fileURLToPath(new URL('./classroom.html', import.meta.url)),
        story: fileURLToPath(new URL('./docs/narrative/谁喊的到.html', import.meta.url)),
      },
      output: {
        // three.js 单独成包：游戏代码改动时浏览器仍能复用缓存的引擎文件
        codeSplitting: {
          groups: [{ name: 'three', test: /node_modules[\\/]three[\\/]/ }],
        },
      },
    },
  },
});
