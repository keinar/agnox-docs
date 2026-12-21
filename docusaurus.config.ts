import { themes as prismThemes } from 'prism-react-renderer';
import type { Config } from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';

/** The docs plugin's own default exclude list, which setting `exclude` replaces. */
const DEFAULT_DOCS_EXCLUDE = ['**/_*.{js,jsx,ts,tsx,md,mdx}', '**/_*/**', '**/*.test.{js,jsx,ts,tsx}', '**/__tests__/**'];

/** Must match docs/playbooks/_category_.json → label. */
const PLAYBOOKS_LABEL = 'Engineering Playbooks';

const config: Config = {
  title: 'Agnox',
  tagline: 'The AI Quality Orchestrator: Unified test execution, manual QA workflows, and five AI-powered features in one platform.',
  favicon: 'img/favicon.png',

  future: {
    v4: true,
  },

  // Use CommonMark format to avoid MDX issues with angle brackets in docs
  markdown: {
    format: 'detect',
  },

  url: 'https://docs.agnox.dev',
  baseUrl: '/',

  organizationName: 'agnox',
  projectName: 'Agnostic-Automation-Center',

  onBrokenLinks: 'warn',
  onBrokenMarkdownLinks: 'warn',

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  plugins: [
    [
      require.resolve('@easyops-cn/docusaurus-search-local'),
      {
        hashed: true,
        indexDocs: true,
        // Must match the classic preset's docs.path below. The plugin defaults
        // to "<siteDir>/docs", which does not exist (docs live at repo root).
        docsDir: '../../docs',
        indexBlog: false,
        language: ['en'],
        highlightSearchTermsOnTargetPage: true,
      },
    ],
  ],

  presets: [
    [
      'classic',
      {
        docs: {
          path: '../../docs',
          sidebarPath: './sidebars.ts',
          // Internal design specs and plans live in internal-docs/, never here. The
          // superpowers skills write specs to docs/superpowers/ by default, so keep
          // that folder out of the public site even if one lands there by mistake.
          exclude: [...DEFAULT_DOCS_EXCLUDE, 'superpowers/**'],
          // The playbooks have their own sidebar (sidebars.ts → playbooksSidebar),
          // so the root-generated docs sidebar leaves the playbooks folder out.
          async sidebarItemsGenerator({ defaultSidebarItemsGenerator, ...args }) {
            const items = await defaultSidebarItemsGenerator(args);
            if (args.item.dirName !== '.') return items;
            return items.filter((item) => !(item.type === 'category' && item.label === PLAYBOOKS_LABEL));
          },
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
        gtag: {
          trackingID: 'G-H2BES4ZMVF',
          anonymizeIP: true,
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    image: 'img/logo.png',
    colorMode: {
      defaultMode: 'dark',
      disableSwitch: false,
      respectPrefersColorScheme: false,
    },
    navbar: {
      title: 'Agnox',
      style: 'dark',
      logo: {
        alt: 'Agnox Logo',
        src: 'img/logo.png',
        srcDark: 'img/logo.png',
      },
      items: [
        {
          type: 'docSidebar',
          sidebarId: 'docsSidebar',
          position: 'left',
          label: 'Docs',
        },
        {
          to: '/docs/getting-started/quick-start',
          label: 'Quick Start',
          position: 'left',
        },
        {
          to: '/docs/ai-capabilities/configuration',
          label: 'AI Features',
          position: 'left',
        },
        {
          to: '/docs/api-reference/api-overview',
          label: 'API',
          position: 'left',
        },
        {
          type: 'docSidebar',
          sidebarId: 'playbooksSidebar',
          position: 'left',
          label: 'Playbooks',
        },
        {
          to: '/docs/getting-started/plans-and-features',
          label: 'Plans',
          position: 'left',
        },
        {
          href: 'mailto:sales@agnox.dev?subject=Agnox%20docs%20question',
          label: 'Get help',
          position: 'right',
        },
        {
          href: 'https://github.com/keinar/agnox-docs',
          label: 'GitHub',
          position: 'right',
        },
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'Documentation',
          items: [
            {
              label: 'Quick Start',
              to: '/docs/getting-started/quick-start',
            },
            {
              label: 'AI Features',
              to: '/docs/ai-capabilities/configuration',
            },
            {
              label: 'API Reference',
              to: '/docs/api-reference/api-overview',
            },
            {
              label: 'Playwright Reporter',
              to: '/docs/integrations/playwright-reporter',
            },
            {
              label: 'JUnit XML & Allure Ingestion',
              to: '/docs/integrations/report-ingestion',
            },
            {
              label: 'Release Readiness Gate',
              to: '/docs/guides/release-readiness-gate',
            },
            {
              label: 'PR Test Auditor',
              to: '/docs/guides/pr-test-auditor',
            },
            {
              label: 'MCP Server',
              to: '/docs/developer-tools/mcp-server',
            },
            {
              label: 'Agnox CLI',
              to: '/docs/developer-tools/cli',
            },
          ],
        },
        {
          title: 'Engineering Playbooks',
          items: [
            {
              label: 'Scalable Playwright Architecture',
              to: '/docs/playbooks/scalable-playwright-architecture',
            },
            {
              label: 'Agentic QA Workflow (MCP)',
              to: '/docs/playbooks/agentic-qa-workflow-mcp',
            },
            {
              label: 'Flakiness Governance',
              to: '/docs/playbooks/flakiness-governance-at-scale',
            },
          ],
        },
        {
          title: 'Product',
          items: [
            {
              label: 'Dashboard',
              href: 'https://agnox.dev',
            },
          ],
        },
        {
          title: 'Community',
          items: [
            {
              label: 'GitHub',
              href: 'https://github.com/keinar/agnox-docs',
            },
            {
              label: 'sales@agnox.dev',
              href: 'mailto:sales@agnox.dev?subject=Agnox%20docs%20question',
            },
            {
              label: 'Issues',
              href: 'https://github.com/keinar/agnox-docs/issues',
            },
          ],
        },
      ],
      copyright: `© ${new Date().getFullYear()} Agnox`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
      additionalLanguages: ['bash', 'json', 'yaml', 'typescript', 'docker'],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
