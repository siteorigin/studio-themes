<script>
	/**
	 * A single line for the name, links and enquiry. When it needs a second line,
	 * fold the links into a menu of ruled rows. A notice scrolls away above it.
	 *
	 * It keeps the behaviour Studio and the theme rely on. The phone menu is a native disclosure (.so-header__menu)
	 * whose open attribute is its only state, and choosing a link, Escape, or a press or focus outside the header closes
	 * it. Each link marked to show under the one above joins the submenu of the nearest top-level link before it; the
	 * submenu opens from the button beside its link, as the disclosure navigation pattern does, and before the script
	 * starts it opens under the pointer or focus (so-header--plain). The current page's link is marked (and a section's
	 * link on the pages under it, such as Journal on an essay), Cmd+K or Ctrl+K follows the search link, and a header
	 * that stays at the top publishes how far down it reaches (--so-header-offset), so links to a section land below it; Stick to top is the so-header--sticky class. The
	 * so-header classes are hooks: Studio's header script, the Light/Dark switch and Cart button it puts before the
	 * menu button in .so-header__inner, and the theme's print and scroll rules read them.
	 */
	import { onMount, tick, untrack } from 'svelte';
	import { afterNavigate, beforeNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { has } from '../runtime/util.js';
	import SoIcon from '../runtime/Icon.svelte';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';
	import { searchSite, searchWords } from '../runtime/site-search.js';
	import { fill, fillParts, visitorHome, visitorLanguage, visitorSearch, visitorText, visitorTextLang } from '../runtime/visitor-text.js';

	let {
		siteName = 'Site name',
		logo = { src: null, alt: '' },
		showSiteName = true,
		logoSize = 'medium',
		links = [],
		menuMode = 'auto',
		ctaLabel = '',
		ctaLink = null,
		ctaStyle = 'text',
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
		// Keep an unlinked heading for its submenu. If that heading is
		// cleared, bring the valid children up a level.
		return out.flatMap(({ item, children }) => {
			const usable = children.filter((child) => has(child.label) && (child.link?.href || so_editing));
			if (!has(item?.label)) return usable.map((child) => ({ item: child, children: [] }));
			return item.link?.href || usable.length || so_editing ? [{ item, children: usable }] : [];
		});
	});

	// Route IDs ("/about") do not depend on the base path the site is published under.
	const current = $derived(page.route.id);
	const route = (href) => (href.length > 1 && href.endsWith('/') ? href.slice(0, -1) : href);
	const isCurrent = (link) => !!link?.href?.startsWith('/') && !link.href.includes('#') && route(link.href) === current;
	// A link to a section (an index such as /journal/) stays marked on the pages under it (an essay, a project), as the
	// part of the site the visitor is in rather than the page itself: only while no link goes to the page itself, and
	// only the deepest such section, so one link is marked at a time.
	const isWithin = (link) => !!link?.href?.startsWith('/') && !link.href.includes('#') && route(link.href) !== '/' && !!current?.startsWith(`${route(link.href)}/`);
	const section = $derived.by(() => {
		const all = groups.flatMap(({ item, children }) => [item.link, ...children.map((c) => c.link)]);
		if (all.some(isCurrent)) return undefined;
		return all.filter(isWithin).map((link) => route(link.href)).sort((a, b) => b.length - a.length)[0];
	});
	const marked = (link) => (isCurrent(link) ? 'page' : section && isWithin(link) && route(link.href) === section ? 'true' : undefined);

	// The visible name, when there is one to show. Beside it the logo is decorative, so the brand is announced once; a
	// logo shown alone names the link by its own alternative text.
	const name = $derived(typeof siteName === 'string' ? siteName.trim() : '');
	const nameShown = $derived(!!name && (showSiteName || !logo?.src));
	const logoAlt = $derived(logo?.src && !logo.decorative && typeof logo.alt === 'string' ? logo.alt.trim() : '');

	// The notice's words show it, so clearing them removes it; its link follows once it has a label and somewhere to go.
	const noticeText = $derived(typeof notice === 'string' ? notice.trim() : '');
	const noticeLinked = $derived(!!noticeText && has(noticeLabel) && !!noticeLink?.href);
	// The action is left out on the page it leads to: a visitor already there is not asked to go there.
	const ctaShown = $derived(has(ctaLabel) && !!ctaLink?.href && !isCurrent(ctaLink));
	// A plain text link by default; a filled or outlined button where the owner chooses one.
	const ctaAppearance = $derived(ctaStyle === 'primary' ? 'primary' : ctaStyle === 'secondary' ? 'secondary' : 'text');
	// Only a header with links or an action has a menu: a button that opens nothing is left out.
	const hasMenu = $derived(groups.length > 0 || ctaShown);

	// The search link shows only while the site has a search page to lead to, and is marked as the current page there.
	const searchRoute = $derived(showSearch === true ? searchPage() : null);
	const onSearchPage = $derived(!!searchRoute && route(searchRoute) === current);

	// Before the fonts arrive, start a very long menu folded. A group with no page
	// needs the sheet's always-visible children when scripts never start.
	const estimate = $derived.by(() => {
		let width = (nameShown ? name.length * 11 : 0) + (logo?.src ? 170 : 0);
		for (const { item, children } of groups) width += item.label.length * 8 + (children.length ? 58 : 24);
		if (ctaShown) width += ctaLabel.length * 9 + 60;
		if (searchRoute) width += 84;
		return width;
	});
	let fits = $state(null);
	const compact = $derived(menuMode === 'always' || (fits === null
		? estimate > 1070 || groups.some(({ item }) => !item.link?.href)
		: !fits));
	const tablet = $derived(menuMode === 'tablet' || (fits === null && estimate > 640));

	// Read the unbroken row, then restore it before the browser paints. This includes
	// a Cart or colour switch Studio adds alongside the menu. A focused link or
	// an open sheet keeps its arrangement until its visitor leaves it.
	function measure(el, row) {
		const doc = el.ownerDocument;
		const win = doc.defaultView;
		if (menuMode === 'always' || win.matchMedia('(max-width: 767.98px)').matches) return;
		const active = doc.activeElement;
		if (menu && shown(menu) && (menu.open || active === toggle)) return;
		if (nav?.contains(active)) return;
		const available = row.getBoundingClientRect().width;
		if (!available) return;
		el.classList.add('so-header--measure');
		const needed = Math.max(row.scrollWidth, row.getBoundingClientRect().width);
		el.classList.remove('so-header--measure');
		fits = needed <= Math.ceil(available);
	}

	// Measure again as the site is edited and when fonts, media or the viewport change.
	$effect(() => {
		const el = header;
		const row = el?.querySelector('.so-header__inner');
		if (!row) return;
		const doc = el.ownerDocument;
		const win = doc.defaultView;
		const disclosure = menu;
		void menuMode;
		let frame = 0;
		const later = () => {
			win.cancelAnimationFrame(frame);
			frame = win.requestAnimationFrame(() => measure(el, row));
		};
		untrack(() => measure(el, row));
		const resized = new ResizeObserver(later);
		resized.observe(row);
		const brand = row.querySelector('.so-header__brand');
		if (brand) resized.observe(brand);
		const changes = new MutationObserver(later);
		changes.observe(row, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['src', 'class', 'hidden'] });
		changes.observe(doc.head, { childList: true, subtree: true, characterData: true });
		doc.fonts?.addEventListener('loadingdone', later);
		disclosure?.addEventListener('toggle', later);
		el.addEventListener('focusout', later);
		win.addEventListener('resize', later);
		return () => {
			resized.disconnect();
			changes.disconnect();
			doc.fonts?.removeEventListener('loadingdone', later);
			disclosure?.removeEventListener('toggle', later);
			el.removeEventListener('focusout', later);
			win.removeEventListener('resize', later);
			win.cancelAnimationFrame(frame);
		};
	});

	// Only the visible part of the masthead counts against the menu's height.
	// The notice may already have scrolled partway or entirely out of view.
	let expanded = $state(false);
	$effect(() => {
		const el = header;
		const disclosure = menu;
		const panel = openSub === null ? null : el?.querySelector(`[id="${subId(openSub)}"]`);
		if (!el || !(expanded || panel)) return;
		const doc = el.ownerDocument;
		const win = doc.defaultView;
		const place = () => {
			if (disclosure?.open && !shown(disclosure) && nav && shown(nav)) {
				if (doc.hasFocus() && nav.contains(doc.activeElement) && panel?.contains(doc.activeElement)) subToggle(openSub)?.focus({ preventScroll: true });
				chose();
				return;
			}
			const top = Math.max(0, el.getBoundingClientRect().bottom);
			el.style.setProperty('--menu-top', Math.ceil(top) + 'px');
			if (!panel || getComputedStyle(panel).position !== 'absolute') return;
			const box = panel.getBoundingClientRect();
			const available = doc.documentElement.clientWidth;
			const left = box.left - (parseFloat(panel.style.getPropertyValue('--menu-shift')) || 0);
			const start = Math.max(0, Math.min(left, available - box.width));
			panel.style.setProperty('--menu-shift', start - left + 'px');
		};
		place();
		const observer = new ResizeObserver(place);
		observer.observe(el);
		if (panel) observer.observe(panel);
		win.addEventListener('scroll', place, { passive: true });
		win.addEventListener('resize', place);
		return () => {
			observer.disconnect();
			win.removeEventListener('scroll', place);
			win.removeEventListener('resize', place);
			el.style.removeProperty('--menu-top');
			panel?.style.removeProperty('--menu-shift');
		};
	});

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
		expanded = !!menu?.open;
		if (!menu?.open || !nav?.contains(nav.ownerDocument.activeElement)) openSub = null;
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

	// With a long list WebKit can stop scrolling before it reaches the
	// focussed link. Reveal it inside the menu, leaving the page in place.
	function focusLink(link) {
		if (!link) return;
		link.focus({ preventScroll: true });
		link.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
	}

	/** The arrow keys open a submenu at its first or last link. */
	async function onSubToggleKeydown(event, id) {
		if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
		event.preventDefault();
		openSub = id;
		await tick();
		const links = subLinks(id);
		focusLink(links[event.key === 'ArrowUp' ? links.length - 1 : 0]);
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
			focusLink(items[next]);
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
		if (typing || !shown(link) || [...doc.querySelectorAll('dialog[open], [aria-modal="true"]')].some(shown)) return false;
		const box = onSearchPage ? [...doc.querySelectorAll('input[type="search"]')].find((el) => !el.matches(':disabled') && !el.closest('[inert]') && shown(el)) : null;
		event.preventDefault();
		if (box) box.focus();
		else link.click();
		return true;
	}

	// If a change of orientation hides the focussed link, stay at the
	// menu button instead of sending the keyboard back to the page start.
	function onNavFocusout(event) {
		if (event.relatedTarget || !toggle || !nav) return;
		const doc = nav.ownerDocument;
		doc.defaultView.requestAnimationFrame(() => {
			if (!nav || shown(nav) || !toggle || !shown(toggle)) return;
			if (doc.hasFocus() && doc.activeElement === doc.body) toggle.focus({ preventScroll: true });
		});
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

	// Measured again whenever the header changes size (the links wrap, the fonts load) or the window does, and when the
	// sticky setting changes its position without its size.
	$effect(() => {
		const el = header;
		if (!el) return;
		void sticky;
		const win = el.ownerDocument.defaultView;
		const update = () => publishOffset(el);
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
		const observer = new ResizeObserver(update);
		observer.observe(el, { box: 'border-box' });
		win.addEventListener('resize', resized);
		return () => {
			observer.disconnect();
			win.removeEventListener('resize', resized);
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

<header class={['so-header', `so-header--surface-${surface}`, sticky && 'so-header--sticky', compact && 'so-header--compact', tablet && 'so-header--tablet', !live && 'so-header--plain', so_o?.root, className]} id={so_id} data-search-ignore bind:this={header}>
	{#if noticeText}
		<div class="so-header__notice">
			<p class={['so-header__notice-text', so_o?.noticeText]}>
				<span data-so-text={so_text?.('notice')}>{noticeText}</span>
				{#if noticeLinked}
					<SoLink data-so-text={so_text?.('noticeLabel')} link={noticeLink} data-siteorigin-event={noticeLink.event} onclick={chose} class={['so-header__notice-link', so_o?.noticeLink]}>{noticeLabel}</SoLink>
				{/if}
			</p>
		</div>
	{/if}
	<div class={['so-header__inner', so_o?.container]}>
		<!-- Without a visible name or a logo's own words, the link is still named for screen readers. -->
		<a
			class={['so-header__brand', `so-header__brand--${logoSize}`]}
			href={resolve(home())}
			aria-label={nameShown || logoAlt || !logo?.src ? undefined : name || text().home}
			lang={nameShown || logoAlt || name ? undefined : textLang('home')}
		>
			{#if logo?.src}<SoImage image={nameShown ? { ...logo, decorative: true } : logo} eager class={['so-header__logo', so_o?.logo]} />{/if}
			{#if !name && !logo?.src}<span class="so-header__name" lang={textLang('home')}>{text().home}</span>{/if}
			{#if nameShown}<span data-so-text={so_text?.('siteName')} class={['so-header__name', so_o?.brand]}>{name}</span>{/if}
		</a>
		{#if searchRoute}
			<a class={['so-header__search', so_o?.search]} href={resolve(searchRoute)} aria-current={onSearchPage ? 'page' : undefined} aria-haspopup={live && searchOver ? 'dialog' : undefined} onclick={openFinder} bind:this={searchLink}>
				<span class="so-header__search-label" lang={textLang('searchLink')}>{text().searchLink}</span>
				<span class="so-header__search-mark" aria-hidden="true"><SoIcon name="search" /></span>
			</a>
		{/if}
		{#if hasMenu}
			<!-- The browser says whether the menu is expanded, so the button's name stays the same either way. -->
			<details class="so-header__menu" bind:this={menu} ontoggle={onMenuToggle}>
				<summary class={['so-header__toggle', so_o?.menuButton]} aria-controls="so-site-nav" bind:this={toggle}><span lang={textLang('menu')}>{text().menu}</span><span class="so-header__toggle-mark" aria-hidden="true"></span></summary>
			</details>
			<!-- Named by a hidden element rather than aria-label, so the name can be marked as English when it is. -->
			<nav id="so-site-nav" class="so-header__nav" aria-labelledby={navNameId} bind:this={nav} onfocusout={onNavFocusout}>
				<span id={navNameId} hidden lang={textLang('mainNav')}>{text().mainNav}</span>
				{#if groups.length}
					<ul class="so-header__list">
						{#each groups as { item, children } (item.id)}
							{#if children.length}
								<!-- A link with others under it keeps going to its own page; the button beside it shows and hides them. -->
								<li
									class={['so-header__item', 'so-header__group', (marked(item.link) || children.some((c) => marked(c.link))) && 'so-header__item--current']}
									onfocusout={(e) => onGroupFocusout(e, item.id)}
								>
									{#if item.link?.href || !live}{@render menuLink(item)}{/if}
									<button
										type="button"
										class={['so-header__sub-toggle', !item.link?.href && 'so-header__sub-toggle--label']}
										aria-labelledby={subId(item.id) + '-name'}
										hidden={!live}
										aria-expanded={live ? openSub === item.id : undefined}
										aria-controls={subId(item.id)}
										onclick={() => (openSub = openSub === item.id ? null : item.id)}
										onkeydown={(e) => onSubToggleKeydown(e, item.id)}
									>
										<!-- The link's own name keeps the page's language; the words around it may be English. -->
										<span id={subId(item.id) + '-name'} class="so-visually-hidden">{#each fillParts(text().submenu, { link: item.label }) as part}{#if part.name || !textLang('submenu')}{part.text}{:else}<span lang={textLang('submenu')}>{part.text}</span>{/if}{/each}</span>
										{#if !item.link?.href && live}{@render menuLink(item)}{/if}
										<svg class="so-header__sub-icon" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6l4 4 4-4" /></svg>
									</button>
									<ul id={subId(item.id)} class="so-header__sub" hidden={live ? openSub !== item.id : undefined} inert={live ? openSub !== item.id : undefined}>
										{#each children as child (child.id)}
											<li class={['so-header__item', marked(child.link) && 'so-header__item--current']}>{@render menuLink(child, true)}</li>
										{/each}
									</ul>
								</li>
							{:else}
								<li class={['so-header__item', marked(item.link) && 'so-header__item--current']}>{@render menuLink(item)}</li>
							{/if}
						{/each}
					</ul>
				{/if}
				{#if ctaShown}
					<SoLink
						data-so-text={so_text?.('ctaLabel')}
						link={ctaLink}
						appearance={ctaAppearance}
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
{#snippet menuLink(item, sub = false)}
	<SoLink
		data-so-text={so_text?.('links.label', item.id)}
		link={item.link}
		appearance="plain"
		aria-current={marked(item.link)}
		lang={item.lang}
		hreflang={item.lang}
		dir={item.dir}
		data-siteorigin-event={item.link?.event}
		onclick={item.link?.href ? chose : undefined}
		class={['so-header__link', so_o?.link, sub && so_o?.subLinks, marked(item.link) && so_o?.linkCurrent]}>{item.label}</SoLink
	>
{/snippet}

<style>
	.so-header {
		/* Its small pictures are never mounted, whatever the look does with photographs. */
		--so-space-mount: 0px;
		--so-color-mount: transparent;
		/* Its own light ground: the theme's colours for what is drawn straight on it (focus rings, the action). */
		--so-surface-ink: initial;
		--so-surface-ink-text: initial;
		--so-surface-ink-hover: initial;
		--so-surface-ink-secondary: initial;
		--so-surface-ink-secondary-edge: initial;
		--header-muted: var(--so-color-muted);
		--header-rule: var(--so-color-border);
		--header-ground: var(--so-color-background);
		position: relative;
		z-index: 50;
		/* Nearly invisible: no rule under it, so the picture below is the first edge on the page. */
		background: var(--header-ground);
		/* Everything inside takes its colour from here, so one colour change reaches the whole header. */
		color: var(--so-color-text);
	}
	.so-header:where(.so-header--sticky) {
		position: sticky;
		/* Pinned by the masthead row: a notice above it scrolls away with the page (publishOffset measures it). */
		inset-block-start: calc(-1 * var(--so-header-notice, 0px));
	}
	/* While the keyboard is on the notice's link the header scrolls with the page, so the browser can bring the link into
	   view however long the notice is. */
	.so-header:where(.so-header--sticky:has(.so-header__notice-link:focus-visible)) {
		position: relative;
		inset-block-start: 0;
	}
	.so-header:where(.so-header--surface-surface) {
		--header-ground: var(--so-color-surface);
	}
	.so-header:where(.so-header--surface-subtle) {
		--header-ground: var(--so-color-surface-alt);
	}
	.so-header:where(.so-header--surface-inverse) {
		--so-surface-ink: var(--so-color-on-inverse);
		--so-surface-ink-text: var(--so-color-inverse);
		--so-surface-ink-hover: color-mix(in srgb, var(--so-color-on-inverse) 88%, var(--so-color-inverse));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 60%, transparent);
		--header-muted: color-mix(in srgb, var(--so-color-on-inverse) 72%, var(--so-color-inverse));
		--header-rule: color-mix(in srgb, var(--so-color-on-inverse) 18%, transparent);
		--header-ground: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}

	/* The notice: a slim soft band over the masthead, its words and link on the page's start edge. */
	.so-header__notice {
		padding-inline: var(--so-container-gutter);
		border-block-end: 1px solid var(--header-rule);
		background: var(--so-color-surface-alt);
		color: var(--so-color-text);
	}
	:where(.so-header--surface-inverse) .so-header__notice {
		background: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		color: var(--so-color-on-inverse);
	}
	.so-header__notice-text {
		max-width: var(--so-container-content);
		margin-inline: auto;
		padding-block: var(--so-space-sm);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
		letter-spacing: var(--so-text-small-tracking);
	}
	:where(.so-header__notice-text) :global(.so-header__notice-link) {
		margin-inline-start: var(--so-space-xs);
		color: inherit;
	}
	/* A linked notice wraps the action as a unit. Its full touch target stays inside the strip. */
	@media (max-width: 767.98px), (any-pointer: coarse) {
		.so-header__notice-text:where(:has(:global(.so-header__notice-link))) {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: var(--so-space-xs);
			padding-block: var(--so-space-xs);
		}
		:where(.so-header__notice-text) :global(.so-header__notice-link) {
			display: inline-flex;
			align-items: center;
			min-height: 44px;
			min-width: 44px;
			margin-inline-start: 0;
			margin-block: calc(-1 * var(--so-space-xs));
		}
	}

	/* The Header row part: one line, the brand at the start and the navigation at the end. */
	.so-header__inner {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--so-space-lg);
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		min-height: 72px;
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}

	/* The brand: a small wordmark, in the headings' weight and tracking, with a logo at its size beside it. */
	.so-header__brand {
		--header-mark: var(--so-space-xl);
		min-width: min(44px, 100%);
		display: inline-flex;
		align-items: center;
		gap: var(--so-space-sm);
		flex: 0 1 auto;
		min-height: 44px;
		color: inherit;
		text-decoration: none;
	}
	.so-header__brand:where(.so-header__brand--small) {
		--header-mark: var(--so-space-lg);
	}
	.so-header__brand:where(.so-header__brand--large) {
		--header-mark: calc(var(--so-space-xl) + var(--so-space-sm));
	}
	.so-header__name {
		min-width: 0;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
		overflow-wrap: anywhere;
	}
	:where(.so-header__brand) :global(.so-header__logo) {
		width: auto;
		max-width: min(10rem, 100%);
		min-width: 0;
		height: var(--header-mark);
		object-fit: contain;
	}

	/* Links share one voice: the button's size at the body's weight, muted at rest and in the ink where a click lands
	   or the page is. A target is a whole 44px. */
	.so-header__search,
	:where(.so-header__item, .so-header__sub-toggle--label) > :global(.so-header__link) {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding-inline: var(--so-space-sm);
		color: var(--header-muted);
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-button-size);
		line-height: var(--so-text-body-line-height);
		font-weight: var(--so-text-body-weight);
		letter-spacing: var(--so-text-body-tracking);
		text-decoration: none;
	}
	@media (hover: hover) {
		.so-header__search:where(:hover),
		:where(.so-header__item) > :global(.so-header__link:where(:hover)) {
			color: var(--so-surface-ink, var(--so-color-text));
		}
	}
	/* The current page is marked by more than colour: a hairline underline held off the words. */
	.so-header__search:where([aria-current='page']),
	:where(.so-header__item--current) > :global(.so-header__link),
	:where(.so-header__item) > :global(.so-header__link:where([aria-current='page'], [aria-current='true'])) {
		color: var(--so-surface-ink, var(--so-color-text));
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.5em;
	}
	.so-header__search-mark {
		display: none;
	}
	.so-header__search {
		flex: none;
		margin-inline-start: auto;
	}

	.so-header__nav {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		min-width: 0;
		/* The links' own padding sits outside the container's edge, so the last word ends on it. */
		margin-inline-end: calc(-1 * var(--so-space-sm));
	}
	:where(.so-header__search) ~ .so-header__nav {
		margin-inline-start: 0;
	}
	.so-header__list {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
	}
	.so-header__item {
		min-width: 0;
		position: relative;
		display: flex;
		align-items: center;
	}
	.so-header__menu {
		display: none;
	}

	/* The action, a plain text link with the theme's arrow; a filled or outlined button where the owner chose one. */
	:where(.so-header__nav) :global(.so-header__cta) {
		align-self: center;
		margin-inline-start: var(--so-space-sm);
	}
	:where(.so-header__nav) :global(.so-header__cta:where(.so-btn--text)) {
		padding-block: calc((44px - 1em * var(--so-text-button-line-height)) / 2);
		padding-inline: var(--so-space-sm);
	}
	:where(.so-header__nav) :global(.so-header__cta:where(.so-btn--primary, .so-btn--secondary)) {
		min-height: 44px;
		margin-inline-end: var(--so-space-sm);
	}

	/* A link with others under it: the link, then a small button that shows them in a panel hanging below it. */
	.so-header__group {
		gap: 0;
	}
	:where(.so-header__group) > :global(.so-header__link) {
		padding-inline-end: var(--so-space-xs);
	}
	.so-header__sub-toggle {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		margin-inline-start: calc(-1 * var(--so-space-sm));
		padding: 0;
		border: 0;
		background: none;
		color: var(--header-muted);
		cursor: pointer;
	}
	.so-header__sub-toggle:where(.so-header__sub-toggle--label) {
		width: auto;
		height: auto;
		min-width: 44px;
		min-height: 44px;
		margin-inline-start: 0;
		padding-inline-end: var(--so-space-sm);
		text-align: start;
		font: inherit;
	}
	.so-header__sub-toggle:where([aria-expanded='true']) {
		color: var(--so-surface-ink, var(--so-color-text));
	}
	.so-header__sub-icon {
		flex: none;
		width: 1rem;
		height: 1rem;
	}
	:where(.so-header__sub-toggle[aria-expanded='true']) .so-header__sub-icon {
		transform: rotate(180deg);
	}
	@media (hover: hover) {
		.so-header__sub-toggle:where(:hover) {
			color: var(--so-surface-ink, var(--so-color-text));
		}
	}
	/* The one raised surface: a plain panel on the header's ground with a hairline, no shadow, flush under the link. */
	.so-header__sub {
		position: absolute;
		inset-block-start: 100%;
		inset-inline-start: 0;
		z-index: 1;
		display: flex;
		flex-direction: column;
		translate: var(--menu-shift, 0) 0;
		overflow-y: auto;
		overscroll-behavior: contain;
		max-height: max(9rem, 100dvh - var(--menu-top, 5rem) - var(--so-space-md));
		min-width: min(14rem, 100vw - 2 * var(--so-container-gutter));
		max-width: min(20rem, calc(100vw - 2 * var(--so-container-gutter)));
		padding: var(--so-space-xs);
		border: 1px solid var(--header-rule);
		border-radius: var(--so-radius-sm);
		background: var(--header-ground);
		color: inherit;
	}
	:where(.so-header__group:last-child, .so-header--plain .so-header__group:nth-last-child(2)) > .so-header__sub {
		inset-inline-start: auto;
		inset-inline-end: 0;
	}
	.so-header__sub:where([hidden]) {
		display: none;
	}
	/* Before the script, a submenu shows under the pointer or focus. */
	:where(.so-header--plain) .so-header__sub {
		display: none;
	}
	/* design-lint-allow hover-guard selector-weight: before the script, hover or focus is how a submenu opens, and the group's class outweighs the submenu's own display */
	:where(.so-header--plain) .so-header__group:where(:hover, :focus-within) > .so-header__sub {
		display: flex;
	}
	:where(.so-header__sub) :global(.so-header__link) {
		display: flex;
		align-items: center;
		min-height: 44px;
		padding-inline: var(--so-space-sm);
		color: inherit;
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-button-size);
		font-weight: var(--so-text-body-weight);
		text-decoration: none;
		overflow-wrap: anywhere;
	}
	@media (hover: hover) {
		/* Mixed from the ink, so it shows on every ground the header takes (the subtle one is surface-alt itself). */
		:where(.so-header__sub) :global(.so-header__link:where(:hover)) {
			background: color-mix(in srgb, currentColor 6%, transparent);
		}
		:where(.so-header--surface-inverse .so-header__sub) :global(.so-header__link:where(:hover)) {
			background: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		}
	}

	/* From a tablet's width the row is a little tighter: the words sit as far apart as they need to. */
	@media (min-width: 768px) and (max-width: 1023.98px) {
		.so-header__inner {
			gap: var(--so-space-sm);
		}
		.so-header__search,
		:where(.so-header__item, .so-header__sub-toggle--label) > :global(.so-header__link),
		:where(.so-header__nav) :global(.so-header__cta:where(.so-btn--text)) {
			padding-inline: var(--so-space-xs);
		}
		.so-header__nav {
			margin-inline-end: calc(-1 * var(--so-space-xs));
		}
	}

	/*
	 * Both the phone and a crowded header share the same menu: a Menu button at the end of the row opens the navigation as a full-screen sheet hanging
	 * from the masthead, on the header's own ground. The sheet is a window: the links divide the whole of it into equal
	 * panes between thin bars, each pane one target with its name across the middle, and the action is the last pane, tinted.
	 * More links than the screen has room for keep a pane's least height and scroll; submenus open in place.
	 */
	/* Measure without a forced line break. An author's chosen row width still
	   limits the space available when the measurement is finished. */
	:where(.so-header--measure) .so-header__inner {
		width: max-content;
		max-width: none !important;
	}
	:where(.so-header--measure) .so-header__nav,
	:where(.so-header--measure) .so-header__brand {
		flex-shrink: 0;
	}
	:where(.so-header--measure) .so-header__nav,
	:where(.so-header--measure) .so-header__list {
		flex-wrap: nowrap;
	}
	:where(.so-header--measure) .so-header__name,
	:where(.so-header--measure) :global(.so-header__link),
	:where(.so-header--measure) :global(.so-header__cta) {
		white-space: nowrap;
	}

	/* One set of menu styles serves both small screens and a crowded row. */
	.so-header:where(.so-header--compact:not(.so-header--measure)) {
		container: menu / inline-size;
	}
	@media (max-width: 1023.98px) {
		.so-header:where(.so-header--tablet:not(.so-header--measure)) {
			container: menu / inline-size;
		}
	}
	@media (max-width: 767.98px) {
		.so-header {
			container: menu / inline-size;
		}
	}
	@container menu (min-width: 0px) {
		.so-header__inner {
			min-height: 56px;
			column-gap: var(--so-space-sm);
		}
		.so-header__search {
			margin-inline-start: auto;
			padding-inline: 0;
			min-width: 44px;
			justify-content: center;
		}
		.so-header__menu {
			display: block;
			flex: none;
		}
		.so-header__toggle {
			display: flex;
			align-items: center;
			gap: var(--so-space-xs);
			min-width: 44px;
			min-height: 44px;
			padding-inline: var(--so-space-sm);
			margin-inline-end: calc(-1 * var(--so-space-sm));
			color: inherit;
			font-family: var(--so-text-body-family);
			font-size: var(--so-text-button-size);
			font-weight: var(--so-text-button-weight);
			cursor: pointer;
			list-style: none;
		}
		/* The whole button takes the click, so Tab after a click starts at
		   the summary in WebKit even when the pointer lands on the label. */
		:where(.so-header__toggle) > span {
			pointer-events: none;
		}
		.so-header__toggle::-webkit-details-marker {
			display: none;
		}
		/* A plus that becomes a minus while the menu is open: the state in a shape as well as the sheet. */
		.so-header__toggle-mark {
			position: relative;
			width: 0.75rem;
			height: 0.75rem;
		}
		.so-header__toggle-mark::before,
		.so-header__toggle-mark::after {
			content: '';
			position: absolute;
			inset-block-start: 50%;
			inset-inline: 0;
			height: 1.5px;
			background: currentColor;
			transform: translateY(-50%);
		}
		.so-header__toggle-mark::after {
			transform: translateY(-50%) rotate(90deg);
		}
		:where(.so-header__menu[open]) .so-header__toggle-mark::after {
			transform: translateY(-50%) rotate(0deg);
		}
		.so-header__nav {
			position: absolute;
			inset-block-start: 100%;
			inset-inline: 0;
			display: none;
			flex-direction: column;
			flex-wrap: nowrap;
			align-items: stretch;
			justify-content: flex-start;
			height: max(9rem, 100vh - 100%);
			height: max(9rem, 100dvh - var(--menu-top, 100%));
			margin: 0;
			overflow-y: auto;
			overscroll-behavior: contain;
			padding: 0;
			border-block-start: 1px solid var(--header-rule);
			background: var(--header-ground);
		}
		.so-header__nav:where(:not(:has(.so-header__list))) {
			height: auto;
		}
		:where(.so-header__menu[open]) ~ .so-header__nav {
			display: flex;
		}
		.so-header__list {
			flex: 1 0 auto;
			flex-direction: column;
			flex-wrap: nowrap;
			align-items: stretch;
			gap: 0;
		}
		.so-header__item {
			display: flex;
			flex: 1 0 auto;
			min-height: 64px;
			border-block-end: 1px solid var(--header-rule);
		}
		:where(.so-header__item, .so-header__sub-toggle--label) > :global(.so-header__link) {
			display: flex;
			flex: 1 1 auto;
			align-items: center;
			padding-block: var(--so-space-sm);
			padding-inline: var(--so-container-gutter);
			color: inherit;
			font-family: var(--so-text-h1-family);
			font-size: var(--so-text-h1-size);
			line-height: var(--so-text-h1-line-height);
			font-weight: var(--so-text-h1-weight);
			letter-spacing: var(--so-text-h1-tracking);
		}
		.so-header__group {
			display: grid;
			grid-template-columns: minmax(0, 1fr) auto;
			align-content: center;
			align-items: center;
		}
		.so-header__item:where(:not(.so-header__group)) {
			align-items: stretch;
		}
		:where(.so-header__list:not(:has(> :nth-child(4)))) > .so-header__item {
			flex-grow: 0;
			min-height: clamp(4rem, 16dvh, 9rem);
		}
		:where(.so-header__nav) :global(.so-header__link:where(:focus-visible)),
		:where(.so-header__nav) :global(.so-header__cta:where(:focus-visible)),
		.so-header__sub-toggle:where(:focus-visible) {
			outline-offset: -3px;
		}
		:where(.so-header__group) > :global(.so-header__link) {
			flex: 1 1 auto;
			min-width: 0;
		}
		.so-header__sub-toggle {
			margin-inline: 0 calc(var(--so-container-gutter) - var(--so-space-sm));
		}
		.so-header__sub-toggle:where(.so-header__sub-toggle--label) {
			grid-column: 1 / -1;
			justify-content: space-between;
			padding-inline-end: var(--so-space-sm);
		}
		.so-header__sub {
			position: static;
			grid-column: 1 / -1;
			min-width: 0;
			max-width: none;
			max-height: none;
			overflow: visible;
			translate: none;
			padding: 0;
			padding-block-end: var(--so-space-md);
			border: 0;
			border-radius: 0;
			background: transparent;
		}
		.so-header__item:where(.so-header__sub *) {
			min-height: 48px;
			border-block-end: 0;
		}
		:where(.so-header__sub) :global(.so-header__link) {
			padding-block: var(--so-space-2xs);
			font-size: var(--so-text-h3-size);
			line-height: var(--so-text-h3-line-height);
			color: var(--header-muted);
		}
		:where(.so-header--plain) .so-header__sub {
			display: flex;
		}
		:where(.so-header--plain) .so-header__sub-toggle {
			display: none;
		}
		:where(.so-header__nav) :global(.so-header__cta) {
			flex: none;
			align-self: stretch;
			align-items: center;
			justify-content: space-between;
			min-height: 88px;
			margin: 0;
			padding-block: var(--so-space-sm) calc(var(--so-space-sm) + env(safe-area-inset-bottom, 0px));
			padding-inline: var(--so-container-gutter);
			border-radius: 0;
			font-size: var(--so-text-h3-size);
		}
		/* A text action's pane takes the faintest tint of its own ink; a filled or outlined one keeps its own ground. */
		:where(.so-header__nav) :global(.so-header__cta:where(:not(.so-btn--primary, .so-btn--secondary))) {
			background: color-mix(in srgb, currentColor 7%, transparent);
		}
	}
	/* Keep the name legible beside Search, Cart and the colour switch. */
	@container menu (max-width: 32rem) {
		.so-header__inner {
			column-gap: var(--so-space-xs);
			flex-wrap: wrap;
		}
		.so-header__brand {
			flex: 1 1 5rem;
		}
		.so-header__search-label {
			position: absolute;
			clip-path: inset(50%);
			width: 1px;
			height: 1px;
			overflow: hidden;
		}
		.so-header__search-mark {
			display: inline-flex;
			font-size: var(--so-text-lead-size);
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
		border: 1px solid color-mix(in srgb, var(--so-color-text) 60%, transparent);
		border-radius: var(--so-radius-sm);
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
		background: color-mix(in srgb, var(--so-color-accent) 28%, transparent);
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
