import { defineConfig } from 'vitepress';

// https://vitepress.dev/reference/site-config
export default defineConfig({
  base: '/jadis/',
  description: 'Jadis — A minimal JavaScript toolkit for building web interfaces with native Web Components.',
  head: [
    ['link', { rel: 'icon', href: '/jadis/favicon.png' }],
  ],
  themeConfig: {
    // https://vitepress.dev/reference/default-theme-config
    logo: '/logo.svg',
    search: {
      provider: 'local',
    },
    nav: [
      {
        link: '/',
        text: 'Docs',
      },
      {
        link: '/guides/examples',
        text: 'Examples',
      },
      {
        link: '/guides/benchmark',
        text: 'Benchmark',
      },
      {
        link: 'https://bioleyl.github.io/jlib/',
        text: 'jlib',
      },
    ],

    sidebar: {
      '/': [
        {
          text: 'Getting Started',
          items: [
            {
              link: '/guides/installation',
              text: 'Installation',
            },
            {
              link: '/guides/first-component',
              text: 'Your First Component',
            },
            {
              link: '/guides/examples',
              text: 'Examples',
            },
            {
              link: '/guides/vibe-coding',
              text: 'Vibe Coding',
            },
            {
              link: '/guides/benchmark',
              text: 'Benchmark',
            },
          ],
        },
        {
          text: 'Concepts',
          items: [
            {
              link: '/guides/lifecycle',
              text: 'Lifecycle',
            },
            {
              link: '/guides/templates',
              text: 'Templates',
            },
            {
              link: '/templating/css',
              text: 'Styles',
            },
            {
              link: '/guides/shadow-dom',
              text: 'Shadow DOM',
            },
            {
              link: '/templating/slots',
              text: 'Slots',
            },
            {
              link: '/communication/parent-to-child',
              text: 'Parent to Child',
            },
            {
              link: '/communication/child-to-parent',
              text: 'Child to Parent',
            },
            {
              link: '/communication/cross-components',
              text: 'Cross-Component',
            },
          ],
        },
        {
          text: 'How-to Guides',
          items: [
            {
              link: '/guides/lists',
              text: 'Update a List',
            },
            {
              link: '/guides/forms',
              text: 'Build a Form',
            },
            {
              link: '/guides/testing',
              text: 'Test a Component',
            },
            {
              link: '/guides/extending-jadis',
              text: 'Extend Jadis',
            },
          ],
        },
        {
          text: 'Routing',
          items: [
            {
              link: '/routing/overview',
              text: 'Overview',
            },
            {
              link: '/routing/routes',
              text: 'Declaring Routes',
            },
            {
              link: '/routing/route-groups',
              text: 'Route Groups',
            },
            {
              link: '/routing/routed-pages',
              text: 'Routed Pages',
            },
          ],
        },
        {
          text: 'Translations',
          items: [
            {
              link: '/translation/overview',
              text: 'Overview',
            },
            {
              link: '/translation/texts',
              text: 'Writing Texts',
            },
          ],
        },
        {
          text: 'Server Rendering',
          items: [
            {
              link: '/server-rendering/overview',
              text: 'Overview',
            },
            {
              link: '/server-rendering/fastify',
              text: 'An App on Fastify',
            },
            {
              link: '/server-rendering/data',
              text: 'Data and Responses',
            },
            {
              link: '/server-rendering/takeover',
              text: 'Taking Over',
            },
            {
              link: '/server-rendering/without-fastify',
              text: 'Without Fastify',
            },
            {
              link: '/server-rendering/limits',
              text: 'Limits and Troubleshooting',
            },
          ],
        },
        {
          text: 'Reference: Components',
          items: [
            {
              link: '/api/jadis-class',
              text: 'Jadis Class',
            },
            {
              link: '/api/jsx-css-helpers',
              text: 'JSX and css()',
            },
            {
              link: '/state/use-change',
              text: 'useChange()',
            },
            {
              link: '/templating/attributes',
              text: 'useAttributes()',
            },
            {
              link: '/state/use-events',
              text: 'useEvents()',
            },
            {
              link: '/dom/use-refs',
              text: 'useRefs()',
            },
            {
              link: '/dom/get-element',
              text: 'getElement()',
            },
            {
              link: '/state/event-handling',
              text: 'on()',
            },
            {
              link: '/templating/classes',
              text: 'toggleClass()',
            },
            {
              link: '/templating/to-template',
              text: 'toTemplate()',
            },
            {
              link: '/dom/kill-signal',
              text: 'killSignal',
            },
          ],
        },
        {
          text: 'Reference: Modules',
          items: [
            {
              link: '/api/create-element',
              text: 'createElement()',
            },
            {
              link: '/api/create-selector',
              text: 'createSelector()',
            },
            {
              link: '/templating/vnodes',
              text: 'VNodes',
            },
            {
              link: '/api/assert-and-selectors',
              text: 'assert()',
            },
            {
              link: '/api/bus-class',
              text: 'Bus Class',
            },
            {
              link: '/api/router-class',
              text: 'Router Class',
            },
            {
              link: '/api/translator-class',
              text: 'Translator Class',
            },
            {
              link: '/api/server',
              text: '@jadis/core/server',
            },
            {
              link: '/api/fastify',
              text: '@jadis/fastify',
            },
          ],
        },
      ],
    },
    socialLinks: [{ icon: 'github', link: 'https://github.com/bioleyl/jadis' }],
  },
  title: 'Jadis',
});
