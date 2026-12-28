import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  FolderKanban,
  Gauge,
  Lock,
  ShieldCheck,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react';
import { Logo } from '../components/common/Logo.jsx';
import { Button } from '../components/common/Button.jsx';
import {
  AnimatedCounter,
  ScrollProgressBar,
  ScrollReveal,
} from '../components/common/Motion.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const FEATURES = [
  {
    icon: Terminal,
    title: 'API Testing Workspace',
    description:
      'Execute GET, POST, PUT, PATCH, and DELETE requests with headers, query params, JSON formatting, and full response inspection.',
    tint: 'bg-[#124E66]/10 text-[#124E66] border-[#124E66]/15',
  },
  {
    icon: Activity,
    title: 'Scheduled Monitoring',
    description:
      'Automate health checks with node-cron intervals, pause or resume monitors anytime, and inspect missing-data gaps.',
    tint: 'bg-[#748D92]/15 text-[#124E66] border-[#748D92]/25',
  },
  {
    icon: Gauge,
    title: 'Endpoint Reliability Score',
    description:
      'Transparent 0–100 EndpointX-defined metric blending availability, latency health, recent stability, and error severity.',
    tint: 'bg-emerald-50 text-emerald-600 border-emerald-100',
  },
  {
    icon: ShieldCheck,
    title: 'SSRF-Hardened Proxy',
    description:
      'Strict URL parsing, DNS-pinned IP validation, manual redirect revalidation, response size limits, and automatic secret masking.',
    tint: 'bg-amber-50 text-amber-600 border-amber-100',
  },
  {
    icon: FolderKanban,
    title: 'Collections & History',
    description:
      'Organize requests into private collections and reopen any past execution in one click with Authorization headers redacted.',
    tint: 'bg-violet-50 text-violet-600 border-violet-100',
  },
  {
    icon: BarChart3,
    title: 'Deterministic Insights',
    description:
      'Rank slowest APIs, most frequent failures, and 24h vs 6d latency degradation alerts with zero black-box hype.',
    tint: 'bg-rose-50 text-rose-600 border-rose-100',
  },
];

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Test',
    text: 'Craft HTTP requests with structured headers, query parameters, and validated JSON bodies.',
    accent: 'from-[#124E66] to-[#1A637F]',
  },
  {
    num: '02',
    title: 'Trace',
    text: 'Inspect status codes, latency, payload size, response headers, and redacted execution history.',
    accent: 'from-[#2E3944] to-[#124E66]',
  },
  {
    num: '03',
    title: 'Monitor',
    text: 'Schedule recurring availability checks and visualize every healthy, slow, failed, or missing slot.',
    accent: 'from-[#124E66] to-[#748D92]',
  },
  {
    num: '04',
    title: 'Optimize',
    text: 'Compare endpoints side-by-side and catch latency regressions before users notice them.',
    accent: 'from-[#124E66] to-[#0F766E]',
  },
];

const RELIABILITY_WEIGHTS = [
  { label: 'Availability (Expected 2xx status)', pts: 50, color: 'from-[#124E66] to-[#748D92]' },
  { label: 'Latency Health vs Slow Threshold', pts: 25, color: 'from-[#2E3944] to-[#748D92]' },
  { label: 'Recent Stability (Last 10 checks)', pts: 15, color: 'from-[#212A31] to-[#2E3944]' },
  { label: 'Error Severity (5xx / timeout penalty)', pts: 10, color: 'from-[#124E66] to-[#748D92]' },
];

const PREVIEW_BARS = [
  'ok', 'ok', 'ok', 'ok', 'ok', 'ok', 'slow', 'ok', 'ok', 'ok',
  'ok', 'ok', 'ok', 'gap', 'ok', 'ok', 'fail', 'ok', 'ok', 'ok',
  'ok', 'ok', 'slow', 'ok', 'ok', 'ok', 'ok', 'ok', 'ok', 'ok',
  'ok', 'ok', 'ok', 'ok', 'ok', 'ok',
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [previewTab, setPreviewTab] = useState('tester');

  return (
    <div className="min-h-screen bg-canvas text-ink overflow-x-clip">
      <ScrollProgressBar />

      {/* navbar */}
      <header className="sticky top-0 z-40 border-b border-[#D3D9D4] bg-white/80 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/">
            <Logo size={32} />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#46575D]">
            <a href="#features" className="hover:text-[#124E66] transition-colors">
              Features
            </a>
            <a href="#workflow" className="hover:text-[#124E66] transition-colors">
              Workflow
            </a>
            <a href="#reliability" className="hover:text-[#124E66] transition-colors">
              Reliability Score
            </a>
            <a href="#security" className="hover:text-[#124E66] transition-colors">
              Security
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <Link to="/dashboard">
                <Button size="sm">
                  Open Dashboard
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Get started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* hero section */}
      <section className="relative mesh-hero border-b border-[#D3D9D4] overflow-hidden">
        <div className="grid-backdrop absolute inset-0 pointer-events-none" />
        {/* background blur shapes */}
        <div
          className="animate-blob absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#124E66]/16 blur-3xl pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="animate-blob absolute top-16 -right-24 h-96 w-96 rounded-full bg-[#748D92]/25 blur-3xl pointer-events-none"
          style={{ animationDelay: '4s' }}
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 pt-16 pb-20 sm:pt-22 sm:pb-24">
          <div className="mx-auto max-w-3xl text-center">
            <div className="animate-page-in inline-flex items-center gap-2 rounded-full border border-[#D3D9D4] bg-white/90 px-4 py-1.5 text-xs font-semibold text-[#124E66] shadow-xs mb-7">
              <Sparkles className="h-3.5 w-3.5 text-[#748D92]" />
              Test · Trace · Monitor · Optimize
            </div>

            <h1
              className="animate-page-in text-4xl sm:text-5xl lg:text-[60px] font-extrabold tracking-tight leading-[1.08] text-[#212A31]"
              style={{ animationDelay: '80ms' }}
            >
              API testing &amp; reliability,{' '}
              <span className="animate-gradient-text bg-gradient-to-r from-[#212A31] via-[#124E66] to-[#748D92] bg-clip-text text-transparent">
                engineered with clarity
              </span>
            </h1>

            <p
              className="animate-page-in mt-6 text-base sm:text-lg text-[#46575D] leading-relaxed max-w-2xl mx-auto"
              style={{ animationDelay: '160ms' }}
            >
              Send HTTP requests through an SSRF-hardened backend proxy, organize collections,
              schedule uptime checks, and inspect transparent 0–100 reliability scores in one
              refreshing developer workspace.
            </p>

            <div
              className="animate-page-in mt-9 flex flex-wrap items-center justify-center gap-3.5"
              style={{ animationDelay: '240ms' }}
            >
              <Link to={isAuthenticated ? '/dashboard' : '/register'}>
                <Button size="lg">
                  {isAuthenticated ? 'Launch Dashboard' : 'Start Free Workspace'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="secondary" size="lg">
                  Sign in
                </Button>
              </Link>
            </div>
          </div>

          {/* preview card */}
          <div className="relative mx-auto mt-14 max-w-4xl animate-page-in" style={{ animationDelay: '320ms' }}>
            {/* side badges */}
            <div className="hidden lg:flex animate-float-slow absolute -left-8 top-14 z-20 items-center gap-2 rounded-2xl border border-[#D3D9D4] bg-white/95 px-3.5 py-2.5 shadow-lg shadow-[#212A31]/8 backdrop-blur-sm">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-4 w-4" />
              </span>
              <div className="leading-tight">
                <p className="text-[11px] font-bold text-[#212A31]">99.8% Uptime</p>
                <p className="text-[10px] text-[#647A80]">Sample monitor</p>
              </div>
            </div>

            <div className="hidden lg:flex animate-float-reverse absolute -right-8 bottom-12 z-20 items-center gap-2 rounded-2xl border border-[#D3D9D4] bg-white/95 px-3.5 py-2.5 shadow-lg shadow-[#212A31]/8 backdrop-blur-sm">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#124E66]/10 text-[#124E66]">
                <Lock className="h-4 w-4" />
              </span>
              <div className="leading-tight">
                <p className="text-[11px] font-bold text-[#212A31]">SSRF Guarded</p>
                <p className="text-[10px] text-[#647A80]">DNS-pinned Agent</p>
              </div>
            </div>

            <div className="rounded-3xl border border-[#D3D9D4] bg-white shadow-2xl shadow-[#212A31]/12 overflow-hidden">
              {/* top bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6ECE9] bg-[#F3F6F4] px-4 sm:px-5 py-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                </div>

                {/* tabs */}
                <div className="flex items-center gap-1 rounded-xl border border-[#D3D9D4] bg-white p-1">
                  {[
                    { id: 'tester', label: 'API Tester' },
                    { id: 'timeline', label: 'Health Timeline' },
                    { id: 'score', label: 'Reliability Score' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPreviewTab(tab.id)}
                      className={`rounded-lg px-3 py-1 text-[11px] font-semibold transition-all cursor-pointer ${
                        previewTab === tab.id
                          ? 'bg-[#124E66] text-white shadow-xs'
                          : 'text-[#46575D] hover:bg-[#E6ECE9]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <span className="hidden sm:inline rounded-md border border-[#D3D9D4] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#647A80]">
                  Interactive Preview
                </span>
              </div>

              {/* tab content */}
              <div key={previewTab} className="animate-page-in p-5 sm:p-7 min-h-[260px]">
                {previewTab === 'tester' && (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <div className="flex flex-1 items-center rounded-xl border border-[#D3D9D4] bg-[#F3F6F4] overflow-hidden">
                        <span className="px-3.5 py-2.5 font-mono text-xs font-bold text-emerald-700 bg-emerald-50 border-r border-emerald-100">
                          GET
                        </span>
                        <span className="px-3.5 py-2.5 font-mono text-xs text-[#2E3944] truncate">
                          https://jsonplaceholder.typicode.com/posts/1
                        </span>
                      </div>
                      <span className="inline-flex items-center justify-center rounded-xl bg-[#124E66] px-5 py-2.5 text-xs font-semibold text-white shadow-sm">
                        Send Request
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-3 text-xs">
                      <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 px-3.5 py-2.5">
                        <p className="text-[10px] font-semibold text-emerald-600 uppercase">Status</p>
                        <p className="font-mono font-bold text-emerald-700 mt-0.5">200 OK</p>
                      </div>
                      <div className="rounded-xl border border-[#D3D9D4] bg-[#F3F6F4] px-3.5 py-2.5">
                        <p className="text-[10px] font-semibold text-[#647A80] uppercase">Latency</p>
                        <p className="font-mono font-bold text-[#212A31] mt-0.5 tabular-nums">128 ms</p>
                      </div>
                      <div className="rounded-xl border border-[#D3D9D4] bg-[#F3F6F4] px-3.5 py-2.5">
                        <p className="text-[10px] font-semibold text-[#647A80] uppercase">Size</p>
                        <p className="font-mono font-bold text-[#212A31] mt-0.5 tabular-nums">292 B</p>
                      </div>
                    </div>

                    <pre className="rounded-2xl bg-[#212A31] p-4 font-mono text-[12px] leading-relaxed text-emerald-300 overflow-x-auto">
{`{
  "userId": 1,
  "id": 1,
  "title": "sunt aut facere repellat provident",
  "verifiedBy": "EndpointX SSRF-Hardened Proxy"
}`}
                    </pre>
                  </div>
                )}

                {previewTab === 'timeline' && (
                  <div className="space-y-5 pt-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#212A31]">Orders API — Health Timeline</p>
                        <p className="text-xs text-[#647A80]">Every 5 min · Illustrative 36-slot check window</p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                        <span className="h-2 w-2 rounded-full bg-emerald-500" />
                        Online
                      </span>
                    </div>

                    <div className="flex items-end gap-1.5 h-16 rounded-2xl border border-[#D3D9D4] bg-[#F3F6F4] p-3">
                      {PREVIEW_BARS.map((state, idx) => (
                        <span
                          key={idx}
                          style={{ animationDelay: `${idx * 18}ms` }}
                          className={`flex-1 rounded-sm transition-transform hover:scale-y-110 ${
                            state === 'ok'
                              ? 'h-10 bg-emerald-500'
                              : state === 'slow'
                              ? 'h-7 bg-amber-400'
                              : state === 'gap'
                              ? 'h-4 bg-slate-300 border border-dashed border-slate-400'
                              : 'h-9 bg-rose-500'
                          }`}
                        />
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-5 text-xs text-[#46575D]">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" /> Success
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-xs bg-amber-400" /> Slow Response
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" /> Failed / Timeout
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-xs bg-slate-300 border border-dashed border-slate-400" /> Missing Data Gap
                      </span>
                    </div>
                  </div>
                )}

                {previewTab === 'score' && (
                  <div className="flex flex-col sm:flex-row items-center gap-7 py-2">
                    <div className="relative h-32 w-32 shrink-0 flex items-center justify-center">
                      <svg className="h-32 w-32 -rotate-90" viewBox="0 0 110 110">
                        <circle cx="55" cy="55" r="44" stroke="#D3D9D4" strokeWidth="10" fill="none" />
                        <circle
                          cx="55"
                          cy="55"
                          r="44"
                          stroke="url(#epx-preview-ring)"
                          strokeWidth="10"
                          strokeLinecap="round"
                          fill="none"
                          strokeDasharray={276.46}
                          strokeDashoffset={276.46 * (1 - 0.96)}
                        />
                        <defs>
                          <linearGradient id="epx-preview-ring" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="#124E66" />
                            <stop offset="100%" stopColor="#748D92" />
                          </linearGradient>
                        </defs>
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="font-display text-3xl font-extrabold text-[#212A31]">96</span>
                        <span className="text-[10px] font-semibold text-[#647A80]">/ 100</span>
                      </div>
                    </div>

                    <div className="flex-1 w-full space-y-3">
                      {RELIABILITY_WEIGHTS.map((w) => (
                        <div key={w.label} className="space-y-1">
                          <div className="flex justify-between text-xs font-medium">
                            <span className="text-[#46575D]">{w.label}</span>
                            <span className="font-mono font-bold text-[#212A31]">{w.pts} pts</span>
                          </div>
                          <div className="h-2 rounded-full bg-[#E6ECE9] overflow-hidden">
                            <div
                              className={`h-full rounded-full bg-gradient-to-r ${w.color}`}
                              style={{ width: `${Math.min(100, w.pts * 1.9)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* stats */}
      <section className="border-b border-[#D3D9D4] bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
          {[
            { value: 5, suffix: '', label: 'HTTP Methods Supported' },
            { value: 100, suffix: ' pt', label: 'Reliability Score Scale' },
            { value: 6, suffix: '', label: 'SSRF Defense Layers' },
            { value: 30, suffix: 'd', label: 'Rolling History Retention' },
          ].map((stat, idx) => (
            <ScrollReveal key={stat.label} delay={idx * 90} direction="up">
              <p className="font-display text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-[#212A31] to-[#124E66] bg-clip-text text-transparent">
                <AnimatedCounter target={stat.value} suffix={stat.suffix} />
              </p>
              <p className="mt-1.5 text-xs sm:text-sm font-medium text-[#647A80]">{stat.label}</p>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* features */}
      <section id="features" className="mx-auto max-w-6xl px-4 sm:px-6 py-22">
        <ScrollReveal className="max-w-2xl mx-auto text-center">
          <span className="inline-block rounded-full bg-[#124E66]/10 border border-[#124E66]/15 px-3 py-1 text-xs font-semibold text-[#124E66] mb-3">
            Everything in one place
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#212A31]">
            Crafted for modern API engineering
          </h2>
          <p className="mt-3 text-base text-[#46575D]">
            Clean workflows, zero clutter, and production-minded security baked into every request.
          </p>
        </ScrollReveal>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map(({ icon: Icon, title, description, tint }, idx) => (
            <ScrollReveal key={title} delay={(idx % 3) * 100} direction="up">
              <div className="card-interactive h-full rounded-2xl p-6">
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl border ${tint}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-base font-bold text-[#212A31]">{title}</h3>
                <p className="mt-2 text-sm text-[#46575D] leading-relaxed">{description}</p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* steps */}
      <section id="workflow" className="border-y border-[#D3D9D4] bg-white py-22">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <ScrollReveal className="max-w-2xl">
            <span className="inline-block rounded-full bg-[#748D92]/15 border border-[#748D92]/25 px-3 py-1 text-xs font-semibold text-[#124E66] mb-3">
              How it works
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#212A31]">
              From first request to live uptime insights
            </h2>
          </ScrollReveal>

          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {WORKFLOW_STEPS.map((step, idx) => (
              <ScrollReveal key={step.num} delay={idx * 110} direction="up">
                <div className="relative h-full rounded-2xl border border-[#D3D9D4] bg-[#F3F6F4] p-6 hover:bg-white hover:shadow-lg hover:shadow-[#212A31]/5 transition-all duration-300">
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${step.accent} font-mono text-xs font-bold text-white shadow-sm`}
                  >
                    {step.num}
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-[#212A31]">{step.title}</h3>
                  <p className="mt-2 text-sm text-[#46575D] leading-relaxed">{step.text}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* reliability score section */}
      <section id="reliability" className="mx-auto max-w-6xl px-4 sm:px-6 py-22">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <ScrollReveal direction="left">
            <span className="inline-block rounded-full bg-emerald-50 border border-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700 mb-3">
              Signature Metric
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#212A31]">
              Endpoint Reliability Score you can actually explain
            </h2>
            <p className="mt-4 text-base text-[#46575D] leading-relaxed">
              No mysterious AI black box. EndpointX computes a transparent, deterministic{' '}
              <strong className="text-[#212A31]">0–100 score</strong> from your latest 50 checks
              and labels it clearly as an EndpointX-defined metric.
            </p>
            <div className="mt-6 space-y-2.5 text-sm text-[#2E3944]">
              <p className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
                Scales latency health by availability so half-down APIs never look fast.
              </p>
              <p className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
                Shows <span className="font-mono text-xs bg-[#E6ECE9] px-1.5 py-0.5 rounded">Calibrating</span> until 5 checks exist.
              </p>
              <p className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
                Highlights missing monitoring gaps directly on the Health Timeline.
              </p>
            </div>
          </ScrollReveal>

          <ScrollReveal direction="right" delay={120}>
            <div className="card-elevated rounded-3xl p-7 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#212A31]">Score Breakdown Formula</h3>
                <span className="rounded-full bg-[#124E66]/10 border border-[#124E66]/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#124E66]">
                  Total = 100
                </span>
              </div>
              {RELIABILITY_WEIGHTS.map((w) => (
                <div key={w.label} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-[#2E3944]">{w.label}</span>
                    <span className="font-mono font-bold text-[#212A31]">{w.pts} pts</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#E6ECE9] overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${w.color}`}
                      style={{ width: `${w.pts * 1.85}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* security banner */}
      <section id="security" className="mx-auto max-w-6xl px-4 sm:px-6 pb-22">
        <ScrollReveal direction="zoom">
          <div className="relative overflow-hidden rounded-3xl border border-[#124E66]/15 bg-gradient-to-br from-[#212A31] via-[#2E3944] to-[#124E66] p-8 sm:p-12 text-white shadow-2xl shadow-[#212A31]/22">
            <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#748D92]/25 blur-3xl pointer-events-none" />
            <div className="relative grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-8 items-center">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white mb-4">
                  <Zap className="h-3.5 w-3.5 text-[#D3D9D4]" />
                  Security-first architecture
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Ready to test APIs without compromising security?
                </h2>
                <p className="mt-3 text-sm sm:text-base text-[#D3D9D4] leading-relaxed">
                  Every outbound call enforces HTTP/HTTPS-only parsing, private/metadata IP
                  blocking, DNS rebinding protection, redirect revalidation, timeouts, and strict
                  per-user data isolation.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link to={isAuthenticated ? '/dashboard' : '/register'}>
                    <button
                      type="button"
                      className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-[#124E66] shadow-lg hover:bg-[#E6ECE9] transition-all cursor-pointer active:scale-[0.98]"
                    >
                      {isAuthenticated ? 'Open Workspace' : 'Create Free Account'}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                {[
                  'DNS-Pinned Agent',
                  'No Localhost / Metadata',
                  'Manual Redirect Check',
                  'Redacted Auth Headers',
                  'httpOnly JWT Cookie',
                  'Strict Rate Limiting',
                ].map((badge) => (
                  <div
                    key={badge}
                    className="rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 font-medium text-white backdrop-blur-xs flex items-center gap-2"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-[#D3D9D4] shrink-0" />
                    <span>{badge}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* footer */}
      <footer className="border-t border-[#D3D9D4] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 py-7 text-xs text-[#647A80]">
          <Logo size={24} />
          <p className="font-medium">EndpointX — Test. Trace. Monitor. Optimize.</p>
        </div>
      </footer>
    </div>
  );
}
