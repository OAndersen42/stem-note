function buildHTML(noteHTML: string, pageCSS: string, raceName: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${raceName || 'Stem Note'}</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    /* Force background colours and images to print */
    * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; color-adjust: exact !important; }
    body { font-family: 'Arial Narrow', Arial, Helvetica, sans-serif; background: #fff; }
    @page { ${pageCSS} }
  </style>
</head>
<body>${noteHTML}</body>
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

/** Opens browser print dialog — card on A4 paper */
export function printNote(raceName: string): void {
  const note = document.getElementById('stem-note');
  if (!note) return;
  const html = buildHTML(
    note.outerHTML,
    'size: A4 portrait; margin: 10mm;',
    raceName || 'Stem Note'
  );
  openWindow(html, raceName || 'Stem Note');
}

/** Opens browser print dialog sized to the card — choose "Save as PDF" for a card-sized PDF */
export function saveAsPDF(raceName: string, noteWidthCm: number): void {
  const note = document.getElementById('stem-note');
  if (!note) return;
  const html = buildHTML(
    note.outerHTML,
    `size: ${noteWidthCm}cm auto; margin: 0;`,
    raceName || 'Stem Note'
  );
  openWindow(html, raceName || 'Stem Note');
}
