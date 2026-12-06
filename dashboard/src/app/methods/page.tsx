"use client";

import Link from "next/link";
import { BookOpen, ExternalLink, FlaskConical, ShieldCheck } from "lucide-react";

import { Callout, ChartFrame, EvidenceBadge, MethodNote, PageHeader, Section } from "@/components/ui";
import { methods } from "@/lib/data";


export default function MethodsPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Methods & limits"
        title="The boundary is part of the deliverable."
        description="A compact map of what is measured, what is fitted, what is simulated and what is deliberately not claimed."
        badges={
          <>
            <span className="chip chip-teal">REAL data</span>
            <span className="chip chip-cyan">CALIBRATED model</span>
            <span className="chip chip-amber">ILLUSTRATIVE scenarios</span>
            <span className="chip chip-violet">SYNTHETIC faults</span>
          </>
        }
        actions={
          <Link href="https://github.com/btbkhaled/bioprocess-digital-twin" className="btn h-9 text-xs" target="_blank" rel="noreferrer">
            Repository <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <div className="grid gap-3 md:grid-cols-3">
        {methods.evidence_tiers.map((tier) => (
          <div key={tier.tier} className="card p-4">
            <EvidenceBadge tier={tier.tier} />
            <h2 className="mt-3 text-sm font-semibold text-ink">{tier.title}</h2>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">{tier.detail}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-2">
        <ChartFrame title="Model equations" description="The full system is implemented once in Python and mirrored in the browser simulator." source="BioNsight model contract">
          <div className="space-y-2">
            {methods.equations.map((equation) => (
              <div key={equation.label} className="rounded-lg border border-line bg-paper/50 px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">{equation.label}</span>
                  <span className="mono text-[9px] text-muted">{equation.note}</span>
                </div>
                <div className="mono mt-1 text-[11px] leading-relaxed text-ink">{equation.expression}</div>
              </div>
            ))}
          </div>
        </ChartFrame>

        <div className="space-y-4">
          <div className="card p-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-teal" />
              <h2 className="text-sm font-semibold text-ink">Assumptions</h2>
            </div>
            <ul className="mt-3 space-y-2">
              {methods.assumptions.map((item) => (
                <li key={item} className="flex gap-2 text-[11px] leading-relaxed text-muted">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-teal" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="card p-4">
            <div className="flex items-center gap-2">
              <FlaskConical className="h-4 w-4 text-amber" />
              <h2 className="text-sm font-semibold text-ink">Limitations</h2>
            </div>
            <ul className="mt-3 space-y-2">
              {methods.limitations.map((item) => (
                <li key={item} className="flex gap-2 text-[11px] leading-relaxed text-muted">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <Section title="Provenance" description="Every external input is traceable." className="mt-8">
        <div className="grid gap-3 md:grid-cols-3">
          {methods.provenance.map((item) => (
            <a key={item.name} href={item.url} target="_blank" rel="noreferrer" className="card group p-4 transition hover:-translate-y-0.5 hover:border-teal/40">
              <div className="flex items-start justify-between gap-2">
                <BookOpen className="h-4 w-4 text-teal" />
                <ExternalLink className="h-3.5 w-3.5 text-muted group-hover:text-teal" />
              </div>
              <h3 className="mt-2 text-sm font-semibold text-ink">{item.name}</h3>
              <p className="mt-1 text-[11px] leading-relaxed text-muted">{item.what}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                <span className="chip">{item.license}</span>
              </div>
            </a>
          ))}
        </div>
      </Section>

      <Section title="Reproduce the build" description="The dashboard is a static export of deterministic pipeline artefacts.">
        <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="card p-4">
            <div className="space-y-2">
              {methods.reproducibility.map((command, index) => (
                <div key={command} className="flex items-start gap-3 rounded-lg border border-line bg-paper/50 px-3 py-2.5">
                  <span className="mono text-[10px] text-teal">0{index + 1}</span>
                  <code className="mono break-all text-[11px] text-ink">{command}</code>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[10px] text-muted">{methods.data_budget}</p>
          </div>
          <div className="card p-4">
            <h3 className="text-sm font-semibold text-ink">Software</h3>
            <div className="mt-3 space-y-3">
              {Object.entries(methods.software).map(([key, value]) => (
                <div key={key}>
                  <div className="text-[9px] uppercase tracking-[0.15em] text-muted">{key}</div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {(Array.isArray(value) ? value : [value]).map((item) => (
                      <span key={item} className="chip mono text-[9px]">{item}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Section>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Callout tone="teal" title="What the project demonstrates">
          Mechanistic modelling, calibration against public data, explicit validation, global sensitivity, constrained
          design search, an interactive simulator and a synthetic fault-detection benchmark — all in one auditable
          workspace.
        </Callout>
        <Callout tone="amber" title="What it does not demonstrate">
          GMP compliance, scale-up, clinical efficacy, regulatory acceptance, validated soft sensors or a released batch.
          The product module is illustrative and the fault benchmark is synthetic.
        </Callout>
      </div>

      <div className="mt-6">
        <MethodNote title="A note on units and numerical integration">
          The Python pipeline uses RK4 with a 0.01 h step for exported scenarios and 0.02 h for ensemble searches. The
          browser simulator uses 0.01 h and is an exploration layer, not the source of truth. Oxygen is quasi-steady; the
          liquid-phase oxygen response time is short relative to the reporting interval at the kLa values used here.
        </MethodNote>
      </div>
    </div>
  );
}
