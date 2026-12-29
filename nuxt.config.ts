// nuxt.config.ts
import { config as loadEnv } from 'dotenv';
import { resolve } from 'path';

loadEnv({ path: resolve(process.cwd(), '.env') });

export default defineNuxtConfig({
  compatibilityDate: '2026-08-13',
  future: {
    compatibilityVersion: 4
  },
  imports: {
    dirs: [
      'utils',
      'utils/**',
      '~/composables/**'
    ]
  },

  css: [
    'bootstrap/dist/css/bootstrap.min.css',
    'bootstrap-icons/font/bootstrap-icons.css',
    'sweetalert2/dist/sweetalert2.min.css',
    '~/assets/css/main.css',
    'animate.css'
  ],

  vite: {
    optimizeDeps: {
      include: ['bootstrap', 'sweetalert2']
    }
  },

  app: {
    head: {
      title: 'Consultor de Precios',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#3B6E5C' }
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }
      ],
      // 👇 Script anti-flash: se ejecuta ANTES del primer paint
      script: [
        {
          innerHTML: `(function(){try{var t=localStorage.getItem('consultor-theme');if(!t){var m=document.cookie.match(/(?:^|; )consultor-theme=(dark|light)/);if(m)t=m[1];}if(!t){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.setAttribute('data-bs-theme',t);var f=localStorage.getItem('consultor-font-size');if(!f){var mf=document.cookie.match(/(?:^|; )consultor-font-size=(compact|base|large)/);if(mf)f=mf[1];}var s={compact:90,base:100,large:125}[f]||100;document.documentElement.style.fontSize=s+'%';}catch(e){document.documentElement.setAttribute('data-bs-theme','light');document.documentElement.style.fontSize='100%';}})();`,
          type: 'text/javascript',
          tagPosition: 'head'
        }
      ]
    },
    pageTransition: {
      name: 'page',
      mode: 'out-in',
      enterActiveClass: 'animate__animated animate__fadeIn animate__faster',
      leaveActiveClass: 'animate__animated animate__fadeOut animate__faster'
    }
  },

  runtimeConfig: {
    profitDb: {
      user: process.env.PROFIT_DB_USER || '',
      password: process.env.PROFIT_DB_PASSWORD || '',
      server: process.env.PROFIT_DB_SERVER || '',
      database: process.env.PROFIT_DB_NAME || ''
    },
    consistencyCron: {
      enabled: process.env.CONSISTENCY_CRON_ENABLED === 'true',
      schedule: process.env.CONSISTENCY_CRON_SCHEDULE,
      maxRetries: Number(process.env.CONSISTENCY_CRON_MAX_RETRIES),
      retryInterval: Number(process.env.CONSISTENCY_CRON_RETRY_INTERVAL),
      batchSize: Number(process.env.CONSISTENCY_BATCH_SIZE)
    },
    userRecoverCode: process.env.USER_RECOVER_CODE,
    databaseUrl: process.env.DATABASE_URL || '',
    host: process.env.HOST || '0.0.0.0',
    port: Number(process.env.PORT) || 5000,
    public: {}
  },

  devtools: { enabled: true },

  experimental: {
    payloadExtraction: true,
    renderJsonPayloads: true
  },

  hooks: {
    'nitro:build:public-assets': async () => {
      const { cp, mkdir } = await import('node:fs/promises');
      const { existsSync } = await import('node:fs');
      const { resolve, dirname } = await import('node:path');

      const files = [
        'legacy/build/pdf.worker.mjs',
        'legacy/build/pdf.worker.min.mjs',
        'legacy/build/pdf.mjs'
      ];

      for (const f of files) {
        const src = resolve('node_modules/pdfjs-dist', f);
        const dest = resolve('.output/server/node_modules/pdfjs-dist', f);
        if (existsSync(src)) {
          await mkdir(dirname(dest), { recursive: true });
          await cp(src, dest);
        }
      }
      console.log('✅ worker de pdfjs-dist copiado al output');
    }
  },

  nitro: {
    devServer: {
      port: Number(process.env.PORT) || 5000,
      host: process.env.HOST || '0.0.0.0'
    },
    externals: {
      external: ['pdfjs-dist', 'pdf-parse']
    },
    rollupConfig: {
      external: ['pdfjs-dist', 'pdf-parse']
    }
  }
})