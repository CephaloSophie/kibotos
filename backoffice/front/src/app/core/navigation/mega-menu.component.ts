/* =============================================================================
 * NAVIGATION · mega-menu.component.ts — « Toutes les rubriques ».
 * -----------------------------------------------------------------------------
 * Panneau sous l'en-tête (motif DISCLOSURE : bouton `aria-expanded` /
 * `aria-controls`, panneau `role="dialog"` NON modal) ouvert par
 * « ⊞ Rubriques » (Alt+R) ou le segment rubrique du fil d'Ariane :
 *
 *   • compteurs calculés (`catalogStats`) ;
 *   • champ FILTRER (`F` y amène le focus) : même moteur que la recherche,
 *     plus strict (`filterSections`, pur et testé) ;
 *   • une COLONNE par rubrique : pages (☆ et + au survol), onglets et vues en
 *     ligne sous leur page ;
 *   • clavier : ↑ ↓ dans une colonne, ← → entre les colonnes, Échap ferme et
 *     rend le focus au bouton ;
 *   • ouvert depuis le fil d'Ariane : la colonne de la rubrique est amenée à
 *     l'écran et mise en évidence.
 *   • rubriques EMPILÉES en colonnes (plus de grands vides entre une
 *     rubrique courte et la suivante) ; OÙ L'ON EST : rubrique, page et onglet en
 *     cours marqués (« Vous êtes ici », `aria-current`).
 * ========================================================================== */
import { Component, ElementRef, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../shared/components/icon.component';
import { NavigationService } from './navigation.service';
import { filterSections } from './nav-views';
import { itemActions, type NavEntry, type NavItem } from './nav-model';

@Component({
  selector: 'k-mega-menu',
  imports: [RouterLink, IconComponent],
  template: `
    <div class="nav-pop mega" id="nav-mega" role="dialog" aria-label="Toutes les rubriques" data-testid="nav-mega" (keydown)="onKey($event)">
      <div class="head">
        <h2>Toutes les rubriques</h2>
        <span class="counts">{{ nav.stats.sections }} rubriques · {{ nav.stats.menuPages }} pages · {{ nav.stats.tabsAndViews }} onglets et vues · {{ nav.stats.actions }} créations</span>
        <label class="filter">
          <k-icon name="filter" [size]="14" />
          <input #filter type="text" [value]="query()" (input)="query.set($any($event.target).value)" placeholder="Filtrer les rubriques…"
                 aria-label="Filtrer les rubriques" autocomplete="off" spellcheck="false" data-testid="nav-mega-filter" />
          <kbd class="nav-kbd">F</kbd>
        </label>
      </div>
      @if (columns().length) {
        <div class="grid">
          @for (col of columns(); track col.section.id; let c = $index) {
            <section class="col acc" [style.--acc]="col.section.color || 'var(--primary)'" [class.hl]="nav.megaSection() === col.section.id"
                     [class.current]="here()?.sectionId === col.section.id"
                     [attr.aria-labelledby]="'mg-' + col.section.id" [attr.data-col]="c" [attr.data-testid]="'nav-mega-col-' + col.section.id">
              <h3 [id]="'mg-' + col.section.id"><span class="nav-tile"><k-icon [name]="col.section.icon" [size]="14" /></span>{{ col.section.label }}
                @if (here()?.sectionId === col.section.id) { <span class="here-tag" data-testid="nav-mega-here">Vous êtes ici</span> }</h3>
              @for (it of col.items; track it.item.id) {
                <div class="mline" [class.current]="here()?.itemId === it.item.id">
                  <a class="mlink" [routerLink]="it.item.path" (click)="close(false)" data-nav-link [attr.data-testid]="'nav-mega-item-' + it.item.id"
                     [attr.aria-current]="here()?.itemId === it.item.id && !here()?.childId ? 'page' : null"
                     [title]="it.item.description ?? it.item.label">
                    <span class="ic"><k-icon [name]="it.item.icon" [size]="15" /></span><span class="lbl">{{ it.item.label }}</span>
                  </a>
                  <span class="tools">
                    <button type="button" class="nav-icon-btn tool" [class.on]="nav.isFavorite(it.item.id)" tabindex="-1" (click)="nav.toggleFavorite(it.item.id)"
                            [attr.aria-label]="(nav.isFavorite(it.item.id) ? 'Retirer des favoris : ' : 'Ajouter aux favoris : ') + it.item.label">
                      <k-icon name="star" [size]="13" [filled]="nav.isFavorite(it.item.id)" />
                    </button>
                    @for (a of actions(it.item); track a.id) {
                      <a class="nav-icon-btn tool" tabindex="-1" [routerLink]="a.path" (click)="close(false)" [title]="a.label" [attr.aria-label]="a.label"><k-icon name="plus" [size]="13" /></a>
                    }
                  </span>
                </div>
                @if (it.children.length) {
                  <div class="msubs">
                    @for (ch of it.children; track ch.id; let last = $last) {
                      <a [routerLink]="ch.path" [queryParams]="ch.query ?? {}" (click)="close(false)" data-nav-link [title]="ch.label"
                         [class.current]="here()?.childId === ch.id" [attr.aria-current]="here()?.childId === ch.id ? 'page' : null"
                         [attr.data-testid]="'nav-mega-sub-' + ch.id">{{ ch.shortLabel ?? ch.label }}</a>@if (!last) {<span class="dotsep" aria-hidden="true">·</span>}
                    }
                  </div>
                }
              }
            </section>
          }
        </div>
      } @else {
        <p class="none">Aucune rubrique ne correspond à « {{ query() }} ».</p>
      }
      <div class="foot">
        <k-icon name="star" [size]="13" /><span>Survolez une page puis ☆ pour l'ajouter à la barre de favoris.</span>
        <span class="esc"><kbd class="nav-kbd">Échap</kbd> fermer</span>
        <a routerLink="/home" (click)="close(false)" class="plan">Plan complet sur l'Accueil →</a>
      </div>
    </div>
  `,
  styles: [`
    :host { display: contents; }
    .mega { left: 12px; right: 12px; top: calc(100% + 6px); max-height: calc(100vh - 140px); overflow: auto; padding: 16px 18px 12px; }
    .head { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; flex-wrap: wrap; }
    h2 { font-size: 15px; font-weight: 750; margin: 0; color: var(--nav-fg-strong); }
    .counts { font-size: 12px; color: var(--pop-muted); }
    .filter { flex: 0 1 360px; margin: 0 0 0 auto; height: 34px; display: flex; align-items: center; gap: 8px; padding: 0 8px 0 10px;
      border: 1px solid var(--border-strong); border-radius: 9px; background: var(--bg-input); color: var(--pop-muted); }
    .filter:focus-within { border-color: var(--nav-focus); box-shadow: 0 0 0 3px var(--primary-glow); }
    .filter input { border: 0; background: transparent; padding: 0; height: 100%; font-size: 12.5px; color: var(--nav-fg-strong); box-shadow: none; }
    .filter input:focus { box-shadow: none; }
    /* Colonnes EMPILÉES (multi-colonnes) : une rubrique courte ne laisse plus de vide sous elle. */
    .grid { columns: 5 220px; column-gap: 18px; }
    @media (max-width: 1499.98px) { .grid { columns: 4 220px; } }
    @media (max-width: 1249.98px) { .grid { columns: 3 200px; } }
    @media (max-width: 760px) { .grid { columns: 2 160px; } }
    .col { break-inside: avoid; display: block; margin: 0 0 10px; padding: 8px 6px 10px; border-radius: 12px; }
    /* Où l'on est : rubrique, page et onglet en cours. */
    .col.current { background: color-mix(in srgb, var(--acc) 8%, transparent); box-shadow: inset 3px 0 0 var(--acc); }
    .here-tag { margin-left: auto; font-size: 10.5px; font-weight: 700; padding: 2px 7px; border-radius: 999px; color: var(--acc-ink); background: var(--acc-tint); white-space: nowrap; }
    .mline.current { background: var(--acc-tint); }
    .mline.current .mlink { font-weight: 650; }
    .mline.current .ic { color: var(--acc-ink); }
    .msubs a.current { color: var(--acc-ink); font-weight: 700; text-decoration: underline; text-underline-offset: 3px; }
    .col.hl { box-shadow: inset 0 0 0 1.5px var(--acc); background: color-mix(in srgb, var(--acc) 6%, transparent); }
    h3 { display: flex; align-items: center; gap: 9px; font-size: 13px; font-weight: 700; margin: 0 0 6px; padding: 0 4px; color: var(--nav-fg-strong); }
    h3 .nav-tile { width: 26px; height: 26px; border-radius: 8px; }
    .mline { display: flex; align-items: center; border-radius: 8px; }
    .mline:hover { background: var(--nav-hover-bg); }
    .mlink { flex: 1; min-width: 0; display: flex; align-items: center; gap: 9px; height: 30px; padding: 0 6px; border-radius: 8px; font-size: 13px; font-weight: 500;
      color: var(--nav-fg-strong); text-decoration: none; }
    .mlink:hover { color: var(--nav-fg-strong); }
    .mlink:focus-visible { outline-offset: -2px; }
    .mlink .ic { display: inline-flex; color: var(--pop-muted); }
    .mline:hover .ic { color: var(--acc-ink); }
    .lbl { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .tools { display: none; flex: none; padding-right: 2px; }
    .mline:hover .tools, .mline:focus-within .tools { display: inline-flex; }
    .tool { width: 24px; height: 24px; }
    .msubs { display: flex; flex-wrap: wrap; gap: 0 4px; padding: 0 6px 4px 33px; font-size: 11.5px; line-height: 1.7; }
    .msubs a { color: var(--pop-muted); text-decoration: none; border-radius: 4px; }
    .msubs a:hover { color: var(--acc-ink); text-decoration: underline; }
    .dotsep { color: var(--pop-muted); opacity: .6; }
    .none { color: var(--pop-muted); font-size: 13px; padding: 10px 4px; margin: 0; }
    .foot { display: flex; gap: 10px; align-items: center; margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--border); font-size: 12px; color: var(--pop-muted); flex-wrap: wrap; }
    .esc { margin-left: auto; display: inline-flex; gap: 5px; align-items: center; }
    .plan { color: var(--nav-active-fg); font-weight: 600; text-decoration: none; }
  `],
})
export class MegaMenuComponent implements OnInit, OnDestroy {
  readonly nav = inject(NavigationService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly query = signal('');
  readonly columns = computed(() => filterSections(this.nav.catalog, this.nav.index, this.query()));
  /** Page en cours (rubrique, page, onglet), pour la marquer. */
  readonly here = computed(() => this.nav.active());
  private returnTo: HTMLElement | null = null;

  ngOnInit(): void {
    const active = document.activeElement as HTMLElement | null;
    this.returnTo = active?.closest<HTMLElement>('[aria-controls="nav-mega"]')
      ?? document.querySelector<HTMLElement>('[data-testid="nav-mega-toggle"]')
      ?? document.querySelector<HTMLElement>('[data-testid="crumb-section"]');
    document.addEventListener('pointerdown', this.outside, { capture: true });
    setTimeout(() => {
      const section = this.nav.megaSection();
      const col = section ? this.host.nativeElement.querySelector<HTMLElement>(`[data-testid="nav-mega-col-${CSS.escape(section)}"]`) : null;
      col?.scrollIntoView({ block: 'nearest' });
      (col ?? this.host.nativeElement).querySelector<HTMLElement>('[data-nav-link]')?.focus();
    });
  }

  ngOnDestroy(): void {
    document.removeEventListener('pointerdown', this.outside, { capture: true });
  }

  actions(item: NavItem): NavEntry[] {
    return itemActions(item).map((c) => this.nav.entry(c.id)).filter((e): e is NavEntry => !!e);
  }

  close(restoreFocus = true): void {
    this.nav.closeSurface('mega');
    const target = this.returnTo;
    if (restoreFocus) setTimeout(() => target?.focus());
  }

  private readonly outside = (event: Event): void => {
    const t = event.target as HTMLElement;
    if (this.host.nativeElement.contains(t) || t.closest('[aria-controls="nav-mega"]')) return;
    this.close(false);
  };

  onKey(event: KeyboardEvent): void {
    const target = event.target as HTMLElement;
    const inFilter = target.tagName === 'INPUT';
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      if (inFilter && this.query()) { this.query.set(''); return; }
      this.close();
      return;
    }
    if (inFilter) {
      if (event.key === 'ArrowDown') { event.preventDefault(); this.host.nativeElement.querySelector<HTMLElement>('[data-nav-link]')?.focus(); }
      return;
    }
    if ((event.key === 'f' || event.key === 'F') && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      this.host.nativeElement.querySelector<HTMLInputElement>('[data-testid="nav-mega-filter"]')?.focus();
      return;
    }
    const cols = [...this.host.nativeElement.querySelectorAll<HTMLElement>('.col')];
    const col = target.closest<HTMLElement>('.col');
    if (!col) return;
    const ci = cols.indexOf(col);
    const links = [...col.querySelectorAll<HTMLElement>('[data-nav-link]')];
    const li = links.indexOf(target);
    let next: HTMLElement | undefined;
    if (event.key === 'ArrowDown') next = links[Math.min(links.length - 1, li + 1)];
    else if (event.key === 'ArrowUp') next = li <= 0 ? this.host.nativeElement.querySelector<HTMLElement>('[data-testid="nav-mega-filter"]') ?? undefined : links[li - 1];
    else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      const other = cols[ci + (event.key === 'ArrowRight' ? 1 : -1)];
      const otherLinks = other ? [...other.querySelectorAll<HTMLElement>('[data-nav-link]')] : [];
      next = otherLinks[Math.min(otherLinks.length - 1, Math.max(0, li))];
    } else if (event.key === 'Home') next = links[0];
    else if (event.key === 'End') next = links[links.length - 1];
    if (next) { event.preventDefault(); next.focus(); }
  }
}
