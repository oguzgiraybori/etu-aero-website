import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://www.alacakaranlikiha.com',
  trailingSlash: 'never',
  build: { format: 'file' },
  devToolbar: { enabled: false },
});
