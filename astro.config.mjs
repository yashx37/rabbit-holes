// @ts-check

import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

export default defineConfig({
	site: 'https://rabbit-holes.pages.dev',
	integrations: [sitemap()],
});
