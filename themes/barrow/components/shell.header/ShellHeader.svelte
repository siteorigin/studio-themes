<script>
	/**
	 * Site header: the brand, the site's links (a link can hold a submenu) and one action, folding into a phone menu
	 * on a phone or wherever the row cannot hold them on one line, with an optional notice above and an optional link
	 * to the site's search page. Sticky by default.
	 */
	import { onMount, tick, untrack } from 'svelte';
	import { afterNavigate, beforeNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import SoImage from '../runtime/Image.svelte';
	import { searchSite, searchWords } from '../runtime/site-search.js';
	import { fill, fillParts, visitorHome, visitorLanguage, visitorSearch, visitorText, visitorTextLang } from '../runtime/visitor-text.js';

	let {
		siteName = 'Site name',
		logo = { src: null, alt: '' },
		links = [],
		ctaLabel = '',
		ctaLink = null,
		ctaStyle = 'primary',
		sticky = true,
		surface = 'background',
		navPosition = 'start',
		showSiteName = true,
		logoSize = 'medium',
		notice = '',
		noticeLabel = '',
		noticeLink = null,
		noticeEndDate: _noticeEndDate = '',
		showSearch = false,
		searchLayout = 'page',
		searchSide = 'right',
		searchTop = 'below',
		so_text,
		so_o = undefined,
		so_id = undefined,
		class: className = ''
	} = $props();

	// The names of the menu and submenu buttons and of the navigation, in the language of the page.
	const text = visitorText();
	// The pieces of that wording in English on a page in another language are marked as English.
	const textLang = visitorTextLang();
	// The brand leads to Home in the language of the page, while Home has a version in it.
	const home = visitorHome();
	// The navigation's name, by an ID of its own that no author's anchor can take.
	const uid = $props.id();
	const navNameId = `so-nav-name:${uid}`;
	// The item ID of the link whose submenu is open; one at a time.
	let openSub = $state(null);
	// Until the script starts (or where it never runs) no submenu is hidden in the markup: styles open them (#2256).
	let live = $state(false);
	let header = $state();
	// The phone menu is a native disclosure, and its open attribute is the menu's only state: the browser opens it
	// before the site's script runs (or when it never does), and the script keeps whatever the visitor chose.
	let menu = $state();
	let toggle = $state();
	let nav = $state();
	// A link marked to show under the link above joins the submenu of the nearest top-level link before it; one
	// with none before it stays at the top level.
	const groups = $derived.by(() => {
		const out = [];
		for (const item of Array.isArray(links) ? links : []) {
			if (item?.sub === true && out.length) out[out.length - 1].children.push(item);
			else out.push({ item, children: [] });
		}
		// Group before dropping drafts so a half-written heading never puts its children under another collection.
		const named = (row) => typeof row?.label === 'string' && row.label.trim();
		return out.flatMap(({ item, children }) => {
			const linked = children.filter((child) => named(child) && child.link?.href);
			if (!named(item)) return linked.map((child) => ({ item: child, children: [] }));
			return item.link?.href || linked.length ? [{ item, children: linked }] : [];
		});
	});
	// Route IDs ("/about") do not depend on the base path the site is published under.
	const current = $derived(page.route.id);
	// The visible name, when there is one to show. Beside it the logo is decorative, so the brand is announced once.
	const name = $derived(typeof siteName === 'string' ? siteName.trim() : '');
	const nameShown = $derived(!logo?.src || (showSiteName && !!name));
	// A logo shown alone names the link by its own alternative text, which matches what it visibly says.
	const logoAlt = $derived(logo?.src && !logo.decorative && typeof logo.alt === 'string' ? logo.alt.trim() : '');
	// The logo shows at one of three heights, each with its widest, so a small copy of the picture is all it needs.
	const LOGO_BOXES = { small: [26, 130], medium: [34, 160], large: [46, 220] };
	const logoBox = $derived(typeof logoSize === 'string' && Object.hasOwn(LOGO_BOXES, logoSize) ? logoSize : 'medium');
	const logoSizes = $derived.by(() => {
		const [tall, wide] = LOGO_BOXES[logoBox];
		return logo?.width > 0 && logo?.height > 0 ? `${Math.min(wide, Math.ceil((tall * logo.width) / logo.height))}px` : `${wide}px`;
	});
	// The notice above the header, on every page that shows it. Its words show it, so clearing them removes it
	// (link and all); its link follows them once it has both a label and somewhere to go.
	const noticeText = $derived(typeof notice === 'string' ? notice.trim() : '');
	const noticeLinkText = $derived(noticeText && typeof noticeLabel === 'string' && noticeLink?.href ? noticeLabel.trim() : '');
	// A notice too long for one line is set as a short paragraph, its lines starting on one edge so the eye finds each.
	const noticeLong = $derived(noticeText.length + noticeLinkText.length > 110);
	// The last word carries the dot before the link, so when the link wraps the dot ends the line like punctuation. A
	// "word" too long to hold together (a phrase in a script without spaces) is left free to break.
	const noticeWords = $derived.by(() => {
		const at = noticeText.lastIndexOf(' ');
		const last = noticeText.slice(at + 1);
		return { head: noticeText.slice(0, at + 1), last, keep: last.length <= 12 };
	});

	/**
	 * A search action leads to Product search in a shop. A separate Site search follows the current language.
	 */
	const searchPage = visitorSearch();
	const action = $derived(ctaLink?.href && typeof ctaLabel === 'string' ? ctaLabel.trim() : '');
	const searchAction = $derived(!!action && ctaStyle === 'search');
	const siteSearch = $derived(showSearch === true ? searchPage() : null);
	// A shop can also offer a separate site search. Keep both destinations, or a single link if they coincide.
	const searchRoute = $derived(searchAction && siteSearch?.replace(/\/$/, '') === ctaLink.href.replace(/\/$/, '') ? null : siteSearch);
	const foldSearch = $derived(searchAction && !searchRoute);
	const shortcut = 'Control+k Meta+k';
	const onSearchPage = $derived(!!searchRoute && (searchRoute.length > 1 && searchRoute.endsWith('/') ? searchRoute.slice(0, -1) : searchRoute) === current);
	let searchLink = $state();

	/**
	 * Wider than a phone, the brand, the links and the action share one row while it holds them on one line, and fold
	 * into the menu (the compact header) when it cannot. Until the script has measured the row, and wherever it never
	 * runs, an estimate from their words decides, against the content width the row has at most; a full menu beside a
	 * long name starts compact, so it never shows wrapped. The script measures the row once it starts and again
	 * whenever its width or contents change (see measureFit).
	 */
	const crowded = $derived.by(() => {
		const words = (value) => (typeof value === 'string' ? value.trim().length : 0);
		let width = (nameShown ? words(name) * 12.5 : 0) + (logo?.src ? LOGO_BOXES[logoBox][1] + 10 : 0);
		if (groups.length) width += 24 + groups.reduce((sum, { item, children }) => sum + words(item?.label) * 8.5 + (children.length ? 30 : 0), 0) + (groups.length - 1) * 24;
		if (action) width += 24 + 32 + words(action) * 8.8 + 37;
		if (searchRoute) width += 32 + 44;
		return width > 1200;
	});
	// What the row measured as, once the script has measured it: null until then.
	let fits = $state(null);
	const compact = $derived(fits === null ? crowded : !fits);

	const hasMenu = $derived(groups.length > 0 || !!action);
	const hasDrawer = $derived(groups.length > 0 || (!!action && !foldSearch));

	/** Site-relative links go through resolve() so the site works under a sub-path. */
	const href = (link) => (link?.href?.startsWith('/') && !link.href.startsWith('//') ? resolve(link.href) : link?.href);
	/** A new tab's security tokens, then what the author said about the site the link goes to, each once. */
	const relOf = (link) => [...new Set([...(link?.newTab ? ['noopener', 'noreferrer'] : []), ...(typeof link?.rel === 'string' ? link.rel.split(/\s+/) : [])].filter(Boolean))].join(' ') || undefined;
	/** A link to one of the site's documents downloads it under its own file name. */
	const download = (link) => (link?.href?.startsWith('/') && typeof link.download === 'string' && link.download ? link.download : undefined);
	const isCurrent = (link) => !!link?.href?.startsWith('/') && !link.href.includes('#') && (link.href.length > 1 && link.href.endsWith('/') ? link.href.slice(0, -1) : link.href) === current;

	function closeMenu() {
		if (menu?.open) menu.open = false;
	}

	// Arriving on another page closes any open submenu.
	$effect(() => {
		void current;
		openSub = null;
	});

	/** The element ID of the submenu under the link with this item ID: by its place in the menu, unique and safe.
	 *  A section's anchor cannot hold a colon, so it never shares an ID with one. */
	const subId = (id) => `so-sub:${groups.findIndex((g) => g.item.id === id)}`;
	const subToggle = (id) => header?.querySelector(`[aria-controls="${subId(id)}"]`);
	/** The links in a submenu that go somewhere, in their order. */
	const subLinks = (id) => [...(header?.querySelectorAll(`[id="${subId(id)}"] a[href]`) ?? [])];

	/** Down Arrow on a submenu's button opens it and moves to its first link (the disclosure navigation pattern). */
	async function onSubToggleKeydown(event, id) {
		if (event.key !== 'ArrowDown') return;
		event.preventDefault();
		openSub = id;
		await tick();
		subLinks(id)[0]?.focus();
	}

	// A submenu panel that would cross the window's end edge opens back from its link's end edge instead (leftwards,
	// or rightwards on a right-to-left page). In the phone menu a submenu opens in place, so nothing is measured.
	$effect(() => {
		const id = openSub;
		const panel = id === null ? null : header?.querySelector(`[id="${subId(id)}"]`);
		if (!panel) return;
		panel.classList.remove('so-header__sub--end');
		const style = getComputedStyle(panel);
		if (style.position !== 'absolute') return;
		const box = panel.getBoundingClientRect();
		const width = header.ownerDocument.documentElement.clientWidth;
		if (style.direction === 'rtl' ? box.left < 0 : box.right > width) panel.classList.add('so-header__sub--end');
	});

	/** Choosing a link closes the menus, including links to the current page or an anchor on it. */
	function chose() {
		closeMenu();
		openSub = null;
	}

	/**
	 * Publishes how far down the window the header reaches while it stays at the top (0 when it scrolls away, is
	 * hidden or stays at the bottom) as --so-header-offset on the page root. The theme's [id] scroll margin adds
	 * to it, so jump links land below it. The computed style also counts a position set as a style: a sticky
	 * header stays in view at its top inset (only when it has one), a fixed one where it is, and either covers
	 * the top of the window when it sits nearer the top edge than the bottom.
	 *
	 * First it measures the notice above the brand row as --so-header-notice on the header: a sticky header is
	 * pinned that far above the window's top edge, so the notice scrolls away with the page however long it is,
	 * and the brand row, the menu button and the menu stay on screen.
	 */
	function publishOffset(el) {
		// Down to the notice's bottom edge, so the header's own padding and border above it scroll away too.
		const notice = el.querySelector('.so-header__notice');
		const noticeHeight = notice ? notice.getBoundingClientRect().bottom - el.getBoundingClientRect().top + 'px' : '';
		if (el.style.getPropertyValue('--so-header-notice') !== noticeHeight) {
			if (noticeHeight) el.style.setProperty('--so-header-notice', noticeHeight);
			else el.style.removeProperty('--so-header-notice');
		}
		const root = el.ownerDocument.documentElement;
		const style = getComputedStyle(el);
		const box = el.getBoundingClientRect();
		const top = parseFloat(style.top);
		const pinned = style.position === 'sticky' && Number.isFinite(top) ? top : style.position === 'fixed' ? box.top : NaN;
		const bottom = pinned + box.height;
		const reach = box.height > 0 && pinned < el.ownerDocument.defaultView.innerHeight - bottom ? Math.max(bottom, 0) : 0;
		const value = Math.ceil(reach) + 'px';
		if (root.style.getPropertyValue('--so-header-offset') !== value) root.style.setProperty('--so-header-offset', value);
	}

	// The height changes when the brand or the links wrap, at a breakpoint, and when the fonts load; an inset in
	// window units changes with the window. The sticky setting changes the position without the size, which the
	// observer would miss.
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
		// Focus leaving the notice's link pins the header again without changing its size.
		el.addEventListener('focusout', resized);
		return () => {
			observer.disconnect();
			el.removeEventListener('focusout', resized);
			win.removeEventListener('resize', resized);
			win.cancelAnimationFrame(frame);
			el.ownerDocument.documentElement.style.removeProperty('--so-header-offset');
			el.style.removeProperty('--so-header-notice');
		};
	});

	/**
	 * Measures whether the row holds the brand, the links and the action on one line at the width it has. For a
	 * moment within one task (nothing is painted, and focus stays where it is) the header lays the row out
	 * as wide as its contents on one line, outside the compact header; the row's own width does not depend on its
	 * contents, so the answer does not depend on which arrangement shows, and the two never take turns. A phone
	 * always has the compact header, by the phone query.
	 */
	function measureFit(el) {
		const row = el.querySelector(':scope > .so-header__inner');
		const win = el.ownerDocument.defaultView;
		if (!row || win.matchMedia('(max-width: 767.98px)').matches) return;
		const available = row.getBoundingClientRect().width;
		const wasCompact = el.classList.contains('so-header--compact');
		el.classList.remove('so-header--compact');
		el.classList.add('so-header--measure');
		const needed = row.getBoundingClientRect().width;
		el.classList.remove('so-header--measure');
		if (wasCompact) el.classList.add('so-header--compact');
		const next = needed <= available - 1;
		// A change that would hide the control with focus waits, and so does one that would fold away the open menu:
		// checked again once the menu closes or focus moves on. Folding into an open menu (a phone's, as the page widens)
		// keeps a link with focus on screen in it.
		const active = el.ownerDocument.activeElement;
		if (next !== !compact && (compact ? menu?.open || active === toggle : !menu?.open && !!active && !!nav?.contains(active))) return;
		if (fits !== next) fits = next;
	}

	// Measured as the script starts, then (a frame later, once) whenever the row changes width, the brand changes
	// size (a logo loading), the row's contents change (an edited label, the colour scheme switch joining it), the
	// fonts load, a stylesheet changes or loads (the editor's preview restyling the links in place), the window
	// resizes (type sized to the window, while the row's width is held at its cap) or crosses a width where the
	// row's gaps change, or the menu or focus moves on.
	$effect(() => {
		const el = header;
		if (!el) return;
		const row = el.querySelector(':scope > .so-header__inner');
		if (!row) return;
		const doc = el.ownerDocument;
		const win = doc.defaultView;
		let frame = 0;
		const later = () => {
			win.cancelAnimationFrame(frame);
			frame = win.requestAnimationFrame(() => measureFit(el));
		};
		// Not a dependency of the effect: the arrangement it settles on is what it reads.
		untrack(() => measureFit(el));
		const resized = new ResizeObserver(later);
		resized.observe(row);
		const brand = row.querySelector('.so-header__brand');
		if (brand) resized.observe(brand);
		const changed = new MutationObserver(later);
		changed.observe(row, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['src', 'hidden'] });
		doc.fonts?.addEventListener?.('loadingdone', later);
		// New type for the links folded away in the menu changes how wide the row needs to be, and nothing the row holds.
		const restyled = new MutationObserver(later);
		restyled.observe(doc.head, { childList: true, subtree: true, characterData: true });
		const sheetLoaded = (event) => event.target?.localName === 'link' && later();
		doc.addEventListener('load', sheetLoaded, true);
		menu?.addEventListener('toggle', later);
		el.addEventListener('focusout', later);
		const widths = ['(max-width: 767.98px)', '(max-width: 1023.98px)'].map((query) => win.matchMedia(query));
		for (const query of widths) query.addEventListener('change', later);
		// Leaving a phone's width with the menu open, the row is measured at once: the menu closes only where the row
		// shows, never where the compact header takes over from the phone's (closeForRow).
		const leftPhone = () => {
			if (widths[0].matches || !menu?.open) return;
			measureFit(el);
			closeForRow();
		};
		widths[0].addEventListener('change', leftPhone);
		win.addEventListener('resize', later);
		return () => {
			menu?.removeEventListener('toggle', later);
			el.removeEventListener('focusout', later);
			for (const query of widths) query.removeEventListener('change', later);
			widths[0].removeEventListener('change', leftPhone);
			win.removeEventListener('resize', later);
			resized.disconnect();
			changed.disconnect();
			restyled.disconnect();
			doc.removeEventListener('load', sheetLoaded, true);
			doc.fonts?.removeEventListener?.('loadingdone', later);
			win.cancelAnimationFrame(frame);
		};
	});

	// A control in the header that focus fell from to nowhere as it stopped showing, until focus lands anywhere or the
	// menu opens afresh: the browser takes focus off a control the layout hides, possibly before the header hears that
	// the page has widened, and closeForRow hands focus on from it.
	let dropped = null;

	/**
	 * Wider than a phone, where the row shows the links rather than the compact header, the menu and its button are
	 * hidden, and a menu left open would show again, open over the page, as soon as the page narrows: a phone turned
	 * to landscape and back, or the editor's preview going from Phone to Tablet and back (#4137). So the row taking
	 * over closes it. A menu that stays one (the page resized but still a phone's width, or the compact header, which
	 * holds an open menu) stays open. Focus on a control the row hides moves to the nearest one it shows: from a link in
	 * a submenu, which closes with the menu, to the submenu's button; from the menu's button to the brand. Not while
	 * the page has no focus (the editor's toolbar resizing its preview), where that would take focus from the editor.
	 */
	function closeForRow() {
		const doc = header?.ownerDocument;
		const win = doc?.defaultView;
		if (!menu?.open || compact || !win || win.matchMedia('(max-width: 767.98px)').matches || !nav || !shown(nav)) return;
		const active = doc.activeElement;
		const held = active && active !== doc.body ? active : dropped;
		dropped = null;
		if (held?.isConnected && doc.hasFocus()) {
			const sub = nav.contains(held) ? held.closest('.so-header__sub') : null;
			const to = sub ? sub.parentElement?.querySelector(':scope > .so-header__sub-toggle') : menu.contains(held) ? header.querySelector('.so-header__brand') : null;
			to?.focus({ preventScroll: true });
		}
		closeMenu();
		openSub = null;
	}

	// The row taking over at a width already wider than a phone closes the menu too: as the script starts on a page
	// whose menu was left open where the row shows, or once an edit lets the row fit.
	$effect(() => {
		if (!compact) untrack(closeForRow);
	});

	/**
	 * A visitor who opens a link to an anchor is scrolled there by the browser before the height above is
	 * published, so a tall header can cover the target. Once that scroll (smooth by default) has come to rest, and
	 * again once the fonts have loaded (they can make the header taller), reveals the target if the header covers
	 * it, until the visitor moves on. Returns a function that stops it.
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

	// Only on arriving at the site with an anchor in a fresh visit: a reload, a history visit or a reopened tab
	// (whose position SvelteKit has restored) keeps that position, and a header shown again later in the visit
	// leaves the page where it is.
	let stopReveal;
	afterNavigate(({ type }) => {
		// Arriving on another page folds the menu away; the page the visit starts on keeps it as the visitor left it.
		if (type !== 'enter') closeMenu();
		stopReveal?.();
		stopReveal = undefined;
		const win = header?.ownerDocument.defaultView;
		if (type !== 'enter' || !win || win.location.hash.length < 2) return;
		if (win.performance.getEntriesByType?.('navigation')[0]?.type !== 'navigate' || win.history.scrollRestoration === 'manual') return;
		stopReveal = revealBookmark(header);
	});
	// Leaving the page, the outgoing one stays put until the next one renders.
	beforeNavigate(() => {
		stopReveal?.();
		stopReveal = undefined;
	});
	onMount(() => () => stopReveal?.());
	// A menu opened before the script started, which focus has since left for the page, folds away as it starts.
	onMount(() => {
		const active = header?.ownerDocument.activeElement;
		if (active && active !== header.ownerDocument.body && !header.contains(active)) closeMenu();
	});
	// As the script starts, a submenu that focus or the pointer is in stays open.
	onMount(() => {
		const held = header?.ownerDocument.activeElement?.closest('.so-header__sub') ?? header?.querySelector('.so-header__sub:hover');
		if (held) openSub = groups[+held.id.slice(7)]?.item.id ?? null;
		live = true;
	});

	// Up and Down Arrow, Home and End move through an open submenu's links. Escape closes an open submenu first, back
	// to its toggle, and then the phone menu, back to its button. Focus goes back only from inside the header (or from
	// nowhere), never from the page.
	function onKeydown(event) {
		// ArrowDown on the toggle already moved to the first item. Do not step again as that key bubbles.
		if (event.defaultPrevented || searchKey(event)) return;
		const active = header?.ownerDocument.activeElement;
		if (openSub !== null && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
			const links = subLinks(openSub);
			const at = links.indexOf(active);
			if (at === -1) return;
			event.preventDefault();
			const step = event.key === 'ArrowDown' ? 1 : -1;
			const next = event.key === 'Home' ? 0 : event.key === 'End' ? links.length - 1 : Math.min(Math.max(at + step, 0), links.length - 1);
			links[next]?.focus();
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

	/** Whether a key goes to something the visitor types in: a field, a list to choose from, or editable text. */
	function typing(event) {
		for (const el of event.composedPath()) {
			if (!(el instanceof Element)) continue;
			if (el.matches('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="combobox"], [role="searchbox"]')) return true;
		}
		return false;
	}

	/** Whether an element is shown: laid out and not hidden by its styles. */
	const shown = (el) => (typeof el.checkVisibility === 'function' ? el.checkVisibility({ visibilityProperty: true }) : el.getClientRects().length > 0);

	/**
	 * Cmd+K or Ctrl+K takes the visitor to search from anywhere on the page but a field or an open dialog: to the
	 * search page, or on that page to its search box. A key the page has already used, or one held down, is left alone.
	 * A key of its own with no modifier would fire as visitors type elsewhere, so there is none. Says whether it took the
	 * key.
	 */
	function searchKey(event) {
		if (event.repeat || event.isComposing || event.altKey || event.shiftKey) return false;
		if (!(event.key === 'k' || event.key === 'K') || event.ctrlKey === event.metaKey || typing(event)) return false;
		const link = searchLink ?? (showSearch && foldSearch
			? [...(header?.querySelectorAll('.so-header__search--folded, .so-header__cta--search') ?? [])].find(shown)
			: null);
		if (!link?.isConnected || !shown(link)) return false;
		const doc = link.ownerDocument;
		if ([...doc.querySelectorAll('dialog[open], [aria-modal="true"]')].some(shown)) return false;
		const box = link.getAttribute('aria-current') === 'page' ? [...doc.querySelectorAll('input[type="search"]')].find((el) => !el.matches(':disabled') && !el.closest('[inert]') && shown(el)) : null;
		event.preventDefault();
		if (box) {
			chose();
			box.focus();
		} else link.click();
		return true;
	}

	// A press outside the open submenu's link and list closes it; one outside the header closes the phone menu.
	function onPointerdown(event) {
		if (openSub !== null && !subToggle(openSub)?.closest('li')?.contains(event.target)) openSub = null;
		if (menu?.open && header && !header.contains(event.target)) closeMenu();
	}

	// Focus that leaves the header (Tab past the last link, Shift+Tab past the brand) folds the menu away and stays
	// on the control it reached. Moving between the button and the links keeps it open.
	// Opening or closing the menu folds any open submenu away, unless focus is in the open menu; a menu opened afresh
	// has no focus to hand on (see dropped).
	function onMenuToggle() {
		if (menu?.open) dropped = null;
		if (!menu?.open || !nav?.contains(nav.ownerDocument.activeElement)) openSub = null;
	}

	function onFocusin(event) {
		dropped = null;
		if (menu?.open && header && !header.contains(event.target)) closeMenu();
	}

	// Focus falling to nowhere from a control in the header that no longer shows (see dropped).
	function onFocusout(event) {
		const el = event.target;
		dropped = !event.relatedTarget && el instanceof Element && !!header?.contains(el) && !shown(el) ? el : null;
	}

	// Focus moving to something outside a submenu's link and list closes it. Focus going nowhere (a press on the
	// page, another window) is left to the press.
	function onGroupFocusout(event, id) {
		if (openSub === id && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) openSub = null;
	}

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
	const searchOver = $derived(!!siteSearch && !onSearchPage && !(foldSearch && isCurrent(ctaLink)) && ['quick', 'side', 'top'].includes(searchLayout));
	let finder = $state();
	let finderInput = $state();
	let finderQuery = $state('');
	/** idle (nothing to look for yet), searching, done or failed. */
	let finderStatus = $state('idle');
	/** What the last search found: its words, how many pages matched, and the first of them. */
	let finderFound = $state(null);
	const finderReady = $derived(searchWords(finderQuery).length > 0);
	const finderAll = $derived(siteSearch ? `${resolve(siteSearch)}?${new URLSearchParams({ q: finderQuery.trim() })}` : undefined);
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
			[link, searchLink, ...(header?.querySelectorAll('.so-header__search--folded, .so-header__cta--search') ?? []), toggle].find((el) => el?.isConnected && shown(el))?.focus({ preventScroll: true });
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

<svelte:window onkeydown={onKeydown} onpointerdown={onPointerdown} onfocusin={onFocusin} onfocusout={onFocusout} />

<header class={['so-header', `so-header--surface-${surface}`, `so-header--nav-${navPosition}`, sticky && 'so-header--sticky', compact && 'so-header--compact', !live && 'so-header--plain', so_o?.root, className]} id={so_id} data-search-ignore bind:this={header}>
	{#if noticeText}
		<div class="so-header__notice">
			<div class={['so-header__notice-inner', so_o?.noticeInner]}>
				<p class={['so-header__notice-text', noticeLong && 'so-header__notice-text--long']}>
					<span>{noticeWords.head}<span class={noticeWords.keep ? 'so-header__notice-last' : undefined}
							>{noticeWords.last}{#if noticeLinkText}<span class="so-header__notice-dot" aria-hidden="true">·</span>{/if}</span
						></span
					>{#if noticeLinkText}<wbr /><a
							class="so-header__notice-action"
							href={href(noticeLink)}
							download={download(noticeLink)}
							target={noticeLink.newTab ? '_blank' : undefined}
							rel={relOf(noticeLink)}
							data-siteorigin-event={noticeLink.event}
							onclick={chose}
							><span class="so-header__notice-link"
								><span class="so-header__notice-words">{noticeLinkText}</span>&#8288;<svg class="so-header__notice-arrow" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"
									><path d="M3 8h10M9 4l4 4-4 4" /></svg
								></span
							></a
						>{/if}
				</p>
			</div>
		</div>
	{/if}
	<div class={['so-header__inner', so_o?.container]}>
		<!-- Without the visible name, the link is still named for screen readers. -->
		<!-- The logo and the name are one lockup, the mark level with the name's first line. -->
		<a class={['so-header__brand', 'so-action', `so-header__brand--${logoBox}`, logo?.src && nameShown && 'so-header__brand--lockup']} href={resolve(home())} aria-label={nameShown || logoAlt ? undefined : name || text().home} lang={name || logoAlt ? undefined : textLang('home')}>
			{#if logo?.src}
				<SoImage image={nameShown ? { ...logo, decorative: true } : logo} class={['so-header__logo', `so-header__logo--${logoBox}`, so_o?.logo]} sizes={logoSizes} eager />
			{/if}
			{#if nameShown}
				<span class={['so-header__name', so_o?.brand]}>{name || text().home}</span>
			{/if}
		</a>

		<!-- The search link, an icon before the links (and before the phone menu button), so it stays on screen at every
		     width. Shown only while the site has a search page to lead to. Cmd+K or Ctrl+K follows it (searchKey). -->
		{#if searchRoute}
			<a class="so-header__search" href={resolve(searchRoute)} aria-current={onSearchPage ? 'page' : undefined} aria-keyshortcuts={shortcut} aria-haspopup={live && searchOver ? 'dialog' : undefined} onclick={openFinder} bind:this={searchLink}>
				<svg class="so-header__search-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
					<circle cx="10.5" cy="10.5" r="6" />
					<path d="M15 15l5 5" />
				</svg>
				<span class="so-visually-hidden" lang={textLang('searchLink')}>{text().searchLink}</span>
			</a>
		{:else if foldSearch}
			<!-- The search action as an icon while the links fold into the menu, so a shopper never opens it to search. -->
			<a
				class="so-header__search so-header__search--folded"
				href={href(ctaLink)}
				download={download(ctaLink)}
				target={ctaLink.newTab ? '_blank' : undefined}
				rel={relOf(ctaLink)}
				data-siteorigin-event={ctaLink.event}
				aria-label={action}
				aria-current={isCurrent(ctaLink) ? 'page' : undefined}
				aria-keyshortcuts={showSearch ? shortcut : undefined}
				aria-haspopup={live && searchOver ? 'dialog' : undefined}
				onclick={openFinder}
			>
				<svg class="so-header__search-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
					<circle cx="10.5" cy="10.5" r="6" />
					<path d="M15 15l5 5" />
				</svg>
			</a>
		{/if}

		<!-- Only a header with links or an action has a menu: a phone menu button that opens nothing is left out.
		     The browser announces whether the menu is expanded, so the button's name stays the same either way. Opening
		     or closing it folds any open submenu away. -->
		{#if hasDrawer}
			<details class="so-header__menu" bind:this={menu} ontoggle={onMenuToggle}>
				<summary bind:this={toggle} class="so-header__toggle" aria-controls="so-site-nav">
					<svg class="so-header__toggle-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
						<path class="so-header__icon-open" d="M4 7h16M4 12h16M4 17h16" />
						<path class="so-header__icon-close" d="M6 6l12 12M18 6L6 18" />
					</svg>
					<span class="so-visually-hidden" lang={textLang('menu')}>{text().menu}</span>
				</summary>
			</details>
		{/if}

		{#if hasMenu}
			<!-- A link with others under it keeps going to its own page; the button beside it shows and hides them. -->
			<!-- Named by a hidden element rather than aria-label, so the name can be marked as English when it is. -->
			<nav id="so-site-nav" class="so-header__nav" aria-labelledby={navNameId} bind:this={nav}>
				<span id={navNameId} hidden lang={textLang('mainNav')}>{text().mainNav}</span>
				{#if groups.length}
					<ul class={['so-header__list', so_o?.navList]}>
						{#each groups as { item, children } (item.id)}
							{#if children.length}
								<li class={['so-header__item', 'so-header__group', (isCurrent(item.link) || children.some((c) => isCurrent(c.link))) && 'so-header__group--current']} onfocusout={(e) => onGroupFocusout(e, item.id)}>
									{#if item.link?.href}{@render menuLink(item)}{/if}
									<button
										type="button"
										class={['so-header__sub-toggle', !item.link?.href && ['so-header__link', 'so-header__sub-toggle--named', so_o?.link, children.some((child) => isCurrent(child.link)) && so_o?.linkCurrent]]}
										aria-expanded={live ? openSub === item.id : undefined}
										aria-controls={subId(item.id)}
										onclick={() => (openSub = openSub === item.id ? null : item.id)}
										onkeydown={(e) => onSubToggleKeydown(e, item.id)}
									>
										{#if !item.link?.href}
											<span class="so-header__label" data-label={item.label} aria-hidden="true" lang={item.lang} dir={item.dir}><span class="so-header__label-text">{item.label}</span></span>
										{/if}
										<!-- The link's own name keeps the page's language; the words around it may be English. -->
										<span class="so-visually-hidden">{#each fillParts(text().submenu, { link: item.label }) as part}{#if part.name || !textLang('submenu')}{part.text}{:else}<span lang={textLang('submenu')}>{part.text}</span>{/if}{/each}</span>
										<svg class="so-header__sub-icon" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
											<path d="M4 6l4 4 4-4" />
										</svg>
									</button>
									<ul id={subId(item.id)} class="so-header__sub" hidden={live ? openSub !== item.id : undefined} inert={live ? openSub !== item.id : undefined}>
										{#each children as child (child.id)}
											<li>{@render menuLink(child)}</li>
										{/each}
									</ul>
								</li>
							{:else}
								<li class={['so-header__item', isCurrent(item.link) && 'so-header__item--current']}>{@render menuLink(item)}</li>
							{/if}
						{/each}
					</ul>
				{/if}
				{#if action}
					<a data-so-text={so_text?.('ctaLabel')}
						class={['so-btn', ctaStyle === 'primary' ? 'so-btn--primary' : 'so-btn--secondary', 'so-header__cta', searchAction && 'so-header__cta--search', foldSearch && 'so-header__cta--folded', so_o?.action]}
						href={href(ctaLink)}
						download={download(ctaLink)}
						target={ctaLink.newTab ? '_blank' : undefined}
						rel={relOf(ctaLink)}
						data-siteorigin-event={ctaLink.event}
						aria-current={isCurrent(ctaLink) ? 'page' : undefined}
						aria-keyshortcuts={showSearch && foldSearch ? shortcut : undefined}
						aria-haspopup={live && foldSearch && searchOver ? 'dialog' : undefined}
						onclick={foldSearch ? openFinder : chose}
						>{#if searchAction}<svg class="so-header__cta-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6" /><path d="M15 15l5 5" /></svg>{/if}{action}</a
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
			<form class="so-header__finder-form" role="search" action={resolve(siteSearch)} onsubmit={submitFinder}>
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

{#snippet menuLink(item)}
	<a
		class={['so-header__link', so_o?.link, isCurrent(item.link) && so_o?.linkCurrent]}
		href={href(item.link)}
		download={download(item.link)}
		target={item.link?.newTab ? '_blank' : undefined}
		rel={relOf(item.link)}
		data-siteorigin-event={item.link?.event}
		aria-current={isCurrent(item.link) ? 'page' : undefined}
		lang={item.lang}
		hreflang={item.lang}
		dir={item.dir}
		onclick={chose}><span class="so-header__label" data-label={item.label}><span class="so-header__label-text">{item.label}</span></span></a
	>
{/snippet}

<style>
	/* --header-menu-scale and --header-menu-fill are the owner's to set, for the menu a phone opens: its links' size
	   against the header's own, as a percentage, and how much of the screen under the brand row it covers at least. */
	.so-header {
		--header-menu-scale: 100;
		--header-menu-fill: 0;
		/* The submenu button: small beside a link under a mouse, a whole 44 px target under a finger. */
		--so-header-sub-toggle: 28px;
		/* A bar link's inline padding: the room each pill takes beside its words, narrower on a tablet's shorter row. */
		--so-header-link-x: var(--so-space-sm);
		/* Its own light ground: the theme's colours for what is drawn straight on it. */
		--so-surface-ink: initial;
		--so-surface-ink-text: initial;
		--so-surface-ink-hover: initial;
		--so-surface-ink-secondary: initial;
		--so-surface-ink-secondary-edge: initial;
		position: relative;
		z-index: 50;
		border-block-end: 1px solid color-mix(in srgb, var(--so-color-border) 70%, transparent);
		background: var(--so-color-background);
		/* Everything inside takes its colour from here, so one colour change reaches the whole header. */
		color: var(--so-color-text);
	}
	.so-header:where(.so-header--sticky) {
		position: sticky;
		/* Pinned by the brand row: a notice above it scrolls away with the page (publishOffset measures it). */
		inset-block-start: calc(-1 * var(--so-header-notice, 0px));
	}
	/* While the keyboard is on the notice's link, the header scrolls with the page like the rest of it, so the browser
	   can bring the link into view however long the notice is. */
	.so-header:where(.so-header--sticky:has(.so-header__notice-action:focus-visible)) {
		position: relative;
		inset-block-start: 0;
		/* At once: reduced motion gives every property a moment's transition, and the browser would scroll first. */
		transition-property: none;
	}
	/* The phone menu takes the header's own background and text colour (see the phone rules), so a colour set on
	   the header reaches the menu too. A submenu's panel, which hangs over the page on wider screens, takes the
	   header's surface (see .so-header__sub). */
	.so-header:where(.so-header--surface-surface) {
		background: var(--so-color-surface);
	}
	.so-header:where(.so-header--surface-subtle) {
		background: var(--so-color-surface-alt);
	}
	.so-header:where(.so-header--surface-campaign) {
		--header-quiet: 86%;
		border-color: transparent;
		background: var(--so-color-campaign, var(--so-color-surface-alt));
	}
	/* Dark: what is drawn straight on it (focus rings, the action) takes its light ink. */
	.so-header:where(.so-header--surface-inverse) {
		--so-surface-ink: var(--so-color-on-inverse);
		--so-surface-ink-text: var(--so-color-inverse);
		--so-surface-ink-hover: color-mix(in srgb, var(--so-color-on-inverse) 88%, var(--so-color-inverse));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 52%, transparent);
		border-color: transparent;
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}

	/* The notice spans the header's full width above the brand row. On a phone its words wrap and push the row
	   (and the menu that hangs from the header's bottom edge) down, so it never covers the menu button, and it
	   scrolls away with the page while the brand row stays (see .so-header--sticky). Its brand colour is painted
	   over the page colour over white, as the theme's contrast check measures Text on brand on Brand, whatever
	   the header's own background. */
	.so-header__notice {
		background: linear-gradient(var(--so-color-brand), var(--so-color-brand)), linear-gradient(var(--so-color-background), var(--so-color-background)) white;
		color: var(--so-color-on-brand);
	}
	.so-header__notice-inner {
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-block: var(--so-space-sm);
		padding-inline: var(--so-container-gutter);
	}
	/* PageSugar's announcement bar: one sentence, then a dot and the link with its arrow, centred on the band and
	   balanced when it wraps. A notice too long for one line is a short paragraph instead, its lines starting on one
	   edge, held to 32em and centred as a block, with the link on a line of its own. */
	.so-header__notice-text {
		margin-inline: auto;
		overflow-wrap: anywhere;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-eyebrow-weight);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
		text-align: center;
		text-wrap: balance;
	}
	.so-header__notice-text:where(.so-header__notice-text--long) {
		max-width: 32em;
		text-align: start;
		text-wrap: pretty;
	}
	.so-header__notice-text:where(:lang(ja)) {
		word-break: auto-phrase;
	}
	.so-header__notice-last {
		white-space: nowrap;
	}
	/* The link's own inline padding (for its focus ring) makes up the space after the dot. */
	.so-header__notice-dot {
		margin-inline: 0.5em calc(0.5em - var(--so-space-sm));
	}
	/* The link, in the band's ink at the button weight with an arrow that leans forward under the pointer, needs no
	   resting underline: the underline comes with the hover. It keeps its line's height, and the band's padding
	   holds a 44 px target. The arrow is joined to the last word, so it never starts a line alone. */
	.so-header__notice-action {
		margin-inline-end: calc(-1 * var(--so-space-sm));
		padding-block: max(0px, calc((44px - 1em) / 2));
		padding-inline: var(--so-space-sm);
		color: inherit;
		font-weight: var(--so-text-button-weight);
		text-decoration: none;
		text-underline-offset: 0.22em;
	}
	.so-header__notice-arrow {
		display: inline-block;
		width: 1em;
		height: 1em;
		margin-inline-start: var(--so-space-2xs);
		vertical-align: -0.125em;
	}
	.so-header__notice-arrow:where(:dir(rtl)) {
		scale: -1 1;
	}
	/* Long, or on a phone, the link takes a row of its own under the words, 44 px tall, and the dot goes. */
	:where(.so-header__notice-text--long) .so-header__notice-dot {
		display: none;
	}
	:where(.so-header__notice-text--long) .so-header__notice-action {
		display: flex;
		align-items: center;
		width: fit-content;
		min-height: 44px;
		margin-block-end: calc(-1 * var(--so-space-sm));
		margin-inline-start: calc(-1 * var(--so-space-sm));
		padding-block: 0;
	}
	/* The theme's focus colour can match the band (or nearly): the outline takes the band's text colour instead. The
	   link's box reaches the band's edges, so its ring is drawn round its words and arrow instead, and stays on the
	   band. */
	.so-header__notice-action:where(:focus-visible) {
		outline: none;
	}
	:where(.so-header__notice-action:focus-visible) > .so-header__notice-link {
		outline: 2px solid currentColor;
		outline-offset: 3px;
		border-radius: var(--so-radius-sm);
	}

	.so-header__inner {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--so-space-lg);
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		min-height: 64px;
		margin-inline: auto;
		/* Air above and below a brand that wraps past the row's height; a one-line row stays 64 px. */
		padding-block: var(--so-space-xs);
		padding-inline: var(--so-container-gutter);
	}

	.so-header__brand {
		/* The logo's height at its size; the gap between it and the name is about a third of it (brand-lockup-01). */
		--so-header-mark: 34px;
		display: inline-flex;
		align-items: center;
		gap: var(--so-space-sm);
		min-width: 0;
		/* A whole 44 px target however short the name, inside the 64 px row. */
		min-height: 44px;
		overflow-wrap: anywhere;
		color: inherit;
		font-family: var(--so-text-shop-name-family, var(--so-font-display));
		font-size: var(--so-text-shop-name-size, var(--so-text-h2-size));
		font-weight: var(--so-text-shop-name-weight, var(--so-text-display-weight));
		line-height: var(--so-text-shop-name-line-height, var(--so-text-h2-line-height));
		letter-spacing: var(--so-text-shop-name-tracking, var(--so-text-h2-tracking));
		text-transform: var(--so-text-shop-name-transform, none);
		text-decoration: none;
	}
	.so-header__brand:where(.so-header__brand--small) {
		--so-header-mark: 26px;
		gap: var(--so-space-xs);
	}
	.so-header__brand:where(.so-header__brand--large) {
		--so-header-mark: 46px;
		gap: var(--so-space-md);
	}
	/* With a logo and the name, one line of the name is padded to the logo's height, so the two centre on each other
	   and the logo stays level with the first line when a long name wraps. The link's own padding makes up the 44 px
	   target a small logo leaves. */
	.so-header__brand:where(.so-header__brand--lockup) {
		align-items: flex-start;
		min-height: 0;
		padding-block: max(0px, calc((44px - var(--so-header-mark)) / 2));
	}
	/* On a narrow phone a logo shrinks, letterboxed, to leave the menu and the switch their room: only once the name
	   beside it has wrapped as far as it can (it gives up its room first), so a logo that fits keeps its size. */
	.so-header__name {
		flex-shrink: 1000;
	}
	:where(.so-header__brand--lockup) > .so-header__name {
		padding-block: max(0px, calc((var(--so-header-mark) - 1lh) / 2));
	}
	/* A name in Chinese, Japanese or Korean breaks between phrases, never inside a word. */
	.so-header__name:where(:lang(zh), :lang(ja), :lang(ko)) {
		line-break: strict;
		word-break: keep-all;
	}
	.so-header__name:where(:lang(ja)) {
		word-break: auto-phrase;
	}
	:where(.so-header__brand) :global(.so-header__logo) {
		width: auto;
		min-width: 0;
		max-width: 160px;
		height: 34px;
		object-fit: contain;
	}
	:where(.so-header__brand) :global(.so-header__logo--small) {
		max-width: 130px;
		height: 26px;
	}
	:where(.so-header__brand) :global(.so-header__logo--large) {
		max-width: 220px;
		height: 46px;
	}

	/* The search link: a whole 44 × 44 target on the brand row at every width, quiet like the links until it is
	   pointed at or leads to the page shown. It takes the row's spare room before it, so the links (or the phone menu
	   button) follow it at the row's end. */
	.so-header__search {
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		margin-inline-start: auto;
		border-radius: var(--so-radius-sm);
		color: color-mix(in srgb, currentColor var(--header-quiet, 72%), transparent);
	}
	@media (hover: hover) {
		.so-header__search:where(:hover) {
			background: color-mix(in srgb, currentColor 6%, transparent);
			color: inherit;
		}
	}
	.so-header__search:where([aria-current='page']) {
		background: color-mix(in srgb, currentColor 8%, transparent);
		color: inherit;
	}
	.so-header__search-icon {
		width: 22px;
		height: 22px;
	}
	/* The colour scheme switch joins the row after it, and sits beside it rather than across the row's spare room. */
	:where(.so-header__search) ~ :global(.so-theme-toggle) {
		margin-inline-start: 0;
	}
	/* A connected store's Cart button and the colour scheme switch (the runtime puts both before the phone menu button,
	   which comes before the links in the markup) close the row after the links, where shoppers look for the cart, and
	   the phone menu button ends it. The cart's own spare room before it goes to the links while they show on the row. */
	:where(.so-header__inner) > :global(.so-cart-button),
	:where(.so-header__inner) > :global(.so-theme-toggle) {
		order: 1;
	}
	:where(.so-header__search) ~ :global(.so-cart-button) {
		margin-inline-start: 0;
	}
	@media (min-width: 768px) {
		:where(.so-header:not(.so-header--compact)) .so-header__nav {
			margin-inline-start: auto;
		}
		:where(.so-header__search) ~ .so-header__nav {
			margin-inline-start: 0;
		}
		.so-header__search:where(.so-header__search--folded:not(.so-header--compact *)) {
			display: none;
		}
		:where(.so-header:not(.so-header--compact) .so-header__inner) > :global(.so-cart-button),
		:where(.so-header:not(.so-header--compact) .so-header__inner) > :global(.so-theme-toggle) {
			margin-inline-start: 0;
		}
	}

	/* The menu button keeps its whole 44 × 44 target beside the brand, however long the name: the brand wraps instead.
	   Pulled out by its own padding, so the icon ends on the page's edge. */
	.so-header__menu {
		display: none;
		flex: none;
		order: 2;
		margin-inline-end: calc(-1 * var(--so-space-xs));
	}
	.so-header__toggle {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		border-radius: var(--so-radius-sm);
		color: inherit;
	}
	:where(.so-header__menu[open]) .so-header__toggle {
		background: color-mix(in srgb, currentColor 6%, transparent);
	}
	.so-header__toggle-icon {
		width: 24px;
		height: 24px;
	}
	.so-header__icon-close {
		display: none;
	}
	:where(.so-header__menu[open]) .so-header__icon-open {
		display: none;
	}
	:where(.so-header__menu[open]) .so-header__icon-close {
		display: inline;
	}

	.so-header__nav {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		align-items: stretch;
		align-self: stretch;
		min-width: 0;
		/* With the links' own padding, the action sits a step further from the last link's words than they are apart. */
		gap: var(--so-space-sm);
	}
	/* The pills' padding takes no room of its own at the list's ends: the first link's words keep the row's gap from
	   the brand, and without an action after them the last link's words end on the page's edge. */
	.so-header__list {
		min-width: 0;
		display: flex;
		flex-wrap: wrap;
		align-items: stretch;
		gap: 2px;
		margin-inline-start: calc(-1 * var(--so-header-link-x));
	}
	.so-header__list:where(:last-child) {
		margin-inline-end: calc(-1 * var(--so-header-link-x));
	}
	.so-header__item {
		min-width: 0;
		position: relative;
		display: flex;
		align-items: center;
	}
	/* A tablet's row is short: the words sit as far apart as they did without pills, and the brand a step closer. */
	@media (min-width: 768px) and (max-width: 1023.98px) {
		.so-header {
			--so-header-link-x: var(--so-space-xs);
		}
		.so-header__inner {
			gap: var(--so-space-md);
		}
		.so-header__nav {
			gap: var(--so-space-xs);
		}
		.so-header__list {
			gap: 0;
		}
	}
	/* Each link is a quiet pill: muted at rest, the header's ink and a faint fill on hover. The fill shows where the
	   click lands without drawing a line under a navigation label. */
	.so-header__link {
		display: block;
		padding-block: var(--so-space-xs);
		padding-inline: var(--so-header-link-x);
		border-radius: var(--so-radius-sm);
		color: color-mix(in srgb, currentColor 86%, transparent);
		font-family: var(--so-text-navigation-family, var(--so-text-body-family));
		font-size: var(--so-text-navigation-size, var(--so-text-body-size));
		font-weight: var(--so-text-navigation-weight, var(--so-text-eyebrow-weight));
		line-height: var(--so-text-navigation-line-height, var(--so-text-body-line-height));
		letter-spacing: var(--so-text-navigation-tracking, var(--so-text-body-tracking));
		text-transform: var(--so-text-navigation-transform, none);
		overflow-wrap: anywhere;
		text-decoration: none;
	}
	/* The current page, or the section holding it, is set in the ink at the button weight (filled: see the end).
	   Every label reserves its heavier width (an invisible copy at that weight sharing its cell), so marking another
	   page never moves the links after it. */
	.so-header__link:where([aria-current='page']),
	:where(.so-header__group--current) > .so-header__link {
		color: inherit;
		font-weight: var(--so-text-button-weight);
	}
	.so-header__label {
		display: grid;
		justify-items: start;
		min-width: 0;
	}
	.so-header__label-text {
		grid-area: 1 / 1;
	}
	.so-header__label::before {
		content: attr(data-label);
		grid-area: 1 / 1;
		height: 0;
		overflow: hidden;
		visibility: hidden;
		font-weight: var(--so-text-button-weight);
	}

	/* A search link keeps its glass and an outline on the bar, then just the glass on a phone. */
	.so-header__cta-icon {
		flex: none;
		width: 18px;
		height: 18px;
	}
	.so-header__cta:where(.so-header__cta--search) {
		justify-content: flex-start;
		gap: var(--so-space-xs);
		min-width: 11rem;
		border-color: color-mix(in srgb, currentColor 66%, transparent);
		font-weight: var(--so-text-eyebrow-weight);
	}
	:where(.so-header--compact) .so-header__cta:where(.so-header__cta--folded) {
		display: none;
	}
	@media (max-width: 1023.98px) {
		.so-header__cta:where(.so-header__cta--search) {
			min-width: 0;
		}
	}
	@media (max-width: 767.98px) {
		.so-header__cta:where(.so-header__cta--folded) {
			display: none;
		}
	}

	/* A link with a submenu keeps its own destination. A heading alone is one wide toggle. */
	.so-header__group {
		gap: 0;
	}
	:where(.so-header__group) > .so-header__link {
		padding-inline-end: var(--so-space-2xs);
	}
	.so-header__sub-toggle:where(:not(.so-header__sub-toggle--named)) {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: var(--so-header-sub-toggle);
		height: var(--so-header-sub-toggle);
		padding: 0;
		border: 0;
		border-radius: var(--so-radius-sm);
		background: transparent;
		color: color-mix(in srgb, currentColor var(--header-quiet, 72%), transparent);
		cursor: pointer;
	}
	.so-header__sub-toggle--named {
		display: inline-flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--so-space-2xs);
		min-height: var(--so-header-sub-toggle);
		padding-inline-end: var(--so-header-link-x);
		border: 0;
		background: transparent;
		text-align: start;
		cursor: pointer;
	}
	.so-header__sub-toggle:where([aria-expanded='true']) {
		background: color-mix(in srgb, currentColor 6%, transparent);
		color: inherit;
	}
	.so-header__sub-icon {
		flex: none;
		width: 16px;
		height: 16px;
	}
	:where(.so-header__sub-toggle[aria-expanded='true']) .so-header__sub-icon {
		transform: rotate(180deg);
	}
	/* The one raised surface: a compact panel with the popover shadow, 8 px below the header, pulled back by its own
	   padding so the rows' words start under the link's. Rows round to the panel's corner less its padding. */
	.so-header__sub {
		position: absolute;
		inset-block-start: calc(100% + var(--so-space-xs));
		inset-inline-start: calc(var(--so-header-link-x) - var(--so-space-xs) - var(--so-space-sm));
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
		background: var(--so-color-background);
		color: var(--so-color-text);
		box-shadow: var(--so-shadow-md);
	}
	:where(.so-header--surface-surface) .so-header__sub {
		background: var(--so-color-surface);
	}
	:where(.so-header--surface-subtle) .so-header__sub {
		background: var(--so-color-surface-alt);
	}
	/* On the dark header a black shadow vanishes: the panel steps one tone lighter, with a ring and a top highlight. */
	:where(.so-header--surface-inverse) .so-header__sub {
		border-color: transparent;
		background: color-mix(in srgb, var(--so-color-inverse) 94%, var(--so-color-on-inverse));
		color: var(--so-color-on-inverse);
		box-shadow:
			0 0 0 1px color-mix(in srgb, var(--so-color-on-inverse) 12%, transparent),
			inset 0 1px 0 color-mix(in srgb, var(--so-color-on-inverse) 8%, transparent);
	}
	/* The last link's panel, or one that would cross the window's end edge (the script marks it), opens back from its
	   end edge (leftwards, or rightwards on a right-to-left page), so it stays inside the window; a long one scrolls. */
	:where(.so-header__group:last-child) > .so-header__sub,
	.so-header__sub:where(:global(.so-header__sub--end)) {
		inset-inline-start: auto;
		inset-inline-end: calc(-1 * var(--so-space-xs));
	}
	:where(.so-header--surface-campaign) .so-header__sub {
		background: var(--so-color-campaign, var(--so-color-surface-alt));
	}
	.so-header__sub:where([hidden]) {
		display: none;
	}
	/* Before the script, a submenu shows under the pointer (bridging the gap above it) or focus. */
	:where(.so-header--plain) .so-header__sub {
		display: none;
	}
	/* design-lint-allow hover-guard selector-weight: without scripts, hover is how a finger opens a submenu too, and the
	   group's class outweighs the submenu's own display at every size */
	:where(.so-header--plain) .so-header__group:where(:hover, :focus-within) > .so-header__sub {
		display: flex;
	}
	/* Any pointer that can hover crosses the gap: a mouse on a touch-first tablet included. */
	@media (min-width: 768px) and (any-hover: hover) {
		:where(.so-header--plain:not(.so-header--compact)) .so-header__group:where(:hover)::before {
			content: '';
			position: absolute;
			inset-inline: 0;
			inset-block-start: 100%;
			height: calc(var(--so-space-xs) + 1px);
		}
	}
	:where(.so-header__sub) .so-header__link {
		padding-block: var(--so-space-xs);
		padding-inline: var(--so-space-sm);
		border-radius: calc(var(--so-radius-md) - var(--so-space-xs));
		color: inherit;
		overflow-wrap: anywhere;
	}
	/* The panel opens over 200 ms from 4 px above on the enter curve, and closes faster on the exit curve. */
	@media (prefers-reduced-motion: no-preference) {
		.so-header__sub {
			transition:
				opacity 150ms cubic-bezier(0.4, 0, 1, 1),
				translate 150ms cubic-bezier(0.4, 0, 1, 1),
				display 150ms allow-discrete;
		}
		.so-header__sub:where(:not([hidden])) {
			transition-duration: 200ms;
			transition-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
		}
		.so-header__sub:where([hidden]) {
			opacity: 0;
			translate: 0 -4px;
		}
		@starting-style {
			.so-header__sub:where(:not([hidden])) {
				opacity: 0;
				translate: 0 -4px;
			}
		}
	}

	.so-header__cta {
		align-self: center;
		max-width: 100%;
		overflow-wrap: anywhere;
		min-height: 40px;
		/* A secondary button's heavier edge comes out of the padding (--so-btn-edge-give, base stylesheet). */
		padding-block: max(0px, calc(0.55em - var(--so-btn-edge-give, 0px)));
		padding-inline: max(0px, calc(1.15em - var(--so-btn-edge-give, 0px)));
		font-size: var(--so-text-button-size);
	}
	/* Under a finger (a tablet, a touch laptop) every control in the bar clears 44 px. */
	@media (pointer: coarse) {
		.so-header {
			--so-header-sub-toggle: 44px;
		}
		:where(.so-header__item) > .so-header__link {
			display: flex;
			align-items: center;
			min-height: 44px;
		}
		.so-header__cta {
			min-height: 44px;
		}
	}

	/* For a moment, while the script measures it (measureFit): the row as wide as everything in it needs, on one line. */
	:where(.so-header--measure) > .so-header__inner {
		width: max-content;
		max-width: none;
	}
	:where(.so-header--measure) .so-header__brand,
	:where(.so-header--measure) .so-header__name {
		flex-shrink: 0;
	}
	:where(.so-header--measure) .so-header__name,
	:where(.so-header--measure) .so-header__link,
	:where(.so-header--measure) .so-header__cta {
		white-space: nowrap;
	}
	:where(.so-header--measure) .so-header__nav,
	:where(.so-header--measure) .so-header__list {
		flex-wrap: nowrap;
	}

	/* A phone's notice starts on the page's edge, where a centred paragraph is hard to read. */
	@media (max-width: 767.98px) {
		.so-header__notice-text {
			text-align: start;
			text-wrap: pretty;
		}
		.so-header__notice-dot {
			display: none;
		}
		.so-header__notice-action {
			display: flex;
			align-items: center;
			width: fit-content;
			min-height: 44px;
			margin-block-end: calc(-1 * var(--so-space-sm));
			margin-inline-start: calc(-1 * var(--so-space-sm));
			padding-block: 0;
		}
	}

	/*
	 * The menu, on a phone (MEDIA_QUERIES.phone) and wider while the row cannot hold everything on one line (the
	 * compact header, see measureFit): the same rules twice. An opaque panel hanging from the brand row: full-width
	 * rows at least 44 px tall, pulled out by their padding so their words start on the brand's edge (but leaving room
	 * for a focused row's outline), submenus open in place, indented and muted, at once, and the action at the foot.
	 * Taller than the space below the sticky brand row, it scrolls on its own. It takes the header's background and
	 * text colour, so it reads as the header does.
	 */
	@media (max-width: 767.98px) {
		.so-header__menu {
			display: block;
		}
		.so-header__nav {
			position: absolute;
			inset-block-start: 100%;
			inset-inline: 0;
			display: none;
			flex-direction: column;
			flex-wrap: nowrap;
			justify-content: flex-start;
			align-items: stretch;
			gap: var(--so-space-lg);
			max-height: calc(100vh - 100% + var(--so-header-notice, 0px));
			max-height: calc(100dvh - 100% + var(--so-header-notice, 0px));
			min-height: calc((100dvh - 100% + var(--so-header-notice, 0px)) * var(--header-menu-fill) / 100);
			overflow-y: auto;
			padding-block: var(--so-space-xs) var(--so-space-lg);
			padding-inline: max(5px, calc(var(--so-container-gutter) - var(--so-space-sm)));
			border-block-end: 1px solid var(--so-color-border);
			box-shadow: var(--so-shadow-md);
		}
		.so-header__inner,
		.so-header__nav {
			background: inherit;
		}
		:where(.so-header__menu[open]) ~ .so-header__nav {
			display: flex;
		}
		.so-header__list {
			flex-direction: column;
			align-items: stretch;
			gap: 2px;
			margin-inline: 0;
		}
		.so-header__item {
			display: block;
		}
		:where(.so-header__item) > .so-header__link {
			display: flex;
			align-items: center;
			min-height: 44px;
			padding-block: var(--so-space-xs);
			padding-inline: var(--so-space-sm);
			color: inherit;
			font-size: calc(var(--so-text-navigation-size, var(--so-text-body-size)) * 17 / 15 * var(--header-menu-scale) / 100);
			overflow-wrap: anywhere;
		}
		.so-header__group {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
		}
		:where(.so-header__group) > .so-header__link {
			flex: 1;
			min-width: 0;
			padding-inline-end: var(--so-space-sm);
		}
		.so-header__sub-toggle:where(:not(.so-header__sub-toggle--named)) {
			width: 44px;
			height: 44px;
		}
		.so-header__sub {
			position: static;
			flex-basis: 100%;
			min-width: 0;
			max-width: none;
			max-height: none;
			overflow: visible;
			margin: 0;
			margin-block-end: var(--so-space-xs);
			padding: 0;
			padding-inline-start: var(--so-space-sm);
			border: 0;
			border-radius: 0;
			background: transparent;
			color: inherit;
			box-shadow: none;
			transition: none;
		}
		:where(.so-header__sub) .so-header__link {
			display: flex;
			align-items: center;
			min-height: 44px;
			padding-block: var(--so-space-xs);
			padding-inline: var(--so-space-sm);
			border-radius: var(--so-radius-sm);
			color: color-mix(in srgb, currentColor var(--header-quiet, 72%), transparent);
			font-size: var(--so-text-body-size);
			font-weight: var(--so-text-body-weight);
		}
		.so-header__cta {
			align-self: stretch;
			justify-content: center;
			min-height: 48px;
			margin-inline: var(--so-space-sm);
			font-size: var(--so-text-button-size);
		}
		/* Before the script, every submenu lies open in the menu. */
		:where(.so-header--plain) .so-header__sub {
			display: flex;
		}
		:where(.so-header--plain) .so-header__sub-toggle:where(:not(.so-header__sub-toggle--named)) {
			display: none;
		}
	}
	:where(.so-header--compact) .so-header__menu {
		display: block;
	}
	:where(.so-header--compact) .so-header__nav {
		position: absolute;
		inset-block-start: 100%;
		inset-inline: 0;
		display: none;
		flex-direction: column;
		flex-wrap: nowrap;
		justify-content: flex-start;
		align-items: stretch;
		gap: var(--so-space-lg);
		max-height: calc(100vh - 100% + var(--so-header-notice, 0px));
		max-height: calc(100dvh - 100% + var(--so-header-notice, 0px));
		min-height: calc((100dvh - 100% + var(--so-header-notice, 0px)) * var(--header-menu-fill) / 100);
		overflow-y: auto;
		padding-block: var(--so-space-xs) var(--so-space-lg);
		padding-inline: max(5px, calc(var(--so-container-gutter) - var(--so-space-sm)));
		border-block-end: 1px solid var(--so-color-border);
		box-shadow: var(--so-shadow-md);
	}
	:where(.so-header--compact) .so-header__inner,
	:where(.so-header--compact) .so-header__nav {
		background: inherit;
	}
	:where(.so-header--compact .so-header__menu[open]) ~ .so-header__nav {
		display: flex;
	}
	:where(.so-header--compact) .so-header__list {
		flex-direction: column;
		align-items: stretch;
		gap: 2px;
		margin-inline: 0;
	}
	:where(.so-header--compact) .so-header__item {
		display: block;
	}
	:where(.so-header--compact .so-header__item) > .so-header__link {
		display: flex;
		align-items: center;
		min-height: 44px;
		padding-block: var(--so-space-xs);
		padding-inline: var(--so-space-sm);
		color: inherit;
		font-size: calc(var(--so-text-navigation-size, var(--so-text-body-size)) * 17 / 15 * var(--header-menu-scale) / 100);
		overflow-wrap: anywhere;
	}
	:where(.so-header--compact) .so-header__group {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
	}
	:where(.so-header--compact .so-header__group) > .so-header__link {
		flex: 1;
		min-width: 0;
		padding-inline-end: var(--so-space-sm);
	}
	:where(.so-header--compact) .so-header__sub-toggle:where(:not(.so-header__sub-toggle--named)) {
		width: 44px;
		height: 44px;
	}
	:where(.so-header--compact) .so-header__sub {
		position: static;
		flex-basis: 100%;
		min-width: 0;
		max-width: none;
		max-height: none;
		overflow: visible;
		margin: 0;
		margin-block-end: var(--so-space-xs);
		padding: 0;
		padding-inline-start: var(--so-space-sm);
		border: 0;
		border-radius: 0;
		background: transparent;
		color: inherit;
		box-shadow: none;
		transition: none;
	}
	:where(.so-header--compact .so-header__sub) .so-header__link {
		display: flex;
		align-items: center;
		min-height: 44px;
		padding-block: var(--so-space-xs);
		padding-inline: var(--so-space-sm);
		border-radius: var(--so-radius-sm);
		color: color-mix(in srgb, currentColor var(--header-quiet, 72%), transparent);
		font-size: var(--so-text-body-size);
		font-weight: var(--so-text-body-weight);
	}
	:where(.so-header--compact) .so-header__cta {
		align-self: stretch;
		justify-content: center;
		min-height: 48px;
		margin-inline: var(--so-space-sm);
		font-size: var(--so-text-button-size);
	}
	:where(.so-header--compact.so-header--plain) .so-header__sub {
		display: flex;
	}
	:where(.so-header--compact.so-header--plain) .so-header__sub-toggle:where(:not(.so-header__sub-toggle--named)) {
		display: none;
	}
	/* The dark header's menu has no hairline under it, wherever it hangs. */
	:where(.so-header--surface-inverse) .so-header__nav {
		border-color: transparent;
	}

	@media (prefers-reduced-motion: no-preference) {
		.so-header__notice-arrow {
			transition: translate 150ms cubic-bezier(0.2, 0, 0, 1);
		}
		.so-header__name {
			transition: color 150ms cubic-bezier(0.2, 0, 0, 1);
		}
		.so-header__brand {
			transition: scale 80ms cubic-bezier(0.2, 0, 0, 1);
		}
		.so-header__brand:where(:active) {
			scale: 0.98;
		}
		.so-header__toggle {
			transition: background-color 150ms cubic-bezier(0.2, 0, 0, 1);
		}
		.so-header__link,
		.so-header__sub-toggle {
			transition:
				color 150ms cubic-bezier(0.2, 0, 0, 1),
				background-color 150ms cubic-bezier(0.2, 0, 0, 1);
		}
		/* The submenu's chevron turns over on the exit curve, and back on the enter curve as it opens. */
		.so-header__sub-icon {
			transition: transform 150ms cubic-bezier(0.4, 0, 1, 1);
		}
		:where(.so-header__sub-toggle[aria-expanded='true']) .so-header__sub-icon {
			transition-duration: 200ms;
			transition-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
		}
		@media (hover: hover) {
			:where(.so-header__notice-action:hover) .so-header__notice-arrow {
				translate: 2px 0;
			}
			:where(.so-header__notice-action:hover) .so-header__notice-arrow:where(:dir(rtl)) {
				translate: -2px 0;
			}
		}
	}

	/* Under the pointer: a link, the menu and submenu buttons take a faint fill and the ink; the brand's name softens
	   a step (its logo as it is); the notice's link takes its underline. Pressed, a step deeper and quicker, over the
	   hover and the open state alike. Last, so they hold over every arrangement above. */
	@media (hover: hover) {
		.so-header__link:where([href]:hover),
		.so-header__sub-toggle:where(:hover),
		.so-header__toggle:where(:hover) {
			background: color-mix(in srgb, currentColor 6%, transparent);
			color: inherit;
		}
		:where(.so-header__brand:hover) > .so-header__name {
			color: color-mix(in srgb, currentColor var(--header-quiet, 72%), transparent);
		}
		:where(.so-header__notice-action:hover) .so-header__notice-words {
			text-decoration: underline;
		}
	}
	/* The current page is marked one way in every menu: the hover's fill a step deeper, kept under the pointer and over
	   a submenu's muted links (so after both). In the row, where a submenu folds away, its section is filled too. */
	.so-header__link:where([aria-current='page']) {
		background: color-mix(in srgb, currentColor 8%, transparent);
		color: inherit;
		font-weight: var(--so-text-button-weight);
	}
	@media (min-width: 768px) {
		:where(.so-header:not(.so-header--compact) .so-header__group--current) > .so-header__link {
			background: color-mix(in srgb, currentColor 8%, transparent);
		}
	}
	/* Forced colours drop the fill: a border over the current link's box marks it, taking no room. */
	@media (forced-colors: active) {
		.so-header__link,
		.so-header__search {
			position: relative;
		}
		.so-header__link::after,
		.so-header__search::after {
			position: absolute;
			inset: 0;
			border: 1px solid CanvasText;
			border-radius: inherit;
			pointer-events: none;
		}
		.so-header__link:where([aria-current='page'])::after,
		.so-header__search:where([aria-current='page'])::after {
			content: '';
		}
		@media (min-width: 768px) {
			:where(.so-header:not(.so-header--compact) .so-header__group--current) > .so-header__link::after {
				content: '';
			}
		}
	}
	.so-header__link:where([href]:active),
	.so-header__sub-toggle:where(:active),
	.so-header__toggle:where(:active) {
		background: color-mix(in srgb, currentColor 11%, transparent);
		transition-duration: 80ms;
	}

	/* The row's arrangement, wherever it shows as a row. */
	@media (min-width: 768px) {
		/* The categories start beside the shop's name, as a department's signs do, and the action closes the row. */
		/* The name never gives up its letters to the links: they wrap first, until the script folds them. */
		:where(.so-header:not(.so-header--compact)) .so-header__brand {
			min-width: min-content;
			overflow-wrap: break-word;
		}
		:where(.so-header--nav-start:not(.so-header--compact)) .so-header__nav:where(:has(.so-header__list)) {
			flex: 1 1 auto;
			justify-content: space-between;
			margin-inline-start: var(--so-space-md);
		}
		/* The shop's name in the middle, the categories before it and the action after it, each side sharing what is left. */
		:where(.so-header--nav-centred:not(.so-header--compact)) .so-header__inner {
			display: grid;
			grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
			grid-auto-columns: auto;
		}
		:where(.so-header--nav-centred:not(.so-header--compact)) .so-header__brand {
			z-index: 1;
			grid-area: 1 / 2;
			text-align: center;
		}
		:where(.so-header--nav-centred:not(.so-header--compact)) .so-header__nav {
			display: grid;
			grid-area: 1 / 1 / 2 / 4;
			grid-template-columns: subgrid;
			margin-inline: 0;
		}
		:where(.so-header--nav-centred:not(.so-header--compact)) .so-header__cta {
			grid-column: 3;
			justify-self: end;
		}
		:where(.so-header--nav-centred:not(.so-header--compact) .so-header__inner) > :global(.so-cart-button),
		:where(.so-header--nav-centred:not(.so-header--compact) .so-header__inner) > :global(.so-theme-toggle),
		:where(.so-header--nav-centred:not(.so-header--compact) .so-header__inner) > .so-header__search {
			grid-row: 1;
		}
	}

	/* Barrow marks the current category in the row the way a shop's tabs do: a short rule under the label, in the ink,
	   instead of a filled pill, so the row stays a line of words. The drawer keeps the fill. Forced colours still get
	   the border above. */
	@media (min-width: 768px) {
		:where(.so-header:not(.so-header--compact) .so-header__item) > .so-header__link:where([aria-current='page']),
		:where(.so-header:not(.so-header--compact) .so-header__group--current) > .so-header__link {
			background: none;
			box-shadow: inset 0 -2px 0 currentColor;
			border-radius: 0;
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
		border: 1px solid color-mix(in srgb, var(--so-color-text) 55%, transparent);
		border-radius: var(--so-radius-button, var(--so-radius-sm));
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
		background: var(--so-color-brand);
		color: var(--so-color-on-brand);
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
