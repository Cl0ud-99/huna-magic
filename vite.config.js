import { defineConfig } from 'vite';

// 相对 base：GitHub Pages 的 /huna-magic/ 子路径与本地 dev / preview 都能正确加载资源。
export default defineConfig({
  base: './',
});
