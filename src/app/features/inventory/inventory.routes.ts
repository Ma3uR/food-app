import { Routes } from '@angular/router';

export const inventoryRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./inventory-list.component').then((m) => m.InventoryListComponent),
  },
  {
    path: 'scan',
    loadComponent: () =>
      import('./barcode-scanner.component').then((m) => m.BarcodeScannerComponent),
  },
];
