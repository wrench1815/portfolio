import tailwindcss from '@tailwindcss/vite'
// https://v3.nuxtjs.org/api/configuration/nuxt.config
export default defineNuxtConfig({
  app: {
    head: {
      meta: [{ name: 'copyright', content: 'Hardeep Kumar' }],
      // Restores the saved light/dark mode before first paint (no flash). Dark is the default.
      script: [
        {
          innerHTML:
            "try{document.documentElement.dataset.mode=localStorage.getItem('theme-mode')==='light'?'light':'dark'}catch(e){document.documentElement.dataset.mode='dark'}",
          tagPosition: 'head',
        },
      ],
      link: [
        {
          rel: 'icon',
          type: 'image/png',
          href: '/favicon/hardeepkumar_favicon_light.png',
          key: 'site-favicon',
        },
      ],
    },
  },

  modules: [
    '@nuxt/fonts',
    '@nuxt/image',
    '@nuxt/content',
    '@nuxtjs/seo',
    'nuxt-ai-ready',
    '@nuxt/scripts',
  ],

  content: {
    build: {
      markdown: {
        toc: {
          depth: 3,
          searchDepth: 3,
        },
        highlight: {
          theme: 'nord',
        },
      },
    },
  },

  // @nuxt/image: https://image.nuxt.com/get-started/installation
  image: {
    cloudinary: {
      baseURL: `https://res.cloudinary.com/${process.env.NUXT_CLOUDINARY_CLOUD_NAME}/image/upload/`,
    },
  },

  // @nuxt/fonts: downloads and self-hosts these at build time.
  fonts: {
    families: [
      { name: 'Unbounded', weights: ['700 900'], styles: ['normal'], global: true },
      { name: 'Hanken Grotesk', weights: ['400 700'], styles: ['normal', 'italic'] },
      { name: 'Fira Code', weights: ['400 600'], styles: ['normal'] },
    ],
  },

  css: ['~/assets/css/tailwind.css'],

  vite: {
    plugins: [tailwindcss()],
    optimizeDeps: {
      include: ['@remixicon/vue'],
    },
  },

  compatibilityDate: '2025-03-24',

  site: {
    url: 'https://hardeepkumar.in',
    name: 'Hardeep Kumar',
  },

  sitemap: {
    zeroRuntime: true,
  },

  robots: {},

  aiReady: {
    contentSignal: {
      aiInput: true,
      search: true,
      aiTrain: true,
    },
  },

  $production: {
    scripts: {
      registry: {
        googleAnalytics: {
          trigger: 'onNuxtReady',
        },
      },
    },
  },
})
