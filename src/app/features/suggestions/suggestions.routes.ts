import { Routes } from '@angular/router';

export const suggestionsRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./suggestions-list.component').then(
        (m) => m.SuggestionsListComponent,
      ),
  },
  {
    path: ':id',
    loadComponent: () =>
      import('./recipe-detail.component').then((m) => m.RecipeDetailComponent),
  },
];
