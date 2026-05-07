import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
  ViewChild,
  ElementRef,
  AfterViewInit,
  OnDestroy,
} from '@angular/core';
import { Router } from '@angular/router';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { BrowserMultiFormatReader, IScannerControls } from '@zxing/browser';
import { OpenFoodFactsService } from './openfoodfacts.service';
import {
  InventoryItemFormComponent,
  InventoryItemFormData,
} from './inventory-item-form.component';

type ScannerState = 'starting' | 'ready' | 'denied' | 'unsupported' | 'error';

interface NativeBarcodeDetector {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}
type NativeBarcodeDetectorCtor = new (options: {
  formats: string[];
}) => NativeBarcodeDetector;

@Component({
  selector: 'app-barcode-scanner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="relative h-screen w-screen bg-black">
      <button
        type="button"
        (click)="close()"
        aria-label="Close scanner"
        class="absolute right-4 top-4 z-10 rounded-full bg-white/90 px-3 py-1 text-sm text-slate-900"
      >
        Close
      </button>

      <video
        #video
        class="h-full w-full object-cover"
        playsinline
        autoplay
        muted
      ></video>

      @if (state() === 'starting') {
        <p class="absolute inset-x-0 top-1/2 text-center text-white">
          Starting camera…
        </p>
      } @else if (state() === 'denied') {
        <div class="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/80 p-6 text-center text-white">
          <p>Camera permission was denied.</p>
          <p class="text-sm">
            Open Settings → Safari → Camera and allow access for this site.
          </p>
          <button
            type="button"
            (click)="close()"
            class="rounded-md bg-white px-4 py-2 font-medium text-slate-900"
          >
            Close
          </button>
        </div>
      } @else if (state() === 'unsupported') {
        <div class="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/80 p-6 text-center text-white">
          <p>This browser does not support camera scanning.</p>
          <button
            type="button"
            (click)="close()"
            class="rounded-md bg-white px-4 py-2 font-medium text-slate-900"
          >
            Close
          </button>
        </div>
      } @else if (state() === 'error') {
        <div class="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/80 p-6 text-center text-white">
          <p>Could not start scanner.</p>
          <button
            type="button"
            (click)="close()"
            class="rounded-md bg-white px-4 py-2 font-medium text-slate-900"
          >
            Close
          </button>
        </div>
      }
    </div>
  `,
})
export class BarcodeScannerComponent implements AfterViewInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly bottomSheet = inject(MatBottomSheet);
  private readonly off = inject(OpenFoodFactsService);

  @ViewChild('video', { static: true }) videoEl!: ElementRef<HTMLVideoElement>;

  readonly state = signal<ScannerState>('starting');

  private zxingControls: IScannerControls | null = null;
  private mediaStream: MediaStream | null = null;
  private stopped = false;
  private lastScan = '';
  private lastScanAt = 0;

  async ngAfterViewInit(): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) {
      this.state.set('unsupported');
      return;
    }
    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      this.videoEl.nativeElement.srcObject = this.mediaStream;
      await this.videoEl.nativeElement.play();
      this.state.set('ready');
      void this.startDetection();
    } catch (err) {
      const name = (err as { name?: string })?.name ?? '';
      this.state.set(
        name === 'NotAllowedError' || name === 'PermissionDeniedError'
          ? 'denied'
          : 'error',
      );
    }
  }

  ngOnDestroy(): void {
    this.stopped = true;
    this.zxingControls?.stop();
    this.zxingControls = null;
    this.mediaStream?.getTracks().forEach((t) => t.stop());
    this.mediaStream = null;
  }

  close(): void {
    void this.router.navigateByUrl('/inventory');
  }

  private async startDetection(): Promise<void> {
    const NativeDetector = (
      window as unknown as { BarcodeDetector?: NativeBarcodeDetectorCtor }
    ).BarcodeDetector;
    if (NativeDetector) {
      void this.runNativeLoop(
        new NativeDetector({
          formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'],
        }),
      );
    } else {
      void this.runZxingLoop();
    }
  }

  private async runNativeLoop(detector: NativeBarcodeDetector): Promise<void> {
    while (!this.stopped) {
      try {
        const codes = await detector.detect(this.videoEl.nativeElement);
        if (codes.length > 0) {
          await this.onDecoded(codes[0].rawValue);
          if (this.stopped) return;
        }
      } catch {
        /* transient — keep looping */
      }
      await new Promise((r) => setTimeout(r, 200));
    }
  }

  private async runZxingLoop(): Promise<void> {
    const reader = new BrowserMultiFormatReader();
    this.zxingControls = await reader.decodeFromStream(
      this.mediaStream!,
      this.videoEl.nativeElement,
      (result) => {
        if (!result) return;
        void this.onDecoded(result.getText());
      },
    );
  }

  private async onDecoded(raw: string): Promise<void> {
    const now = Date.now();
    if (this.lastScan === raw && now - this.lastScanAt < 1500) return;
    this.lastScan = raw;
    this.lastScanAt = now;

    const lookup = await this.off.lookup(raw);
    this.stopped = true;
    this.zxingControls?.stop();
    this.zxingControls = null;
    this.mediaStream?.getTracks().forEach((t) => t.stop());

    const data: InventoryItemFormData = {
      prefill: {
        name: lookup.name ?? '',
        barcode: lookup.barcode,
        image_url: lookup.image_url ?? null,
      },
    };
    void this.router.navigateByUrl('/inventory');
    this.bottomSheet.open(InventoryItemFormComponent, { data });
  }
}
