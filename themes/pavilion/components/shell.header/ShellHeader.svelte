<script>
	/**
	 * Header. The strong move: a quiet bar that always says where you are and what you can do. The identity at the
	 * start, five to seven literal links, one primary action at the end, a hairline under it. The page being shown, or
	 * the section an entry page belongs to (an event under Events, a session under Programme), is marked by a 3 px
	 * brand tab standing on that hairline under its link. An optional notice above it carries one practical line (the
	 * next gathering, the dates, a closure) on the dark ground, led by an optional lime tag (the theme's date cue), and
	 * scrolls away while the bar stays when the header is sticky. Below desktop the links fold into a menu (an opaque
	 * panel of ruled 48 px rows, the current one marked at the window's edge), and the action stays on the bar beside
	 * the menu button, so the one thing a visitor came to do is never inside the menu. From tablet up the links sit on
	 * the bar whenever they fit on one row beside the name and the action, and fold into the same menu when they do
	 * not, rather than stacking rows in the bar; until the script has measured them, a tablet keeps them folded, and so
	 * does a desktop bar plainly too crowded for one row.
	 *
	 * The header's parts: an optional notice (its tag, its line and its link), then the brand (the logo, the site name
	 * or both) leading home, an optional link to the site's search page, the button that opens the phone menu, the
	 * navigation (the site's links, each link marked to show under the one above in the submenu of the nearest
	 * top-level link), and the one action, last on the bar in reading order as on screen.
	 *
	 * It keeps the behaviour Studio and the theme rely on. The phone menu is a native disclosure (.so-header__menu)
	 * whose open attribute is its only state, and choosing a link, Escape, or a press or focus outside the header closes
	 * it. The disclosure is hidden at desktop width, where the navigation is a row; below it the disclosure shows and
	 * the navigation is hidden while it is closed.
	 * Each submenu opens from the button beside its link, as the disclosure navigation pattern does, and lies open (its
	 * button hidden) until the script starts. The current page's link is marked, Cmd+K or Ctrl+K follows the search
	 * link, and a header that stays at the top publishes how far down it reaches (--so-header-offset), so links to a
	 * section land below it; Stick to top is the so-header--sticky class, which the theme positions. The so-header
	 * classes are hooks: Studio's header script, the Light/Dark switch and Cart button it puts before the menu
	 * button in .so-header__inner, and the theme's print and scroll rules read them.
	 */
	import { onMount, tick, untrack } from 'svelte';
	import { afterNavigate, beforeNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';
	import { searchSite, searchWords } from '../runtime/site-search.js';
	import { fill, fillParts, visitorHome, visitorLanguage, visitorSearch, visitorText, visitorTextLang } from '../runtime/visitor-text.js';

	let {
		siteName = 'Open Hands Initiative',
		logo = { src: null, alt: '' },
		showSiteName = true,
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
		noticeTag = '',
		noticeLabel = '',
		noticeLink = null,
		// A reminder for the author (Project health reads it); the header shows the notice until it is cleared.
		noticeEndDate: _noticeEndDate = '',
		surface = 'surface',
		sticky = true,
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
	// From tablet up, as measured: whether the links have run out of room on the bar's row and are folded into the
	// menu, or sit on the bar. Below tablet, and until they are measured, neither (a tablet folds them by its width).
	let folded = $state(false);
	let inline = $state(false);
	// Whether fit() has measured the bar yet; until it has, a crowded bar is folded (below).
	let measured = $state(false);

	// A link marked to show under the link above joins the submenu of the nearest top-level link before it; one with
	// none before it stays at the top level.
	const groups = $derived.by(() => {
		const out = [];
		let parent;
		for (const item of Array.isArray(links) ? links : []) {
			// A cleared heading ends the previous group. Its children still have a way onto the bar.
			if (!item?.sub) parent = undefined;
			if (!has(item?.label)) continue;
			if (item.sub && parent) parent.children.push(item);
			else {
				const group = { item, children: [] };
				out.push(group);
				if (!item.sub) parent = group;
			}
		}
		return out;
	});

	// Route IDs ("/about") do not depend on the base path the site is published under.
	const current = $derived(page.route.id);
	const route = (href) => (href.length > 1 && href.endsWith('/') ? href.slice(0, -1) : href);
	/** The route a menu link leads to, when it leads to a page of the site rather than a section of one. */
	const linkRoute = (link) => (link?.href?.startsWith('/') && !link.href.includes('#') ? route(link.href.split('?')[0]) : null);
	const menuItems = $derived(groups.flatMap((g) => [g.item, ...g.children]));
	// The section the page shown belongs to, when no link leads to the page itself: the longest link whose route the
	// page's route is under (an event's page under Events). Home is never a section, so it never claims every page.
	const section = $derived.by(() => {
		if (!current || menuItems.some((item) => linkRoute(item.link) === current)) return null;
		let best = null;
		for (const item of menuItems) {
			const r = linkRoute(item.link);
			if (r && r !== '/' && current.startsWith(r + '/') && (!best || r.length > best.length)) best = r;
		}
		return best;
	});
	/** "page" for a link to the page shown, "true" for the link to the section it is in (WAI-ARIA aria-current). */
	const currentOf = (link) => {
		const r = linkRoute(link);
		return r === null ? undefined : r === current ? 'page' : r === section ? 'true' : undefined;
	};
	const isCurrent = (link) => currentOf(link) !== undefined;
	// The menu link marked, if any; else the action, when it leads to the page shown or the section it is in (the
	// Register page, a volunteer role under Get involved), so the header says where the visitor is there too.
	const hereItem = $derived(menuItems.find((item) => isCurrent(item.link) && linkRoute(item.link) !== '/'));
	const ctaRoute = $derived(linkRoute(ctaLink));
	const ctaCurrent = $derived(
		!hereItem && ctaShown && ctaRoute && ctaRoute !== '/' && current ? (ctaRoute === current ? 'page' : current.startsWith(ctaRoute + '/') ? 'true' : undefined) : undefined
	);

	// The visible name, when there is one to show. Beside it the logo is decorative, so the brand is announced once; a
	// logo shown alone names the link by its own alternative text.
	const name = $derived(typeof siteName === 'string' ? siteName.trim() : '');
	const nameShown = $derived(!!name && (showSiteName || !logo?.src));
	const logoAlt = $derived(logo?.src && !logo.decorative && typeof logo.alt === 'string' ? logo.alt.trim() : '');

	// The notice's words show it, so clearing them removes it; its link follows once it has a label and somewhere to go.
	const noticeText = $derived(typeof notice === 'string' ? notice.trim() : '');
	// The tag leads the notice's line, so it shows only with one.
	const noticeTagText = $derived(noticeText && typeof noticeTag === 'string' ? noticeTag.trim() : '');
	const noticeLinked = $derived(!!noticeText && has(noticeLabel) && !!noticeLink?.href);
	const ctaShown = $derived(has(ctaLabel) && !!ctaLink?.href);
	// Only a header with links has a menu: a button that opens nothing is left out. The action is on the bar.
	const hasMenu = $derived(groups.length > 0);
	/**
	 * Until fit() has measured the bar (and where the script never runs), a desktop bar whose words plainly cannot
	 * share one row even at the widest content width starts folded, so its links wait in the menu (which opens without
	 * the script) rather than stacking in rows on the bar. Counted in characters of the links' type: each label and its
	 * padding, the name at its larger size, the action and its padding, against about 150, which is the widest bar with
	 * room to spare, so a bar that might fit is left to be measured.
	 */
	const crowded = $derived(
		hasMenu &&
			groups.reduce((sum, g) => sum + String(g.item?.label ?? '').length + 3, 0) +
				(nameShown ? name.length * 1.4 : 0) +
				(ctaShown ? String(ctaLabel).length + 6 : 0) >
				150
	);

	// The search link shows only while the site has a search page to lead to, and is marked as the current page there.
	const searchRoute = $derived(showSearch === true ? searchPage() : null);
	const onSearchPage = $derived(!!searchRoute && route(searchRoute) === current);

	function closeMenu() {
		if (menu?.open) menu.open = false;
	}

	/** Choosing a link closes the menus, including a link to the current page or an anchor on it. */
	function chose() {
		closeMenu();
		openSub = null;
	}

	/** While the phone menu is open, where its panel starts in the window, so the panel is never taller than the window
	 *  below it. Measured as it opens and again as the window scrolls or changes size. */
	function measureMenu() {
		if (!menu?.open || !nav) return;
		const top = Math.ceil(Math.max(0, nav.getBoundingClientRect().top)) + 'px';
		if (nav.style.getPropertyValue('--so-header-menu-top') !== top) nav.style.setProperty('--so-header-menu-top', top);
	}

	// Opening or closing the phone menu folds any open submenu away, unless focus is already inside the navigation.
	function onMenuToggle() {
		if (!menu?.open || !nav?.contains(nav.ownerDocument.activeElement)) openSub = null;
		measureMenu();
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

	/** Down Arrow on a submenu's button opens it and moves to its first link. */
	async function onSubToggleKeydown(event, id) {
		if (event.key !== 'ArrowDown') return;
		event.preventDefault();
		openSub = id;
		await tick();
		subLinks(id)[0]?.focus();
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
		stopSwallowing();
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
		if (typing || !shown(link) || [...doc.querySelectorAll('dialog[open], [aria-modal="true"]')].some(shown)) return false;
		const box = onSearchPage ? [...doc.querySelectorAll('input[type="search"]')].find((el) => !el.matches(':disabled') && !el.closest('[inert]') && shown(el)) : null;
		event.preventDefault();
		if (box) box.focus();
		else link.click();
		return true;
	}

	// A press outside the open submenu's link and list closes it; one outside the header closes the phone menu, and
	// does only that: the page lies dimmed under the open menu, so the click that follows the press is kept from the
	// link or button under the finger.
	let swallowClick = false;
	let swallowTimer = 0;
	function onPointerdown(event) {
		stopSwallowing();
		if (openSub !== null && !subToggle(openSub)?.closest('li')?.contains(event.target)) openSub = null;
		if (menu?.open && header && !header.contains(event.target)) {
			closeMenu();
			swallowClick = event.button === 0;
		}
	}
	function stopSwallowing() {
		swallowClick = false;
		clearTimeout(swallowTimer);
	}
	// A press that ends without a click (a scroll, a long press) leaves nothing waiting to catch a later one.
	function onPointerup() {
		if (swallowClick) swallowTimer = setTimeout(stopSwallowing, 600);
	}
	function onClickCapture(event) {
		if (!swallowClick) return;
		stopSwallowing();
		event.preventDefault();
		event.stopPropagation();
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

	/**
	 * From tablet up, folds the links into the menu when they no longer fit on one row beside the name and the action,
	 * and puts them on the bar when they do: they are laid out on the bar for a moment (within one frame, so nothing is
	 * drawn), with the step the bar keeps between the name and the links, and folded if the row wrapped. Below tablet the menu always holds them, so there is nothing to measure.
	 */
	function fit(el) {
		const win = el.ownerDocument.defaultView;
		let fold = false;
		let fits = false;
		if (hasMenu && nav && win.matchMedia('(min-width: 768px)').matches) {
			const was = el.className;
			// Nothing transitions while it is measured, either way (so-header--measure): a page that asks for reduced
			// motion still runs every change as a very short transition, which would read the layout it is leaving and
			// set the header moving again.
			el.classList.add('so-header--measure');
			el.classList.remove('so-header--folded', 'so-header--plain');
			el.classList.add('so-header--inline');
			const tops = [...nav.querySelectorAll(':scope > .so-header__list > .so-header__item')].map((li) => li.getBoundingClientRect().top);
			// One long label can run out of room without ever creating a second row of items.
			fold = (tops.length > 1 && Math.max(...tops) - Math.min(...tops) > 1) || nav.scrollWidth > nav.clientWidth + 1;
			fits = !fold;
			el.className = `${was} so-header--measure`;
			void el.offsetWidth;
			el.className = was;
		}
		measured = true;
		if (fold === folded && fits === inline) return;
		// Putting the links back on the bar closes a menu left open with them.
		if (fits) closeMenu();
		folded = fold;
		inline = fits;
	}

	// Measured again whenever the header changes size (the links wrap, the fonts load) or the window does, and when the
	// sticky setting changes its position without its size.
	$effect(() => {
		const el = header;
		if (!el) return;
		void sticky;
		void links;
		const win = el.ownerDocument.defaultView;
		const update = () => {
			fit(el);
			publishOffset(el);
			measureMenu();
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
		untrack(update);
		// Web fonts change how wide the links are without always changing the header's size.
		el.ownerDocument.fonts?.ready.then(() => header === el && update());
		const observer = new ResizeObserver(update);
		observer.observe(el, { box: 'border-box' });
		win.addEventListener('resize', resized);
		// The notice scrolling away moves an open menu's panel up the window.
		win.addEventListener('scroll', measureMenu, { passive: true });
		return () => {
			observer.disconnect();
			win.removeEventListener('resize', resized);
			win.removeEventListener('scroll', measureMenu);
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
		// Caught on the way down, before the page's own handlers see it.
		const win = doc?.defaultView;
		win?.addEventListener('click', onClickCapture, { capture: true });
		win?.addEventListener('pointercancel', stopSwallowing);
		return () => {
			stopReveal?.();
			stopSwallowing();
			win?.removeEventListener('click', onClickCapture, { capture: true });
			win?.removeEventListener('pointercancel', stopSwallowing);
		};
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

<svelte:window onkeydown={onKeydown} onpointerdown={onPointerdown} onpointerup={onPointerup} onfocusin={onFocusin} />

<header
	class={['so-header', `so-header--surface-${surface}`, sticky && 'so-header--sticky', !live && 'so-header--plain', (measured ? folded : crowded) && 'so-header--folded', inline && 'so-header--inline', so_o?.root, className]}
	id={so_id}
	data-search-ignore
	bind:this={header}
>
	{#if noticeText}
		<div class="so-header__notice">
			<div class="so-header__notice-inner">
				<p class="so-header__notice-text">
					{#if noticeTagText}<span data-so-text={so_text?.('noticeTag')} class="so-header__notice-tag">{noticeTagText}</span>{/if}
					<span data-so-text={so_text?.('notice')}>{noticeText}</span>
				</p>
				{#if noticeLinked}
					<SoLink data-so-text={so_text?.('noticeLabel')} link={noticeLink} data-siteorigin-event={noticeLink.event} onclick={chose} class="so-header__notice-link">{noticeLabel}</SoLink>
				{/if}
			</div>
		</div>
	{/if}
	<div class={['so-header__inner', so_o?.container]}>
		<div class={['so-header__identity', logo?.src && nameShown && 'so-header__identity--paired', nameShown && name.length > 26 && 'so-header__identity--long']}>
			<!-- Without a visible name or a logo's own words, the link is still named for screen readers. -->
			<a
				class={['so-header__brand', `so-header__brand--${logoSize}`]}
				href={resolve(home())}
				aria-label={nameShown || logoAlt ? undefined : name || text().home}
				lang={nameShown || logoAlt || name ? undefined : textLang('home')}
			>
				{#if logo?.src}<SoImage image={nameShown ? { ...logo, decorative: true } : logo} eager class={['so-header__logo', so_o?.logo]} />{/if}
				{#if nameShown}
					<span data-so-text={so_text?.('siteName')} class={['so-header__name', so_o?.brand]}>{name}</span>
				{:else if !logo?.src}
					<span class={['so-header__name', so_o?.brand]}>{text().home}</span>
				{/if}
			</a>
			<!-- Below desktop, where the links are folded away, the page or section shown, under the name (also when only
			     the action leads there; on desktop the action marks itself). -->
			{#if hereItem?.label}<span class="so-header__here">{hereItem.label}</span>{/if}
		</div>
		{#if searchRoute}
			<a class="so-header__search" href={resolve(searchRoute)} aria-current={onSearchPage ? 'page' : undefined} aria-haspopup={live && searchOver ? 'dialog' : undefined} onclick={openFinder} bind:this={searchLink}>
				<svg class="so-header__search-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></svg>
				<span class="so-visually-hidden" lang={textLang('searchLink')}>{text().searchLink}</span>
			</a>
		{/if}
		{#if hasMenu}
			<!-- The browser says whether the menu is expanded, so the button's name stays the same either way. -->
			<details class="so-header__menu" hidden bind:this={menu} ontoggle={onMenuToggle}>
				<summary class="so-header__toggle" aria-controls="so-site-nav" bind:this={toggle}>
					<span class="so-header__toggle-label" lang={textLang('menu')}>{text().menu}</span>
					<svg class="so-header__toggle-icon so-header__icon-open" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
					<svg class="so-header__toggle-icon so-header__icon-close" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18" /></svg>
				</summary>
			</details>
			<!-- Named by a hidden element rather than aria-label, so the name can be marked as English when it is. -->
			<nav id="so-site-nav" class="so-header__nav" aria-labelledby={navNameId} bind:this={nav}>
				<span id={navNameId} hidden lang={textLang('mainNav')}>{text().mainNav}</span>
				{#if groups.length}
					<ul class="so-header__list">
						{#each groups as { item, children } (item.id)}
							{#if children.length}
								<!-- A link with others under it keeps going to its own page; the button beside it shows and hides them. -->
								<li
									class={['so-header__item', 'so-header__group', (isCurrent(item.link) || children.some((c) => isCurrent(c.link))) && 'so-header__item--current']}
									onfocusout={(e) => onGroupFocusout(e, item.id)}
								>
									{@render menuLink(item, children)}
									<button
										type="button"
										class="so-header__sub-toggle"
										hidden={!live}
										aria-expanded={live ? openSub === item.id : undefined}
										aria-controls={subId(item.id)}
										onclick={() => (openSub = openSub === item.id ? null : item.id)}
										onkeydown={(e) => onSubToggleKeydown(e, item.id)}
									>
										<svg class="so-header__sub-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m7 10 5 5 5-5" /></svg>
										<!-- The link's own name keeps the page's language; the words around it may be English. -->
										<span class="so-visually-hidden">{#each fillParts(text().submenu, { link: item.label }) as part}{#if part.name || !textLang('submenu')}{part.text}{:else}<span lang={textLang('submenu')}>{part.text}</span>{/if}{/each}</span>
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
			</nav>
		{/if}
		<!-- The action: after the navigation, so it is last on the bar in reading order as on screen, at every width. -->
		{#if ctaShown}
			<SoLink
				data-so-text={so_text?.('ctaLabel')}
				link={ctaLink}
				appearance={ctaStyle === 'secondary' ? 'secondary' : 'primary'}
				aria-current={ctaCurrent}
				data-siteorigin-event={ctaLink.event}
				onclick={chose}
				class={['so-header__cta', so_o?.action]}>{ctaLabel}</SoLink
			>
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
<!-- A group's own link says "true" (in this section) when the page shown is one of the links under it, so a screen
     reader hears what the tab shows while the submenu is folded. -->
{#snippet menuLink(item, children = [])}
	<SoLink
		data-so-text={so_text?.('links.label', item.id)}
		link={item.link}
		appearance="plain"
		aria-current={currentOf(item.link) ?? (item.link?.href && children.some((child) => isCurrent(child.link)) ? 'true' : undefined)}
		lang={item.lang}
		hreflang={item.lang}
		dir={item.dir}
		data-siteorigin-event={item.link?.event}
		onclick={item.link?.href ? chose : undefined}
		class={['so-header__link', so_o?.link, isCurrent(item.link) && so_o?.linkCurrent]}>{item.label}</SoLink
	>
{/snippet}

<style>
	.so-header {
		/* The header's own ground and hairline, read by the row, the menu and the submenu so one change reaches all. */
		--so-header-bg: var(--so-color-header, var(--so-color-surface));
		--so-header-ink: var(--so-color-on-header, var(--so-color-text));
		--so-header-line: var(--so-color-header-rule, var(--so-color-border));
		/* The "you are here" tab: the brand on a light header, the highlight on a dark one. */
		--so-header-tab: var(--so-color-header-mark, var(--so-color-brand));
		--so-header-fill: var(--so-color-header-action, var(--so-color-brand));
		--so-header-fill-ink: var(--so-color-on-header-action, var(--so-color-on-brand));
		/* The submenu button: small beside a link under a mouse, a whole 44 px target under a finger. */
		--so-header-sub-toggle: 32px;
		/* The logo's height at its size. */
		--so-header-mark: 36px;
		/* What is drawn straight on it (focus rings) takes its own ink. */
		--so-surface-ink: var(--so-header-ink);
		--so-surface-ink-text: initial;
		--so-surface-ink-hover: initial;
		--so-surface-ink-secondary: initial;
		--so-surface-ink-secondary-edge: initial;
		position: relative;
		z-index: 50;
		border-block-end: 1px solid var(--so-header-line);
		background: var(--so-header-bg);
		/* Everything inside takes its colour from here, so one colour change reaches the whole header. */
		color: var(--so-header-ink);
	}
	/* While fit() measures the bar, nothing in it transitions, so it reads the layout it set. */
	.so-header:where(.so-header--measure),
	:where(.so-header--measure) :global(*) {
		transition-property: none !important;
	}
	.so-header:where(.so-header--sticky) {
		position: sticky;
		/* Pinned by the bar: a notice above it scrolls away with the page (publishOffset measures it). */
		inset-block-start: calc(-1 * var(--so-header-notice, 0px));
	}
	/* While the keyboard is on the notice's link, the header scrolls with the page like the rest of it, so the browser
	   can bring the link into view however long the notice is. */
	.so-header:where(.so-header--sticky:has(:global(.so-header__notice-link:focus-visible))) {
		position: relative;
		inset-block-start: 0;
		transition-property: none;
	}
	.so-header:where(.so-header--surface-background) {
		--so-header-bg: var(--so-color-background);
		--so-header-ink: var(--so-color-text);
		--so-header-line: var(--so-color-border);
		--so-header-tab: var(--so-color-brand);
		--so-header-fill: var(--so-color-brand);
		--so-header-fill-ink: var(--so-color-on-brand);
	}
	.so-header:where(.so-header--surface-subtle) {
		--so-header-bg: var(--so-color-surface-alt);
		--so-header-ink: var(--so-color-text);
		--so-header-line: var(--so-color-border);
		--so-header-tab: var(--so-color-brand);
		--so-header-fill: var(--so-color-brand);
		--so-header-fill-ink: var(--so-color-on-brand);
	}
	/* Dark: what is drawn straight on it (focus rings, the action) takes its light ink, and hairlines are the ink at a
	   low strength. */
	.so-header:where(.so-header--surface-inverse) {
		--so-header-bg: var(--so-color-inverse);
		--so-header-ink: var(--so-color-on-inverse);
		--so-header-fill: var(--so-color-on-inverse);
		--so-header-fill-ink: var(--so-color-inverse);
		--so-header-line: color-mix(in srgb, var(--so-color-on-inverse) 22%, transparent);
		--so-header-tab: var(--so-color-accent);
		--so-surface-ink: var(--so-color-on-inverse);
		--so-surface-ink-text: var(--so-color-inverse);
		--so-surface-ink-hover: color-mix(in srgb, var(--so-color-on-inverse) 88%, var(--so-color-inverse));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 52%, transparent);
		color: var(--so-color-on-inverse);
	}

	/* The notice: one practical line on the dark ground, above the bar: its tag, its words, then its link. On desktop
	   the link follows on the same line when there is room and takes a line of its own (a 44 px target) when there is
	   not; below desktop the three run on as one short paragraph, the link a link in its sentence, so the notice stays
	   as few lines as its words need. Over a dark header it steps one tone lighter, so the two stay apart. */
	.so-header__notice {
		--so-surface-ink: var(--so-color-on-inverse);
		--so-surface-ink-text: var(--so-color-inverse);
		--so-surface-ink-hover: var(--so-color-on-inverse);
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 52%, transparent);
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	:where(.so-header--surface-inverse) .so-header__notice {
		background: color-mix(in srgb, var(--so-color-on-inverse) 10%, var(--so-color-inverse));
	}
	.so-header__notice-inner {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		column-gap: var(--so-space-md);
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	.so-header__notice-text {
		padding-block: var(--so-space-sm);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
		text-wrap: pretty;
	}
	/* The tag: the theme's date cue, ink on the highlight, leading the line (the dates, the day, the term). */
	.so-header__notice-tag {
		display: inline-block;
		max-width: 100%;
		overflow-wrap: anywhere;
		margin-inline-end: var(--so-space-xs);
		padding: 2px var(--so-space-xs);
		border-radius: var(--so-radius-sm);
		background: var(--so-color-accent);
		color: var(--so-color-on-accent, oklch(from var(--so-color-text) min(l, 0.34) c h));
		font-weight: var(--so-text-button-weight);
		font-variant-numeric: tabular-nums;
	}
	/* The link is a 44 px target: its words padded by the same step on every side. Its focus ring is drawn that step
	   back inside the padding, so it sits the usual 3 px from the words and stays on the dark band rather than spilling
	   onto the light bar below or over the line above. */
	:where(.so-header__notice-inner) :global(.so-header__notice-link) {
		--so-header-notice-pad: max(0px, (44px - 1lh) / 2);
		display: inline-block;
		min-width: 44px;
		min-height: 44px;
		max-width: 100%;
		padding: var(--so-header-notice-pad);
		margin-inline: calc(-1 * var(--so-header-notice-pad));
		color: var(--so-color-on-inverse);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-button-weight);
		line-height: var(--so-text-small-line-height);
	}
	/* design-lint-allow selector-weight: outweighs the base stylesheet's focus offset, which is itself a pseudo-class */
	:where(.so-header__notice-inner) :global(.so-header__notice-link:focus-visible) {
		outline-offset: calc(3px - var(--so-header-notice-pad));
	}
	@media (max-width: 1023.98px) {
		/* One paragraph at the notice's own size, so its lines are spaced as its text is. */
		.so-header__notice-inner {
			display: block;
			padding-block: var(--so-space-xs);
			font-family: var(--so-text-small-family);
			font-size: var(--so-text-small-size);
			line-height: var(--so-text-small-line-height);
			text-wrap: pretty;
		}
		.so-header__notice-text {
			display: inline;
			padding-block: 0;
		}
		/* The tag and the link each run in the sentence as one piece, moving to the next line whole when they no longer
		   fit, and wrapping inside only when longer than a line (large text). The link's margins take its padding back,
		   so the lines stay where they are, and the band's own padding holds its focus ring. */
		:where(.so-header__notice-inner) :global(.so-header__notice-link) {
			margin-block: calc(-1 * var(--so-header-notice-pad));
		}
	}
	@media (min-width: 1024px) {
		.so-header__notice-text {
			padding-block: var(--so-space-xs);
		}
	}

	/* The Container part: the bar. */
	.so-header__inner {
		display: flex;
		align-items: center;
		gap: var(--so-space-xs) var(--so-space-md);
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		min-height: 72px;
		margin-inline: auto;
		/* Air above and below a brand that wraps past the row's height; a one-line row is the 72 px it was. */
		padding-block: var(--so-space-sm);
		padding-inline: var(--so-container-gutter);
	}

	/* The identity takes the spare room on the bar, so whatever follows it (search, the links, the action) sits at the
	   row's end. On desktop it gives way to the links, which wrap within the navigation. */
	.so-header__identity {
		display: flex;
		flex: 0 1 auto;
		flex-direction: column;
		align-items: start;
		min-width: 0;
		margin-inline-end: auto;
	}
	/* "You are here", below desktop: the link's label in small type, on the same brand tab that marks it in the links,
	   tucked under the name. Hidden on desktop, where the links show it. */
	.so-header__here {
		display: none;
		padding-inline-start: var(--so-space-xs);
		border-inline-start: 3px solid var(--so-header-tab);
		color: inherit;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-button-weight);
		line-height: 1.2;
		overflow-wrap: anywhere;
	}
	:where(.so-header--surface-inverse) .so-header__here {
		color: inherit;
	}
	/* The line lies over the brand's padding (below), a step under the name clear of its focus ring, so presses on it go
	   through to the brand. */
	.so-header__here {
		position: relative;
		margin-block-start: var(--so-space-xs);
		pointer-events: none;
	}
	/* The identity: the logo and/or the name, at the section-title weight, a whole 44 px target. */
	.so-header__brand {
		display: inline-flex;
		align-items: center;
		gap: var(--so-space-sm);
		min-width: 44px;
		max-width: calc(100% + 2 * var(--so-header-here-pad, 0px));
		min-height: 44px;
		overflow-wrap: anywhere;
		color: inherit;
		font-family: var(--so-text-display-family);
		font-size: calc(1.1 * var(--so-text-h3-size));
		font-weight: var(--so-text-display-weight);
		line-height: 1.2;
		letter-spacing: var(--so-text-h3-tracking);
		text-decoration: none;
		/* With the "you are here" line under it, the brand's 44 px target is its words padded by one step on every side
		   (--so-header-here-pad, a one-line name's share of 44 px), taken back by its margins: the line sits a small
		   step under the name and the two centre on the bar as one group, rather than the name riding high over the
		   target's spare room. Its focus ring is drawn that step back, the usual 3 px from the words, so it clears the
		   line. Without the line the step is nothing. */
		padding: var(--so-header-here-pad, 0px);
		margin: calc(-1 * var(--so-header-here-pad, 0px));
	}
	/* design-lint-allow selector-weight: outweighs the base stylesheet's focus offset, which is itself a pseudo-class */
	.so-header__brand:focus-visible {
		outline-offset: calc(3px - var(--so-header-here-pad, 0px));
	}
	.so-header__brand:where(.so-header__brand--small) {
		--so-header-mark: 28px;
	}
	.so-header__brand:where(.so-header__brand--large) {
		--so-header-mark: 48px;
	}
	/* Keep the logo and name inside their share of the bar, even with a wide wordmark. */
	.so-header__name {
		min-width: 0;
		text-wrap: balance;
	}
	:where(.so-header__brand) :global(.so-header__logo) {
		width: auto;
		min-width: 0;
		max-width: 180px;
		height: var(--so-header-mark);
		object-fit: contain;
	}
	:where(.so-header__identity--paired) :global(.so-header__logo) {
		max-width: min(35%, 180px);
	}

	/* The search link: a whole 44 × 44 target on the bar, quiet until it is pointed at or leads to the page shown. */
	.so-header__search {
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		border-radius: var(--so-radius-sm);
		color: inherit;
	}
	:where(.so-header--surface-inverse) .so-header__search {
		color: inherit;
	}
	.so-header__search:where([aria-current='page']) {
		background: color-mix(in srgb, currentColor 8%, transparent);
		color: inherit;
	}
	.so-header__search-icon {
		width: 22px;
		height: 22px;
	}

	/* The menu button, below desktop: a labelled 44 px control with the secondary button's edge (a softer shade of its
	   text, which keeps 3:1 against the bar on every ground), so it reads as a button and not as decoration. The
	   summary's marker is replaced by the icon. */
	.so-header__menu {
		display: none;
		flex: none;
		max-width: max(44px, 30%);
	}
	.so-header__toggle {
		display: flex;
		align-items: center;
		gap: var(--so-space-xs);
		min-height: 44px;
		padding-inline: var(--so-space-sm);
		border: var(--so-space-button-secondary-edge, 1px) solid
			var(--so-surface-ink-secondary-edge, var(--so-color-button-secondary-edge, color-mix(in srgb, currentColor 66%, transparent)));
		border-radius: var(--so-radius-button);
		color: inherit;
		font-family: var(--so-text-button-family);
		font-size: var(--so-text-button-size);
		font-weight: var(--so-text-button-weight);
		line-height: 1;
		cursor: pointer;
		list-style: none;
	}
	.so-header__toggle::-webkit-details-marker {
		display: none;
	}
	:where(.so-header__menu[open]) .so-header__toggle {
		background: color-mix(in srgb, currentColor 7%, transparent);
	}
	.so-header__toggle-icon {
		flex: none;
		width: 22px;
		height: 22px;
	}
	.so-header__icon-close {
		display: none;
	}
	:where(.so-header__menu[open]) .so-header__icon-open {
		display: none;
	}
	:where(.so-header__menu[open]) .so-header__icon-close {
		display: block;
	}

	/* The navigation, on desktop: the links, then the action, at the end of the bar. */
	.so-header__nav {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		align-items: center;
		min-width: 0;
		gap: var(--so-space-md);
	}
	.so-header__list {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 var(--so-space-2xs);
	}
	.so-header__item {
		position: relative;
		display: flex;
		align-items: center;
	}
	/* Each link: the ink at the button weight, brand-blue under the pointer. Literal labels, a whole 44 px target. The
	   link to the page shown, or to the section it is in, is brand-blue and stands on a 3 px tab (below); in a
	   submenu's panel it is underlined instead. */
	:where(.so-header__item) > :global(.so-header__link) {
		display: block;
		min-height: 44px;
		padding-block: var(--so-space-sm);
		padding-inline: var(--so-space-sm);
		color: inherit;
		font-family: var(--so-text-button-family);
		font-size: var(--so-text-button-size);
		font-weight: var(--so-text-button-weight);
		line-height: 1.3;
		letter-spacing: var(--so-text-button-tracking);
		text-decoration: none;
		text-underline-offset: 0.3em;
		text-decoration-thickness: 2px;
	}
	:where(.so-header__item--current) > :global(.so-header__link) {
		color: var(--so-header-tab);
	}
	:where(.so-header--surface-inverse .so-header__item--current) > :global(.so-header__link) {
		color: var(--so-color-on-inverse);
	}
	/* The tab: a 3 px bar in the brand colour (the highlight on a dark header), drawn as a border so it survives
	   forced colours, standing on the bar's hairline under a top-level link on desktop and at the window's start edge
	   beside a row in the phone menu. Its shape, not only its colour, says "you are here". */
	:where(.so-header__list) > .so-header__item--current::after {
		content: '';
		position: absolute;
		inset-inline: var(--so-space-sm);
		inset-block-end: 0;
		border-block-end: 3px solid var(--so-header-tab);
		border-start-start-radius: var(--so-radius-sm);
		border-start-end-radius: var(--so-radius-sm);
		pointer-events: none;
	}
	/* On desktop, and on a tablet whose links fit on the bar, the links fill the bar's height, so the tab stands on the
	   hairline under the bar. */
	@media (min-width: 1024px) {
		.so-header__nav {
			align-self: stretch;
			align-items: stretch;
			margin-block: calc(-1 * var(--so-space-sm));
		}
		.so-header__list {
			align-items: stretch;
		}
		:where(.so-header__list) > .so-header__item {
			align-items: center;
		}
	}
	/* On a tablet the links keep a clear step from the name, wider than the step between links, so the name never reads
	   as the first of them, and the name keeps its width rather than wrapping. fit() measures with both in place, so a
	   bar without that room folds its links into the menu. */
	@media (min-width: 768px) and (max-width: 1023.98px) {
		:where(.so-header--inline) .so-header__identity {
			flex-shrink: 0;
			padding-inline-end: calc(var(--so-space-2xl) - var(--so-space-md));
		}
		:where(.so-header--inline) .so-header__nav {
			align-self: stretch;
			align-items: stretch;
			margin-block: calc(-1 * var(--so-space-sm));
		}
		:where(.so-header--inline) .so-header__list {
			align-items: stretch;
		}
		:where(.so-header--inline .so-header__list) > .so-header__item {
			align-items: center;
		}
	}

	/* A link with others under it: the link, then a button that shows them in a panel hanging below it. */
	:where(.so-header__group) > :global(.so-header__link) {
		padding-inline-end: var(--so-space-xs);
	}
	.so-header__sub-toggle {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: var(--so-header-sub-toggle);
		height: var(--so-header-sub-toggle);
		padding: 0;
		border: 0;
		border-radius: var(--so-radius-sm);
		background: transparent;
		color: inherit;
		cursor: pointer;
	}
	:where(.so-header--surface-inverse) .so-header__sub-toggle {
		color: inherit;
	}
	.so-header__sub-toggle:where([hidden]) {
		display: none;
	}
	.so-header__sub-toggle:where([aria-expanded='true']) {
		background: color-mix(in srgb, currentColor 8%, transparent);
		color: inherit;
	}
	.so-header__sub-icon {
		width: 18px;
		height: 18px;
	}
	:where(.so-header__sub-toggle[aria-expanded='true']) .so-header__sub-icon {
		transform: rotate(180deg);
	}
	/* Before the script, the submenu opens under the pointer: a strip the width of the link spans the 8 px between the
	   link and its panel, so the pointer crossing it stays on the group. */
	@media (min-width: 1024px) {
		:where(.so-header--plain) .so-header__group::before {
			content: '';
			position: absolute;
			inset-block-start: 100%;
			inset-inline: 0;
			height: var(--so-space-xs);
		}
	}
	/* The one raised surface: a compact panel with the popover shadow, 8 px below the bar. */
	.so-header__sub {
		position: absolute;
		inset-block-start: calc(100% + var(--so-space-xs));
		inset-inline-start: 0;
		z-index: 1;
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 15rem;
		max-width: min(20rem, calc(100vw - 2 * var(--so-container-gutter)));
		max-height: min(70vh, 480px);
		overflow-y: auto;
		padding: var(--so-space-xs);
		border: 1px solid var(--so-color-border);
		border-radius: var(--so-radius-md);
		--so-header-tab: var(--so-color-brand);
		background: var(--so-color-surface);
		color: var(--so-color-text);
		box-shadow: var(--so-shadow-md);
	}
	/* On the dark header a black shadow vanishes: the panel steps one tone lighter, with a ring. */
	:where(.so-header--surface-inverse) .so-header__sub {
		border-color: transparent;
		background: color-mix(in srgb, var(--so-color-inverse) 94%, var(--so-color-on-inverse));
		color: var(--so-color-on-inverse);
		box-shadow: 0 0 0 1px color-mix(in srgb, var(--so-color-on-inverse) 14%, transparent);
	}
	/* The last link's panel opens back from the row's end edge, so it stays inside the window. */
	:where(.so-header__group:last-child) > .so-header__sub {
		inset-inline-start: auto;
		inset-inline-end: 0;
	}
	.so-header__sub:where([hidden]) {
		display: none;
	}
	:where(.so-header__sub) > :where(.so-header__item) > :global(.so-header__link) {
		width: 100%;
		padding-block: var(--so-space-xs);
		padding-inline: var(--so-space-sm);
		border-radius: var(--so-radius-sm);
		overflow-wrap: anywhere;
		text-decoration: none;
	}
	/* In a submenu the current page is underlined as well: the tab marks its group. */
	:where(.so-header__sub > .so-header__item--current) > :global(.so-header__link) {
		text-decoration-line: underline;
	}
	/* Before the script, a submenu shows under the pointer or focus, where it can only be reached that way. */
	:where(.so-header--plain) .so-header__sub {
		display: none;
	}
	/* design-lint-allow hover-guard selector-weight: without scripts, hover is how a finger opens a submenu too, and the
	   group's class outweighs the submenu's own display at every size */
	:where(.so-header--plain) .so-header__group:where(:hover, :focus-within) > .so-header__sub {
		display: flex;
	}

	:where(.so-header__inner) > :global(.so-header__cta) {
		flex: none;
		align-self: center;
		max-width: min(22rem, 36%);
		overflow-wrap: anywhere;
	}
	:where(.so-header__inner) > :global(.so-header__cta:where(.so-btn--secondary)) {
		--so-btn-fg: var(--so-header-ink);
	}
	:where(.so-header__inner) > :global(.so-header__cta:where(.so-btn--primary)) {
		--so-btn-bg: var(--so-header-fill);
		--so-btn-fg: var(--so-header-fill-ink);
		--so-btn-bg-hover: color-mix(in srgb, var(--so-header-fill) 86%, var(--so-header-ink));
	}
	/* The action remains visible with the menu closed. Mark it in place at every width. */
	:where(.so-header__inner) > :global(.so-header__cta:where([aria-current])) {
		text-decoration-line: underline;
		text-decoration-thickness: 2px;
		text-underline-offset: 0.25em;
	}

	/* The current page's link and any hover share the one tone shift: hover is a colour, never a fill on a bar link.
	   Submenu rows take a faint fill so the panel's rows read as rows. */
	@media (hover: hover) {
		:where(.so-header__item) > :global(.so-header__link:where([href]:hover)) {
			color: var(--so-header-tab);
		}
		:where(.so-header--surface-inverse .so-header__item) > :global(.so-header__link:where([href]:hover)) {
			color: var(--so-color-accent);
		}
		:where(.so-header__sub) > :where(.so-header__item) > :global(.so-header__link:where([href]:hover)) {
			background: color-mix(in srgb, currentColor 7%, transparent);
		}
		.so-header__sub-toggle:where(:hover),
		.so-header__search:where(:hover),
		.so-header__toggle:where(:hover) {
			background: color-mix(in srgb, currentColor 7%, transparent);
			color: inherit;
		}
		:where(.so-header__notice-inner) :global(.so-header__notice-link:where(:hover)) {
			text-decoration-thickness: max(2px, 0.125em);
		}
	}

	/* Under a finger every control in the bar clears 44 px. */
	@media (pointer: coarse) {
		.so-header {
			--so-header-sub-toggle: 44px;
		}
	}

	/* Only colours move: a submenu opens, and its chevron turns, at once. */
	@media (prefers-reduced-motion: no-preference) {
		:where(.so-header__item) > :global(.so-header__link) {
			transition: color 150ms cubic-bezier(0.2, 0, 0, 1);
		}
		.so-header__search,
		.so-header__toggle,
		.so-header__sub-toggle {
			transition: background-color 150ms cubic-bezier(0.2, 0, 0, 1);
		}
	}

	/*
	 * Below desktop the links fold into the menu: an opaque panel hanging from the bar, full width, each link a ruled
	 * 48 px row from the page's edge, a submenu open in place under its link, and the action at the foot, full width.
	 * Taller than the space under the bar, it scrolls on its own. It takes the header's own ground. On a tablet the
	 * script puts the links back on the bar when it has measured that they fit there (so-header--inline); without it,
	 * they stay folded.
	 */
	@media (max-width: 1023.98px) {
		/* The name counts as 8rem when the bar decides what fits on its row, then takes all the room left, so it wraps
		   (between words) only when that room is short, and only a long action goes to the second row. */
		:where(.so-header:not(.so-header--inline)) .so-header__identity {
			flex: 1 1 8rem;
		}
		:where(.so-header:not(.so-header--inline)) .so-header__menu {
			display: block;
		}
		:where(.so-header:not(.so-header--inline)) .so-header__nav {
			position: absolute;
			inset-block-start: 100%;
			inset-inline: 0;
			display: none;
			flex-direction: column;
			flex-wrap: nowrap;
			justify-content: flex-start;
			align-items: stretch;
			gap: var(--so-space-lg);
			/* No taller than the window below where it starts (measured as it opens), so its last link can be reached by
			   scrolling the panel alone. */
			max-height: calc(100vh - 100% + var(--so-header-notice, 0px));
			max-height: calc(100dvh - var(--so-header-menu-top, 100%));
			overflow-y: auto;
			/* Room above the first link and below the last for their focus rings, which the panel's scrolling would
			   otherwise clip; the panel's own rule closes it under the last row, which draws none. */
			padding-block: var(--so-space-xs);
			padding-inline: var(--so-container-gutter);
			/* The panel hangs over the bar's own hairline, so it draws the rule again between the bar and its links. */
			border-block: 1px solid var(--so-header-line);
			background: var(--so-header-bg);
			/* The open menu is a layer over the page: its shadow, and a scrim that dims the page below it so the last
			   link never runs into the text under it. The scrim is a spread shadow clipped at the panel's top edge, so
			   the bar above stays as it is. */
			box-shadow:
				var(--so-shadow-md),
				0 0 0 100vmax color-mix(in srgb, var(--so-color-inverse) 45%, transparent);
			clip-path: inset(0 -100vmax -100vmax -100vmax);
		}
		:where(.so-header--surface-inverse:not(.so-header--inline)) .so-header__nav {
			box-shadow: 0 0 0 100vmax color-mix(in srgb, var(--so-color-inverse) 60%, transparent);
		}
		:where(.so-header:not(.so-header--inline) .so-header__menu[open]) ~ .so-header__nav {
			display: flex;
		}
		:where(.so-header:not(.so-header--inline)) .so-header__list {
			flex-direction: column;
			align-items: stretch;
			gap: 0;
		}
		:where(.so-header:not(.so-header--inline)) .so-header__item {
			display: block;
		}
		:where(.so-header:not(.so-header--inline) .so-header__list) > .so-header__item:where(:not(:last-child)) {
			border-block-end: 1px solid var(--so-header-line);
		}
		:where(.so-header:not(.so-header--inline) .so-header__item) > :global(.so-header__link) {
			display: flex;
			align-items: center;
			min-height: 48px;
			padding-block: var(--so-space-xs);
			padding-inline: 0;
			font-size: var(--so-text-body-size);
			text-underline-offset: 0.3em;
		}
		:where(.so-header:not(.so-header--inline)) .so-header__group {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
		}
		/* Its own width first, then the spare room: a basis of nothing would sit beside the submenu's full-width row. */
		:where(.so-header:not(.so-header--inline) .so-header__group) > :global(.so-header__link) {
			flex: 1 0 auto;
			min-width: 0;
		}
		:where(.so-header:not(.so-header--inline)) .so-header__sub-toggle {
			width: 48px;
			height: 48px;
			margin-inline-end: calc(-1 * var(--so-space-sm));
		}
		/* A submenu lies open in the menu, under its link, indented, its rows ruled like the others. */
		:where(.so-header:not(.so-header--inline)) .so-header__sub {
			position: static;
			flex-basis: 100%;
			min-width: 0;
			max-width: none;
			max-height: none;
			overflow: visible;
			margin: 0;
			padding: 0;
			padding-inline-start: var(--so-space-md);
			border: 0;
			border-radius: 0;
			background: transparent;
			color: inherit;
			box-shadow: none;
		}
		:where(.so-header:not(.so-header--inline) .so-header__sub) > .so-header__item {
			border-block-start: 1px solid var(--so-header-line);
		}
		:where(.so-header:not(.so-header--inline) .so-header__sub) > :where(.so-header__item) > :global(.so-header__link) {
			display: flex;
			align-items: center;
			min-height: 44px;
			padding-block: var(--so-space-xs);
			padding-inline: 0;
			border-radius: 0;
			color: inherit;
			font-size: var(--so-text-body-size);
			font-weight: var(--so-text-small-weight);
		}
		:where(.so-header--surface-inverse:not(.so-header--inline) .so-header__sub) > :where(.so-header__item) > :global(.so-header__link) {
			color: inherit;
		}
		/* Below desktop the bar's pieces sit closer together, and when the name, the menu button, the action (and
		   Studio's Light/Dark switch or cart button) cannot share a row, the bar takes a second one, in reading order:
		   the action moves down rather than squeezing the name. */
		:where(.so-header:not(.so-header--inline)) .so-header__inner {
			flex-wrap: wrap;
			column-gap: var(--so-space-sm);
		}
		:where(.so-header:not(.so-header--inline)) .so-header__here {
			display: block;
		}
		:where(.so-header:not(.so-header--inline)) .so-header__identity:where(:has(> .so-header__here)) {
			--so-header-here-pad: max(0px, (44px - 1lh) / 2);
		}
		/* A row's tab: at the window's start edge, the height of the row. */
		:where(.so-header:not(.so-header--inline) .so-header__list) > .so-header__item--current::after {
			inset-block: 0;
			inset-inline: calc(-1 * var(--so-container-gutter)) auto;
			border-block-end: 0;
			border-inline-start: 4px solid var(--so-header-tab);
			border-radius: 0;
		}
		/* The action stays on the bar, after the menu button: compact, a whole 44 px target, its label wrapping inside a
		   bounded width rather than pushing the name off the bar. */
		:where(.so-header:not(.so-header--inline) .so-header__inner) > :global(.so-header__cta) {
			flex-shrink: 1;
			max-width: 11rem;
			min-height: 44px;
			padding-block: var(--so-space-2xs);
			padding-inline: var(--so-space-sm);
			line-height: 1.2;
		}
		/* Before the script, every submenu lies open in the menu. */
		:where(.so-header--plain) .so-header__sub {
			display: flex;
		}
		:where(.so-header--plain) .so-header__sub-toggle {
			display: none;
		}
	}

	/*
	 * On desktop, links too many for one row beside the name and the action fold into the same menu (the script
	 * measures the row and sets so-header--folded) rather than stacking rows in the bar: the ruled rows as below
	 * desktop, in a bounded dropdown at the bar's content end edge under Menu (not a sheet across the page), and the
	 * "you are here" line under the name.
	 */
	@media (min-width: 1024px) {
		:where(.so-header--folded) .so-header__menu {
			display: block;
		}
		:where(.so-header--folded) .so-header__nav {
			position: absolute;
			inset-block-start: calc(100% + var(--so-space-2xs));
			inset-inline-start: auto;
			inset-inline-end: max(var(--so-container-gutter), calc((100% - var(--so-container-content)) / 2));
			width: min(24rem, calc(100% - 2 * var(--so-container-gutter)));
			display: none;
			flex-direction: column;
			flex-wrap: nowrap;
			justify-content: flex-start;
			align-items: stretch;
			align-self: auto;
			gap: var(--so-space-lg);
			max-height: calc(100vh - 100% + var(--so-header-notice, 0px));
			max-height: calc(100dvh - var(--so-header-menu-top, 100%));
			overflow-y: auto;
			margin-block: 0;
			padding-block: var(--so-space-xs);
			padding-inline: var(--so-space-lg);
			border: 1px solid var(--so-header-line);
			border-radius: var(--so-radius-md);
			background: var(--so-header-bg);
			box-shadow: var(--so-shadow-md);
		}
		:where(.so-header--folded .so-header__menu[open]) ~ .so-header__nav {
			display: flex;
		}
		:where(.so-header--folded) .so-header__list {
			flex-direction: column;
			align-items: stretch;
			gap: 0;
		}
		:where(.so-header--folded) .so-header__item {
			display: block;
		}
		:where(.so-header--folded .so-header__list) > .so-header__item:where(:not(:last-child)) {
			border-block-end: 1px solid var(--so-header-line);
		}
		:where(.so-header--folded .so-header__item) > :global(.so-header__link) {
			display: flex;
			align-items: center;
			min-height: 48px;
			padding-block: var(--so-space-xs);
			padding-inline: 0;
			font-size: var(--so-text-body-size);
		}
		:where(.so-header--folded) .so-header__group {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
		}
		:where(.so-header--folded .so-header__group) > :global(.so-header__link) {
			flex: 1 0 auto;
			min-width: 0;
		}
		:where(.so-header--folded) .so-header__sub-toggle {
			width: 48px;
			height: 48px;
			margin-inline-end: calc(-1 * var(--so-space-sm));
		}
		:where(.so-header--folded) .so-header__sub {
			position: static;
			flex-basis: 100%;
			min-width: 0;
			max-width: none;
			max-height: none;
			overflow: visible;
			margin: 0;
			padding: 0;
			padding-inline-start: var(--so-space-md);
			border: 0;
			border-radius: 0;
			background: transparent;
			color: inherit;
			box-shadow: none;
		}
		:where(.so-header--folded .so-header__sub) > .so-header__item {
			border-block-start: 1px solid var(--so-header-line);
		}
		:where(.so-header--folded .so-header__sub) > :where(.so-header__item) > :global(.so-header__link) {
			min-height: 44px;
			border-radius: 0;
			color: inherit;
			font-weight: var(--so-text-small-weight);
		}
		:where(.so-header--folded.so-header--surface-inverse .so-header__sub) > :where(.so-header__item) > :global(.so-header__link) {
			color: inherit;
		}
		:where(.so-header--folded) .so-header__here {
			display: block;
		}
		:where(.so-header--folded) .so-header__identity:where(:has(> .so-header__here)) {
			--so-header-here-pad: max(0px, (44px - 1lh) / 2);
		}
		/* A row's tab: just before the row, which starts at the bar's content edge rather than the window's. */
		:where(.so-header--folded .so-header__list) > .so-header__item--current::after {
			inset-block: 0;
			inset-inline: calc(-1 * var(--so-space-md)) auto;
			border-block-end: 0;
			border-inline-start: 4px solid var(--so-header-tab);
			border-radius: 0;
		}
	}

	/* On a narrow phone the menu button is its icon alone, a 44 px square, so the action keeps its words beside it; the
	   button's name stays for screen readers. */
	@media (max-width: 479.98px) {
		.so-header__toggle {
			justify-content: center;
			width: 44px;
			padding-inline: 0;
		}
		/* A phone's bar is short: the name counts for a little less and the action's padding is tighter, so a short name,
		   the menu button and an action of three short words ("Ask about lessons") share one row. */
		.so-header__identity {
			flex-basis: 5.5rem;
		}
		:where(.so-header__inner) > :global(.so-header__cta) {
			padding-inline: var(--so-space-xs);
			font-size: var(--so-text-small-size);
		}
		:where(.so-header:not(.so-header--inline)) .so-header__inner {
			column-gap: var(--so-space-xs);
		}
		.so-header__toggle-label {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
	}

	@media (max-width: 1023.98px) {
		:where(.so-header:not(.so-header--inline)) .so-header__identity--paired {
			flex-basis: min(9rem, 65%);
		}
		/* A long name and the menu stay together before the action takes the next line. */
		:where(.so-header:not(.so-header--inline)) .so-header__identity--long {
			flex-basis: min(13rem, 65%);
		}
	}

	@media (forced-colors: active) {
		:where(.so-header__list) > .so-header__item--current::after {
			border-color: Highlight;
		}
	}

	/*
	 * The bar is one joined row, as the theme's boards are: each link a full-height cell between hairlines, the page
	 * shown a tinted cell on its tab, and the action the last cell, filled, out to the page's own edge.
	 */
	@media (min-width: 1024px) {
		.so-header__inner:where(.so-header:not(.so-header--folded) *) {
			column-gap: 0;
			max-width: none;
			padding-block: 0;
			padding-inline-start: max(var(--so-container-gutter), calc((100% - var(--so-container-content)) / 2));
		}
		.so-header__inner:where(.so-header:not(.so-header--folded) *):where(:has(> :global(.so-header__cta:last-child))) {
			padding-inline-end: 0;
		}
		.so-header__identity:where(.so-header:not(.so-header--folded) *) {
			padding-inline-end: var(--so-space-lg);
		}
		.so-header__nav:where(.so-header:not(.so-header--folded) *) {
			margin-block: 0;
		}
		.so-header__list:where(.so-header:not(.so-header--folded) *) {
			column-gap: 0;
		}
		.so-header__item:where(.so-header:not(.so-header--folded) .so-header__list > *) {
			min-height: 72px;
			border-inline-start: 1px solid var(--so-header-line);
		}
		:where(.so-header:not(.so-header--folded) .so-header__list > .so-header__item) > :global(.so-header__link) {
			padding-inline: clamp(var(--so-space-sm), 1.3vw, var(--so-space-lg));
		}
		.so-header__item--current:where(.so-header:not(.so-header--folded) .so-header__list > *) {
			background: color-mix(in srgb, var(--so-header-tab) 9%, transparent);
		}
		.so-header__item--current:where(.so-header:not(.so-header--folded) .so-header__list > *)::after {
			inset-inline: 0;
			border-radius: 0;
		}
		:where(.so-header:not(.so-header--folded) .so-header__inner) > :global(.so-header__cta) {
			align-self: stretch;
			align-items: center;
			min-height: 72px;
			padding-inline: var(--so-space-lg);
			border-radius: 0;
		}
		:where(.so-header:not(.so-header--folded) .so-header__inner) > :global(.so-header__cta:where(.so-btn--secondary)) {
			border-width: 0;
			border-inline-start: 1px solid var(--so-header-line);
			background: none;
		}
		:where(.so-header:not(.so-header--folded) .so-header__inner) > :global(.so-header__cta:where(:focus-visible)) {
			outline-offset: -5px;
			/* Drawn on the action itself, so in its own ink. */
			outline-color: currentColor;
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
		border: 2px solid var(--so-color-brand);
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
		border-radius: var(--so-radius-sm);
		background: var(--so-color-accent);
		color: var(--so-color-on-accent, oklch(from var(--so-color-text) min(l, 0.34) c h));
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
