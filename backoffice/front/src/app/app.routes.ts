import type { Routes } from '@angular/router';
import { allowed, signedIn } from './core/auth/guards';
import { Permission } from './core/auth/permission.enum';

/** Chaque page est un morceau à part, chargé à sa première ouverture. */
export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./modules/auth/pages/login.component').then((m) => m.LoginComponent) },
  {
    path: '',
    canActivate: [signedIn],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'home' },
      { path: 'home', loadComponent: () => import('./modules/home/pages/home.component').then((m) => m.HomeComponent) },
      { path: 'profile', loadComponent: () => import('./modules/auth/pages/profile.component').then((m) => m.ProfileComponent) },
      { path: 'dashboard', loadComponent: () => import('./modules/dashboard/pages/dashboard.component').then((m) => m.DashboardComponent) },
      { path: 'audit', loadComponent: () => import('./modules/audit/pages/audit.component').then((m) => m.AuditComponent) },

      { path: 'series', loadComponent: () => import('./modules/catalog/pages/series-list.component').then((m) => m.SeriesListComponent) },
      { path: 'series/new', loadComponent: () => import('./modules/catalog/pages/series-create.component').then((m) => m.SeriesCreateComponent) },
      { path: 'series/import', loadComponent: () => import('./modules/catalog/pages/series-import.component').then((m) => m.SeriesImportComponent) },
      { path: 'series/:id', loadComponent: () => import('./modules/catalog/pages/series-editor.component').then((m) => m.SeriesEditorComponent) },
      { path: 'categories', loadComponent: () => import('./modules/catalog/pages/categories.component').then((m) => m.CategoriesComponent) },
      { path: 'reviews', loadComponent: () => import('./modules/catalog/pages/reviews.component').then((m) => m.ReviewsComponent) },

      {
        path: 'players', canActivate: [allowed(Permission.PlayerManage)],
        loadComponent: () => import('./modules/players/pages/players-list.component').then((m) => m.PlayersListComponent),
      },
      {
        path: 'players/:id', canActivate: [allowed(Permission.PlayerManage)],
        loadComponent: () => import('./modules/players/pages/player-detail.component').then((m) => m.PlayerDetailComponent),
      },

      {
        path: '', canActivate: [allowed(Permission.EconomyManage)],
        children: [
          { path: 'accounts', loadComponent: () => import('./modules/accounts/pages/account-settings.component').then((m) => m.AccountSettingsComponent) },
          { path: 'rewards', loadComponent: () => import('./modules/rewards/pages/reward-settings.component').then((m) => m.RewardSettingsComponent) },
          { path: 'binders', loadComponent: () => import('./modules/binders/pages/binder-models.component').then((m) => m.BinderModelsComponent) },
          { path: 'offers', loadComponent: () => import('./modules/shop/pages/offers-list.component').then((m) => m.OffersListComponent) },
          { path: 'offers/new', loadComponent: () => import('./modules/shop/pages/offer-form.component').then((m) => m.OfferFormComponent) },
          { path: 'offers/:id', loadComponent: () => import('./modules/shop/pages/offer-form.component').then((m) => m.OfferFormComponent) },
          { path: 'publication', loadComponent: () => import('./modules/publication/pages/publication.component').then((m) => m.PublicationComponent) },
          { path: 'integrations/ads', loadComponent: () => import('./modules/ads/pages/ad-settings.component').then((m) => m.AdSettingsComponent) },
        ],
      },
      {
        path: 'integrations/payments', canActivate: [allowed(Permission.PaymentsManage)],
        loadComponent: () => import('./modules/payments/pages/store-accounts.component').then((m) => m.StoreAccountsComponent),
      },
      {
        path: 'staff', canActivate: [allowed(Permission.StaffManage)],
        loadComponent: () => import('./modules/staff/pages/staff.component').then((m) => m.StaffComponent),
      },
    ],
  },
  { path: '**', redirectTo: 'home' },
];
