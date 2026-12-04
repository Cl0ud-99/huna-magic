import { defineConfig } from 'vite';

// GitHub Pages 项目站点位于 /huna-magic/；本地开发仍从根路径提供。
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/huna-magic/' : '/',
}));
