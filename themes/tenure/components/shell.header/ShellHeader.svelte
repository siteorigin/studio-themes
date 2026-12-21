<script>
	/**
	 * Tenure's header: an information row (where the firm is and when it opens, or the wording its regulator asks for, at
	 * the start; its phone and email at the end), then an optional notice, then the main row: the practice's name large in the serif, leading
	 * home, four or five links, an optional quiet client-login link and one outlined action. On phones the bar folds
	 * into the menu, under its links, so the wording is never lost; the bar and the notice scroll away while the row
	 * stays at the top.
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
		siteName = 'Harrow & Lane',
		logo = { src: null, alt: '' },
		showSiteName = true,
		logoSize = 'medium',
		links = [],
		navigationRow = 'auto',
		ctaLabel = '',
		ctaLink = null,
		ctaStyle = 'secondary',
		showSearch = false,
		searchLayout = 'page',
		searchSide = 'right',
		searchTop = 'below',
		searchStyle = 'adaptive',
		notice = '',
		noticeLabel = '',
		noticeLink = null,
		// A reminder for the author (Project health reads it); the header shows the notice until it is cleared.
		noticeEndDate: _noticeEndDate = '',
		surface = 'background',
		sticky = true,
		regulatory = '14 Kestrel Row, Ambridge. Monday to Friday, 9am to 5.30pm',
		phone = '',
		email = '',
		callLabel = 'Call',
		loginLabel = '',
		loginLink = null,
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
			if (!has(item?.label)) continue;
			if (item.sub === true && out.length) out[out.length - 1].children.push(item);
			else out.push({ item, children: [] });
		}
		return out;
	});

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
	// The regulatory bar: its wording and the firm's phone and email, each shown when given.
	const regulatoryText = $derived(typeof regulatory === 'string' ? regulatory.trim() : '');
	const phoneText = $derived(typeof phone === 'string' ? phone.trim() : '');
	const emailText = $derived(typeof email === 'string' ? email.trim().replace(/^mailto:/i, '').trim() : '');
	// A contact line can contain words instead of a number. Keep those words, without a link to an empty address.
	const number = $derived(phoneText.normalize('NFKC')
		.replace(/[٠-٩۰-۹]/g, (n) => String(n.charCodeAt(0) - (n >= '۰' ? 0x06f0 : 0x0660)))
		.replace(/[^\d+]/g, ''));
	const telHref = $derived(/\d/.test(number) ? `tel:${number}` : '');
	const hasBar = $derived(!!(regulatoryText || phoneText || emailText));
	const loginShown = $derived(has(loginLabel) && !!loginLink?.href);
	// Only a header with links or an action has a menu: a button that opens nothing is left out.
	const hasMenu = $derived(groups.length > 0 || ctaShown || loginShown);
	const below = $derived(navigationRow === 'below' || groups.length > 6);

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

	// Opening or closing the phone menu folds any open submenu away, unless focus is already inside the navigation.
	function onMenuToggle() {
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
		// The bar and the notice above the row both scroll away: the last of them is the edge the row is pinned at.
		const notice = [...el.querySelectorAll('.hdr__bar, .so-header__notice')].filter((part) => part.getClientRects().length).pop();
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
				// Asked just as the search page asks, and without that page itself, which its own list leaves out: the first
				// matches here are the first ones there.
				const answer = await searchSite(words, { signal: asking.signal, language: language(), limit: 13 });
				if (asking !== finderAsking) return;
				const others = answer.results.filter((result) => resolve(result.route) !== resolve(searchRoute));
				finderFound = { words, total: answer.total - (answer.results.length - others.length), results: others.slice(0, FINDER_SHOWN) };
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

<header class={['so-header', `so-header--surface-${surface}`, surface === 'inverse' && 'so-header--tone-inverse', below && 'so-header--below', sticky && 'so-header--sticky', so_o?.root, className]} id={so_id} data-search-ignore bind:this={header}>
	{#if hasBar}
		<div class={['hdr__bar', !hasMenu && 'hdr__bar--alone']}>
			<div class="hdr__bar-inner">
				{#if regulatoryText}<p data-so-text={so_text?.('regulatory')} class="hdr__regulatory">{regulatoryText}</p>{/if}
				{#if phoneText || emailText}
					<p class="hdr__reach">
						{#if phoneText}
							{#if telHref}<a class="so-plain-link hdr__reach-link" href={telHref} dir="ltr" data-so-text={so_text?.('phone')}>{phoneText}</a>
							{:else}<span data-so-text={so_text?.('phone')}>{phoneText}</span>{/if}
						{/if}
						{#if emailText}<a class="so-plain-link hdr__reach-link" href={`mailto:${emailText}`} dir="ltr" data-so-text={so_text?.('email')}>{emailText}</a>{/if}
					</p>
				{/if}
			</div>
		</div>
	{/if}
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
			class={[
				'so-header__brand',
				`so-header__brand--${logoSize}`,
				name.length > 18 && 'so-header__brand--long',
				searchRoute && telHref && has(callLabel) && (callLabel.length > 6 || name.length > 18) && 'hdr__wide-row',
				(name.length > 30 || (nameShown && logo?.src)) && 'so-header__brand--extended'
			]}
			href={resolve(home())}
			aria-label={nameShown || logoAlt ? undefined : name || text().home}
			lang={nameShown || logoAlt || name ? undefined : textLang('home')}
		>
			{#if logo?.src}<SoImage image={nameShown ? { ...logo, decorative: true } : logo} eager class={['so-header__logo', so_o?.logo]} />{/if}
			{#if nameShown}
				<span data-so-text={so_text?.('siteName')} class={['so-header__name', so_o?.brand]}>{name}</span>
			{:else if !logo?.src}
				<span class={['so-header__name', so_o?.brand]} lang={textLang('home')}>{text().home}</span>
			{/if}
		</a>
		{#if searchRoute}
			<a
				class={['so-header__search', 'hdr__search--' + searchStyle]}
				href={resolve(searchRoute)}
				aria-current={onSearchPage ? 'page' : undefined}
				aria-label={text().searchLink}
				lang={textLang('searchLink')}
				title={text().searchLink}
				aria-haspopup={live && searchOver ? 'dialog' : undefined}
				onclick={openFinder}
				bind:this={searchLink}
			>
				<svg class="hdr__lens" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
					<circle cx="10.5" cy="10.5" r="7" />
					<path d="m15.5 15.5 6 6" />
				</svg>
				<span class="hdr__search-label">{text().searchLink}</span>
			</a>
		{/if}
		{#if telHref && has(callLabel)}
			<!-- On phones the number is one tap away beside the menu. -->
			<a class="so-plain-link hdr__call" href={telHref} data-so-text={so_text?.('callLabel')}>{callLabel}</a>
		{/if}
		{#if hasMenu}
			<!-- The browser says whether the menu is expanded, so the button's name stays the same either way. -->
			<details class="so-header__menu" hidden bind:this={menu} ontoggle={onMenuToggle}>
				<summary class="so-header__toggle" aria-controls="so-site-nav" bind:this={toggle}><span lang={textLang('menu')}>{text().menu}</span></summary>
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
									{@render menuLink(item)}
									<button
										type="button"
										class="so-header__sub-toggle"
										hidden={!live}
										aria-expanded={live ? openSub === item.id : undefined}
										aria-controls={subId(item.id)}
										onclick={() => (openSub = openSub === item.id ? null : item.id)}
										onkeydown={(e) => onSubToggleKeydown(e, item.id)}
									>
										<!-- The link's own name keeps the page's language; the words around it may be English. -->
										<span class="so-visually-hidden">{#each fillParts(text().submenu, { link: item.label }) as part}{#if part.name || !textLang('submenu')}{part.text}{:else}<span lang={textLang('submenu')}>{part.text}</span>{/if}{/each}</span>
										<svg class="hdr__chevron" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" /></svg>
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
				{#if loginShown}
					<SoLink data-so-text={so_text?.('loginLabel')} link={loginLink} appearance="plain" data-siteorigin-event={loginLink.event} onclick={chose} class="hdr__login">{loginLabel}</SoLink>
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
				{#if hasBar}
					<!-- On phones the bar's words close the menu, so they are never lost with the bar. -->
					<div class="hdr__fold">
						{#if phoneText || emailText}
							<p class="hdr__fold-reach">
								{#if phoneText}
									{#if telHref}<a class="so-plain-link" href={telHref} dir="ltr">{phoneText}</a>
									{:else}<span>{phoneText}</span>{/if}
								{/if}
								{#if emailText}<a class="so-plain-link" href={`mailto:${emailText}`} dir="ltr">{emailText}</a>{/if}
							</p>
						{/if}
						{#if regulatoryText}<p class="hdr__fold-regulatory">{regulatoryText}</p>{/if}
					</div>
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
	/* The header's ground, from its Background setting: paper by default. */
	.so-header {
		--hdr-ground: var(--so-color-background);
		--hdr-ink: var(--so-color-text);
		--hdr-quiet: var(--so-color-muted);
		--hdr-mark: var(--so-color-brand);
		position: relative;
		z-index: 20;
		overflow-wrap: anywhere;
		background-color: var(--hdr-ground);
		color: var(--hdr-ink);
		border-block-end: 1px solid var(--so-color-border);
	}
	.so-header:where(.so-header--surface-surface) {
		--hdr-ground: var(--so-color-surface);
	}
	.so-header:where(.so-header--surface-subtle) {
		--hdr-ground: var(--so-color-surface-alt);
	}
	.so-header:where(.so-header--surface-inverse) {
		--hdr-ground: var(--so-color-inverse);
		--hdr-ink: var(--so-color-on-inverse);
		--hdr-quiet: color-mix(in srgb, var(--so-color-on-inverse) 78%, transparent);
		--hdr-mark: var(--so-color-on-inverse);
		--so-surface-ink: var(--so-color-on-inverse);
		--so-surface-ink-text: var(--so-color-inverse);
		--so-surface-ink-hover: color-mix(in srgb, var(--so-color-on-inverse) 88%, var(--so-color-inverse));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 58%, transparent);
		border-block-end-color: color-mix(in srgb, var(--so-color-on-inverse) 18%, transparent);
	}
	/* A class of specificity, after the header's own position, so Stick to top wins over it. */
	.so-header:where(.so-header--sticky) {
		position: sticky;
		inset-block-start: calc(-1 * var(--so-header-notice, 0px));
	}
	/* The bar above slides away once the page scrolls; a keyboard visitor tabbing into it brings it back into view. */
	.so-header:where(.so-header--sticky:has(:is(.hdr__bar, .so-header__notice) :focus-visible)) {
		inset-block-start: 0;
	}

	/* The information row: the header's own ground and a hairline, small, one line, desktop only (phones carry it in the
	   menu's fold), so the plaque under it is the first deep thing on the page. */
	.hdr__bar {
		display: none;
		border-block-end: 1px solid color-mix(in srgb, currentColor 16%, transparent);
		color: var(--hdr-ink);
		font-family: var(--so-font-body);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
	}
	.hdr__bar-inner,
	.so-header__inner {
		width: 100%;
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	/* A long line that wraps keeps air above and below it. */
	.hdr__bar-inner {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 0 var(--so-space-lg);
		min-height: 44px;
	}
	.hdr__regulatory {
		padding-block: var(--so-space-xs);
		color: var(--hdr-quiet);
	}
	.hdr__reach {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		min-width: 0;
		gap: 0 var(--so-space-lg);
		font-variant-numeric: tabular-nums;
	}
	.hdr__reach-link {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		min-width: 44px;
		max-width: 100%;
		color: inherit;
		font-weight: var(--so-text-button-weight);
	}
	@media (hover: hover) {
		.hdr__reach-link:where(:hover) {
			text-decoration: underline;
			text-underline-offset: 3px;
		}
	}
	@media (min-width: 1024px) {
		.hdr__bar {
			display: block;
		}
	}

	.hdr__bar:where(.hdr__bar--alone) {
		display: block;
	}
	.so-header__notice {
		/* On linen whatever the bar's ground, so a deep header's light focus ring does not reach it. */
		--so-surface-ink: initial;
		--so-surface-ink-text: initial;
		--so-surface-ink-hover: initial;
		--so-surface-ink-secondary: initial;
		--so-surface-ink-secondary-edge: initial;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: var(--so-space-xs) var(--so-space-md);
		padding: var(--so-space-sm) var(--so-container-gutter);
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-text);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		text-align: center;
		border-block-end: 1px solid var(--so-color-border);
	}
	:where(.so-header__notice) :global(.so-header__notice-link) {
		min-height: 44px;
		min-width: 44px;
		padding-block: max(0px, calc((44px - 1lh) / 2));
		margin-block: min(0px, calc((1lh - 44px) / 2));
		color: var(--so-color-brand);
		font-weight: var(--so-text-button-weight);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	/* The row: wordmark at the start, navigation at the end. */
	.so-header__inner {
		position: relative;
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: var(--so-space-xs) var(--so-space-md);
		min-height: 4.6875rem;
		padding-block: var(--so-space-xs);
	}
	.so-header__brand {
		display: inline-flex;
		align-items: center;
		gap: var(--so-space-sm);
		/* Reserve a useful measure for the name before the links wrap onto their own line. */
		flex: 1 1 10rem;
		min-width: min(100%, 6rem);
		max-width: 100%;
		min-height: 44px;
		margin-inline-end: auto;
		color: inherit;
		text-decoration: none;
	}
	/* A long firm name wraps to balanced lines. */
	.so-header__name {
		font-family: var(--so-font-display);
		font-size: calc(var(--so-text-h3-size) * 1.2);
		font-weight: var(--so-text-h3-weight);
		line-height: 1;
		letter-spacing: var(--so-text-h3-tracking);
		text-wrap: balance;
		min-width: 0;
		hyphens: auto;
	}
	/* A long name is set a step smaller, so it holds two lines on a phone and one or two beside the links. */
	.so-header__name:where(.so-header__brand--long .so-header__name) {
		font-size: var(--so-text-h4-size, var(--so-text-lead-size));
		font-weight: var(--so-text-h3-weight);
		line-height: 1.1;
	}
	@media (min-width: 768px) {
		.so-header__name:where(.so-header__brand--long .so-header__name) {
			font-size: calc(var(--so-text-h3-size) * 1.05);
		}
	}
	:where(.so-header__brand) :global(.so-header__logo) {
		width: auto;
		max-width: min(100%, 12rem);
		object-fit: contain;
		height: 2.25rem;
	}
	:where(.so-header__brand:has(.so-header__name)) :global(.so-header__logo) {
		max-width: 40%;
	}
	:where(.so-header__brand--small) :global(.so-header__logo) {
		height: 1.5rem;
	}
	:where(.so-header__brand--large) :global(.so-header__logo) {
		height: 3rem;
	}
	.so-header__search {
		order: 0;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		max-width: 100%;
		min-height: max(44px, 2.75rem);
		min-width: 44px;
		color: var(--hdr-quiet);
		font-size: var(--so-text-small-size);
		text-decoration: none;
	}
	.hdr__lens {
		display: none;
	}
	:where(.hdr__search--icon) .hdr__lens {
		display: block;
	}
	:where(.hdr__search--icon) .hdr__search-label {
		display: none;
	}
	@media (max-width: 1279.98px) {
		:where(.hdr__search--adaptive) .hdr__lens {
			display: block;
		}
		:where(.hdr__search--adaptive) .hdr__search-label {
			display: none;
		}
	}
	.so-header__search:where([aria-current='page']) {
		color: var(--hdr-mark);
	}

	.so-header__nav {
		display: flex;
		align-items: center;
		gap: var(--so-space-lg);
		max-width: 100%;
		min-width: 0;
	}
	.so-header__list {
		display: flex;
		align-items: center;
		gap: var(--so-space-lg);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.so-header__item {
		min-width: 0;
		max-width: 100%;
		position: relative;
	}
	.so-header__group {
		display: flex;
		align-items: center;
		gap: 2px;
	}
	:where(.so-header__item) :global(.so-header__link) {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 2.75rem;
		min-height: max(44px, 2.75rem);
		color: var(--hdr-ink);
		font-family: var(--so-font-body);
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-small-weight);
		text-decoration: none;
		text-underline-offset: 6px;
		text-decoration-thickness: 1px;
	}
	:where(.so-header__item--current) > :global(.so-header__link) {
		color: var(--hdr-mark);
		text-decoration: underline;
	}
	.so-header__sub-toggle {
		display: inline-grid;
		place-items: center;
		width: 44px;
		height: 44px;
		flex: none;
		padding: 0;
		border: 0;
		background: none;
		color: var(--hdr-quiet);
		cursor: pointer;
	}
	/* Until the script starts the button keeps its place unseen, so the menu never shifts sideways when it arrives. */
	.so-header__sub-toggle:where([hidden]) {
		visibility: hidden;
	}
	.hdr__chevron {
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	@media (prefers-reduced-motion: no-preference) {
		.hdr__chevron {
			transition: transform 150ms cubic-bezier(0.2, 0, 0, 1);
		}
	}
	:where(.so-header__sub-toggle:where([aria-expanded='true'])) .hdr__chevron {
		transform: rotate(180deg);
	}
	.so-header__sub {
		/* A submenu opens on a light ground whatever the bar's: it takes that ground's ink, accent and focus ring, so a
		   deep header's light ring and accent never land on it. */
		--hdr-ink: var(--so-color-text);
		--hdr-quiet: var(--so-color-muted);
		--hdr-mark: var(--so-color-brand);
		--so-surface-ink: initial;
		--so-surface-ink-text: initial;
		--so-surface-ink-hover: initial;
		--so-surface-ink-secondary: initial;
		--so-surface-ink-secondary-edge: initial;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	:where(.so-header__sub) :global(.so-header__link) {
		color: var(--so-color-text);
	}
	:where(.so-header__sub .so-header__item--current) > :global(.so-header__link) {
		color: var(--so-color-brand);
	}
	:global(.hdr__login) {
		display: inline-flex;
		align-items: center;
		min-height: max(44px, 2.75rem);
		color: var(--hdr-quiet);
		font-size: var(--so-text-small-size);
		text-decoration: none;
	}
	@media (hover: hover) {
		:where(.so-header__item) :global(.so-header__link:where(:hover)),
		:global(.hdr__login:where(:hover)),
		.so-header__search:where(:hover) {
			color: var(--hdr-mark);
			text-decoration: underline;
		}
		.so-header__sub-toggle:where(:hover) {
			color: var(--hdr-mark);
		}
	}
	:where(.so-header__nav) :global(.so-header__cta) {
		min-height: max(44px, 2.75rem);
		padding-block: 0.55em;
	}
	.hdr__fold,
	.hdr__call {
		display: none;
	}

	/* Wide screens: one row, submenus drop below their link on paper with the theme's one float. */
	@media (min-width: 1024px) {
		.so-header__menu {
			display: none;
		}
		.so-header__nav {
			flex-wrap: wrap;
			justify-content: flex-end;
			margin-inline-start: auto;
			row-gap: var(--so-space-xs);
		}
		.so-header__list {
			flex-wrap: wrap;
		}
		:where(.so-header--below) .so-header__nav {
			flex-basis: 100%;
			flex-wrap: nowrap;
			justify-content: space-between;
			border-block-start: 1px solid color-mix(in srgb, currentColor 22%, transparent);
			padding-block-start: var(--so-space-xs);
		}
		:where(.so-header--below) .so-header__list {
			flex: 1 1 0;
			min-width: 0;
		}
		:where(.so-header--below .so-header__nav) :global(:where(.so-header__cta, .hdr__login)) {
			max-width: 32%;
		}
		:where(.so-header--below) .so-header__search {
			order: 0;
		}
		/* A little air each side of a top-level label, taken back from the gap, so its focus ring stands clear of the
		   word without moving the row. */
		.so-header__list {
			gap: 0 max(0px, calc(var(--so-space-lg) - 2 * var(--so-space-xs)));
		}
		:where(.so-header__list > .so-header__item) :global(.so-header__link) {
			padding-inline: var(--so-space-xs);
		}
		/* The arrow and the text keep separate hit areas. */
		:where(.so-header__group) > :global(.so-header__link) {
			padding-inline-end: 0;
		}
		/* Before the script, pointing at the link opens its list, so the arrow already shows; the button waits. */
		:where(.so-header__sub-toggle:where([hidden])) .hdr__chevron {
			visibility: visible;
		}
		.so-header__sub {
			position: absolute;
			inset-block-start: calc(100% + var(--so-space-xs));
			/* Its labels start on the line of the label that opened it (the top-level link is inset by xs). */
			inset-inline-start: calc(var(--so-space-xs) - var(--so-space-md));
			min-width: min(15rem, 80vw);
			/* A long submenu scrolls inside the space under the bar, so a focused link never sits off the screen. */
			max-width: min(22rem, 80vw);
			max-height: calc(100dvh - var(--so-header-offset, 4.5rem) - var(--so-space-lg));
			overflow-y: auto;
			overscroll-behavior: contain;
			padding: var(--so-space-xs) 0;
			background-color: var(--so-color-surface);
			border: 1px solid var(--so-color-border);
			border-radius: var(--so-radius-sm);
			box-shadow: var(--so-shadow-md);
		}
		.so-header__sub:where([hidden]) {
			display: none;
		}
		/* Menus near the far edge open back over the row. */
		:where(.so-header__item:nth-last-child(-n+2):not(:first-child)) > .so-header__sub {
			inset-inline-start: auto;
			inset-inline-end: calc(var(--so-space-xs) - var(--so-space-md));
		}
		/* Before the script starts a submenu lies open; on a wide screen it shows while its link is pointed at or focused. */
		:where(.so-header__group:where(:not(:hover, :focus-within))) > :where(.so-header__sub-toggle:where([hidden])) + .so-header__sub {
			display: none;
		}
		/* Inside the sheet, which scrolls, a link's focus ring is drawn just inside it, so no side of it is clipped. */
		:where(.so-header__sub) :global(.so-header__link:where(:focus-visible)) {
			outline-offset: -3px;
		}
		:where(.so-header__sub) :global(.so-header__link) {
			display: flex;
			justify-content: flex-start;
			padding-inline: var(--so-space-md);
			text-align: start;
		}
		:where(.so-header__sub .so-header__item + .so-header__item) {
			border-block-start: 1px solid var(--so-color-border);
		}
		:global(.hdr__login) {
			padding-inline-start: var(--so-space-lg);
			border-inline-start: 1px solid var(--so-color-border);
		}
	}

	/* A small laptop: the row draws in, so a long name and five links still stand on it without wrapping a link. */
	@media (min-width: 1024px) and (max-width: 1199.98px) {
		.so-header__nav {
			gap: var(--so-space-md);
		}
		.so-header__list {
			gap: 0;
		}
		.so-header__name:where(.so-header__brand--long .so-header__name) {
			font-size: var(--so-text-h4-size, var(--so-text-lead-size));
		}
		:where(.so-header__nav) :global(.so-header__cta) {
			padding-inline: var(--so-space-md);
		}
	}

	/* Phones and tablets: the navigation folds into a menu that opens under the row. */
	@media (max-width: 1023.98px) {
		.so-header__menu {
			display: block;
			max-width: 100%;
			flex: none;
			order: 3;
		}
		/* Give an especially long name the first line and leave the actions together below. */
		.so-header__inner {
			justify-content: flex-end;
			column-gap: var(--so-space-xs);
		}
		.so-header__brand {
			flex: 1 1 6rem;
		}
		.so-header__inner:where(:has(.so-header__search)) {
			column-gap: calc(var(--so-space-xs) / 2);
		}
		:where(.so-header__inner:has(.so-header__search)) .so-header__brand {
			flex-basis: 7.5rem;
		}
		.so-header__brand:where(.so-header__brand--extended),
		:where(.so-header__inner:has(.hdr__search--text):has(.hdr__call)) .so-header__brand {
			flex-basis: min(100%, 22rem);
		}
		.hdr__call {
			display: inline-flex;
			flex: 0 1 auto;
			justify-content: center;
			max-width: 7.5rem;
			text-align: center;
			text-wrap: balance;
			line-height: 1.2;
			overflow-wrap: anywhere;
			min-width: 44px;
			order: 2;
			align-items: center;
			min-height: max(44px, 2.75rem);
			padding-inline: var(--so-space-sm);
			color: var(--hdr-mark);
			font-size: var(--so-text-small-size);
			font-weight: var(--so-text-button-weight);
		}
		.so-header__toggle {
			max-width: 100%;
			font-family: var(--so-font-body);
			display: inline-flex;
			align-items: center;
			gap: var(--so-space-sm);
			min-height: max(44px, 2.75rem);
			padding-inline: var(--so-space-md);
			border: 1px solid var(--so-surface-ink-secondary-edge, var(--so-color-button-secondary-edge, currentColor));
			border-radius: var(--so-radius-sm);
			color: var(--hdr-ink);
			font-size: var(--so-text-small-size);
			font-weight: var(--so-text-button-weight);
			overflow-wrap: anywhere;
			list-style: none;
			cursor: pointer;
		}
		:where(.so-header__inner:has(.so-header__search)) .so-header__toggle {
			padding-inline: var(--so-space-sm);
			gap: var(--so-space-xs);
		}
		:where(.so-header__inner:has(.so-header__search)) .hdr__call {
			padding-inline: var(--so-space-xs);
		}
		@media (max-width: 40rem) {
			.so-header__brand:where(.hdr__wide-row, .so-header__brand--extended),
			:where(.so-header__inner:has(.hdr__search--text):has(.hdr__call)) .so-header__brand {
				flex-basis: 100%;
			}
		}
		@media (max-width: 22rem) {
			:where(.so-header__inner:has(.so-header__search):has(.hdr__call)) .so-header__brand {
				flex-basis: 100%;
			}
		}
		@media (max-width: 30rem) {
			:where(.so-header__inner:has(.so-header__search):has(.hdr__call)) .so-header__name {
				font-size: var(--so-text-h4-size, var(--so-text-lead-size));
				line-height: var(--so-text-h4-line-height, var(--so-text-lead-line-height));
			}
		}
		.so-header__toggle::-webkit-details-marker {
			display: none;
		}
		@media (forced-colors: active) {
			.so-header__toggle::after {
				forced-color-adjust: none;
				color: CanvasText;
			}
		}
		.so-header__toggle::after {
			content: '';
			flex: none;
			width: 0.875rem;
			height: 0.5625rem;
			background: linear-gradient(currentColor 0 0) top / 100% 1.5px no-repeat, linear-gradient(currentColor 0 0) center / 100% 1.5px no-repeat, linear-gradient(currentColor 0 0) bottom / 100% 1.5px no-repeat;
		}
		:where(.so-header__menu:where([open])) .so-header__toggle::after {
			height: 0.875rem;
			background: linear-gradient(45deg, transparent calc(50% - 0.75px), currentColor 0 calc(50% + 0.75px), transparent 0), linear-gradient(-45deg, transparent calc(50% - 0.75px), currentColor 0 calc(50% + 0.75px), transparent 0);
		}
		.so-header__nav {
			position: absolute;
			inset-block-start: 100%;
			inset-inline: 0;
			display: none;
			flex-direction: column;
			align-items: stretch;
			gap: 0;
			/* The open menu fills the window below the bar (taller when a long name wraps it), so nothing of the page reads
			   as part of it. It is a paper sheet whatever the bar's ground, with that ground's ink, accent and focus ring. */
			--hdr-ink: var(--so-color-text);
			--hdr-quiet: var(--so-color-muted);
			--hdr-mark: var(--so-color-brand);
			--so-surface-ink: initial;
			--so-surface-ink-text: initial;
			--so-surface-ink-hover: initial;
			--so-surface-ink-secondary: initial;
			--so-surface-ink-secondary-edge: initial;
			--so-surface-action: initial;
			--so-surface-action-text: initial;
			--so-surface-action-hover: initial;
			height: max(8rem, calc(100svh - max(4.5rem, var(--so-header-offset, 0px))));
			overflow-y: auto;
			padding: var(--so-space-sm) var(--so-container-gutter) var(--so-space-xl);
			background-color: var(--so-color-background);
			color: var(--so-color-text);
			border-block: 1px solid var(--so-color-border);
			box-shadow: var(--so-shadow-md);
		}
		:where(.so-header__menu:where([open])) + .so-header__nav {
			display: flex;
		}
		.so-header__list {
			flex-direction: column;
			align-items: stretch;
			gap: 0;
		}
		.so-header__item {
			border-block-end: 1px solid var(--so-color-border);
		}
		.so-header__group {
			flex-wrap: wrap;
			justify-content: space-between;
		}
		/* Every link in the menu is a whole row from the start edge: beside a submenu's button it takes all the room the
		   button leaves, so a short label is as easy to hit as a long one and every label starts on one line. */
		:where(.so-header__item) :global(.so-header__link) {
			display: flex;
			flex: 1 1 0;
			justify-content: flex-start;
			min-width: 0;
			min-height: 3rem;
			text-align: start;
			color: var(--so-color-text);
			font-family: var(--so-font-display);
			font-size: var(--so-text-h3-size);
			font-weight: var(--so-text-h3-weight);
		}
		:where(.so-header__item--current) > :global(.so-header__link) {
			color: var(--so-color-brand);
		}
		.so-header__sub-toggle {
			width: max(44px, 2.75rem);
			color: var(--so-color-muted);
		}
		.so-header__sub {
			flex-basis: 100%;
			padding-inline-start: var(--so-space-md);
			padding-block-end: var(--so-space-sm);
		}
		.so-header__sub:where([hidden]) {
			display: none;
		}
		:where(.so-header__sub) .so-header__item {
			border: 0;
		}
		:where(.so-header__sub) :global(.so-header__link) {
			min-height: max(44px, 2.75rem);
			font-family: var(--so-font-body);
			font-size: var(--so-text-body-size);
		}
		:global(.hdr__login) {
			display: flex;
			min-height: 3rem;
			color: var(--so-color-muted);
			border-block-end: 1px solid var(--so-color-border);
		}
		:where(.so-header__nav) :global(.so-header__cta) {
			width: 100%;
			margin-block-start: var(--so-space-lg);
			justify-content: center;
		}
		.hdr__fold {
			display: block;
			margin-block-start: var(--so-space-lg);
			padding-block-start: var(--so-space-md);
			border-block-start: 1px solid var(--so-color-text);
			font-size: var(--so-text-small-size);
			line-height: var(--so-text-small-line-height);
		}
		.hdr__fold-reach {
			display: flex;
			flex-direction: column;
			gap: var(--so-space-xs);
			font-family: var(--so-font-display);
			font-size: var(--so-text-h3-size);
			font-variant-numeric: tabular-nums;
		}
		/* The number and address are links at rest, underlined as every direct contact in the theme is. */
		.hdr__fold-reach a {
			display: inline-flex;
			align-items: center;
			min-height: 44px;
			align-self: start;
			max-width: 100%;
			color: var(--so-color-brand);
			text-decoration: underline;
			text-decoration-thickness: 1px;
			text-decoration-color: color-mix(in srgb, currentColor 70%, transparent);
			text-underline-offset: 0.2em;
		}
		.hdr__fold-regulatory {
			margin-block-start: var(--so-space-md);
			color: var(--so-color-text);
		}
	}

	/* On paper keep the numbers, email and notice with the name. A call button alone cannot help. */
	@media print {
		.hdr__call {
			display: none;
		}
		.hdr__bar {
			display: block;
		}
		.hdr__reach-link {
			min-height: auto;
		}
		/* A wordmark and the office details share the same line of the handout. Keep a logo
		   on its chosen ground, in case the artwork was drawn to read on a dark background. */
		.so-header:where(:not(:has(:global(.so-header__logo)))) {
			--hdr-ground: Canvas;
			--hdr-ink: CanvasText;
			--hdr-quiet: CanvasText;
			border-block-end-color: currentColor;
		}
		.hdr__bar-inner, .so-header__inner {
			padding: var(--so-space-xs) var(--so-space-sm);
			min-height: auto;
		}
		.hdr__regulatory {
			padding-block: 0;
		}
	}
	@media print and (min-width: 34rem) {
		.so-header:where(:has(.hdr__bar):not(:has(.so-header__notice))) {
			display: grid;
			align-items: center;
			grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
		}
		:where(.so-header:not(:has(.so-header__notice))) .hdr__bar {
			order: 1;
			border-block-end: none;
		}
		:where(.so-header:not(:has(.so-header__notice))) .hdr__bar-inner {
			justify-content: end;
			text-align: end;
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
		border: 1px solid color-mix(in srgb, var(--so-color-text) 54%, transparent);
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
		padding-inline: 0.1em;
		border-radius: var(--so-radius-sm);
		background: color-mix(in srgb, var(--so-color-brand) 16%, transparent);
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
