/* =============================================================================
 * ACCUEIL · home.component.ts — La page d'arrivée.
 * -----------------------------------------------------------------------------
 * La page d'arrivée CARTOGRAPHIE le back-office (le menu oriente, l'en-tête
 * accélère). Composée depuis `navigation.catalog.json`, sans liste en dur :
 *
 *   1. titre, date et compteurs CALCULÉS (`catalogStats`) ;
 *   2. RECHERCHE (champ 48 px, pastilles de rubrique sur une ligne) ;
 *   3. accès rapide : MES FAVORIS (badge G 1…9, réordonnables au glisser) —
 *      sans favori, 8 SUGGESTIONS qu'un clic ajoute — et REPRENDRE (6 pages
 *      récentes) ;
 *   4. CRÉER : les actions du catalogue en boutons compacts (`shortLabel`) ;
 *   5. PLAN du back-office en colonnes (Détaillé / Compact, retenu) : chaque
 *      rubrique, ses pages (☆, « + Créer », raccourci G x), onglets et vues ;
 *   6. ALLER PLUS VITE : les raccourcis clavier.
 * Ajouter une rubrique au catalogue l'ajoute ici, sans toucher à cette page.
 * ========================================================================== */
import { Component, ElementRef, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../shared/components/icon.component';
import { NavSearchComponent } from '../../../core/navigation/nav-search.component';
import { NavigationService } from '../../../core/navigation/navigation.service';
import { AuthService } from '../../../core/auth/auth.service';
import { menuChildren, itemActions, sectionStats, type NavEntry, type NavItem, type NavSection } from '../../../core/navigation/nav-model';
import { homeShortcuts, relativeTime } from '../../../core/navigation/nav-views';
import { DragReorder } from '../../../core/navigation/drag-reorder';

@Component({
  selector: 'app-home',
  imports: [RouterLink, IconComponent, NavSearchComponent],
  template: `
    <div class="home" [class.compact]="nav.prefs().homePlan === 'compact'">
      <div class="h-top">
        <div>
          <h1>Bonjour{{ name() ? ' ' + name() : '' }}</h1>
          <p>{{ today }} · tout le back-office à portée de clavier.</p>
        </div>
        <div class="stats" aria-label="Le back-office en chiffres">
          <span class="stat"><b>{{ nav.stats.sections }}</b> rubriques</span>
          <span class="stat"><b>{{ nav.stats.pages }}</b> pages</span>
          <span class="stat"><b>{{ nav.stats.tabsAndViews + nav.stats.actions }}</b> onglets, vues et créations</span>
        </div>
      </div>

      <section class="h-search" data-testid="home-search" aria-label="Rechercher">
        <k-nav-search mode="inline" [autofocus]="true" />
      </section>

      <div class="grid-a">
        <section class="hc" data-testid="home-shortcuts" aria-labelledby="home-fav-title">
          <div class="hc-h">
            <h2 id="home-fav-title"><span class="hi"><k-icon name="star" [size]="16" [filled]="shortcuts().mode === 'favorites'" /></span>{{ shortcuts().mode === 'favorites' ? 'Mes favoris' : 'Suggestions' }}</h2>
            <div class="aside">
              @if (shortcuts().mode === 'favorites') {
                <span class="hint">Glissez pour réordonner · <kbd class="nav-kbd">G</kbd> <kbd class="nav-kbd">1</kbd>…<kbd class="nav-kbd">9</kbd></span>
                <button type="button" class="link" (click)="nav.openSurface('manager')" data-testid="home-manage"><k-icon name="settings" [size]="13" />Gérer</button>
              } @else {
                <span class="hint">Ajoutez une page avec ☆ : elle rejoint la barre du haut.</span>
              }
            </div>
          </div>
          <div class="tiles">
            @for (t of shortcuts().tiles; track t.entry.id; let i = $index) {
              @if (shortcuts().mode === 'favorites') {
                <a class="tilecard acc" [style.--acc]="t.entry.sectionColor" [routerLink]="t.entry.path" [queryParams]="t.entry.query ?? {}" draggable="false"
                   [class.drop-before]="slot() === i" [class.drop-after]="slot() === shortcuts().tiles.length && $last"
                   (pointerdown)="drag.down($event, i)" (click)="drag.click($event)" [attr.data-testid]="'home-shortcut-' + t.entry.id" [title]="t.entry.label">
                  <span class="nav-tile t"><k-icon [name]="t.entry.icon" [size]="17" /></span>
                  <span class="tx"><b>{{ t.entry.kind === 'page' ? t.entry.label : t.entry.shortLabel }}</b><small>{{ t.entry.parentLabel ?? t.entry.sectionLabel }}</small></span>
                  @if (t.key) { <span class="kb">{{ t.key }}</span> }
                </a>
              } @else {
                <button type="button" class="tilecard sug acc" [style.--acc]="t.entry.sectionColor" (click)="nav.toggleFavorite(t.entry.id)"
                        [attr.data-testid]="'home-shortcut-' + t.entry.id" [title]="'Ajouter « ' + t.entry.label + ' » aux favoris'">
                  <span class="nav-tile t"><k-icon [name]="t.entry.icon" [size]="17" /></span>
                  <span class="tx"><b>{{ t.entry.label }}</b><small class="add"><k-icon name="star" [size]="11" /> Ajouter aux favoris</small></span>
                </button>
              }
            }
          </div>
        </section>

        <section class="hc" data-testid="home-recents" aria-labelledby="home-rec-title">
          <div class="hc-h">
            <h2 id="home-rec-title"><span class="hi"><k-icon name="history" [size]="16" /></span>Reprendre</h2>
            @if (nav.recentEntries().length) { <div class="aside"><button type="button" class="link" (click)="nav.clearRecents()">Effacer</button></div> }
          </div>
          @for (r of nav.recentEntries().slice(0, 6); track r.entry.id) {
            <a class="recent acc" [style.--acc]="r.entry.sectionColor" [routerLink]="r.entry.path" [queryParams]="r.entry.query ?? {}">
              <span class="ic"><k-icon [name]="r.entry.icon" [size]="15" /></span>
              <span class="l">{{ r.entry.label }}</span>
              <span class="w">{{ r.entry.parentLabel ?? r.entry.sectionLabel }}</span>
              <span class="t">{{ since(r.at) }}</span>
            </a>
          } @empty {
            <p class="empty">Les pages que vous ouvrez s'afficheront ici.</p>
          }
        </section>
      </div>

      <section class="hc create" data-testid="home-create" aria-label="Créer">
        <span class="lab"><span class="plus-box"><k-icon name="plus" [size]="15" /></span>Créer</span>
        @for (g of nav.createGroups; track g.section.id) {
          @for (a of g.actions; track a.id) {
            <a class="cbtn acc" [style.--acc]="a.sectionColor" [routerLink]="a.path" [title]="a.label" [attr.data-testid]="'home-create-' + a.id">
              <k-icon class="ic" [name]="parentIcon(a)" [size]="14" />{{ a.shortLabel }}
            </a>
          }
        }
      </section>

      <div class="plan-h">
        <h2><k-icon name="grid" [size]="17" />Plan du back-office</h2>
        <p>Toutes les rubriques, pages, onglets et vues.</p>
        <div class="nav-seg" role="radiogroup" aria-label="Affichage du plan">
          <button type="button" role="radio" [attr.aria-checked]="nav.prefs().homePlan === 'detailed'" (click)="nav.setPref('homePlan', 'detailed')">Détaillé</button>
          <button type="button" role="radio" [attr.aria-checked]="nav.prefs().homePlan === 'compact'" (click)="nav.setPref('homePlan', 'compact')" data-testid="home-plan-compact">Compact</button>
        </div>
      </div>
      <div class="plan">
        @for (s of nav.sections; track s.id) {
          <section class="hc pcard acc" [style.--acc]="s.color || 'var(--primary)'" [attr.data-testid]="'home-section-' + s.id" [attr.aria-labelledby]="'home-s-' + s.id">
            <div class="pcard-h">
              <span class="nav-tile big"><k-icon [name]="s.icon" [size]="18" /></span>
              <div class="pt">
                <h3 [id]="'home-s-' + s.id">{{ s.label }}</h3>
                @if (s.description) { <p class="desc">{{ s.description }}</p> }
                <div class="cnt">
                  <span><b>{{ counts(s).pages }}</b> pages</span>
                  @if (counts(s).tabsAndViews) { <span><b>{{ counts(s).tabsAndViews }}</b> onglets et vues</span> }
                  @if (counts(s).actions) { <span><b>{{ counts(s).actions }}</b> créations</span> }
                </div>
              </div>
              <button type="button" class="nav-icon-btn loupe" (click)="nav.openSearch('@' + s.id + ' ')" [attr.aria-label]="'Chercher dans ' + s.label"
                      [title]="'Chercher dans ' + s.label"><k-icon name="search" [size]="14" /></button>
            </div>
            <div class="pcard-b">
              @for (item of s.items; track item.id) {
                <div class="pitem">
                  <div class="plink">
                    <a class="pl" [routerLink]="item.path" [title]="item.description ?? item.label"><k-icon class="ic" [name]="item.icon" [size]="16" /><span>{{ item.label }}</span></a>
                    <button type="button" class="nav-icon-btn star" [class.on]="nav.isFavorite(item.id)" (click)="nav.toggleFavorite(item.id)"
                            [attr.aria-label]="(nav.isFavorite(item.id) ? 'Retirer des favoris : ' : 'Ajouter aux favoris : ') + item.label"
                            [attr.data-testid]="'home-star-' + item.id"><k-icon name="star" [size]="13" [filled]="nav.isFavorite(item.id)" /></button>
                    @for (a of actions(item); track a.id) {
                      <a class="addbtn" [routerLink]="a.path" [title]="a.label"><k-icon name="plus" [size]="11" />{{ a.shortLabel }}</a>
                    }
                    @if (shortcut(item); as k) { <kbd class="nav-kbd sc" [title]="'G puis ' + k.slice(2)">{{ k }}</kbd> }
                  </div>
                  @if (subs(item).length) {
                    <div class="psubs">
                      @for (c of subs(item); track c.id) {
                        <a class="psub" [routerLink]="c.path" [queryParams]="c.query ?? {}" [title]="c.label">{{ c.shortLabel ?? c.label }}</a>
                      }
                    </div>
                  }
                </div>
              }
            </div>
          </section>
        }
      </div>

      <section class="hc keys" aria-label="Aller plus vite">
        <b><k-icon name="keyboard" [size]="16" />Aller plus vite</b>
        <span><kbd class="nav-kbd">{{ mod }}</kbd><kbd class="nav-kbd">K</kbd> ou <kbd class="nav-kbd">/</kbd> rechercher</span>
        <span><kbd class="nav-kbd">G</kbd> puis <kbd class="nav-kbd">H</kbd> Accueil, <kbd class="nav-kbd">D</kbd> tableau de bord…</span>
        <span><kbd class="nav-kbd">G</kbd> <kbd class="nav-kbd">1</kbd>…<kbd class="nav-kbd">9</kbd> favoris</span>
        <span><kbd class="nav-kbd">[</kbd> réduire le menu</span>
        <span><kbd class="nav-kbd">?</kbd> <button type="button" class="link inline" (click)="nav.openSurface('help')">tous les raccourcis</button></span>
      </section>
    </div>
  `,
  styles: [`
    .home { max-width: 1480px; margin: 0 auto; }
    .h-top { display: flex; align-items: flex-end; gap: 16px; margin-bottom: 14px; flex-wrap: wrap; }
    h1 { margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -.3px; line-height: 1.15; }
    .h-top p { color: var(--nav-muted); font-size: 13px; margin: 3px 0 0; }
    .stats { margin-left: auto; display: flex; gap: 8px; flex-wrap: wrap; }
    .stat { display: inline-flex; align-items: baseline; gap: 5px; padding: 5px 10px; border-radius: 999px; background: var(--bg-card); border: 1px solid var(--border);
      font-size: 12px; color: var(--nav-muted); }
    .stat b { color: var(--nav-fg-strong); font-size: 13px; }
    .hc { background: var(--bg-card); border: 1px solid var(--border); border-radius: 16px; padding: 16px; box-shadow: var(--shadow-sm); }
    .h-search { background: var(--bg-card); border: 1px solid var(--border); border-radius: 16px; padding: 12px; margin-bottom: 16px;
      background-image: radial-gradient(90% 160% at 0% 0%, color-mix(in srgb, var(--primary) 10%, transparent), transparent 55%); }
    .hc-h { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; flex-wrap: wrap; }
    h2 { font-size: 14.5px; font-weight: 750; display: flex; align-items: center; gap: 8px; margin: 0; }
    .hi { color: var(--nav-active-fg); display: inline-flex; }
    .aside { margin-left: auto; display: flex; gap: 6px; align-items: center; font-size: 12px; color: var(--nav-muted); }
    .link { font: inherit; font-size: 12px; font-weight: 600; color: var(--nav-muted); padding: 4px 8px; border-radius: 7px; display: inline-flex; gap: 5px;
      align-items: center; background: none; border: 0; cursor: pointer; }
    .link:hover { background: var(--nav-hover-bg); color: var(--nav-fg-strong); }
    .link.inline { padding: 0 2px; }
    .grid-a { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 16px; margin-bottom: 16px; }
    .tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(176px, 1fr)); gap: 8px; }
    .tilecard { position: relative; display: flex; align-items: center; gap: 10px; padding: 10px; border-radius: 12px; border: 1px solid var(--border);
      background: color-mix(in srgb, var(--bg-elevated) 45%, var(--bg-card)); color: var(--nav-fg-strong); text-decoration: none; font: inherit; text-align: left;
      cursor: pointer; user-select: none; touch-action: pan-y; }
    .tilecard:hover { border-color: color-mix(in srgb, var(--acc) 60%, transparent); color: var(--nav-fg-strong); }
    .tilecard.drop-before { box-shadow: -3px 0 0 var(--primary); }
    .tilecard.drop-after { box-shadow: 3px 0 0 var(--primary); }
    .nav-tile.t { width: 34px; height: 34px; border-radius: 10px; }
    .tx { min-width: 0; flex: 1; padding-right: 22px; display: flex; flex-direction: column; }
    .tx b { font-size: 13px; font-weight: 650; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .tx small { font-size: 11px; color: var(--nav-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .kb { position: absolute; right: 8px; top: 6px; font: 600 9.5px var(--font-mono); color: var(--nav-muted); }
    .tilecard.sug { border-style: dashed; background: transparent; }
    .tilecard.sug .add { font-size: 11px; font-weight: 700; color: var(--nav-active-fg); display: inline-flex; gap: 3px; align-items: center; }
    .recent { display: flex; align-items: center; gap: 10px; height: 36px; padding: 0 8px; border-radius: 9px; font-size: 13px; color: var(--nav-fg-strong); text-decoration: none; }
    .recent:hover { background: var(--nav-hover-bg); color: var(--nav-fg-strong); }
    .recent .ic { color: var(--acc-ink); display: inline-flex; }
    .recent .l { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: none; max-width: 55%; }
    .recent .w, .recent .t { color: var(--nav-muted); font-size: 11.5px; white-space: nowrap; }
    .recent .w { flex: 1; overflow: hidden; text-overflow: ellipsis; }
    .empty { font-size: 13px; color: var(--nav-muted); margin: 0; }
    .create { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 22px; padding: 12px 14px; }
    .lab { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 750; margin-right: 6px; }
    .plus-box { width: 24px; height: 24px; border-radius: 7px; display: inline-flex; align-items: center; justify-content: center;
      background: color-mix(in srgb, var(--nav-create) 18%, transparent); color: var(--nav-create); }
    .cbtn { height: 30px; display: inline-flex; align-items: center; gap: 7px; padding: 0 11px 0 9px; border-radius: 8px; border: 1px solid var(--border);
      background: color-mix(in srgb, var(--bg-elevated) 40%, var(--bg-card)); font-size: 12.5px; font-weight: 550; color: var(--nav-fg-strong); text-decoration: none; }
    .cbtn .ic { color: var(--acc-ink); display: inline-flex; }
    .cbtn:hover { border-color: var(--acc); color: var(--nav-fg-strong); }
    .plan-h { display: flex; align-items: center; gap: 12px; margin: 0 0 12px; flex-wrap: wrap; }
    .plan-h h2 { font-size: 17px; font-weight: 800; }
    .plan-h p { font-size: 12.5px; color: var(--nav-muted); margin: 0; }
    .plan-h .nav-seg { margin-left: auto; }
    .plan { columns: 3 320px; column-gap: 16px; }
    .pcard { break-inside: avoid; margin-bottom: 16px; padding: 0; overflow: hidden; }
    .pcard-h { display: flex; gap: 12px; align-items: flex-start; padding: 14px 14px 10px; border-bottom: 1px solid var(--border); position: relative; }
    .pcard-h::before { content: ''; position: absolute; left: 0; top: 0; right: 0; height: 3px; background: var(--acc); }
    .nav-tile.big { width: 36px; height: 36px; border-radius: 11px; }
    .pt { flex: 1; min-width: 0; }
    h3 { font-size: 14.5px; font-weight: 750; line-height: 1.25; margin: 0; }
    .desc { font-size: 12px; color: var(--nav-muted); line-height: 1.4; margin: 2px 0 0; }
    .cnt { font-size: 11px; color: var(--nav-muted); margin-top: 6px; display: flex; gap: 10px; }
    .cnt b { color: var(--nav-fg); font-weight: 650; }
    .loupe { width: 28px; height: 28px; }
    .pcard-b { padding: 6px 8px 10px; }
    .plink { display: flex; align-items: center; gap: 4px; min-height: 32px; padding: 0 2px 0 6px; border-radius: 8px; }
    .plink:hover { background: var(--nav-hover-bg); }
    .pl { flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; font-size: 13.5px; font-weight: 600; color: var(--nav-fg-strong); text-decoration: none; }
    .pl span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .pl .ic { color: var(--acc-ink); display: inline-flex; }
    .star { width: 24px; height: 24px; opacity: 0; }
    .plink:hover .star, .star:focus-visible, .star.on { opacity: 1; }
    .addbtn { height: 22px; padding: 0 8px; border-radius: 6px; font-size: 11px; font-weight: 600; color: var(--nav-muted); border: 1px solid var(--border);
      display: inline-flex; align-items: center; gap: 3px; text-decoration: none; white-space: nowrap; flex: none; }
    .addbtn:hover { color: var(--nav-fg-strong); border-color: var(--acc); }
    .sc { opacity: .8; flex: none; }
    .psubs { position: relative; display: flex; flex-wrap: wrap; gap: 2px 4px; padding: 3px 6px 6px 34px; }
    .psubs::before { content: ''; position: absolute; left: 14px; top: 0; bottom: 10px; width: 1px; background: var(--nav-guide); }
    .psub { font-size: 12px; color: var(--nav-fg); padding: 1px 7px; border-radius: 6px; line-height: 20px; text-decoration: none; }
    .psub:hover { background: var(--acc-tint); color: var(--nav-fg-strong); }
    .compact .desc, .compact .psubs { display: none; }
    .keys { display: flex; flex-wrap: wrap; gap: 8px 22px; padding: 14px 16px; margin-top: 4px; font-size: 12.5px; color: var(--nav-muted); align-items: center; }
    .keys b { color: var(--nav-fg-strong); font-size: 13px; display: inline-flex; gap: 8px; align-items: center; }
    .keys span { display: inline-flex; gap: 5px; align-items: center; }
    @media (max-width: 1023.98px) { .grid-a { grid-template-columns: 1fr; } .stats { display: none; } }
  `],
})
export class HomeComponent {
  readonly nav = inject(NavigationService);
  private readonly auth = inject(AuthService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly today = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  readonly mod = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl';
  readonly name = computed(() => this.auth.staff()?.displayName ?? '');

  /** Favoris (G 1…9) ou, sans favori, les suggestions du catalogue. */
  readonly shortcuts = computed(() => homeShortcuts(this.nav.favoriteEntries(), this.nav.quickActions));
  readonly slot = signal<number | null>(null);

  readonly drag = new DragReorder({
    axis: 'grid',
    items: () => [...this.host.nativeElement.querySelectorAll<HTMLElement>('[data-testid="home-shortcuts"] .tilecard')],
    onSlot: (slot) => this.slot.set(slot),
    onDrop: (from, to) => {
      const id = this.nav.favorites()[from];
      if (id) this.nav.moveFavorite(id, to);
    },
  });

  private readonly statsBySection = new Map(this.nav.sections.map((s) => [s.id, sectionStats(s)]));

  counts(s: NavSection) { return this.statsBySection.get(s.id)!; }
  subs(item: NavItem) { return menuChildren(item); }

  actions(item: NavItem): NavEntry[] {
    return itemActions(item).map((c) => this.nav.entry(c.id)).filter((e): e is NavEntry => !!e);
  }

  shortcut(item: NavItem): string | null {
    const e = this.nav.entry(item.id);
    return e ? this.nav.shortcutOf(e) : null;
  }

  parentIcon(entry: NavEntry): string {
    return (entry.parentId && this.nav.entry(entry.parentId)?.icon) || entry.icon;
  }

  since(at: number): string { return relativeTime(at); }
}
