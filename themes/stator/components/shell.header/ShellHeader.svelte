<script>
	/**
	 * An opaque 64px bar with an optional notice above it. The brand leads home. Navigation, search and one action
	 * fit in the row or open under it. Below 1024px the same links take one of five phone layouts.
	 *
	 * It keeps the behaviour Studio and the theme rely on. The phone menu is a native disclosure (.so-header__menu)
	 * whose open attribute is its only state, and choosing a link, Escape, or a press or focus outside the header closes
	 * it. With no styles of its own the header shows its navigation at every width, so the disclosure is hidden: a theme
	 * that folds the navigation into it on a narrow screen shows it there and hides the navigation while it is closed.
	 * Each submenu opens from the button beside its link, as the disclosure navigation pattern does, and lies open (its
	 * button hidden) until the script starts. The current page's link is marked, Cmd+K or Ctrl+K follows the search
	 * link, and a header that stays at the top publishes how far down it reaches (--so-header-offset), so links to a
	 * section land below it; Stick to top is the so-header--sticky class, which the theme positions. The so-header
	 * classes are hooks: Studio's header script, the Light/Dark switch and Cart button it puts before the menu
	 * button in .so-header__inner, and the theme's print and scroll rules read them.
	 */
	import { onMount, tick } from 'svelte';
	import { afterNavigate, beforeNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';
	import { searchSite, searchWords } from '../runtime/site-search.js';
	import { fill, fillParts, visitorHome, visitorLanguage, visitorSearch, visitorText, visitorTextLang } from '../runtime/visitor-text.js';

	let {
		siteName = 'Taskline',
		logo = { src: null, alt: '' },
		showSiteName = true,
		showInitial = true,
		logoSize = 'medium',
		links = [],
		ctaLabel = '',
		ctaLink = null,
		ctaStyle = 'primary',
		showSearch = false,
		searchLayout = 'page',
		searchSide = 'right',
		searchTop = 'below',
		notice = '',
		noticeLabel = '',
		noticeLink = null,
		// A reminder for the author (Project health reads it); the header shows the notice until it is cleared.
		noticeEndDate: _noticeEndDate = '',
		surface = 'background',
		sticky = true,
		phoneMenu = 'list',
		desktopMenu = 'auto',
		so_editing,
		so_text,
		so_o = undefined,
		so_id = undefined,
		class: className = ''
	} = $props();

	// The header's own words, in the language of the page, and the pieces of them in English on a page in another.
	const text = visitorText();
	const textLang = visitorTextLang();
	// Home and the search page in the language of the page, while they have a version in it.
	const home = visitorHome();
	const searchPage = visitorSearch();
	// The navigation's name, by an ID of its own that no author's anchor can take.
	const uid = $props.id();
	const navNameId = `so-nav-name:${uid}`;

	let header = $state();
	let menu = $state();
	let toggle = $state();
	let nav = $state();
	let searchLink = $state();
	// The item ID of the link whose submenu is open; one at a time.
	let openSub = $state(null);
	// Until the script starts (or where it never runs) no submenu is hidden.
	let live = $state(false);

	// A link marked to show under the link above joins the submenu of the nearest top-level link before it; one with
	// none before it stays at the top level.
	const groups = $derived.by(() => {
		const out = [];
		for (const item of Array.isArray(links) ? links : []) {
			if (item?.sub === true && out.length) out[out.length - 1].children.push(item);
			else out.push({ item, children: [] });
		}
		// Keep unfinished words editable. Never lose working links to a cleared group name.
		const usable = (link) => has(link?.label) && (so_editing || has(link?.link));
		return out.flatMap(({ item, children }) => {
			const visible = children.filter(usable);
			if (!has(item?.label)) return visible.map((child) => ({ item: child, children: [] }));
			return usable(item) || visible.length ? [{ item, children: visible }] : [];
		});
	});
	// With scripting off, even a group with no parent page can be reached by keyboard via the disclosure.
	const compact = $derived(desktopMenu === 'compact' || groups.length > 7 || (!live && groups.some((g) => g.children.length)));

	// Route IDs ("/about") do not depend on the base path the site is published under.
	const current = $derived(page.route.id);
	const route = (href) => (href.length > 1 && href.endsWith('/') ? href.slice(0, -1) : href);
	const isCurrent = (link) => !!link?.href?.startsWith('/') && !link.href.includes('#') && route(link.href) === current;

	// The visible name, when there is one to show. Beside it the logo is decorative, so the brand is announced once; a
	// logo shown alone names the link by its own alternative text.
	const name = $derived(typeof siteName === 'string' ? siteName.trim() : '');
	const nameShown = $derived(!!name && (showSiteName || !logo?.src));
	const logoAlt = $derived(logo?.src && !logo.decorative && typeof logo.alt === 'string' ? logo.alt.trim() : '');

	// The notice's words show it, so clearing them removes it; its link follows once it has a label and somewhere to go.
	const noticeText = $derived(typeof notice === 'string' ? notice.trim() : '');
	const noticeLinked = $derived(!!noticeText && has(noticeLabel) && !!noticeLink?.href);
	const ctaShown = $derived(has(ctaLabel) && !!ctaLink?.href);
	// The search link shows only while the site has a search page to lead to, and is marked as the current page there.
	const searchRoute = $derived(showSearch === true ? searchPage() : null);
	const onSearchPage = $derived(!!searchRoute && route(searchRoute) === current);
	// Only a header with links, search or an action has a menu: a button that opens nothing is left out.
	const hasMenu = $derived(groups.length > 0 || ctaShown || !!searchRoute);
	// The shortcut the search link shows, for the visitor's own keyboard (set once the page is in a browser).
	let shortcut = $state('');

	function closeMenu() {
		if (menu?.open) menu.open = false;
	}

	/** Choosing a link closes the menus, including a link to the current page or an anchor on it. */
	function chose() {
		closeMenu();
		openSub = null;
	}

	// Opening or closing the phone menu folds any open submenu away, unless focus is already inside the navigation.
	function onMenuToggle() {
		// Switching to the wide row retires the disclosure. Keep its focused submenu visible.
		const inside = nav?.contains(nav.ownerDocument.activeElement);
		if (inside && !menu?.open && shown(toggle)) toggle.focus({ preventScroll: true });
		if (!inside || (!menu?.open && shown(toggle))) openSub = null;
	}

	// Arriving on another page closes any open submenu.
	$effect(() => {
		void current;
		openSub = null;
	});

	/** The element ID of the submenu under the link with this item ID: by its place in the menu, unique and safe. */
	const subId = (id) => `so-sub:${groups.findIndex((g) => g.item.id === id)}`;
	const subToggle = (id) => header?.querySelector(`[aria-controls="${subId(id)}"]`);
	/** The links in a submenu that go somewhere, in their order. */
	const subLinks = (id) => [...(header?.querySelectorAll(`[id="${subId(id)}"] a[href]`) ?? [])];

	/** Arrow keys on the button open the submenu at its first or last link. */
	async function onSubToggleKeydown(event, id) {
		if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
		event.preventDefault();
		openSub = id;
		await tick();
		subLinks(id).at(event.key === 'ArrowDown' ? 0 : -1)?.focus();
	}

	// Focus moving outside a submenu's link and list closes it. Focus going nowhere is left to the press.
	function onGroupFocusout(event, id) {
		if (openSub === id && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) openSub = null;
	}

	// Up and Down Arrow, Home and End move through an open submenu's links. Escape closes an open submenu first, back to
	// its button, and then the phone menu, back to its button. Focus goes back only from inside the header (or from
	// nowhere), never from the page. A key something else has used (a submenu's button opening it, a search box clearing)
	// is left alone.
	function onKeydown(event) {
		if (event.defaultPrevented || searchKey(event)) return;
		const active = header?.ownerDocument.activeElement;
		if (openSub !== null && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
			const items = subLinks(openSub);
			const at = items.indexOf(active);
			if (at === -1) return;
			event.preventDefault();
			const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : Math.min(Math.max(at + (event.key === 'ArrowDown' ? 1 : -1), 0), items.length - 1);
			items[next]?.focus();
			return;
		}
		if (event.key !== 'Escape') return;
		const inside = !active || active === header?.ownerDocument.body || !!header?.contains(active);
		if (openSub !== null) {
			const id = openSub;
			openSub = null;
			if (inside) subToggle(id)?.focus();
		} else if (menu?.open) {
			closeMenu();
			if (inside) toggle?.focus();
		}
	}

	/** Whether an element is shown: laid out and not hidden by its styles. */
	const shown = (el) => (typeof el.checkVisibility === 'function' ? el.checkVisibility({ visibilityProperty: true }) : el.getClientRects().length > 0);

	/**
	 * Cmd+K or Ctrl+K takes the visitor to search from anywhere on the page but a field or an open dialog: to the search
	 * page, or on that page to its search box. A key the page has already used, or one held down, is left alone. Says
	 * whether it took the key.
	 */
	function searchKey(event) {
		const link = searchLink;
		if (!link?.isConnected || event.defaultPrevented || event.repeat || event.isComposing || event.altKey || event.shiftKey) return false;
		if (!(event.key === 'k' || event.key === 'K') || event.ctrlKey === event.metaKey) return false;
		const typing = event.composedPath().some((el) => el instanceof Element && el.matches('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="combobox"], [role="searchbox"]'));
		const doc = link.ownerDocument;
		const reachable = shown(link) || (toggle && shown(toggle) && !menu?.open);
		if (typing || !reachable || [...doc.querySelectorAll('dialog[open], [aria-modal="true"]')].some(shown)) return false;
		const box = onSearchPage ? [...doc.querySelectorAll('input[type="search"]')].find((el) => !el.matches(':disabled') && !el.closest('[inert]') && shown(el)) : null;
		event.preventDefault();
		if (box) box.focus();
		else link.click();
		return true;
	}

	// A press outside the open submenu's link and list closes it; one outside the header closes the phone menu.
	function onPointerdown(event) {
		if (openSub !== null && !subToggle(openSub)?.closest('li')?.contains(event.target)) openSub = null;
		if (menu?.open && header && !header.contains(event.target)) closeMenu();
	}

	// Focus that leaves the header closes the phone menu; moving between its button and its links keeps it open.
	function onFocusin(event) {
		if (menu?.open && header && !header.contains(event.target)) closeMenu();
	}

	/**
	 * Publishes how far down the window the header reaches while it stays at the top (0 when it scrolls away, is
	 * hidden or stays at the bottom) as --so-header-offset on the page root, which the theme's scroll margins add to.
	 * It reads the position the theme's styles (or a placement's own) give the header: a sticky header stays in view
	 * at its top inset, a fixed one where it is. First it measures the notice as --so-header-notice on the header, so
	 * a sticky header can be pinned that far above the window's top edge and let the notice scroll away.
	 */
	function publishOffset(el) {
		const notice = el.querySelector('.so-header__notice');
		const noticeHeight = notice ? notice.getBoundingClientRect().bottom - el.getBoundingClientRect().top + 'px' : '';
		if (el.style.getPropertyValue('--so-header-notice') !== noticeHeight) {
			if (noticeHeight) el.style.setProperty('--so-header-notice', noticeHeight);
			else el.style.removeProperty('--so-header-notice');
		}
		const win = el.ownerDocument.defaultView;
		const style = getComputedStyle(el);
		const box = el.getBoundingClientRect();
		const top = parseFloat(style.top);
		const pinned = style.position === 'sticky' && Number.isFinite(top) ? top : style.position === 'fixed' ? box.top : NaN;
		const bottom = pinned + box.height;
		const reach = box.height > 0 && pinned < win.innerHeight - bottom ? Math.max(bottom, 0) : 0;
		const value = Math.ceil(reach) + 'px';
		const root = el.ownerDocument.documentElement;
		if (root.style.getPropertyValue('--so-header-offset') !== value) root.style.setProperty('--so-header-offset', value);
	}

	// The remaining space changes as the notice scrolls out of sight. Limit the open panel to the visible page.
	function sizePanel(el) {
		const win = el.ownerDocument.defaultView;
		const room = Math.max(120, win.innerHeight - Math.max(0, el.getBoundingClientRect().bottom));
		el.style.setProperty('--header-room', Math.floor(room) + 'px');
	}

	// Measure the full row only when its contents or available space change. Fold it before a second line of
	// links or a long action makes the pinned bar grow. The same disclosure, names and tab order work either way.
	function fitRow(el) {
		const row = el.querySelector('.so-header__inner');
		const win = el.ownerDocument.defaultView;
		const active = el.ownerDocument.activeElement;
		if (!compact) el.removeAttribute('data-compact');
		if (nav && !compact && win.matchMedia('(min-width: 1024px)').matches) {
			const list = nav.querySelector('.so-header__list');
			const action = nav.querySelector('.so-header__cta');
			const crowded = row.scrollWidth > row.clientWidth + 1 || list?.offsetHeight > 52 || action?.offsetHeight > 52;
			if (crowded) el.setAttribute('data-compact', 'auto');
		}
		if (menu && toggle && nav && shown(toggle)) {
			if (nav.contains(active)) menu.open = true;
			if (active === toggle && el.ownerDocument.activeElement !== toggle) toggle.focus({ preventScroll: true });
		} else if (menu?.open) closeMenu();
	}

	// A dropdown near the end of the row opens back towards the centre. Leave space for its focus rings.
	$effect(() => {
		if (!header || !nav || !openSub) return;
		const sub = header.querySelector(`[id="${subId(openSub)}"]`);
		if (!sub) return;
		const win = header.ownerDocument.defaultView;
		sizePanel(header);
		const align = () => {
			sub.style.removeProperty('--header-shift');
			if (getComputedStyle(sub).position !== 'absolute') return;
			const { left, right } = sub.getBoundingClientRect();
			const edge = sub.ownerDocument.documentElement.clientWidth - 12;
			const shift = Math.max(12 - left, Math.min(0, edge - right));
			if (shift) sub.style.setProperty('--header-shift', shift + 'px');
		};
		align();
		const observer = new ResizeObserver(align);
		observer.observe(sub);
		win.addEventListener('resize', align);
		return () => {
			observer.disconnect();
			win.removeEventListener('resize', align);
		};
	});

	// A logo, a web font or Studio's own cart and colour controls can all change the space left for links.
	$effect(() => {
		const el = header;
		if (!el) return;
		void sticky;
		void groups;
		void nameShown;
		void showInitial;
		void name;
		void shortcut;
		void ctaLabel;
		void ctaShown;
		void searchRoute;
		void compact;
		const win = el.ownerDocument.defaultView;
		const update = () => {
			fitRow(el);
			publishOffset(el);
			sizePanel(el);
		};
		const scrolled = () => {
			if (menu?.open || openSub !== null) sizePanel(el);
		};
		// Chromium can resolve window units against the old size for a frame after the resize event.
		let frame = 0;
		const resized = () => {
			win.cancelAnimationFrame(frame);
			frame = win.requestAnimationFrame(() => {
				update();
				frame = win.requestAnimationFrame(update);
			});
		};
		update();
		const observer = new ResizeObserver(resized);
		observer.observe(el, { box: 'border-box' });
		const changes = new MutationObserver(resized);
		changes.observe(el.querySelector('.so-header__inner'), { childList: true });
		el.ownerDocument.fonts?.addEventListener('loadingdone', resized);
		el.addEventListener('load', resized, true);
		win.addEventListener('resize', resized);
		win.addEventListener('scroll', scrolled, { passive: true });
		menu?.addEventListener('toggle', scrolled);
		return () => {
			observer.disconnect();
			changes.disconnect();
			el.ownerDocument.fonts?.removeEventListener('loadingdone', resized);
			el.removeEventListener('load', resized, true);
			win.removeEventListener('resize', resized);
			win.removeEventListener('scroll', scrolled);
			menu?.removeEventListener('toggle', scrolled);
			win.cancelAnimationFrame(frame);
			el.ownerDocument.documentElement.style.removeProperty('--so-header-offset');
			el.style.removeProperty('--so-header-notice');
		};
	});

	/**
	 * A visitor who opens a link to a section is scrolled there by the browser before the offset is published, so the
	 * header can cover it. Once that scroll has come to rest, and again once the fonts have loaded, this reveals the
	 * section if the header covers it, until the visitor moves on. Returns a function that stops it.
	 */
	function revealBookmark(el) {
		const doc = el.ownerDocument;
		const win = doc.defaultView;
		const hash = win.location.hash;
		let done = false;
		let frame = 0;
		const moves = ['pointerdown', 'wheel', 'touchstart', 'keydown'];
		const stop = () => {
			done = true;
			win.cancelAnimationFrame(frame);
			for (const type of moves) win.removeEventListener(type, stop, { capture: true });
		};
		for (const type of moves) win.addEventListener(type, stop, { capture: true, passive: true });
		const reveal = () => {
			if (done || win.location.hash !== hash) return;
			let target;
			try {
				target = doc.getElementById(decodeURIComponent(hash.slice(1)));
			} catch {
				return;
			}
			if (!target || el.contains(target)) return;
			publishOffset(el);
			const box = target.getBoundingClientRect();
			const cover = el.getBoundingClientRect();
			if (box.top < cover.bottom - 0.5 && box.bottom > Math.max(cover.top, 0)) target.scrollIntoView({ block: 'start', inline: 'nearest', behavior: 'instant' });
		};
		// At rest once the page has not moved for three frames, or after two seconds of movement.
		const settle = () => {
			let last = NaN;
			let still = 0;
			let frames = 0;
			const step = () => {
				if (done) return;
				still = win.scrollY === last ? still + 1 : 0;
				last = win.scrollY;
				if (still >= 3 || ++frames >= 120) reveal();
				else frame = win.requestAnimationFrame(step);
			};
			win.cancelAnimationFrame(frame);
			frame = win.requestAnimationFrame(step);
		};
		settle();
		doc.fonts?.ready.then(() => {
			if (!done) settle();
		});
		return stop;
	}

	// Arriving on another page closes the phone menu; the page the visit starts on keeps it as the visitor left it. Only
	// a fresh visit to a link with an anchor is revealed: a reload or a history visit keeps the position it restores.
	let stopReveal;
	afterNavigate(({ type }) => {
		if (type !== 'enter') closeMenu();
		stopReveal?.();
		stopReveal = undefined;
		const win = header?.ownerDocument.defaultView;
		if (type !== 'enter' || !win || win.location.hash.length < 2) return;
		if (win.performance.getEntriesByType?.('navigation')[0]?.type !== 'navigate' || win.history.scrollRestoration === 'manual') return;
		stopReveal = revealBookmark(header);
	});
	beforeNavigate(() => {
		stopReveal?.();
		stopReveal = undefined;
	});

	onMount(() => {
		const doc = header?.ownerDocument;
		const active = doc?.activeElement;
		// A phone menu opened before the script started, which focus has since left for the page, closes.
		if (active && active !== doc.body && !header.contains(active)) closeMenu();
		// A submenu that focus or the pointer is in stays open as the script starts hiding the others.
		const held = active?.closest('.so-header__sub') ?? header?.querySelector('.so-header__sub:hover');
		if (held) openSub = groups[+held.id.slice(7)]?.item.id ?? null;
		live = true;
		const win = doc?.defaultView;
		if (win) shortcut = /Mac|iPhone|iPad/i.test(win.navigator.platform || win.navigator.userAgent) ? '⌘K' : 'Ctrl K';
		return () => stopReveal?.();
	});

	/**
	 * Search over the page the visitor is on (Search layout), in place of a visit to the search page: the site's own
	 * search in a dialog, its first matches under the box in the search page's order. Closing it leaves the visitor on
	 * the line they were reading. The search link stays a link to the search page: that is where it leads without
	 * scripts, in a new tab, and on the search page itself.
	 */
	const FINDER_SHOWN = 5;
	const language = visitorLanguage();
	// The panel is in the page's language, also where the header around it is shared and in the site's.
	const finderLang = visitorTextLang(() => undefined);
	const searchOver = $derived(!!searchRoute && !onSearchPage && ['quick', 'side', 'top'].includes(searchLayout));
	let finder = $state();
	let finderInput = $state();
	let finderQuery = $state('');
	/** idle (nothing to look for yet), searching, done or failed. */
	let finderStatus = $state('idle');
	/** What the last search found: its words, how many pages matched, and the first of them. */
	let finderFound = $state(null);
	const finderReady = $derived(searchWords(finderQuery).length > 0);
	const finderAll = $derived(searchRoute ? `${resolve(searchRoute)}?${new URLSearchParams({ q: finderQuery.trim() })}` : undefined);
	// What the panel says, by the name of its wording.
	const finderSays = $derived.by(() => {
		if (finderStatus === 'searching') return 'searchSearching';
		if (finderStatus === 'failed') return 'searchFailed';
		if (!finderFound) return 'searchEmpty';
		if (finderFound.total === 0) return 'searchNone';
		if (finderFound.total === 1) return 'searchOne';
		return finderFound.total > finderFound.results.length ? 'searchLimited' : 'searchMany';
	});
	// Studio words "View all results" in no other language yet: there the link says which pages it leads to.
	const finderEnglish = $derived(/^en\b/i.test(language()) || !!finderLang('searchResults'));
	/** What closing the open search puts back; null while it is closed. */
	let finderClosing = null;
	let finderTimer;
	// The search on its way. A later one, or closing, takes its place, so its answer is dropped.
	let finderAsking = null;

	function dropFinderSearch() {
		clearTimeout(finderTimer);
		finderAsking?.abort();
		finderAsking = null;
	}

	/** Searches for the words in the box, a moment after the last key. What was found before stays until then. */
	function searchFinder(wait = 160) {
		dropFinderSearch();
		const words = finderQuery.trim();
		if (!finderReady) {
			finderFound = null;
			finderStatus = 'idle';
			return;
		}
		const asking = (finderAsking = new AbortController());
		finderTimer = setTimeout(async () => {
			finderStatus = 'searching';
			try {
				// Asked just as the search page asks, so the first matches here are the first ones there.
				const answer = await searchSite(words, { signal: asking.signal, language: language() });
				if (asking !== finderAsking) return;
				finderFound = { words, total: answer.total, results: answer.results.slice(0, FINDER_SHOWN) };
				finderStatus = 'done';
			} catch {
				if (asking !== finderAsking) return;
				finderFound = null;
				finderStatus = 'failed';
			}
		}, wait);
	}

	/**
	 * Measures where the open search sits, for its styles to read: from the header as it stands now (wrapped, folded,
	 * stuck to the top or scrolled away), within the part of the window an on-screen keyboard leaves in view.
	 */
	function placeFinder() {
		if (!finder || !header) return;
		const win = header.ownerDocument.defaultView;
		const wide = header.ownerDocument.documentElement.clientWidth;
		// The window less the keyboard. A visitor who has zoomed in moves around the panel as around the page, so it keeps
		// the size it has unzoomed.
		const view = win.visualViewport;
		const tall = view ? view.height * view.scale : win.innerHeight;
		const from = view?.scale === 1 ? Math.max(view.offsetTop, 0) : 0;
		const rtl = getComputedStyle(finder).direction === 'rtl';
		const at = { top: from, start: 0, end: 0, edge: 0, row: 0 };
		if (searchLayout === 'quick') at.top += Math.max(16, (tall - 640) / 2);
		if (searchLayout === 'top') {
			const box = header.getBoundingClientRect();
			at.top = box.bottom;
			at.edge = Math.max(box.bottom, 0);
			if (searchTop === 'cover') {
				const row = header.querySelector('.so-header__inner').getBoundingClientRect();
				// The logo and the name themselves: their link can reach past them.
				const shownBrand = header.ownerDocument.createRange();
				shownBrand.selectNodeContents(header.querySelector('.so-header__brand'));
				const brand = shownBrand.getBoundingClientRect();
				const menuBox = nav && shown(nav) ? nav.getBoundingClientRect() : row;
				if (menuBox.top >= brand.bottom && menuBox.bottom <= box.bottom + 1) {
					// The navigation has a row of its own: the brand above it stays in view. The panel starts with the links,
					// which can reach above their row, and matches the row's height; an open menu is no row to match.
					const link = toggle && shown(toggle) ? null : nav.querySelector('a');
					at.top = Math.max(Math.min(menuBox.top, link?.getBoundingClientRect().top ?? menuBox.top), brand.bottom);
					at.row = link ? menuBox.bottom - at.top : 0;
				} else {
					at.top = row.top;
					at.row = row.height;
					// Beside the brand where a comfortable box fits there; over it on a narrow screen.
					const mirrored = getComputedStyle(header).direction === 'rtl';
					const left = mirrored ? Math.max(row.left, 0) : brand.right + 8;
					const right = mirrored ? wide - brand.left + 8 : Math.max(wide - row.right, 0);
					if (brand.bottom > from && wide - left - right >= 448) Object.assign(at, rtl ? { start: right, end: left } : { start: left, end: right });
				}
			}
			// A header scrolled away, or one that leaves no room under it, gives way to the top of the window.
			if (at.top < from || tall - (at.top - from) < 240) Object.assign(at, { top: from, start: 0, end: 0, row: 0 });
		}
		at.height = tall - (at.top - from);
		// However tall the row, the matches have half the panel.
		at.row = Math.min(at.row, at.height / 2);
		at.shift = (searchSide === 'left') === rtl ? 24 : -24;
		for (const [name, value] of Object.entries(at)) finder.style.setProperty(`--so-find-${name}`, `${value}px`);
	}

	const inThisTab = (event) => !(event.button > 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);

	/** The search link: opens search over the page where it is set to, else leads to the search page as any link does. */
	function openFinder(event) {
		if (!searchOver || !finder || event.defaultPrevented || !inThisTab(event)) return chose();
		event.preventDefault();
		if (finder.open) return;
		const link = event.currentTarget;
		const win = link.ownerDocument.defaultView;
		const root = link.ownerDocument.documentElement;
		// A menu the link is in stays open behind the search, for the focus to come back to.
		if (!nav?.contains(link)) chose();
		const { scrollX: left, scrollY: top } = win;
		const width = root.clientWidth;
		// The page holds still behind the search, its scrollbar's room kept so that nothing moves.
		const { overflow, scrollbarGutter } = root.style;
		if (win.innerWidth > width) root.style.scrollbarGutter = 'stable';
		root.style.overflow = 'hidden';
		const watch = new ResizeObserver(placeFinder);
		for (const el of [header, ...header.querySelectorAll('.so-header__inner, .so-header__brand')]) watch.observe(el, { box: 'border-box' });
		const watching = new AbortController();
		const heard = { passive: true, signal: watching.signal };
		win.addEventListener('scroll', placeFinder, heard);
		win.addEventListener('resize', placeFinder, heard);
		win.visualViewport?.addEventListener('scroll', placeFinder, heard);
		win.visualViewport?.addEventListener('resize', placeFinder, heard);
		finderClosing = (leaving) => {
			watch.disconnect();
			watching.abort();
			root.style.overflow = overflow;
			root.style.scrollbarGutter = scrollbarGutter;
			if (leaving) return;
			// Turning a phone lays the page out afresh, and the browser keeps its place then.
			if (root.clientWidth === width && (win.scrollX !== left || win.scrollY !== top)) win.scrollTo({ left, top, behavior: 'instant' });
			[link, searchLink, toggle].find((el) => el?.isConnected && shown(el))?.focus({ preventScroll: true });
		};
		finder.dir = getComputedStyle(root).direction;
		placeFinder();
		finder.showModal();
		// Within the press itself, which is when a phone brings its keyboard up.
		finderInput?.focus({ preventScroll: true });
		finderInput?.select();
		// The index starts loading now, so the first letters find something. One that can't load is told by the search.
		if (finderStatus !== 'done' || finderFound?.words !== finderQuery.trim()) searchFinder(0);
		searchSite('', { language: language() }).catch(() => {});
	}

	/** Closes the search, back to where it was opened; `leaving` for another page, which has its own place to start. */
	function shutFinder(leaving = false) {
		const closing = finderClosing;
		finderClosing = null;
		dropFinderSearch();
		if (finder?.open) finder.close();
		closing?.(leaving);
	}

	/** A match, or every match, opens in this tab: the menus and the search close behind the visitor. */
	function leaveFinder(event) {
		if (!inThisTab(event)) return;
		chose();
		shutFinder(true);
	}

	// Enter opens the search page with the words. With none to look for, the panel already says to type some.
	function submitFinder(event) {
		if (finderReady) leaveFinder(event);
		else event.preventDefault();
	}

	// Escape closes the search, whatever is in the box (an input method's own Escape aside). Up and Down Arrow, Home and
	// End move between the box and the matches.
	function onFinderKeydown(event) {
		if (event.isComposing) event.stopPropagation();
		if (event.isComposing || !inThisTab(event)) return;
		if (event.key === 'Escape') {
			event.preventDefault();
			shutFinder();
			return;
		}
		if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
		const stops = [finderInput, ...finder.querySelectorAll('a[href]')];
		const at = stops.indexOf(event.target);
		if (at === -1 || (at === 0 && event.key !== 'ArrowDown')) return;
		event.preventDefault();
		const last = stops.length - 1;
		stops[event.key === 'Home' ? Math.min(1, last) : event.key === 'End' ? last : Math.min(Math.max(at + (event.key === 'ArrowDown' ? 1 : -1), 0), last)].focus();
	}

	// A press that starts and ends outside the panel closes it; dragging out of the box while selecting does not.
	let finderPressedOutside = false;
	function outsideFinder(event) {
		if (event.target !== finder) return false;
		const box = finder.getBoundingClientRect();
		return event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
	}

	// Another address (Back to another part of this page too), another layout, or a header going away closes the search and
	// starts it afresh.
	$effect(() => {
		void [page.url.href, searchOver, searchLayout, searchTop];
		return () => {
			shutFinder(true);
			finderQuery = '';
			finderFound = null;
			finderStatus = 'idle';
		};
	});
</script>

<svelte:window onkeydown={onKeydown} onpointerdown={onPointerdown} onfocusin={onFocusin} />

<header class={['so-header', `so-header--surface-${surface}`, `so-header--menu-${phoneMenu}`, sticky && 'so-header--sticky', so_o?.root, className]}
	id={so_id} data-compact={compact || undefined} data-search-ignore bind:this={header}>
	{#if noticeText}
		<p class={['so-header__notice', so_o?.notice]}>
			<span data-so-text={so_text?.('notice')}>{noticeText}</span>
			{#if noticeLinked}
				<SoLink data-so-text={so_text?.('noticeLabel')} link={noticeLink} data-siteorigin-event={noticeLink.event} onclick={chose} class="so-header__notice-link">{noticeLabel}</SoLink>
			{/if}
		</p>
	{/if}
	<div class={['so-header__inner', so_o?.container]}>
		<!-- Without a visible name or a logo's own words, the link is still named for screen readers. -->
		<a
			class={['so-header__brand', `so-header__brand--${logoSize}`]}
			href={resolve(home())}
			aria-label={nameShown || logoAlt ? undefined : name || text().home}
			lang={nameShown || logoAlt || name ? undefined : textLang('home')}
		>
			{#if logo?.src}<SoImage image={nameShown ? { ...logo, decorative: true } : logo} eager class={['so-header__logo', so_o?.logo]} />
			{:else if nameShown && showInitial}<span class="so-header__mark" aria-hidden="true">{Array.from(name)[0]}</span>{/if}
			{#if nameShown}
				<span data-so-text={so_text?.('siteName')} title={name} class={['so-header__name', so_o?.brand]}>{name}</span>
			{:else if !logo?.src}
				<span class={['so-header__name', so_o?.brand]}>{text().home}</span>
			{/if}
		</a>
		{#if hasMenu}
			<!-- The browser says whether the menu is expanded, so the button's name stays the same either way. -->
			<details class="so-header__menu" hidden bind:this={menu} ontoggle={onMenuToggle}>
				<summary class="so-header__toggle" aria-controls="so-site-nav" bind:this={toggle}><span lang={textLang('menu')}>{text().menu}</span><span class="so-header__bars" aria-hidden="true"></span></summary>
			</details>
			<!-- Named by a hidden element rather than aria-label, so the name can be marked as English when it is. -->
			<nav id="so-site-nav" class="so-header__nav" aria-labelledby={navNameId} bind:this={nav}>
				<span id={navNameId} hidden lang={textLang('mainNav')}>{text().mainNav}</span>
				{#if groups.length}
					<ul class={['so-header__list', so_o?.navList]}>
						{#each groups as { item, children } (item.id)}
							{#if children.length}
								<!-- A link with others under it keeps going to its own page; the button beside it shows and hides them. -->
								<li
									class={['so-header__item', 'so-header__group', (isCurrent(item.link) || children.some((c) => isCurrent(c.link))) && 'so-header__item--current']}
									onfocusout={(e) => onGroupFocusout(e, item.id)}
								>
									{#if item.link?.href || !live}{@render menuLink(item)}{/if}
									<button
										type="button"
										class={['so-header__sub-toggle', live && !item.link?.href && 'so-header__sub-heading', !item.link?.href && so_o?.link]}
										hidden={!live}
										aria-expanded={live ? openSub === item.id : undefined}
										aria-controls={subId(item.id)}
										onclick={() => (openSub = openSub === item.id ? null : item.id)}
										onkeydown={(e) => onSubToggleKeydown(e, item.id)}
									>
										<!-- The link's own name keeps the page's language; the words around it may be English. -->
										<span class="so-visually-hidden">{#each fillParts(text().submenu, { link: item.label }) as part}{#if part.name || !textLang('submenu')}{part.text}{:else}<span lang={textLang('submenu')}>{part.text}</span>{/if}{/each}</span>
										{#if live && !item.link?.href}<span data-so-text={so_text?.('links.label', item.id)} aria-hidden="true">{item.label}</span>{/if}
										<span class="so-header__chevron" aria-hidden="true"></span>
									</button>
									<ul id={subId(item.id)} class="so-header__sub" hidden={live ? openSub !== item.id : undefined} inert={live ? openSub !== item.id : undefined}>
										{#each children as child (child.id)}
											<li class={['so-header__item', isCurrent(child.link) && 'so-header__item--current']}>{@render menuLink(child)}</li>
										{/each}
									</ul>
								</li>
							{:else}
								<li class={['so-header__item', isCurrent(item.link) && 'so-header__item--current']}>{@render menuLink(item)}</li>
							{/if}
						{/each}
					</ul>
				{/if}
				{#if searchRoute}
					<a class="so-header__search" href={resolve(searchRoute)} aria-current={onSearchPage ? 'page' : undefined} aria-haspopup={live && searchOver ? 'dialog' : undefined} onclick={openFinder} bind:this={searchLink}>
						<svg class="so-header__search-icon" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="7" cy="7" r="4.75" /><path d="m10.6 10.6 3.4 3.4" /></svg>
						<span class="so-header__search-label" lang={textLang('searchLink')}>{text().searchLink}</span>
						{#if shortcut}<kbd class="so-header__kbd" aria-hidden="true">{shortcut}</kbd>{/if}
					</a>
				{/if}
				{#if ctaShown}
					<SoLink
						data-so-text={so_text?.('ctaLabel')}
						link={ctaLink}
						appearance={ctaStyle === 'secondary' ? 'secondary' : 'primary'}
						data-siteorigin-event={ctaLink.event}
						onclick={chose}
						class={['so-header__cta', so_o?.action]}>{ctaLabel}</SoLink
					>
				{/if}
			</nav>
		{/if}
	</div>
	{#if searchOver}
		<!-- Search over the page, closed until the search link opens it (openFinder). It sits outside the header's row, so
		     nothing that measures the row sees it. -->
		<!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_click_events_have_key_events -->
		<dialog
			class={['so-overlay', 'so-header__finder', `so-header__finder--${searchLayout}`, searchLayout === 'side' && (searchSide === 'left' ? 'so-header__finder--left' : 'so-header__finder--right'), searchLayout === 'top' && searchTop === 'cover' && 'so-header__finder--cover']}
			aria-label={text().searchLandmark}
			lang={language()}
			bind:this={finder}
			onkeydown={onFinderKeydown}
			onpointerdown={(event) => (finderPressedOutside = outsideFinder(event))}
			onclick={(event) => {
				if (finderPressedOutside && outsideFinder(event)) shutFinder();
			}}
			onclose={() => {
				if (!finder?.open) shutFinder();
			}}
		>
			<form class="so-header__finder-form" role="search" action={resolve(searchRoute)} onsubmit={submitFinder}>
				<label class="so-visually-hidden" for={uid + '-find'} lang={finderLang('searchLabel')}>{text().searchLabel}</label>
				<div class="so-header__finder-field">
					<svg class="so-header__finder-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6" /><path d="M15 15l5 5" /></svg>
					<input
						bind:this={finderInput}
						bind:value={finderQuery}
						id={uid + '-find'}
						class="so-header__finder-input"
						type="search"
						name="q"
						autocomplete="off"
						enterkeyhint="search"
						spellcheck="false"
						aria-describedby={uid + '-find-status'}
						oninput={() => searchFinder()}
					/>
				</div>
				<button class="so-header__finder-close" type="button" onclick={() => shutFinder()}>
					<svg class="so-header__finder-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
					<span class="so-visually-hidden" lang={finderLang('imageClose')}>{text().imageClose}</span>
				</button>
			</form>
			<div class="so-header__finder-body">
				<p class="so-header__finder-status" id={uid + '-find-status'} role="status" lang={finderLang(finderSays)}>{#each fillParts(text()[finderSays], { count: finderFound?.total ?? 0, query: finderFound?.words ?? '', shown: finderFound?.results.length ?? 0 }) as part}{#if part.name === 'query'}<bdi>{part.text}</bdi>{:else}{part.text}{/if}{/each}{#if finderSays === 'searchNone'}{' '}{text().searchAdvice}{/if}</p>
				{#if finderFound?.results.length}
					<ol class="so-header__finder-results" aria-label={fill(text().searchResults, { query: finderFound.words })}>
						{#each finderFound.results as result, i (result.route)}
							<li class="so-header__finder-result">
								<!-- A result found by a search service can open its page at the words found, which takes a fresh load. -->
								<a class="so-header__finder-link" href={resolve(result.route) + (result.hash || '')} data-sveltekit-reload={result.reload ? '' : undefined} aria-describedby={`${uid}-find-${i}`} onclick={leaveFinder}
									><span lang={result.lang} dir={result.dir}>{#each result.title as part}{#if part.mark}<mark class="so-header__finder-mark">{part.text}</mark>{:else}{part.text}{/if}{/each}</span></a
								>
								{#if result.excerpt.length}
									<p class="so-header__finder-excerpt" lang={result.lang} dir={result.dir}>{#each result.excerpt as part}{#if part.mark}<mark class="so-header__finder-mark">{part.text}</mark>{:else}{part.text}{/if}{/each}</p>
								{/if}
								<!-- The page's address tells apart two pages with one title. -->
								<p class="so-header__finder-address" id={`${uid}-find-${i}`}><bdi dir="ltr">{result.route}</bdi></p>
							</li>
						{/each}
					</ol>
				{/if}
			</div>
			<!-- The way to the search page, with the words, while there are any: also when the matches are slow or can't load. -->
			{#if finderReady && finderSays !== 'searchNone'}
				<p class="so-header__finder-all">
					{#if finderStatus === 'failed'}<a class="so-link" href={finderAll} onclick={leaveFinder} lang={finderLang('searchLink')}>{text().searchLink}</a>
					{:else if finderEnglish}<a class="so-link" href={finderAll} onclick={leaveFinder} lang={finderLang('searchResults')}>View all results</a>
					{:else}<a class="so-link" href={finderAll} onclick={leaveFinder}>{#each fillParts(text().searchResults, { query: finderQuery.trim() }) as part}{#if part.name}<bdi>{part.text}</bdi>{:else}{part.text}{/if}{/each}</a>
					{/if}
				</p>
			{/if}
		</dialog>
	{/if}
</header>

<!-- A link with nowhere to go yet shows its words alone, and a submenu under it still opens from its button. -->
{#snippet menuLink(item)}
	<SoLink
		data-so-text={so_text?.('links.label', item.id)}
		link={item.link}
		appearance="plain"
		aria-current={isCurrent(item.link) ? 'page' : undefined}
		lang={item.lang}
		hreflang={item.lang}
		dir={item.dir}
		data-siteorigin-event={item.link?.event}
		onclick={item.link?.href ? chose : undefined}
		class={['so-header__link', so_o?.link, isCurrent(item.link) && so_o?.linkCurrent]}>{item.label}</SoLink
	>
{/snippet}

<style>
	/*
	 * Stator's header: an opaque 64px bar on a hairline. The brand sits at the start, the links follow it, and search and
	 * the one action close the row at the end. Below 1024px the navigation folds into an opaque panel that drops from
	 * the bar. The theme positions the sticky header (--so-header-notice is the notice's height, so only the bar
	 * pins). Classes passed to the runtime's links and images are global: each is read through :where() so the
	 * rule weighs one class, and a part's styles from the editor win.
	 */
	:where(.so-header) {
		--header-ground: var(--so-color-background);
		--header-ink: var(--so-color-text);
		--header-line: var(--so-color-border);
	}
	:where(.so-header--surface-surface) {
		--header-ground: var(--so-color-surface);
	}
	:where(.so-header--surface-subtle) {
		--header-ground: var(--so-color-surface-alt);
	}
	/* Dark: the colours drawn straight on it (focus, text buttons, the action) switch to the dark ground's own. */
	:where(.so-header--surface-inverse) {
		--header-ground: var(--so-color-inverse);
		--header-ink: var(--so-color-on-inverse);
		--header-line: color-mix(in srgb, var(--so-color-on-inverse) 16%, transparent);
		--so-surface-ink: var(--so-color-on-inverse);
		--so-surface-ink-text: var(--so-color-inverse);
		--so-surface-ink-hover: color-mix(in srgb, var(--so-color-on-inverse) 88%, var(--so-color-inverse));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 52%, transparent);
	}
	/* Stage: the bar continues the field of colour the opening stands on, with no line between them. */
	:where(.so-header--surface-stage) {
		--header-ground: var(--so-color-stage, var(--so-color-brand));
		--header-ink: var(--so-color-on-stage, var(--so-color-on-brand));
		--header-line: transparent;
		--so-surface-link: var(--so-color-on-stage, var(--so-color-on-brand));
		--so-surface-ink: var(--so-color-stage-action, var(--so-color-on-brand));
		--so-surface-ink-text: var(--so-color-on-stage-action, var(--so-color-brand-strong));
		--so-surface-ink-hover: color-mix(in srgb, var(--so-color-stage-action, var(--so-color-on-brand)) 88%, var(--so-color-stage, var(--so-color-brand)));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 60%, transparent);
	}
	.so-header {
		position: relative;
		z-index: 40;
		background: var(--header-ground);
		color: var(--header-ink);
		border-block-end: 1px solid var(--header-line);
	}
	.so-header--sticky {
		position: sticky;
		top: calc(var(--so-header-notice, 0px) * -1);
	}

	/* The notice: a slim dark bar above the row, aligned to the same edges as the row below. */
	.so-header__notice {
		--so-surface-ink: var(--so-color-on-inverse);
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 52%, transparent);
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		column-gap: var(--so-space-sm);
		padding-block: var(--so-space-xs);
		padding-inline: max(var(--so-container-gutter), calc((100% - var(--so-container-content)) / 2));
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
	}
	:where(.so-header--surface-inverse) .so-header__notice {
		background: color-mix(in srgb, var(--so-color-on-inverse) 9%, var(--so-color-inverse));
	}
	:where(.so-header__notice) :global(.so-header__notice-link) {
		color: inherit;
		font-weight: var(--so-text-button-weight);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	.so-header__inner {
		display: flex;
		align-items: center;
		gap: var(--so-space-md);
		min-height: 4rem;
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		/* A little room above and below, so a row of links that wraps to a second line still clears the bar's edges. */
		padding-block: var(--so-space-xs);
		padding-inline: var(--so-container-gutter);
	}

	/* The brand: the logo and the name, one link home. */
	.so-header__brand {
		display: inline-flex;
		align-items: center;
		gap: var(--so-space-sm);
		min-width: 2.75rem;
		min-height: 2.75rem;
		margin-inline-end: auto;
		color: inherit;
		text-decoration: none;
	}
	/* Until the site has a logo, the name's first letter stands as its mark. */
	.so-header__mark {
		display: grid;
		place-items: center;
		flex: none;
		width: 1.75rem;
		height: 1.75rem;
		border-radius: var(--so-radius-sm);
		font-size: var(--so-text-small-size);
		line-height: 1;
		font-weight: var(--so-text-h3-weight);
		text-transform: uppercase;
	}
	.so-header__mark {
		background: var(--so-surface-ink, var(--so-color-brand));
		color: var(--so-surface-ink-text, var(--so-color-on-brand));
	}
	.so-header__name {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		overflow: hidden;
		min-width: 0;
		font-family: var(--so-text-h1-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
	}
	:where(.so-header__brand) :global(.so-header__logo) {
		width: auto;
		height: 2rem;
		max-width: min(12rem, 100%);
		max-height: 2.5rem;
		object-fit: contain;
	}
	:where(.so-header__brand:has(.so-header__name)) :global(.so-header__logo) {
		max-width: min(12rem, 42%);
	}
	:where(.so-header__brand--small) :global(.so-header__logo) {
		height: 1.5rem;
	}
	:where(.so-header__brand--large) :global(.so-header__logo) {
		height: 2.5rem;
	}

	/* Links: quiet at rest, the ground's own ink under the pointer, a soft tint for the page you are on. */
	.so-header__list,
	.so-header__sub {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	:where(.so-header__nav) :global(.so-header__link) {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		padding-inline: var(--so-space-sm);
		border-radius: var(--so-radius-sm);
		background: var(--so-btn-bg, none);
		color: color-mix(in srgb, currentColor 84%, transparent);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-button-weight);
		letter-spacing: var(--so-text-small-tracking);
		text-decoration: none;
		transition: color 150ms cubic-bezier(0.2, 0, 0, 1), background-color 150ms cubic-bezier(0.2, 0, 0, 1);
	}
	@media (hover: hover) {
		/* design-lint-allow selector-weight: has to outweigh the base stylesheet's .so-plain-link:hover underline */
		:where(.so-header__nav) :global(.so-header__link.so-plain-link:hover) {
			text-decoration: none;
		}
		:where(.so-header__nav) :global(.so-header__link:where(:hover))  {
			background: color-mix(in srgb, currentColor 7%, transparent);
			color: inherit;
		}
	}
	/* The current page: the link in full ink, underlined in the brand colour (a selected state), so it does not rely on
	   the faint fill alone. */
	:where(.so-header__nav) :global(.so-header__link:where([aria-current='page'])) {
		--so-btn-bg: color-mix(in srgb, currentColor 8%, transparent);
		background: var(--so-btn-bg);
		color: var(--header-ink);
		text-decoration: underline 2px var(--so-surface-ink, var(--so-color-brand));
		text-underline-offset: 0.45em;
	}
	/* A parent link whose current page is inside its submenu is marked too, a little quieter. */
	:where(.so-header__item--current) > :global(.so-header__link:where(:not([aria-current]))) {
		color: inherit;
	}

	/* Submenus: a button beside the link opens a compact panel. */
	.so-header__group {
		position: relative;
		display: flex;
		align-items: center;
	}
	.so-header__sub-toggle {
		display: inline-grid;
		place-items: center;
		width: 2.75rem;
		min-height: 2.75rem;
		padding: 0;
		border: 0;
		border-radius: var(--so-radius-sm);
		background: none;
		color: color-mix(in srgb, currentColor 84%, transparent);
		cursor: pointer;
	}
	.so-header__sub-heading {
		display: inline-flex;
		align-items: center;
		gap: var(--so-space-sm);
		width: auto;
		padding-inline: var(--so-space-sm);
		font: inherit;
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-button-weight);
		text-align: start;
		overflow-wrap: anywhere;
	}
	.so-header__sub-toggle:where([hidden]) {
		display: none;
	}
	@media (hover: hover) {
		.so-header__sub-toggle:where(:hover) {
			background: color-mix(in srgb, currentColor 7%, transparent);
			color: inherit;
		}
	}
	.so-header__chevron {
		flex: none;
		width: 0.5em;
		height: 0.5em;
		border: 0 solid currentColor;
		direction: ltr;
		border-inline-end-width: 1.5px;
		border-block-end-width: 1.5px;
		transform: translateY(-0.14em) rotate(45deg);
	}
	:where(.so-header__sub-toggle[aria-expanded='true']) .so-header__chevron {
		transform: translateY(0.14em) rotate(225deg);
	}
	@media (prefers-reduced-motion: no-preference) {
		.so-header__chevron {
			transition: transform 150ms cubic-bezier(0.2, 0, 0, 1);
		}
	}
	.so-header__sub {
		min-width: 14rem;
		padding: var(--so-space-xs);
		background: var(--so-color-surface);
		color: var(--so-color-text);
		border: 1px solid var(--so-color-border);
		border-radius: var(--so-radius-md);
		box-shadow: var(--so-shadow-md);
	}
	.so-header__sub :where(.so-header__item) {
		display: block;
	}
	:where(.so-header__sub) :global(.so-header__link) {
		display: flex;
		width: 100%;
		color: inherit;
		font-weight: var(--so-text-small-weight);
	}
	@media (hover: hover) {
		:where(.so-header__sub) :global(.so-header__link:where(:hover)) {
			background: color-mix(in srgb, currentColor 8%, transparent);
		}
	}
	:where(.so-header__sub) :global(.so-header__link:where([aria-current='page'])) {
		background: color-mix(in srgb, currentColor 8%, transparent);
		color: inherit;
		font-weight: var(--so-text-button-weight);
	}

	/* Search: one control with the shortcut inside it. */
	.so-header__search {
		display: inline-flex;
		align-items: center;
		gap: var(--so-space-xs);
		min-height: 2.75rem;
		padding-inline: var(--so-space-sm);
		/* A control's boundary drawn from the header's full ink, not the search's muted label colour, so it clears 3:1 on
		   every ground at rest, hovered and current (WCAG 1.4.11). */
		border: 1px solid color-mix(in srgb, var(--header-ink) 55%, transparent);
		border-radius: var(--so-radius-sm);
		background: color-mix(in srgb, currentColor 3%, transparent);
		color: color-mix(in srgb, currentColor 84%, transparent);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-button-weight);
		text-decoration: none;
		transition: color 150ms cubic-bezier(0.2, 0, 0, 1), border-color 150ms cubic-bezier(0.2, 0, 0, 1);
	}
	@media (hover: hover) {
		.so-header__search:where(:hover) {
			border-color: color-mix(in srgb, var(--header-ink) 75%, transparent);
			color: inherit;
		}
	}
	.so-header__search:where([aria-current='page']) {
		color: inherit;
		border-color: color-mix(in srgb, var(--header-ink) 75%, transparent);
	}
	.so-header__search-icon {
		flex: none;
	}
	.so-header__kbd {
		margin-inline-start: var(--so-space-sm);
		padding: 0 var(--so-space-xs);
		border: 1px solid var(--header-line);
		border-radius: var(--so-radius-sm);
		font-family: var(--so-font-mono, ui-monospace, monospace);
		font-size: var(--so-text-small-size);
		line-height: 1.4;
		font-weight: var(--so-text-small-weight);
	}

	/* The action: a compact version of the theme's button. */
	:where(.so-header__nav) :global(.so-header__cta) {
		min-height: 2.75rem;
		min-width: 0;
		overflow-wrap: anywhere;
	}

	/* The phone menu's button is one control; without styles of its own the disclosure is hidden. */
	/* The button keeps its width and its word: a long site name wraps beside it instead. */
	.so-header__menu {
		display: block;
		flex: none;
	}
	.so-header__toggle {
		display: inline-flex;
		white-space: nowrap;
		align-items: center;
		gap: var(--so-space-xs);
		min-height: 2.75rem;
		padding-inline: var(--so-space-md);
		border: 1px solid var(--so-surface-ink-secondary-edge, var(--so-color-button-secondary-edge, color-mix(in srgb, currentColor 52%, transparent)));
		border-radius: var(--so-radius-button);
		background: var(--so-color-surface);
		color: var(--so-color-text);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-button-weight);
		cursor: pointer;
		user-select: none;
	}
	:where(.so-header--surface-inverse, .so-header--surface-stage) .so-header__toggle {
		background: none;
		color: inherit;
	}
	:where(.so-header__menu[open]) > .so-header__toggle {
		background: color-mix(in srgb, currentColor 8%, transparent);
	}
	:where(:is(.so-header--surface-inverse, .so-header--surface-stage) .so-header__menu[open]) > .so-header__toggle {
		background: color-mix(in srgb, currentColor 10%, transparent);
	}
	.so-header__bars {
		position: relative;
		width: 0.875em;
		height: 0.875em;
	}
	.so-header__bars::before,
	.so-header__bars::after {
		content: '';
		position: absolute;
		inset-inline: 0;
		inset-block-start: 0.25em;
		border-block-start: 1.5px solid currentColor;
	}
	@media (prefers-reduced-motion: no-preference) {
		.so-header__bars::before,
		.so-header__bars::after {
			transition: transform 150ms cubic-bezier(0.2, 0, 0, 1), inset-block-start 150ms cubic-bezier(0.2, 0, 0, 1);
		}
	}
	.so-header__bars::after {
		inset-block-start: 0.625em;
	}
	:where(.so-header__menu[open]) .so-header__bars::before {
		inset-block-start: 0.4375em;
		transform: rotate(45deg);
	}
	:where(.so-header__menu[open]) .so-header__bars::after {
		inset-block-start: 0.4375em;
		transform: rotate(-45deg);
	}

	/* A linked notice keeps its target even when it wraps to its own line. */
	.so-header__notice:where(:has(:global(.so-header__notice-link))) {
		align-items: center;
		padding-block: 0;
	}
	:where(.so-header__notice) :global(.so-header__notice-link) {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
	}
	@media (max-width: 767.98px) {
		.so-header__notice:where(:has(:global(.so-header__notice-link))) {
			padding-block-start: var(--so-space-xs);
		}
	}
	@media (max-width: 479.98px) {
		.so-header__inner {
			gap: var(--so-space-xs);
		}
		.so-header__brand {
			gap: var(--so-space-xs);
		}
		.so-header__toggle {
			padding-inline: var(--so-space-sm);
		}
	}

	/* Below 1024px: the navigation is a panel under the bar, shown while the menu is open. */
	@media (max-width: 1023.98px) {
		.so-header__nav {
			display: none;
			position: absolute;
			inset-inline: 0;
			inset-block-start: 100%;
			max-height: var(--header-room, calc(100dvh - 4rem - var(--so-header-notice, 0px)));
			overscroll-behavior: contain;
			overflow-y: auto;
			padding: var(--so-space-sm) var(--so-container-gutter) var(--so-space-lg);
			background: var(--header-ground);
			border-block-end: 1px solid var(--header-line);
			/* A dim over the page below the open panel, so nothing under it reads as part of the menu; clipped at the
			   panel's top, so the bar stays clear. */
			box-shadow: var(--so-shadow-md), 0 0 0 100vmax color-mix(in srgb, var(--so-color-inverse) 32%, transparent);
			clip-path: inset(0 -100vmax -100vmax);
		}
		/* Keep a focused link visible between the viewport changing and the disclosure catching up. */
		.so-header__nav:where(:focus-within),
		:where(.so-header__menu[open]) ~ .so-header__nav {
			display: block;
		}
		.so-header__list { display: flex; flex-direction: column; }
		.so-header__item,
		.so-header__sub :where(.so-header__item) {
			display: block;
		}
		.so-header__item:where(.so-header__list > * + *) {
			border-block-start: 1px solid var(--header-line);
		}
		:where(.so-header__nav) :global(.so-header__link) {
			display: flex;
			width: 100%;
			min-height: 3rem;
			padding-inline: 0;
			border-radius: 0;
			background: none;
			color: inherit;
			font-size: var(--so-text-body-size);
		}
		:where(.so-header__nav) :global(.so-header__link:where([aria-current='page'])) {
			--so-btn-bg: transparent;
			background: var(--so-btn-bg);
			font-weight: var(--so-text-h3-weight);
			text-decoration: underline;
			text-underline-offset: 0.25em;
		}
		.so-header__group {
			display: grid;
			grid-template-columns: minmax(0, 1fr) auto;
		}
		.so-header__sub-toggle {
			width: 3rem;
			min-height: 3rem;
			margin: 0;
			border-radius: var(--so-radius-md);
		}
		.so-header__sub-heading {
			grid-column: 1 / -1;
			width: 100%;
			justify-content: space-between;
			padding-inline: 0 var(--so-space-md);
			color: inherit;
			font-size: var(--so-text-body-size);
		}
		.so-header__sub {
			grid-column: 1 / -1;
			min-width: 0;
			margin-block-start: var(--so-space-xs);
			margin-block-end: var(--so-space-xs);
			padding: 0;
			padding-inline-start: var(--so-space-md);
			border: 0;
			border-radius: 0;
			background: none;
			color: inherit;
			box-shadow: none;
		}
		:where(.so-header__sub) :global(.so-header__link) {
			min-height: 2.75rem;
			color: color-mix(in srgb, currentColor 84%, transparent);
			font-size: var(--so-text-small-size);
		}
		:where(.so-header__sub) :global(.so-header__link:where([aria-current='page'])) {
			background: none;
			color: inherit;
		}
		.so-header__search {
			display: flex;
			width: 100%;
			min-height: 3rem;
			margin-block-start: var(--so-space-md);
			padding-inline: var(--so-space-md);
			border-radius: var(--so-radius-button);
			background: var(--so-color-surface);
			color: var(--so-color-text);
		}
		:where(.so-header--surface-inverse, .so-header--surface-stage) .so-header__search {
			background: none;
			color: inherit;
		}
		.so-header__kbd {
			display: none;
		}
		:where(.so-header__nav) :global(.so-header__cta) {
			display: flex;
			width: 100%;
			min-height: 3rem;
			margin-block-start: var(--so-space-md);
		}
		:where(.so-header__search) + :global(.so-header__cta) {
			margin-block-start: var(--so-space-sm);
		}
		/* No script: a submenu lies open under its link. */
		.so-header__sub:where(.so-header__sub-toggle[hidden] ~ *) {
			display: block;
		}
	}

	/*
	 * Four more ways for the links to open below 1024px. Each takes the screen under the bar (the sheet, its foot), keeps
	 * its links in their order, and ends on the action, filled, where a thumb rests.
	 */
	@media (max-width: 1023.98px) {
		.so-header__nav:where(:is(.so-header--menu-board, .so-header--menu-words, .so-header--menu-picker) *) {
			/* A little past the foot of the screen, so no line of the page shows under it. */
			height: calc(var(--header-room, 100dvh - 4rem - var(--so-header-notice, 0px)) + var(--so-space-xs));
			max-height: none;
			padding-block: var(--so-space-lg) calc(max(var(--so-space-lg), env(safe-area-inset-bottom, 0px)) + var(--so-space-xs));
			border: 0;
			box-shadow: none;
		}
		:where(:is(.so-header--menu-board, .so-header--menu-words, .so-header--menu-sheet, .so-header--menu-picker) .so-header__menu[open]) ~ .so-header__nav {
			display: flex;
			flex-direction: column;
		}
		.so-header__item:where(:is(.so-header--menu-board, .so-header--menu-words, .so-header--menu-sheet, .so-header--menu-picker) .so-header__list > * + *) {
			border: 0;
		}
		:where(:is(.so-header--menu-board, .so-header--menu-words, .so-header--menu-sheet, .so-header--menu-picker) .so-header__nav) :global(.so-header__link) {
			overflow-wrap: anywhere;
		}
		/* The action is filled here whatever it is in the row: nothing beside it competes. */
		:where(:is(.so-header--menu-board, .so-header--menu-words, .so-header--menu-sheet, .so-header--menu-picker) .so-header__nav) :global(.so-header__cta) {
			flex: none;
			min-height: 3.5rem;
			margin-block-start: auto;
			--so-btn-bg: var(--so-surface-ink, var(--so-color-brand));
			--so-btn-fg: var(--so-surface-ink-text, var(--so-color-on-brand));
			border-color: var(--so-btn-bg);
			background: var(--so-btn-bg);
			color: var(--so-btn-fg);
			font-size: var(--so-text-body-size);
			white-space: normal;
		}
		.so-header__search:where(:is(.so-header--menu-board, .so-header--menu-words, .so-header--menu-sheet, .so-header--menu-picker) *) {
			flex: none;
			margin-block: var(--so-space-md);
		}

		/* A card and a sheet both sit on a light surface, even under a stage header. */
		.so-header__nav:where(:is(.so-header--menu-board, .so-header--menu-sheet) *) {
			--header-ink: var(--so-color-text);
			--header-line: var(--so-color-border);
			--so-surface-ink: initial;
			--so-surface-ink-text: initial;
			--so-surface-ink-hover: initial;
			--so-surface-ink-secondary: initial;
			--so-surface-ink-secondary-edge: initial;
		}
		.so-header__sub-heading:where(:is(.so-header--menu-board, .so-header--menu-sheet) *) {
			min-height: 3.75rem;
			padding-inline: var(--so-space-md);
			font-family: var(--so-text-h3-family);
			font-size: var(--so-text-h3-size);
			font-weight: var(--so-text-h3-weight);
		}

		/* A board: the links are its cards, two to a row, and the one you are on is the card in hand. */
		.so-header__nav:where(.so-header--menu-board *) {
			background: var(--so-color-surface-alt);
			color: var(--so-color-text);
		}
		.so-header__list:where(.so-header--menu-board *) {
			display: grid;
			grid-template-columns: repeat(auto-fill, minmax(min(100%, 8rem), 1fr));
			gap: var(--so-space-sm);
			padding-block-end: var(--so-space-lg);
		}
		.so-header__item:where(.so-header--menu-board .so-header__list > *) {
			border-radius: var(--so-radius-md);
			background: var(--so-color-surface);
			box-shadow: var(--so-shadow-sm);
		}
		.so-header__group:where(.so-header--menu-board *) {
			grid-column: 1 / -1;
		}
		:where(.so-header--menu-board .so-header__list > .so-header__item) > :global(.so-header__link) {
			align-items: flex-end;
			min-height: clamp(6.5rem, 15dvh, 9.5rem);
			padding: var(--so-space-md);
			border-radius: inherit;
			font-family: var(--so-text-display-family);
			font-size: var(--so-text-h3-size);
			font-weight: var(--so-text-h3-weight);
			line-height: var(--so-text-h3-line-height);
			letter-spacing: var(--so-text-h3-tracking);
		}
		:where(.so-header--menu-board .so-header__list > .so-header__item) > :global(.so-header__link:where([aria-current='page'])) {
			--so-btn-bg: var(--so-color-brand);
			background: var(--so-btn-bg);
			color: var(--so-color-on-brand);
			text-decoration: none;
		}
		:where(.so-header--menu-board .so-header__list > .so-header__group) > :global(.so-header__link) {
			min-height: 4.5rem;
		}
		.so-header__sub-toggle:where(.so-header--menu-board *) {
			align-self: center;
			margin-inline-end: var(--so-space-xs);
		}

		/* Running text: the links follow one another as words do, large, and the page you are on is the word selected. */
		.so-header__list:where(.so-header--menu-words *) {
			flex-flow: row wrap;
			align-items: baseline;
			gap: var(--so-space-2xs) var(--so-space-lg);
			padding-block-end: var(--so-space-lg);
		}
		.so-header__item:where(.so-header--menu-words .so-header__list > *) {
			max-width: 100%;
		}
		.so-header__group:where(.so-header--menu-words *) {
			flex: 1 0 100%;
			grid-template-columns: minmax(0, auto) auto 1fr;
			align-items: center;
		}
		.so-header__sub-heading:where(.so-header--menu-words *),
		:where(.so-header--menu-words .so-header__list > .so-header__item) > :global(.so-header__link) {
			display: inline-block;
			width: auto;
			min-height: 0;
			padding-block: var(--so-space-xs);
			font-family: var(--so-text-h1-family);
			font-size: var(--so-text-h1-size);
			font-weight: var(--so-text-h1-weight);
			line-height: var(--so-text-h1-line-height);
			letter-spacing: var(--so-text-h1-tracking);
			text-decoration: underline;
			text-decoration-thickness: 0.06em;
			text-underline-offset: 0.16em;
		}
		:where(.so-header--menu-words .so-header__list > .so-header__item) > :global(.so-header__link:where([aria-current='page'])) {
			margin-inline: calc(-1 * var(--so-space-xs));
			padding-inline: var(--so-space-xs);
			--so-btn-bg: var(--header-ink);
			background: var(--so-btn-bg);
			color: var(--header-ground);
			text-decoration: none;
		}

		.so-header__sub-heading:where(.so-header--menu-words *) {
			display: flex;
			justify-content: flex-start;
			text-decoration: none;
		}

		/* A sheet: it comes up from the foot of the screen as an app's own does, its last row by the thumb. */
		.so-header__brand:where(.so-header--menu-sheet *),
		.so-header__menu:where(.so-header--menu-sheet *) {
			position: relative;
			z-index: 1;
		}
		.so-header__nav:where(.so-header--menu-sheet *) {
			position: fixed;
			inset-block: auto 0;
			width: min(100%, 34rem);
			max-height: min(82dvh, var(--header-room, 100dvh - 4rem));
			margin-inline: auto;
			padding: var(--so-space-lg) var(--so-container-gutter) max(var(--so-space-lg), env(safe-area-inset-bottom, 0px));
			border: 0;
			border-start-start-radius: calc(var(--so-radius-md) * 1.5);
			border-start-end-radius: calc(var(--so-radius-md) * 1.5);
			background: var(--so-color-background);
			color: var(--so-color-text);
			box-shadow: 0 0 0 100vmax color-mix(in srgb, var(--so-color-inverse) 64%, transparent);
			clip-path: none;
			overscroll-behavior: contain;
		}
		.so-header__list:where(.so-header--menu-sheet *) {
			flex: none;
			margin-block-end: var(--so-space-md);
			border-radius: var(--so-radius-md);
			background: var(--so-color-surface);
			overflow: clip;
		}
		.so-header__item:where(.so-header--menu-sheet .so-header__list > * + *) {
			border-block-start: 1px solid var(--so-color-border);
		}
		:where(.so-header--menu-sheet .so-header__list > .so-header__item) > :global(.so-header__link) {
			justify-content: space-between;
			gap: var(--so-space-md);
			min-height: 3.75rem;
			padding: var(--so-space-sm) var(--so-space-md);
			font-family: var(--so-text-h3-family);
			font-size: var(--so-text-h3-size);
			font-weight: var(--so-text-h3-weight);
			outline-offset: -3px;
		}
		/* Each row points on; the one you are on is ticked instead. */
		:where(.so-header--menu-sheet .so-header__list > .so-header__item:not(.so-header__group)) > :global(.so-header__link)::after {
			content: '';
			flex: none;
			width: 0.45em;
			height: 0.45em;
			border: 0 solid var(--so-color-muted);
			border-block-start-width: 2px;
			border-inline-end-width: 2px;
			transform: rotate(45deg);
		}
		:where(.so-header--menu-sheet .so-header__list > .so-header__item:not(.so-header__group)) > :global(.so-header__link:where(:dir(rtl)))::after {
			transform: rotate(-45deg);
		}
		:where(.so-header--menu-sheet .so-header__list > .so-header__item) > :global(.so-header__link:where([aria-current='page'])) {
			--so-btn-bg: var(--so-color-brand);
			background: var(--so-btn-bg);
			color: var(--so-color-on-brand);
			text-decoration: none;
		}
		:where(.so-header--menu-sheet .so-header__list > .so-header__item:not(.so-header__group)) > :global(.so-header__link:where([aria-current='page']))::after {
			width: 0.4em;
			height: 0.75em;
			border-color: currentColor;
			border-block-width: 0 2.5px;
			border-inline-end-width: 2.5px;
			transform: translateY(-0.1em) rotate(45deg);
		}
		:where(.so-header--menu-sheet .so-header__list > .so-header__item:not(.so-header__group)) > :global(.so-header__link:where([aria-current='page']:dir(rtl)))::after {
			/* A tick is not mirrored: the same shape from the other two edges. */
			width: 0.75em;
			height: 0.4em;
			transform: translateY(-0.1em) rotate(-45deg);
		}
		.so-header__sub:where(.so-header--menu-sheet *) {
			padding-inline: var(--so-space-lg) var(--so-space-md);
		}
		:where(.so-header--menu-sheet .so-header__list > .so-header__item) > :global(.so-header__link:where([aria-current='page']:focus-visible)) {
			outline-color: var(--so-color-on-brand);
		}
		.so-header__sub-toggle:where(.so-header--menu-sheet *) {
			align-self: center;
			outline-offset: -4px;
		}

		/* A picker: names down one edge with a place kept before them for the mark, as a command's own list has. */
		.so-header__list:where(.so-header--menu-picker *) {
			margin-block: auto;
			padding-block: var(--so-space-md);
		}
		.so-header__sub-heading:where(.so-header--menu-picker *),
		:where(.so-header--menu-picker .so-header__list) :global(.so-header__link) {
			display: grid;
			grid-template-columns: 2ch minmax(0, 1fr);
			align-items: center;
			min-height: 3.75rem;
			padding-block: var(--so-space-xs);
			font-family: var(--so-font-mono, ui-monospace, monospace);
			font-size: calc(var(--so-text-lead-size) * 1.15);
		}
		:where(.so-header--menu-picker .so-header__list) :global(.so-header__link)::before {
			content: '';
			width: 0.55em;
			height: 1.15em;
		}
		:where(.so-header--menu-picker .so-header__list) :global(.so-header__link:where([aria-current='page'], :focus-visible, :active))::before {
			background: var(--so-surface-link, var(--so-surface-ink, var(--so-color-brand)));
		}
		@media (hover: hover) {
			:where(.so-header--menu-picker .so-header__list) :global(.so-header__link:where(:hover))::before {
				background: var(--so-surface-link, var(--so-surface-ink, var(--so-color-brand)));
			}
		}
		:where(.so-header--menu-picker .so-header__list) :global(.so-header__link:where([aria-current='page'])) {
			color: var(--so-surface-link, var(--so-surface-ink, var(--so-color-brand)));
		}
		.so-header__sub-heading:where(.so-header--menu-picker *) {
			display: flex;
			padding-inline-start: 2ch;
		}
		.so-header__group:where(.so-header--menu-picker *) {
			align-items: center;
		}
		.so-header__sub:where(.so-header--menu-picker *) {
			padding-inline-start: 2ch;
		}
	}

	/* From 1024px: the row. The navigation's parts are the row's own items; whatever Studio's script puts before
	   the menu button (the colour switch, the cart) goes to the end. */
	@media (min-width: 1024px) {
		.so-header__menu {
			display: none;
		}
		/* The name has at most two lines. Preserve the full name for screen readers. */
		.so-header__brand {
			max-width: 20rem;
		}
		.so-header__nav {
			display: contents;
		}
		.so-header__list {
			display: flex;
			margin-inline-start: var(--so-space-md);
			flex: 1;
			flex-wrap: wrap;
			align-items: center;
			gap: var(--so-space-2xs);
		}
		:where(.so-header__inner) > :global(:not(.so-header__brand, .so-header__menu, .so-header__nav)) {
			order: 3;
		}
		/* The panel is a light surface even under a dark bar, so focus and the current mark go back to the theme's own. */
		.so-header__sub {
			--header-ink: var(--so-color-text);
			--so-surface-ink: initial;
			--so-surface-ink-secondary: initial;
			--so-surface-ink-secondary-edge: initial;
			position: absolute;
			inset-inline-start: 0;
			inset-block-start: calc(100% + var(--so-space-md));
			width: max-content;
			max-width: min(21rem, calc(100vw - 2 * var(--so-container-gutter)));
			max-height: calc(var(--header-room, 80dvh) - var(--so-space-lg));
			transform: translateX(var(--header-shift, 0px));
			overflow-y: auto;
			overscroll-behavior: contain;
			z-index: 2;
		}
		/* The wide menu folds on demand or when the row runs out of room. Each submenu opens in place so
		   the entire list scrolls as one, including on a short landscape display. */
		:where(.so-header[data-compact]) .so-header__menu {
			display: block;
		}
		:where(.so-header[data-compact]) .so-header__nav {
			display: none;
			position: absolute;
			inset-block-start: 100%;
			inset-inline-end: max(var(--so-container-gutter), calc((100% - var(--so-container-content)) / 2));
			width: min(26rem, calc(100% - 2 * var(--so-container-gutter)));
			max-height: var(--header-room, 80dvh);
			overflow-y: auto;
			overscroll-behavior: contain;
			padding: var(--so-space-md);
			gap: var(--so-space-sm);
			background: var(--header-ground);
			border: 1px solid var(--header-line);
			border-radius: var(--so-radius-md);
			box-shadow: var(--so-shadow-md);
		}
		:where(.so-header[data-compact]) .so-header__nav:where(:focus-within),
		:where(.so-header[data-compact] .so-header__menu[open]) ~ .so-header__nav {
			display: grid;
			grid-template-columns: minmax(0, 1fr);
		}
		:where(.so-header[data-compact]) .so-header__list {
			display: block;
			margin: 0;
		}
		:where(.so-header[data-compact]) .so-header__group {
			display: grid;
			grid-template-columns: minmax(0, 1fr) auto;
		}
		:where(.so-header[data-compact]) .so-header__sub-heading {
			grid-column: 1 / -1;
			justify-content: space-between;
		}
		:where(.so-header[data-compact]) :global(.so-header__link) {
			display: flex;
			width: 100%;
		}
		:where(.so-header[data-compact]) .so-header__sub {
			grid-column: 1 / -1;
			position: static;
			width: auto;
			min-width: 0;
			max-width: none;
			max-height: none;
			box-shadow: none;
			overflow: visible;
			transform: none;
		}
		:where(.so-header[data-compact]) .so-header__kbd {
			margin-inline-start: auto;
		}
	}
	@media (forced-colors: active) {
		:where(.so-header__nav) :global(.so-header__link:where([aria-current='page'])) {
			text-decoration: underline;
		}
	}

	/*
	 * Search over the page (Search layout). Where it sits is measured from the header as it stands (placeFinder): how
	 * far down, in from either side, and how much of the window is left under it above an on-screen keyboard. The page
	 * behind is dimmed from the header down, so the header it hangs from stays clear.
	 */
	.so-header__finder {
		position: fixed;
		inset-block: var(--so-find-top, 0px) auto;
		inset-inline: 0;
		box-sizing: border-box;
		inline-size: auto;
		max-inline-size: none;
		block-size: auto;
		max-block-size: var(--so-find-height, 100dvh);
		margin: 0;
		padding: 0;
		overflow: hidden;
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		font-weight: var(--so-text-body-weight);
		line-height: var(--so-text-body-line-height);
		letter-spacing: var(--so-text-body-tracking);
		text-align: start;
		text-transform: none;
		white-space: normal;
	}
	.so-header__finder:where([open]) {
		display: flex;
		flex-direction: column;
	}
	.so-header__finder::backdrop {
		background: linear-gradient(to bottom, transparent var(--so-find-edge, 0px), color-mix(in srgb, var(--so-color-inverse) 45%, transparent) 0);
	}
	.so-header__finder:where(.so-header__finder--quick) {
		inline-size: min(36rem, 100% - 2rem);
		max-block-size: min(40rem, var(--so-find-height, 100dvh) - 1rem);
		margin-inline: auto;
	}
	/* The page beside it stays readable, so it is dimmed less. */
	.so-header__finder:where(.so-header__finder--side) {
		inline-size: min(26rem, 100% - 3rem);
		block-size: var(--so-find-height, 100dvh);
		border-radius: 0;
	}
	.so-header__finder:where(.so-header__finder--side)::backdrop {
		background: color-mix(in srgb, var(--so-color-inverse) 20%, transparent);
	}
	.so-header__finder:where(.so-header__finder--left) {
		inset-inline: 0 auto;
	}
	.so-header__finder:where(.so-header__finder--right) {
		inset-inline: auto 0;
	}
	.so-header__finder:where(.so-header__finder--top) {
		inset-inline: var(--so-find-start, 0px) var(--so-find-end, 0px);
		border-start-start-radius: 0;
		border-start-end-radius: 0;
	}
	.so-header__finder-form {
		display: flex;
		flex: none;
		align-items: center;
		gap: var(--so-space-xs);
		padding: var(--so-space-md);
	}
	.so-header__finder-body {
		flex: 0 1 auto;
		min-block-size: 0;
		padding: 0 var(--so-space-md) var(--so-space-md);
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	/* In the navigation's place, the box stands in the middle of the row it replaces. */
	.so-header__finder-form:where(.so-header__finder--cover *) {
		min-block-size: var(--so-find-row, 0px);
		padding-block: var(--so-space-xs);
	}
	.so-header__finder-field {
		display: flex;
		flex: 1 1 auto;
		align-items: center;
		gap: var(--so-space-xs);
		min-inline-size: 0;
		padding-inline: var(--so-space-sm);
		border: 1px solid color-mix(in srgb, var(--so-color-text) 55%, var(--so-color-border));
		border-radius: var(--so-radius-md);
		background: var(--so-color-surface);
		color: var(--so-color-text);
	}
	.so-header__finder-field:where(:focus-within) {
		outline: 2px solid var(--so-color-focus);
		outline-offset: 2px;
	}
	.so-header__finder-icon {
		flex: none;
		inline-size: 1.25rem;
		block-size: 1.25rem;
	}
	.so-header__finder-input {
		flex: 1 1 auto;
		min-inline-size: 0;
		min-block-size: 2.75rem;
		margin: 0;
		padding: 0;
		border: 0;
		outline: 0;
		appearance: none;
		background: transparent;
		color: inherit;
		font: inherit;
		/* design-lint-allow literal-font-size: a phone zooms the page into a field set smaller than 16px */
		font-size: max(1rem, 16px, var(--so-text-body-size));
		letter-spacing: inherit;
	}
	.so-header__finder-input::-webkit-search-cancel-button {
		display: none;
	}
	.so-header__finder-close {
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		inline-size: 2.75rem;
		block-size: 2.75rem;
		margin: 0;
		margin-inline-end: calc(-1 * var(--so-space-xs));
		padding: 0;
		border: 0;
		border-radius: var(--so-radius-sm);
		background: transparent;
		color: inherit;
		cursor: pointer;
	}
	.so-header__finder-status {
		margin: 0;
		color: var(--so-color-muted);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		overflow-wrap: anywhere;
	}
	.so-header__finder-results {
		margin: var(--so-space-xs) calc(-1 * var(--so-space-xs)) 0;
		padding: 0;
		list-style: none;
	}
	.so-header__finder-result {
		position: relative;
		padding: var(--so-space-xs);
		border-radius: var(--so-radius-sm);
	}
	.so-header__finder-link {
		color: inherit;
		font-weight: var(--so-text-button-weight);
		text-decoration: none;
		overflow-wrap: anywhere;
	}
	/* The whole match opens its page. */
	.so-header__finder-link::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
	}
	.so-header__finder-link:where(:focus-visible) {
		outline: 0;
	}
	.so-header__finder-link:where(:focus-visible)::after {
		outline: 2px solid var(--so-color-focus);
		outline-offset: -2px;
	}
	.so-header__finder-excerpt,
	.so-header__finder-address {
		margin: 0;
		color: var(--so-color-muted);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		overflow-wrap: anywhere;
	}
	.so-header__finder-excerpt {
		display: -webkit-box;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
	}
	.so-header__finder-mark {
		border-radius: calc(var(--so-radius-sm) / 2);
		background: var(--so-color-highlight, var(--so-color-surface-alt));
		color: var(--so-color-text);
	}
	/* Under the matches, not among them, so it stays in reach however many there are. */
	.so-header__finder-all {
		flex: none;
		margin: 0;
		padding: var(--so-space-sm) var(--so-space-md);
		border-block-start: 1px solid var(--so-color-border);
	}
	/* Across the top, the box and the matches keep to the page's own width. */
	.so-header__finder-form:where(.so-header__finder--top *),
	.so-header__finder-body:where(.so-header__finder--top *),
	.so-header__finder-all:where(.so-header__finder--top *) {
		box-sizing: border-box;
		inline-size: 100%;
		max-inline-size: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	@media (hover: hover) {
		.so-header__finder-close:where(:hover),
		.so-header__finder-result:where(:hover) {
			background: var(--so-color-surface-alt);
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.so-header__finder:where([open]) {
			animation: so-header-finder-in 200ms cubic-bezier(0.16, 1, 0.3, 1);
		}
		.so-header__finder:where(.so-header__finder--side[open]) {
			animation-name: so-header-finder-side;
		}
	}
	@keyframes so-header-finder-in {
		from {
			opacity: 0;
			translate: 0 -8px;
		}
	}
	@keyframes so-header-finder-side {
		from {
			opacity: 0;
			translate: var(--so-find-shift, 0px) 0;
		}
	}
	@media print {
		.so-header__finder:where([open]) {
			display: none;
		}
	}
</style>
