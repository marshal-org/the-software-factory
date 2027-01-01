import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://thesoftwarefactory.site',
  trailingSlash: 'always',
  integrations: [
    // The survey's report page stays out: without a result in the link it is empty.
    // Lights Out is a static page in public/, so it is listed by hand.
    sitemap({ customPages: ['https://thesoftwarefactory.site/lights-out/'], filter: page => !page.includes('/404') && !page.includes('/survey/report') }),
  ],
});
