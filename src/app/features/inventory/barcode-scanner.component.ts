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
import { IconComponent } from '../../shared/ui/icon.component';

type ScannerState = 'starting' | 'ready' | 'denied' | 'unsupported' | 'error';

interface NativeBarcodeDetector {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}
type NativeBarcodeDetectorCtor = new (options: {
  formats: string[];
}) => NativeBarcodeDetector;

@Component({
  selector: 'app-barcode-scanner',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="relative h-screen w-screen bg-[#0a0a0a] overflow-hidden">
      <!-- Simulated darkening behind real camera feed -->
      <div
        class="absolute inset-0 pointer-events-none"
        style="background: radial-gradient(ellipse at center, #1a1612 0%, #0a0a0a 75%)"
      ></div>

      <video
        #video
        class="absolute inset-0 h-full w-full object-cover"
        playsinline
        autoplay
        muted
      ></video>

      <!-- Top bar: glass close + settings -->
      <div class="absolute top-3 left-3 right-3 z-10 flex justify-between">
        <button
          type="button"
          (click)="close()"
          aria-label="Close scanner"
          class="w-11 h-11 rounded-full inline-flex items-center justify-center border text-white"
          style="background: rgba(255,255,255,0.14); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border-color: rgba(255,255,255,0.18)"
        >
          <app-icon name="x" [size]="22" [stroke]="2" />
        </button>
        <button
          type="button"
          aria-label="Scanner settings"
          class="w-11 h-11 rounded-full inline-flex items-center justify-center border text-white"
          style="background: rgba(255,255,255,0.14); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border-color: rgba(255,255,255,0.18)"
        >
          <app-icon name="settings" [size]="22" [stroke]="2" />
        </button>
      </div>

      @if (state() === 'ready' || state() === 'starting') {
        <!-- Reticle -->
        <div
          class="absolute z-10 pointer-events-none"
          style="top: 50%; left: 50%; transform: translate(-50%, -50%); width: 280px; height: 180px"
          aria-hidden="true"
        >
          <span
            class="absolute top-0 left-0 w-8 h-8 border-t-[3px] border-l-[3px] border-white rounded-tl-md"
          ></span>
          <span
            class="absolute top-0 right-0 w-8 h-8 border-t-[3px] border-r-[3px] border-white rounded-tr-md"
          ></span>
          <span
            class="absolute bottom-0 left-0 w-8 h-8 border-b-[3px] border-l-[3px] border-white rounded-bl-md"
          ></span>
          <span
            class="absolute bottom-0 right-0 w-8 h-8 border-b-[3px] border-r-[3px] border-white rounded-br-md"
          ></span>
          <span
            class="scanner-scanline absolute left-4 right-4 h-[2px] bg-accent"
            style="top: 50%; box-shadow: 0 0 12px #6B7F3A; animation: scanline 1.4s ease-in-out infinite"
          ></span>
        </div>

        <!-- Hint pill -->
        <div class="absolute left-0 right-0 bottom-16 z-10 flex justify-center">
          <div
            class="flex items-center gap-2.5 px-4 py-3 rounded-pill text-white text-[14px] font-medium"
            style="background: rgba(0,0,0,0.55); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px)"
          >
            <app-icon name="barcode" [size]="18" [stroke]="2" />
            <span>Center the barcode in the frame</span>
          </div>
        </div>
      }

      @if (state() === 'denied') {
        <div class="absolute inset-0 z-20 flex flex-col justify-end p-6 pb-16 gap-4"
          style="background: linear-gradient(180deg, rgba(0,0,0,0.4) 0%, rgba(0,0,0,0.85) 60%)">
          <div
            class="flex flex-col gap-4 p-6 rounded-xl text-white"
            style="background: rgba(28,24,20,0.85); backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px); border: 1px solid rgba(255,255,255,0.08)"
          >
            <div
              class="w-13 h-13 rounded-md flex items-center justify-center"
              style="background: rgba(255,255,255,0.1); width: 52px; height: 52px"
              aria-hidden="true"
            >
              <app-icon name="camera" [size]="26" />
            </div>
            <div>
              <h2 class="m-0 mb-2 text-[20px] font-bold tracking-tight">
                Camera access needed
              </h2>
              <div class="text-[14px] leading-relaxed" style="color: rgba(255,255,255,0.78)">
                <p class="m-0 mb-2">To scan barcodes, food-app needs permission to use the camera.</p>
                <ol class="m-0 pl-5">
                  <li>Open <strong>Settings</strong></li>
                  <li>Tap <strong>food-app</strong></li>
                  <li>Toggle <strong>Camera</strong> on</li>
                </ol>
              </div>
            </div>
            <div class="flex gap-2.5">
              <button
                type="button"
                (click)="close()"
                class="flex-1 h-12 rounded-md border-0 cursor-pointer text-[15px] font-semibold"
                style="background: rgba(255,255,255,0.12); color: white"
              >
                Cancel
              </button>
              <button
                type="button"
                (click)="close()"
                class="flex-1 h-12 rounded-md border-0 cursor-pointer text-[15px] font-semibold bg-accent text-white"
              >
                Open Settings
              </button>
            </div>
          </div>
        </div>
      }

      @if (state() === 'unsupported') {
        <div class="absolute inset-0 z-20 flex flex-col justify-end p-6 pb-16 gap-4"
          style="background: linear-gradient(180deg, rgba(0,0,0,0.4) 0%, rgba(0,0,0,0.85) 60%)">
          <div
            class="flex flex-col gap-4 p-6 rounded-xl text-white"
            style="background: rgba(28,24,20,0.85); backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px); border: 1px solid rgba(255,255,255,0.08)"
          >
            <div
              class="w-13 h-13 rounded-md flex items-center justify-center"
              style="background: rgba(255,255,255,0.1); width: 52px; height: 52px"
              aria-hidden="true"
            >
              <app-icon name="info" [size]="26" />
            </div>
            <div>
              <h2 class="m-0 mb-2 text-[20px] font-bold tracking-tight">Browser not supported</h2>
              <div class="text-[14px] leading-relaxed" style="color: rgba(255,255,255,0.78)">
                This browser can't access the camera. Please open food-app in
                <strong>Safari</strong> on iOS or install it as an app from your home screen.
              </div>
            </div>
            <div class="flex gap-2.5">
              <button
                type="button"
                (click)="close()"
                class="flex-1 h-12 rounded-md border-0 cursor-pointer text-[15px] font-semibold"
                style="background: rgba(255,255,255,0.12); color: white"
              >
                Cancel
              </button>
              <button
                type="button"
                (click)="close()"
                class="flex-1 h-12 rounded-md border-0 cursor-pointer text-[15px] font-semibold bg-accent text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      }

      @if (state() === 'error') {
        <div class="absolute inset-0 z-20 flex flex-col justify-end p-6 pb-16 gap-4"
          style="background: linear-gradient(180deg, rgba(0,0,0,0.4) 0%, rgba(0,0,0,0.85) 60%)">
          <div
            class="flex flex-col gap-4 p-6 rounded-xl text-white"
            style="background: rgba(28,24,20,0.85); backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px); border: 1px solid rgba(255,255,255,0.08)"
          >
            <div
              class="w-13 h-13 rounded-md flex items-center justify-center"
              style="background: rgba(255,255,255,0.1); width: 52px; height: 52px"
              aria-hidden="true"
            >
              <app-icon name="alert" [size]="26" />
            </div>
            <div>
              <h2 class="m-0 mb-2 text-[20px] font-bold tracking-tight">
                Couldn't read that barcode
              </h2>
              <div class="text-[14px] leading-relaxed" style="color: rgba(255,255,255,0.78)">
                The image was blurry or the code wasn't recognized. Try moving closer or
                improving the light.
              </div>
            </div>
            <div class="flex gap-2.5">
              <button
                type="button"
                (click)="close()"
                class="flex-1 h-12 rounded-md border-0 cursor-pointer text-[15px] font-semibold"
                style="background: rgba(255,255,255,0.12); color: white"
              >
                Cancel
              </button>
              <button
                type="button"
                (click)="retry()"
                class="flex-1 h-12 rounded-md border-0 cursor-pointer text-[15px] font-semibold bg-accent text-white"
              >
                Try again
              </button>
            </div>
          </div>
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
    await this.startCamera();
  }

  private async startCamera(): Promise<void> {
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

  retry(): void {
    this.state.set('starting');
    this.stopped = false;
    void this.startCamera();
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
      found: lookup.found,
      prefill: {
        name: lookup.name ?? '',
        barcode: lookup.barcode,
        image_url: lookup.image_url ?? null,
      },
    };
    void this.router.navigateByUrl('/inventory');
    this.bottomSheet.open(InventoryItemFormComponent, {
      data,
      panelClass: 'food-bottom-sheet',
    });
  }
}
