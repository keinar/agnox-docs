import type { CSSProperties, ReactNode } from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import CodeBlock from '@theme/CodeBlock';

import styles from './index.module.css';

// Keep in sync with packages/mcp-server and packages/playwright-reporter.
const MCP_SERVER_VERSION = '2.6.1';
const MCP_TOOL_COUNT = 14;
const REPORTER_VERSION = '2.8.0';
const SETUP_COMMAND = 'npx -y @agnox/mcp-server@latest setup';

function HomepageHeader(): ReactNode {
  return (
    <header className={styles.heroBanner}>
      <div className={styles.heroGlow} aria-hidden />
      <div className="container">
        <div className={styles.heroBadge}>The continuous test context layer</div>
        <Heading as="h1" className={styles.heroTitle}>
          Manual QA, CI and your AI agent,<br />
          <span className={styles.heroTitleAccent}>connected by one test case ID.</span>
        </Heading>
        <p className={styles.heroSubtitle}>
          Agnox ties every test to a single <code className={styles.heroCode}>AG-TC</code> record,
          from the manual case to the CI run to the IDE. When the nightly run fails, ask your
          coding agent instead of digging through reports, videos and traces.
        </p>
        <div className={styles.heroCommand}>
          <CodeBlock language="bash">{SETUP_COMMAND}</CodeBlock>
          <p className={styles.heroCommandNote}>
            Connects Claude Code, Cursor, VS Code Copilot or Copilot CLI to Agnox in one step.
          </p>
        </div>
        <div className={styles.buttons}>
          <Link
            className={clsx('button button--lg', styles.buttonPrimary)}
            to="/docs/developer-tools/mcp-server#quickstart"
          >
            Connect your IDE →
          </Link>
          <Link
            className={clsx('button button--lg', styles.buttonSecondary)}
            to="/docs/getting-started/quick-start"
          >
            Report your first run
          </Link>
        </div>
      </div>
    </header>
  );
}

type IntegrationLogo = {
  name: string;
  src: string;
  alt: string;
};

const IntegrationLogos: IntegrationLogo[] = [
  { name: 'Slack', src: '/img/integrations/slack.svg', alt: 'Slack' },
  { name: 'MS Teams', src: '/img/integrations/teams.svg', alt: 'Microsoft Teams' },
  { name: 'Jira', src: '/img/integrations/jira.svg', alt: 'Jira' },
  { name: 'Linear', src: '/img/integrations/linear.svg', alt: 'Linear' },
  { name: 'Monday.com', src: '/img/integrations/monday.svg', alt: 'Monday.com' },
  { name: 'Bitbucket', src: '/img/integrations/Bitbucket.svg', alt: 'Bitbucket' },
  { name: 'GitHub Actions', src: '/img/integrations/github.svg', alt: 'GitHub Actions' },
  { name: 'GitLab', src: '/img/integrations/gitlab.svg', alt: 'GitLab' },
  { name: 'Azure DevOps', src: '/img/integrations/azure-devops.svg', alt: 'Azure DevOps' },
];

function IntegrationsSection(): ReactNode {
  return (
    <section className={styles.integrationsSection}>
      <div className="container">
        <p className={styles.integrationsSectionTitle}>
          Works with the tools your team already uses
        </p>
      </div>

      {/* Full-bleed marquee (outside container so it spans the full viewport width) */}
      <div className={styles.marqueeWrapper}>
        <div className={styles.marqueeTrack}>
          {/* Group 1 — real */}
          <div className={styles.marqueeGroup}>
            {IntegrationLogos.map((logo) => (
              <img
                key={logo.name}
                src={logo.src}
                alt={logo.alt}
                className={styles.integrationLogo}
              />
            ))}
          </div>
          {/* Group 2 — duplicate for seamless looping */}
          <div className={styles.marqueeGroup} aria-hidden="true">
            {IntegrationLogos.map((logo) => (
              <img
                key={logo.name}
                src={logo.src}
                alt=""
                className={styles.integrationLogo}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="container">
        <p className={styles.integrationsFootnote}>
          …and connect any other internal tool with <strong>Generic Webhooks</strong>.
        </p>
      </div>
    </section>
  );
}

type WorkflowStep = {
  title: string;
  description: string;
};

const WorkflowSteps: WorkflowStep[] = [
  {
    title: 'Pull the failure context',
    description:
      'The agent reads the failed run over MCP: the error, the last step reached, the page URL, console and network errors and a DOM snapshot captured at failure.',
  },
  {
    title: 'Read the test history',
    description:
      'Stability grade, main-branch pass rate, flaky and quarantined status, and the commits that landed around the drop.',
  },
  {
    title: 'Check the product code',
    description:
      'With the context in hand, the agent opens the spec and the code it exercises, in your repository, in your IDE.',
  },
  {
    title: 'Separate bugs from outdated tests',
    description:
      'A test that drifted from the UI gets a proposed fix. A likely product regression is reported with its evidence, never skipped or quarantined.',
  },
];

function AgentWorkflow(): ReactNode {
  return (
    <section className={styles.workflow}>
      <div className="container">
        <div className={styles.sectionHeader}>
          <div className={styles.showcaseBadge}>The nightly run failed. Now what?</div>
          <Heading as="h2" className={styles.sectionTitle}>
            Ask your agent, not your report folder
          </Heading>
          <p className={styles.sectionSubtitle}>
            Instead of opening Allure reports, videos and traces one by one, ask the AI agent in
            your IDE. Agnox MCP gives it the whole story behind each failure.
          </p>
        </div>

        <div className={clsx('row', styles.workflowRow)}>
          <div className="col col--6">
            <ol className={styles.workflowSteps}>
              {WorkflowSteps.map((step, index) => (
                <li key={step.title} className={styles.workflowStep}>
                  <span className={styles.workflowStepNumber} aria-hidden>{index + 1}</span>
                  <div>
                    <Heading as="h3" className={styles.workflowStepTitle}>{step.title}</Heading>
                    <p className={styles.workflowStepDesc}>{step.description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="col col--6">
            <figure className={styles.transcript} aria-label="Example conversation with a coding agent">
              <div className={styles.transcriptBar} aria-hidden>
                <span /><span /><span />
                <em>Your IDE · coding agent</em>
              </div>
              <div className={styles.transcriptBody}>
                <p className={styles.transcriptUser}>
                  Why did last night's Agnox run fail? Fix what's ours to fix.
                </p>
                <p className={styles.transcriptTool}>→ list_recent_executions · get_execution_failures</p>
                <p className={styles.transcriptTool}>→ get_failing_test_context · get_rca_analysis</p>
                <p className={styles.transcriptAgent}>
                  3 tests failed. <strong>AG-TC-41 checkout › pays with card</strong>: the Pay
                  button's test id changed from <code>pay-btn</code> to <code>pay-button</code>.
                  The test is outdated. I can update the locator.
                </p>
                <p className={styles.transcriptAgent}>
                  <strong>AG-TC-57 and AG-TC-58</strong> fail on every run since yesterday's
                  commit to the discount service. That looks like a product regression, so I
                  won't change the tests. Here is the evidence for the bug report.
                </p>
              </div>
              <figcaption className={styles.transcriptCaption}>Illustrative example</figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}

type Pillar = {
  icon: string;
  eyebrow: string;
  title: string;
  points: ReactNode[];
  href: string;
  linkLabel: string;
};

const Pillars: Pillar[] = [
  {
    icon: '🧩',
    eyebrow: `@agnox/mcp-server v${MCP_SERVER_VERSION}`,
    title: 'IDE-native debugging over MCP',
    points: [
      <><strong>{MCP_TOOL_COUNT} tools</strong> for failures, root causes, stability, release readiness, quarantine and automation briefs</>,
      <>Speaks MCP <code>2026-07-28</code> (stateless) and every <code>initialize</code> version up to <code>2025-11-25</code></>,
      <>Structured output, with test data kept under <code>untrusted_data</code> and your API key redacted</>,
      <>Works in Claude Code, Cursor, VS Code Copilot and Copilot CLI</>,
    ],
    href: '/docs/developer-tools/mcp-server',
    linkLabel: 'MCP Server docs',
  },
  {
    icon: '🛡️',
    eyebrow: `@agnox/playwright-reporter v${REPORTER_VERSION}`,
    title: 'Stability and CI Soft-Fail',
    points: [
      <>Quarantine flaky tests while they keep running and reporting</>,
      <><strong>Soft-Fail</strong> exits CI green only when every failure is actively quarantined</>,
      <>Never a false green: errors outside tests, timeouts and runs stopped at <code>maxFailures</code> still fail</>,
      <>If Agnox can't be reached, Playwright's own status is kept</>,
    ],
    href: '/docs/integrations/playwright-reporter#quarantine-soft-fail',
    linkLabel: 'Quarantine Soft-Fail',
  },
  {
    icon: '🗺️',
    eyebrow: 'Automation Planner',
    title: 'Automate the right manual tests',
    points: [
      <>Ranks manual cases worth automating, from your own test data, with no AI key</>,
      <>Mark hardware or manual-only cases, or whole suites, as <strong>Not automatable</strong></>,
      <>Pull an Automation Brief into the IDE with <code>get_automation_brief</code></>,
      <>New tests start with their key (<code>AG-TC-12: …</code>) and link back to the original record</>,
    ],
    href: '/docs/ai-capabilities/automation-planner',
    linkLabel: 'Automation Planner',
  },
  {
    icon: '🧪',
    eyebrow: 'Test management',
    title: 'Unified test cases and cycles',
    points: [
      <>Import from Qase, TestRail, Xray, Zephyr Scale or CSV, and update safely: Agnox-owned fields are never overwritten</>,
      <>Manual, automated and hybrid Test Cycles in one place</>,
      <>Run in <strong>External CI</strong>, on <strong>Agnox Hosted</strong>, or both (<strong>Hybrid</strong>)</>,
    ],
    href: '/docs/core-features/migrate-test-cases',
    linkLabel: 'Migrate your test cases',
  },
];

function FeaturePillars(): ReactNode {
  return (
    <section className={styles.features}>
      <div className="container">
        <div className={styles.sectionHeader}>
          <Heading as="h2" className={styles.sectionTitle}>
            One record per test, from manual case to merged fix
          </Heading>
          <p className={styles.sectionSubtitle}>
            Four building blocks that keep the context of every test in one place.
          </p>
        </div>

        <div className={styles.pillarGrid}>
          {Pillars.map((pillar) => (
            <div key={pillar.title} className={styles.pillarCard}>
              <div className={styles.pillarHeader}>
                <span className={styles.featureIcon} aria-hidden>{pillar.icon}</span>
                <span className={styles.pillarEyebrow}>{pillar.eyebrow}</span>
              </div>
              <Heading as="h3" className={styles.featureTitle}>{pillar.title}</Heading>
              <ul className={styles.showcaseList}>
                {pillar.points.map((point, index) => (
                  <li key={index}>{point}</li>
                ))}
              </ul>
              <Link to={pillar.href} className={styles.pillarLink}>
                {pillar.linkLabel} →
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

type FeatureItem = {
  icon: string;
  title: string;
  description: string;
  href: string;
};

const FeatureList: FeatureItem[] = [
  {
    icon: '🚦',
    title: 'Release Readiness Gate',
    description:
      'A deterministic Ready, Review Required or Blocked verdict from your latest CI runs, with the evidence behind every check, on the dashboard and in CI with agnox gate check.',
    href: '/docs/guides/release-readiness-gate',
  },
  {
    icon: '🔍',
    title: 'PR Test Auditor',
    description:
      'Flags focused tests, new skips, hard waits, forced clicks and weakened assertions in a pull request diff, offline, in CI or for your coding agent over MCP.',
    href: '/docs/guides/pr-test-auditor',
  },
  {
    icon: '⚡',
    title: 'AI Root Cause Analysis',
    description:
      'A diagnosis and a classification for each failure: product regression, broken test, flaky, environment or test data. Runs on your own AI key.',
    href: '/docs/ai-capabilities/root-cause-analysis',
  },
  {
    icon: '🕵️',
    title: 'Flakiness Detective',
    description:
      'Stability grades for every test, Safe Auto-Quarantine for genuine flakes, and consistent failures kept visible as likely regressions.',
    href: '/docs/ai-capabilities/flakiness-detective',
  },
  {
    icon: '🧠',
    title: 'Smart PR Routing',
    description:
      "Maps a change's files to the affected tests and runs only those on Agnox Hosted. Start it from a push webhook, the API, the CLI or MCP, with no GitHub token.",
    href: '/docs/ai-capabilities/pr-routing',
  },
  {
    icon: '🐛',
    title: 'Auto-Bug Creation',
    description:
      'Turn a failed test into a Jira, Linear or Monday.com issue with the error, logs and AI analysis already filled in.',
    href: '/docs/ai-capabilities/auto-bug',
  },
];

function MoreFeatures(): ReactNode {
  return (
    <section className={styles.moreFeatures}>
      <div className="container">
        <div className={styles.sectionHeader}>
          <Heading as="h2" className={styles.sectionTitle}>
            Quality signals your team and your agents can trust
          </Heading>
        </div>

        <div className="row">
          {FeatureList.map((item) => (
            <div key={item.title} className={clsx('col col--4', styles.featureCol)}>
              <Link to={item.href} className={styles.featureCard}>
                <div className={styles.featureIcon} aria-hidden>{item.icon}</div>
                <Heading as="h3" className={styles.featureTitle}>{item.title}</Heading>
                <p className={styles.featureDescription}>{item.description}</p>
              </Link>
            </div>
          ))}
        </div>

        {/* Enterprise Ready — full-width banner */}
        <div className={styles.enterpriseBanner}>
          <div className={styles.enterpriseBannerContent}>
            <div className={styles.enterpriseBannerLeft}>
              <div className={styles.enterpriseBannerIcon} aria-hidden>🔐</div>
              <div>
                <Heading as="h3" className={styles.enterpriseBannerTitle}>
                  Enterprise Ready
                </Heading>
                <p className={styles.enterpriseBannerDesc}>
                  Role-based access control, hard multi-tenant data isolation, AES-256-GCM
                  encryption for integration secrets, and secret redaction on your machine before
                  any test data leaves it.
                </p>
              </div>
            </div>
            <div className={styles.enterpriseBannerActions}>
              <Link
                className={clsx('button', styles.buttonPrimary)}
                to="/docs/getting-started/security-and-data-storage"
              >
                Security & data →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

type StatItem = {
  value: string;
  label: string;
};

const Stats: StatItem[] = [
  { value: String(MCP_TOOL_COUNT), label: 'MCP tools for your agent' },
  { value: '1', label: 'Test case ID, end to end' },
  { value: '3', label: 'Execution modes' },
  { value: '5', label: 'Import sources, incl. CSV' },
];

function PlatformStats(): ReactNode {
  return (
    <section className={styles.stats}>
      <div className="container">
        <div className={styles.statsGrid}>
          {Stats.map((s) => (
            <div key={s.label} className={styles.statItem}>
              <div className={styles.statValue}>{s.value}</div>
              <div className={styles.statLabel}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

type QuickCard = {
  icon: string;
  title: string;
  description: string;
  href: string;
  color: string;
};

const QuickCards: QuickCard[] = [
  {
    icon: '🧩',
    title: 'Connect your IDE',
    description: `One command sets up the MCP server for your coding agent and checks the connection.`,
    href: '/docs/developer-tools/mcp-server#quickstart',
    color: '#6778d6',
  },
  {
    icon: '🚀',
    title: 'Report your first run',
    description: 'Add the Playwright reporter to your CI, or upload JUnit XML and Allure results.',
    href: '/docs/getting-started/quick-start',
    color: '#9b6dd6',
  },
  {
    icon: '📥',
    title: 'Import test cases',
    description: 'Bring your suites from Qase, TestRail, Xray, Zephyr Scale or a CSV file.',
    href: '/docs/core-features/migrate-test-cases',
    color: '#6db8d6',
  },
  {
    icon: '📚',
    title: 'API Reference',
    description: 'The Public API v1 behind the MCP tools, the CLI and your own scripts.',
    href: '/docs/api-reference/public-api-v1',
    color: '#6dd69b',
  },
];

function QuickAccess(): ReactNode {
  return (
    <section className={styles.quickAccess}>
      <div className="container">
        <div className={styles.quickGrid}>
          {QuickCards.map((card) => (
            <Link
              key={card.title}
              to={card.href}
              className={styles.quickCard}
              style={{ '--card-color': card.color } as CSSProperties}
            >
              <div className={styles.quickCardIcon} aria-hidden>{card.icon}</div>
              <Heading as="h3" className={styles.quickCardTitle}>{card.title}</Heading>
              <p className={styles.quickCardDesc}>{card.description}</p>
              <span className={styles.quickCardArrow} aria-hidden>→</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Home(): ReactNode {
  const { siteConfig } = useDocusaurusContext();
  return (
    <Layout
      title={`${siteConfig.title} — The continuous test context layer`}
      description="Agnox connects manual QA, CI execution and the AI agent in your IDE around a single test case ID. Ask your agent why the nightly run failed with Agnox MCP."
    >
      <HomepageHeader />
      <main>
        <IntegrationsSection />
        <AgentWorkflow />
        <FeaturePillars />
        <PlatformStats />
        <MoreFeatures />
        <QuickAccess />
      </main>
    </Layout>
  );
}
