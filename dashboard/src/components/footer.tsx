import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-line bg-white/45">
      <div className="flex flex-col gap-3 px-4 py-6 text-[11px] text-muted sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-10">
        <div>
          <span className="font-medium text-ink">BioNsight · Bioprocess Digital Twin</span> · Signature Project 06
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link href="/methods" className="link">
            Methods & limits
          </Link>
          <a href="https://doi.org/10.7554/eLife.63661" className="link" target="_blank" rel="noreferrer">
            Millard et al. 2021
          </a>
          <a href="https://www.ebi.ac.uk/biomodels/" className="link" target="_blank" rel="noreferrer">
            BioModels
          </a>
          <span className="mono text-[10px]">data CC BY 4.0 · code MIT</span>
        </div>
      </div>
    </footer>
  );
}
