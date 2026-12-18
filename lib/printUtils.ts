import { PrintOptions } from './types';

export const PAPER_MM: Record<PrintOptions['paper'], { w: number; h: number }> = {
  A4:     { w: 210,   h: 297 },
  Letter: { w: 215.9, h: 279.4 },
};

export function pageSizeMm(opts: PrintOptions): { w: number; h: number } {
  const { w, h } = PAPER_MM[opts.paper];
  return opts.orientation === 'portrait' ? { w, h } : { w: h, h: w };
}

/** Height of the note on screen, in mm (CSS px are 1/96 inch). */
export function measureNoteMm(): number {
  const note = document.getElementById('stem-note');
  return note ? (note.offsetHeight * 25.4) / 96 : 0;
}

/** How many copies fit across, down and per page, and how many pages are needed. */
export function sheetLayout(opts: PrintOptions, noteWidthCm: number, noteHeightMm: number) {
  const page = pageSizeMm(opts);
  const usableW = page.w - 2 * opts.marginMm;
  const usableH = page.h - 2 * opts.marginMm;
  const cardW = noteWidthCm * 10;
  const cardH = noteHeightMm + opts.tapeTabMm;
  const across = Math.max(1, Math.floor((usableW + opts.gapMm) / (cardW + opts.gapMm)));
  const down = Math.max(1, Math.floor((usableH + opts.gapMm) / (cardH + opts.gapMm)));
  const perPage = across * down;
  return {
    across,
    down,
    perPage,
    pages: Math.max(1, Math.ceil(opts.copies / perPage)),
    tooTall: cardH > usableH,
  };
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
}

function buildHTML(bodyHTML: string, pageCSS: string, extraCSS: string, title: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    /* Force background colours and images to print */
    * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; color-adjust: exact !important; }
    body { font-family: 'Arial Narrow', Arial, Helvetica, sans-serif; background: #fff; }
    @page { ${pageCSS} }
    ${extraCSS}
  </style>
</head>
<body>${bodyHTML}</body>
</html>`;
}

function openWindow(html: string, title: string): void {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, '_blank');
  if (!win) {
    alert('Enable popups for this site to print / save as PDF.');
    URL.revokeObjectURL(url);
    return;
  }
  win.addEventListener('load', () => {
    win.document.title = title;
    win.print();
    // Revoke after a short delay so the browser has time to finish rendering
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  });
}

/** The note's HTML without its id, so several copies can sit on one page. */
function noteHTML(): string | null {
  const note = document.getElementById('stem-note');
  if (!note) return null;
  const clone = note.cloneNode(true) as HTMLElement;
  clone.removeAttribute('id');
  return clone.outerHTML;
}

function tapeTabHTML(mm: number, widthCm: number): string {
  if (mm <= 0) return '';
  return `<div class="tab" style="width:${widthCm}cm;height:${mm}mm">tape</div>`;
}

/** Opens the print dialog with one or more copies laid out on A4/Letter sheets. */
export function printSheet(raceName: string, noteWidthCm: number, opts: PrintOptions): void {
  const note = noteHTML();
  if (!note) return;
  const copies = Math.max(1, Math.min(60, Math.round(opts.copies)));
  const copy = `<div class="copy">${tapeTabHTML(opts.tapeTabMm, noteWidthCm)}${note}</div>`;
  const cut = opts.cutMarks
    ? `outline: 0.25mm dashed #888; outline-offset: ${Math.max(0.5, opts.gapMm / 2)}mm;`
    : '';
  const css = `
    .sheet { display: flex; flex-wrap: wrap; gap: ${opts.gapMm}mm; align-content: flex-start; }
    .copy { break-inside: avoid; page-break-inside: avoid; ${cut} }
    .tab { display: flex; align-items: center; justify-content: center;
           border: 2px solid #000; border-bottom: 1px dashed #000;
           font-size: 6pt; color: #999; text-transform: uppercase; letter-spacing: 1px; }
  `;
  const html = buildHTML(
    `<div class="sheet">${copy.repeat(copies)}</div>`,
    `size: ${opts.paper} ${opts.orientation}; margin: ${opts.marginMm}mm;`,
    css,
    raceName || 'Stem Note'
  );
  openWindow(html, raceName || 'Stem Note');
}

/** Opens browser print dialog sized to the card — choose "Save as PDF" for a card-sized PDF */
export function saveAsPDF(raceName: string, noteWidthCm: number, tapeTabMm = 0): void {
  const note = noteHTML();
  if (!note) return;
  const css = `
    .tab { display: flex; align-items: center; justify-content: center;
           border: 2px solid #000; border-bottom: 1px dashed #000;
           font-size: 6pt; color: #999; text-transform: uppercase; letter-spacing: 1px; }
  `;
  const html = buildHTML(
    tapeTabHTML(tapeTabMm, noteWidthCm) + note,
    `size: ${noteWidthCm}cm auto; margin: 0;`,
    css,
    raceName || 'Stem Note'
  );
  openWindow(html, raceName || 'Stem Note');
}
