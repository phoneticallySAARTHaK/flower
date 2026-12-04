/**
 * The optional side-by-side slot for a reference image of the Original.
 *
 * - `?ref=<file>` loads `public/local/<file>`. That folder is gitignored, so nothing from the
 *   screencast gets committed. A bare `?ref` loads `original-0m03.png`.
 * - Dropping an image file anywhere on the page shows it in the slot too. It stays in the browser.
 */
export class ReferenceSlot {
  private readonly img: HTMLImageElement;
  private readonly caption: HTMLElement;

  /** Called whenever the slot is shown, so the layout can make room for it. */
  onShow: () => void = () => {};

  constructor(private readonly figure: HTMLElement) {
    this.img = figure.querySelector('img')!;
    this.caption = figure.querySelector('figcaption')!;
  }

  get visible(): boolean {
    return !this.figure.hidden;
  }

  loadFromParams(params: URLSearchParams): void {
    if (!params.has('ref')) return;
    const file = params.get('ref') || 'original-0m03.png';
    this.img.onerror = () => {
      this.img.removeAttribute('src');
      this.caption.textContent = `Not found: put the image at sandbox/public/local/${file}, or drop one here.`;
    };
    this.img.onload = () => (this.caption.textContent = file);
    this.img.src = `/local/${encodeURIComponent(file)}`;
    this.show();
  }

  acceptDrops(target: HTMLElement): void {
    target.addEventListener('dragover', (event) => {
      if (!event.dataTransfer?.types.includes('Files')) return;
      event.preventDefault();
      document.body.classList.add('dropping');
    });
    target.addEventListener('dragleave', () => document.body.classList.remove('dropping'));
    target.addEventListener('drop', (event) => {
      document.body.classList.remove('dropping');
      if (!event.dataTransfer?.types.includes('Files')) return;
      event.preventDefault(); // otherwise the browser navigates away to the dropped file
      const file = [...event.dataTransfer.files].find((f) => f.type.startsWith('image/'));
      if (!file) return;
      if (this.img.src.startsWith('blob:')) URL.revokeObjectURL(this.img.src);
      this.img.onerror = null;
      this.img.onload = () => (this.caption.textContent = `${file.name} (dropped)`);
      this.img.src = URL.createObjectURL(file);
      this.show();
    });
  }

  private show(): void {
    this.figure.hidden = false;
    this.onShow();
  }
}
