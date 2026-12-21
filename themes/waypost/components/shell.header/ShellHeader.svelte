<script>
	/**
	 * Waypost's header: an optional notice with its link, then the brand (the logo, the site name in the display face, an
	 * optional line of place under it) leading home, an optional link to the site's search page, the button that opens
	 * the menu, the navigation (the site's links, each link marked to show under the one above in the submenu of the
	 * nearest top-level link), and one action, which follows the links on a wide screen and stays in the bar, before the
	 * menu button, where the links fold into the menu. The action takes the place in the page that it has on the screen,
	 * so the bar is read and tabbed through in the order it is drawn: after the links on a wide bar, and where they fold
	 * away before the menu button, whose open menu then follows it.
	 *
	 * It keeps the behaviour Studio and the theme rely on. The phone menu is a native disclosure (.so-header__menu)
	 * whose open attribute is its only state, and choosing a link, Escape, or a press or focus outside the header closes
	 * it. With no styles of its own the header shows its navigation at every width, so the disclosure is hidden: a theme
	 * that folds the navigation into it on a narrow screen shows it there and hides the navigation while it is closed.
	 * Each submenu opens from the button beside its link, as the disclosure navigation pattern does, and lies open (its
	 * button hidden) until the script starts. The current page's link is marked, and so is the link to the section it sits in, Cmd+K or Ctrl+K follows the search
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
	import SoIcon from '../runtime/Icon.svelte';
	import SoLink from '../runtime/Link.svelte';
	import { searchSite, searchWords } from '../runtime/site-search.js';
	import { fill, fillParts, visitorHome, visitorLanguage, visitorSearch, visitorText, visitorTextLang } from '../runtime/visitor-text.js';

	let {
		siteName = 'Site name',
		logo = { src: null, alt: '' },
		descriptor = '',
		showSiteName = true,
		logoSize = 'medium',
		links = [],
		compactMenu = false,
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
		let group;
		for (const item of Array.isArray(links) ? links : []) {
			if (!item?.sub) group = undefined;
			if (!has(item?.label)) continue;
			// The children of an unfinished heading are still reachable as independent links.
			if (group) group.children.push(item);
			else {
				const entry = { item, children: [] };
				out.push(entry);
				if (!item.sub) group = entry;
			}
		}
		return out;
	});

	// Route IDs ("/about") do not depend on the base path the site is published under.
	const current = $derived(page.route.id);
	const route = (href) => (href.length > 1 && href.endsWith('/') ? href.slice(0, -1) : href);
	const isCurrent = (link) => !!link?.href?.startsWith('/') && !link.href.includes('#') && route(link.href) === current;
	// A link to a page the current one sits under (/rooms/ on /rooms/valley-room/) marks the section the visitor is in:
	// the same bar as the current page, announced as the current item of the set (aria-current="true") rather than as
	// the page itself. Home sits above every page, so it is never marked this way.
	const isWithin = (link) => !!link?.href?.startsWith('/') && !link.href.includes('#') && route(link.href) !== '/' && route(link.href) !== route(home()) && !!current?.startsWith(route(link.href) + '/');
	const marked = (link) => isCurrent(link) || isWithin(link);
	const ariaCurrent = (link) => (isCurrent(link) ? 'page' : isWithin(link) ? 'true' : undefined);

	// The visible name, when there is one to show. Beside it the logo is decorative, so the brand is announced once; a
	// logo shown alone names the link by its own alternative text.
	const name = $derived(typeof siteName === 'string' ? siteName.trim() : '');
	const nameShown = $derived(!logo?.src || (!!name && showSiteName));
	// A name too long for one line on a phone takes a smaller size there, so a header that gives it a row of its own stays short.
	const nameLong = $derived(nameShown && name.length > 24);
	const logoAlt = $derived(logo?.src && !logo.decorative && typeof logo.alt === 'string' ? logo.alt.trim() : '');

	// The notice's words show it, so clearing them removes it; its link follows once it has a label and somewhere to go.
	const noticeText = $derived(typeof notice === 'string' ? notice.trim() : '');
	const noticeLinked = $derived(!!noticeText && has(noticeLabel) && !!noticeLink?.href);
	const ctaShown = $derived(has(ctaLabel) && !!ctaLink?.href);
	// On the page it leads to, the action is marked as the current page and quietened to an outline with the current bar:
	// a filled button that only reloads the page would still ask to be pressed.
	const ctaHere = $derived(ctaShown && isCurrent(ctaLink));
	// Only a header with links has a menu: a button that would open nothing is left out, and the action stays in the bar.
	const hasMenu = $derived(groups.length > 0);
	// Whether the links fold into the menu at this width: below 1100px, and wherever the bar cannot fit them (barFits,
	// below). Until the script starts the page is drawn for a wide window, where the action follows the links.
	let narrow = $state(false);
	$effect(() => {
		const win = header?.ownerDocument.defaultView;
		if (!win) return;
		const query = win.matchMedia('(max-width: 1099.98px)');
		const update = () => {
			const held = heldFocus();
			narrow = query.matches;
			// A bar wide enough for its links has no menu, so one left open closes rather than opening again at the next fold.
			if (!narrow && barFits) closeMenu();
			if (held) keepFocus(held);
		};
		untrack(update);
		query.addEventListener('change', update);
		return () => query.removeEventListener('change', update);
	});
	// Estimate the first layout on the server. Without scripts a native disclosure holds every submenu
	// in the flow of the menu, so a list can never hang permanently over the page below.
	const crowded = $derived.by(() => {
		const labels = groups.reduce((n, g) => n + g.item.label.length * 7.6 + (g.children.length ? 28 : 0), 0) + 24 * Math.max(0, groups.length - 1);
		const action = ctaShown ? String(ctaLabel).length * 7.2 + 96 : 0;
		const brand = (logo?.src ? 160 : 0) + (nameShown ? Math.max(name.length * 16, String(descriptor ?? '').length * 9.4) : 0) + 97;
		return brand + labels + action + (showSearch === true ? 76 : 0) > 1010;
	});
	const disclosure = $derived(!live && groups.some((group) => group.children.length));
	let cramped = $state(false);
	const barFits = $derived(!hasMenu || !(compactMenu || crowded || cramped || disclosure));
	// Where the links fold into the menu, the action is drawn before the menu button, so it comes before it in the page
	// too, and the open menu follows the button that opened it; on a wide bar it follows the links. Only its place in the
	// page changes: the styles draw it in the same place either way.
	const actionFirst = $derived(hasMenu && (narrow || !barFits));

	// What last took focus in the header, until focus or a press goes elsewhere on the page. The browser can drop focus
	// from a control that a resize hides before the change of width is reported, so it is remembered here.
	let lastFocus = null;

	/** What has focus in the header, or had it until the browser dropped it, if anything. */
	function heldFocus() {
		const doc = header?.ownerDocument;
		const active = doc?.activeElement;
		if (active && active !== doc.body) return header.contains(active) ? active : null;
		return lastFocus && header.contains(lastFocus) ? lastFocus : null;
	}

	/**
	 * When the window crosses the fold (a resize, a zoom), the action moves to its other place in the page and the
	 * links fold into the menu or out of it. Focus stays with the visitor: on the action in its new place, on what had
	 * it while that is still shown, and otherwise on what stands for it now: the menu button for a link folded into
	 * the closed menu, the brand for the menu button of a bar that no longer has one.
	 */
	async function keepFocus(held) {
		const wasAction = held.matches('.so-header__cta');
		const inNav = !!nav?.contains(held);
		// A link in a submenu that the change folds away is stood for by that submenu's button, where the bar shows it.
		const subButton = held.closest('.so-header__group')?.querySelector('.so-header__sub-toggle');
		// The phone menu closing on the full bar reports it after this change, so the submenu is settled here, before
		// focus is placed: the one that holds focus stays open on the bar, under its link.
		const sub = held.closest('.so-header__sub');
		if (sub && !actionFirst) openSub = groups[+sub.id.slice(7)]?.item.id ?? openSub;
		await tick();
		// Focus the visitor has moved on in the meantime is left where it is.
		const doc = header?.ownerDocument;
		if (!doc || (doc.activeElement !== held && doc.activeElement !== doc.body)) return;
		let next = null;
		if (wasAction && !held.isConnected) next = header.querySelector('.so-header__cta');
		else if (held.isConnected && shown(held)) next = doc.activeElement === held ? null : held;
		else if (subButton && shown(subButton)) next = subButton;
		else if (inNav && toggle && shown(toggle)) next = toggle;
		else next = header.querySelector('.so-header__brand');
		next?.focus({ preventScroll: true });
	}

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

	// Opening or closing the phone menu folds any open submenu away, unless focus is already inside the navigation and
	// the navigation stays shown: the menu opening, or closing because the window has widened to the full bar, where a
	// submenu holding focus stays open under its link.
	function onMenuToggle() {
		const focusIn = !!nav?.contains(nav.ownerDocument.activeElement);
		if (!focusIn || (!menu?.open && actionFirst)) openSub = null;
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

	/** Down and Up open a submenu at its first and last link respectively. */
	async function onSubToggleKeydown(event, id) {
		if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
		event.preventDefault();
		openSub = id;
		await tick();
		subLinks(id).at(event.key === 'ArrowUp' ? -1 : 0)?.focus();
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
		if (!header?.contains(event.target)) lastFocus = null;
	}

	// Focus that leaves the header closes the phone menu; moving between its button and its links keeps it open.
	function onFocusin(event) {
		if (menu?.open && header && !header.contains(event.target)) closeMenu();
		lastFocus = header?.contains(event.target) ? event.target : null;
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
		// A very tall bar, for example at high magnification, must scroll away with the page.
		el.classList.toggle('so-header--tall', el.querySelector('.so-header__inner').offsetHeight > win.innerHeight / 2);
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

	// Bespoke link styles, a wide logo and larger text can all outgrow the estimate. With the bar
	// visible its cells take their natural widths. Check them before paint and fold if any would
	// cross the edge. Try the bar again only after a change of width, font or content.
	$effect(() => {
		const el = header;
		if (!el || !live || narrow || compactMenu || crowded || !hasMenu) return;
		void groups;
		void className;
		void so_o;
		const row = el.querySelector('.so-header__inner');
		const win = el.ownerDocument.defaultView;
		let width = row.clientWidth;
		let active = true;
		function fit() {
			if (!active || cramped || !row.clientWidth) return;
			// Measure the cells, excluding a submenu which may itself be open.
			const bounds = row.getBoundingClientRect();
			const beyond = [...row.children].some((cell) => {
				if (!shown(cell)) return false;
				const box = cell.getBoundingClientRect();
				return box.right > bounds.right + 1 || box.left < bounds.left - 1;
			});
			if (beyond) {
				const held = heldFocus();
				cramped = true;
				if (held) keepFocus(held);
			}
		}
		function recheck() {
			if (!active) return;
			const held = heldFocus();
			cramped = false;
			tick().then(() => {
				if (!active) return;
				fit();
				if (!cramped) {
					closeMenu();
					if (held) keepFocus(held);
				}
			});
		}
		const observer = new ResizeObserver(() => {
			if (width !== row.clientWidth) {
				width = row.clientWidth;
				recheck();
			} else fit();
		});
		observer.observe(row);
		win.addEventListener('resize', recheck);
		el.ownerDocument.fonts?.addEventListener('loadingdone', recheck);
		untrack(recheck);
		return () => {
			active = false;
			observer.disconnect();
			win.removeEventListener('resize', recheck);
			el.ownerDocument.fonts?.removeEventListener('loadingdone', recheck);
		};
	});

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

<header class={['so-header', `so-header--surface-${surface}`, sticky && 'so-header--sticky', live && 'so-header--live', !barFits && 'so-header--menu', nameLong && 'so-header--long-name', so_o?.root, className]} id={so_id} data-search-ignore bind:this={header}>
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
			{#if logo?.src}<SoImage image={nameShown ? { ...logo, decorative: true } : logo} eager class={['so-header__logo', so_o?.logo]} />{/if}
			{#if nameShown}
				<span class="so-header__words">
					<span data-so-text={so_text?.('siteName')} class={['so-header__name', so_o?.brand]} lang={name ? undefined : textLang('home')}>{name || text().home}</span>
					{#if has(descriptor)}<span data-so-text={so_text?.('descriptor')} class={['so-header__descriptor', so_o?.descriptor]}>{descriptor}</span>{/if}
				</span>
			{/if}
		</a>
		{#if searchRoute}
			<a class="so-header__search" href={resolve(searchRoute)} aria-current={onSearchPage ? 'page' : undefined} aria-haspopup={live && searchOver ? 'dialog' : undefined} onclick={openFinder} bind:this={searchLink}>
				<SoIcon name="search" class="so-header__search-icon" />
				<span class="so-visually-hidden" lang={textLang('searchLink')}>{text().searchLink}</span>
			</a>
		{/if}
		{#if ctaShown && actionFirst}{@render action()}{/if}
		{#if hasMenu}
			<!-- The browser says whether the menu is expanded, so the button's name stays the same either way. -->
			<details class="so-header__menu" hidden bind:this={menu} ontoggle={onMenuToggle}>
				<summary class="so-header__toggle" aria-controls="so-site-nav" bind:this={toggle}><span class="so-visually-hidden" lang={textLang('menu')}>{text().menu}</span></summary>
			</details>
			<!-- Named by a hidden element rather than aria-label, so the name can be marked as English when it is. -->
			<nav id="so-site-nav" class="so-header__nav" aria-labelledby={navNameId} bind:this={nav}>
				<span id={navNameId} hidden lang={textLang('mainNav')}>{text().mainNav}</span>
				<ul class={['so-header__list', !actionFirst && so_o?.navList]}>
					{#each groups as { item, children } (item.id)}
						{#if children.length}
							<!-- A link with others under it keeps going to its own page; the button beside it shows and hides them. -->
							<li
								class={['so-header__item', 'so-header__group', (marked(item.link) || children.some((c) => marked(c.link))) && 'so-header__item--current']}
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
									<SoIcon name="chevron-down" class="so-header__sub-icon" />
									<!-- The link's own name keeps the page's language; the words around it may be English. -->
									<span class="so-visually-hidden">{#each fillParts(text().submenu, { link: item.label }) as part}{#if part.name || !textLang('submenu')}{part.text}{:else}<span lang={textLang('submenu')}>{part.text}</span>{/if}{/each}</span>
								</button>
								<ul id={subId(item.id)} class="so-header__sub" hidden={live ? openSub !== item.id : undefined} inert={live ? openSub !== item.id : undefined}>
									{#each children as child (child.id)}
										<li class={['so-header__item', marked(child.link) && 'so-header__item--current']}>{@render menuLink(child)}</li>
									{/each}
								</ul>
							</li>
						{:else}
							<li class={['so-header__item', marked(item.link) && 'so-header__item--current']}>{@render menuLink(item)}</li>
						{/if}
					{/each}
				</ul>
			</nav>
		{/if}
		{#if ctaShown && !actionFirst}{@render action()}{/if}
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

{#snippet action()}
	<SoLink
		data-so-text={so_text?.('ctaLabel')}
		link={ctaLink}
		appearance={ctaStyle === 'secondary' || ctaHere ? 'secondary' : 'primary'}
		aria-current={ctaHere ? 'page' : undefined}
		data-siteorigin-event={ctaLink.event}
		onclick={chose}
		class={['so-header__cta', so_o?.action]}>{ctaLabel}</SoLink
	>
{/snippet}

<!-- A link with nowhere to go yet shows its words alone, and a submenu under it still opens from its button. -->
{#snippet menuLink(item)}
	<SoLink
		data-so-text={so_text?.('links.label', item.id)}
		link={item.link}
		appearance="plain"
		aria-current={ariaCurrent(item.link)}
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
	 * An opaque location header. From 1100px the bar is the brand at the start, then the links as small labels, and the
	 * one action at the end, set off by a full-height hairline; the current page's link carries a 2px bar that sits on
	 * the header's own hairline. Below that, and on every phone, the links fold into the menu button, but the action
	 * stays beside it. Square throughout, with no shadow except on an open submenu and the open phone menu.
	 */
	.so-header {
		--so-header-ground: var(--so-color-header, var(--so-color-background));
		--so-header-panel: var(--so-color-header, var(--so-color-surface));
		--so-header-mark: var(--so-color-header-action, var(--so-color-brand));
		--so-header-edge: max(var(--so-container-gutter), calc((100cqw - var(--so-container-content)) / 2));
		--so-header-line: color-mix(in srgb, currentColor 16%, transparent);
		/* Its own ground, which a site can make any colour: the header's colours for what is drawn straight on it. */
		--so-surface-ink: var(--so-color-header-action, var(--so-color-brand));
		--so-surface-ink-text: var(--so-color-header-action-text, var(--so-color-on-brand));
		--so-surface-ink-hover: color-mix(in srgb, var(--so-surface-ink) 86%, var(--so-header-ground));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 64%, transparent);
		position: relative;
		z-index: 50;
		container-type: inline-size;
		border-block-end: 1px solid var(--so-color-border);
		background: var(--so-header-ground);
		color: var(--so-color-header-text, var(--so-color-text));
	}
	/* The site's other light grounds keep the light ground's own ink and button. */
	.so-header:where(.so-header--surface-surface, .so-header--surface-subtle) {
		--so-header-mark: var(--so-color-brand);
		--so-surface-ink: initial;
		--so-surface-ink-text: initial;
		--so-surface-ink-hover: initial;
		--so-surface-ink-secondary: initial;
		--so-surface-ink-secondary-edge: initial;
		color: var(--so-color-text);
	}
	.so-header:where(.so-header--sticky):where(:not(.so-header--tall)) {
		position: sticky;
		/* Pinned by the brand row: a notice above it scrolls away with the page (publishOffset measures it). */
		inset-block-start: calc(-1 * var(--so-header-notice, 0px));
	}
	.so-header:where(.so-header--surface-surface) {
		--so-header-ground: var(--so-color-surface);
		--so-header-panel: var(--so-color-background);
	}
	.so-header:where(.so-header--surface-subtle) {
		--so-header-panel: var(--so-color-surface);
		--so-header-ground: var(--so-color-surface-alt);
	}
	.so-header:where(.so-header--surface-inverse) {
		--so-header-ground: var(--so-color-inverse);
		--so-header-panel: color-mix(in srgb, var(--so-color-inverse) 92%, var(--so-color-on-inverse));
		--so-header-mark: var(--so-color-accent);
		--so-surface-ink: var(--so-color-on-inverse);
		--so-surface-ink-text: var(--so-color-inverse);
		--so-surface-ink-hover: color-mix(in srgb, var(--so-color-on-inverse) 88%, var(--so-color-inverse));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 64%, transparent);
		border-color: transparent;
		color: var(--so-color-on-inverse);
	}

	/* The notice: a sand strip above the bar, its words and link on the content edge. It scrolls away with the page. It is
	   a light ground under any header, so it takes back the light ground's colours from a dark header: its link and its
	   focus ring are drawn in the theme's own, never the pale ink of the bar below. */
	.so-header__notice {
		--so-surface-ink: initial;
		--so-surface-ink-text: initial;
		--so-surface-ink-hover: initial;
		--so-surface-ink-secondary: initial;
		--so-surface-ink-secondary-edge: initial;
		padding-block: var(--so-space-xs);
		padding-inline: var(--so-header-edge);
		background: var(--so-color-sand, var(--so-color-surface-alt));
		color: var(--so-color-text);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
	}
	:where(.so-header__notice) :global(.so-header__notice-link) {
		margin-inline-start: var(--so-space-xs);
		color: inherit;
		font-weight: var(--so-text-button-weight);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}
	/* A linked notice wraps the action as a unit. Its full touch target stays inside the strip. */
	@media (max-width: 767.98px), (any-pointer: coarse) {
		.so-header__notice:where(:has(:global(.so-header__notice-link))) {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: var(--so-space-xs);
			padding-block: var(--so-space-xs);
		}
		:where(.so-header__notice) :global(.so-header__notice-link) {
			display: inline-flex;
			align-items: center;
			min-height: 44px;
			min-width: 44px;
			margin-inline-start: 0;
			margin-block: calc(-1 * var(--so-space-xs));
		}
	}

	.so-header__inner {
		display: flex;
		align-items: center;
		gap: var(--so-space-sm);
		min-height: 4rem;
		padding-block: var(--so-space-xs);
		padding-inline: var(--so-header-edge);
	}

	/* The brand: the name in the display face, with the logo before it and an optional line of place under it. */
	.so-header__brand {
		display: inline-flex;
		flex: 1 1 6rem;
		align-items: center;
		gap: var(--so-space-sm);
		min-width: min(100%, 6rem);
		min-height: 44px;
		color: inherit;
		text-decoration: none;
	}
	.so-header__words {
		display: grid;
		gap: var(--so-space-xs);
		min-width: 0;
	}
	.so-header__name {
		font-family: var(--so-text-h3-family);
		font-size: calc(var(--so-text-h3-size) * 0.9);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
	}
	.so-header__descriptor {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
		color: color-mix(in srgb, currentColor 72%, transparent);
	}
	:where(.so-header__brand) :global(.so-header__logo) {
		width: auto;
		min-width: 0;
		max-width: 10rem;
		height: 2.25rem;
		object-fit: contain;
	}
	:where(.so-header__brand--small) :global(.so-header__logo) {
		max-width: 8rem;
		height: 1.75rem;
	}
	:where(.so-header__brand--large) :global(.so-header__logo) {
		max-width: 13rem;
		height: 3rem;
	}

	.so-header__search {
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		color: inherit;
	}
	.so-header__search:where([aria-current='page']) {
		box-shadow: inset 0 -2px 0 var(--so-header-mark);
	}
	:where(.so-header__search) :global(.so-header__search-icon) {
		width: 1.25rem;
		height: 1.25rem;
	}

	/* The menu button: a square outline with two bars, which cross when it is open. */
	.so-header__menu {
		display: none;
		flex: none;
		order: 3;
	}
	.so-header__toggle {
		position: relative;
		display: block;
		width: 44px;
		height: 44px;
		border: 1px solid color-mix(in srgb, currentColor 60%, transparent);
		border-radius: var(--so-radius-sm);
		color: inherit;
		list-style: none;
		cursor: pointer;
	}
	.so-header__toggle::-webkit-details-marker {
		display: none;
	}
	.so-header__toggle::before,
	.so-header__toggle::after {
		content: '';
		position: absolute;
		inset-inline-start: calc(50% - 9px);
		inset-block-start: calc(50% - 5px);
		width: 18px;
		height: 2px;
		background: currentColor;
	}
	.so-header__toggle::after {
		inset-block-start: calc(50% + 3px);
	}
	:where(.so-header__menu[open]) .so-header__toggle::before {
		transform: translateY(4px) rotate(45deg);
	}
	:where(.so-header__menu[open]) .so-header__toggle::after {
		transform: translateY(-4px) rotate(-45deg);
	}

	.so-header__nav {
		order: 2;
		display: flex;
		flex: 0 1 auto;
		align-items: center;
		min-width: 0;
	}

	/* Links: Inter labels; the mark is a bar on the header's hairline, faint under the pointer and solid on the current page. */
	:where(.so-header__item) > :global(.so-header__link) {
		position: relative;
		display: flex;
		align-items: center;
		color: inherit;
		font-family: var(--so-text-button-family);
		font-size: var(--so-text-button-size);
		line-height: var(--so-text-button-line-height);
		font-weight: var(--so-text-button-weight);
		letter-spacing: var(--so-text-button-tracking);
		text-decoration: none;
	}
	.so-header__item {
		position: relative;
	}
	.so-header__group {
		display: flex;
		align-items: center;
	}
	.so-header__sub-toggle {
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 0;
		border-radius: var(--so-radius-sm);
		background: transparent;
		color: inherit;
		cursor: pointer;
	}
	.so-header__sub-toggle:where([hidden]) {
		display: none;
	}
	:where(.so-header__sub-toggle) :global(.so-header__sub-icon) {
		width: 1rem;
		height: 1rem;
	}
	:where(.so-header__sub-toggle[aria-expanded='true']) :global(.so-header__sub-icon) {
		transform: rotate(180deg);
	}
	.so-header__sub {
		display: flex;
		flex-direction: column;
	}
	.so-header__sub:where([hidden]) {
		display: none;
	}
	:where(.so-header__sub) :global(.so-header__link) {
		display: flex;
		align-items: center;
		min-height: 44px;
		color: inherit;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
		text-decoration: none;
	}
	:where(.so-header__sub .so-header__item--current) > :global(.so-header__link) {
		font-weight: var(--so-text-button-weight);
	}

	/* The action: one filled button, after the links, and beside the menu button where they fold away. */
	:where(.so-header__inner) :global(.so-header__cta) {
		min-width: 0;
		min-height: 44px;
		padding-inline: var(--so-space-sm);
		font-size: calc(var(--so-text-button-size) * 0.88);
	}
	/* The action on its own page: the outline, with the current page's bar along its foot. */
	:where(.so-header__inner) :global(.so-header__cta:where([aria-current='page'])) {
		box-shadow: inset 0 -2px 0 var(--so-header-mark);
	}

	/*
	 * On a phone the place line gives its room to the action. A long name keeps to three balanced lines (the link keeps its
	 * whole text as its name), and when the name, the action and the menu button cannot share one row, the name takes a
	 * row of its own above them, so the action keeps to one line (on the narrowest phones it wraps, balanced). The row
	 * is laid from the end edge (the menu button, the action, then the rest) and wraps upwards, so the name is what moves
	 * and the menu button never leaves the action. Each takes its order in the page, reversed, so the row still reads
	 * (and is tabbed through) as the page has it: the brand, the search link, the action, what Studio puts before the
	 * menu button (a Light/Dark switch, a cart), and the menu button.
	 */
	@media (max-width: 599.98px) {
		.so-header__inner {
			flex-flow: row-reverse wrap-reverse;
			row-gap: var(--so-space-xs);
		}
		.so-header__brand:where(.so-header--long-name *) {
			flex-basis: 100%;
		}
		.so-header__menu {
			order: -1;
		}
		/* Never so wide that the menu button would have to leave it for a row of its own. */
		:where(.so-header__inner) :global(.so-header__cta) {
			order: 1;
			max-width: calc(100% - 44px - var(--so-space-sm));
		}
		.so-header__search {
			order: 2;
		}
		.so-header__brand {
			order: 3;
		}
		.so-header__brand:where(:has(.so-header__words):has(:global(.so-header__logo))) {
			flex-basis: 100%;
		}
		.so-header__descriptor {
			display: none;
		}
		.so-header__name {
			display: -webkit-box;
			overflow: hidden;
			-webkit-box-orient: vertical;
			-webkit-line-clamp: 3;
			line-clamp: 3;
			overflow-wrap: break-word;
			text-wrap: balance;
		}
		:where(.so-header__inner) :global(.so-header__cta) {
			text-wrap: balance;
		}
		/* A long name steps down one size above the action. */
		.so-header__name:where(.so-header--long-name *) {
			font-size: calc(var(--so-text-h3-size) * 0.78);
		}
	}

	/* Phone and tablet: the navigation is a panel hanging under the bar while the menu is open, edged in the header's
	   own hairline, and the action stays in the bar. */
	@media (max-width: 1099.98px) {
		.so-header__menu {
			display: block;
		}
		.so-header__nav {
			position: absolute;
			inset-block-start: 100%;
			inset-inline: 0;
			display: none;
			max-height: max(11rem, calc(100vh - 100%));
			max-height: max(11rem, calc(100dvh - 100%));
			overflow-y: auto;
			padding-block: var(--so-space-xs) var(--so-space-lg);
			padding-inline: var(--so-header-edge);
			background: var(--so-header-ground);
		}
		/* The open panel has a clear foot: the header's line at full strength, and the overlay's shadow, so it lifts off
		   the page it covers and its edge never reads as a rule drawn across the text underneath. */
		.so-header__nav:where(.so-header__menu[open] ~ *) {
			display: block;
			border-block-end: 1px solid currentColor;
			box-shadow: var(--so-shadow-lg);
		}
		.so-header__list {
			display: flex;
			flex-direction: column;
		}
		.so-header__item:where(.so-header__list > *) {
			border-block-start: 1px solid var(--so-header-line);
		}
		.so-header__item:where(.so-header__list > :first-child) {
			border-block-start: 0;
		}
		:where(.so-header__list > .so-header__item) > :global(.so-header__link) {
			flex: 1;
			min-height: 3.5rem;
			font-family: var(--so-text-h3-family);
			font-size: calc(var(--so-text-h3-size) * 0.9);
			line-height: var(--so-text-h3-line-height);
			font-weight: var(--so-text-h3-weight);
			letter-spacing: var(--so-text-h3-tracking);
		}
		:where(.so-header__list > .so-header__item) > :global(.so-header__link:where([aria-current])) {
			border-inline-start: 3px solid var(--so-header-mark);
			padding-inline-start: calc(var(--so-space-md) - 3px);
		}
		.so-header__sub-toggle {
			width: 3.5rem;
			height: 3.5rem;
		}
		.so-header__sub {
			flex-basis: 100%;
			padding-block-end: var(--so-space-sm);
			padding-inline-start: var(--so-space-md);
		}
		.so-header__group {
			flex-wrap: wrap;
		}
		:where(.so-header__sub) :global(.so-header__link) {
			min-height: 48px;
		}
		:where(.so-header__sub .so-header__item--current) > :global(.so-header__link) {
			border-inline-start: 2px solid var(--so-header-mark);
			padding-inline-start: calc(var(--so-space-sm) - 2px);
		}
	}

	/* The same rules when the desktop bar folds. */
	:where(.so-header--menu) .so-header__menu {
		display: block;
	}
	:where(.so-header--menu) .so-header__nav {
		position: absolute;
		inset-block-start: 100%;
		inset-inline: 0;
		display: none;
		max-height: max(11rem, calc(100vh - 100%));
		max-height: max(11rem, calc(100dvh - 100%));
		overflow-y: auto;
		padding-block: var(--so-space-xs) var(--so-space-lg);
		padding-inline: var(--so-header-edge);
		background: var(--so-header-ground);
	}
	:where(.so-header--menu) .so-header__nav:where(.so-header__menu[open] ~ *) {
		display: block;
		border-block-end: 1px solid currentColor;
		box-shadow: var(--so-shadow-lg);
	}
	:where(.so-header--menu) .so-header__list {
		display: flex;
		flex-direction: column;
	}
	:where(.so-header--menu) .so-header__item:where(.so-header__list > *) {
		border-block-start: 1px solid var(--so-header-line);
	}
	:where(.so-header--menu) .so-header__item:where(.so-header__list > :first-child) {
		border-block-start: 0;
	}
	:where(.so-header--menu) :where(.so-header__list > .so-header__item) > :global(.so-header__link) {
		flex: 1;
		min-height: 3.5rem;
		font-family: var(--so-text-h3-family);
		font-size: calc(var(--so-text-h3-size) * 0.9);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
	}
	:where(.so-header--menu) :where(.so-header__list > .so-header__item) > :global(.so-header__link:where([aria-current])) {
		border-inline-start: 3px solid var(--so-header-mark);
		padding-inline-start: calc(var(--so-space-md) - 3px);
	}
	:where(.so-header--menu) .so-header__sub-toggle {
		width: 3.5rem;
		height: 3.5rem;
	}
	:where(.so-header--menu) .so-header__sub {
		flex-basis: 100%;
		padding-block-end: var(--so-space-sm);
		padding-inline-start: var(--so-space-md);
	}
	:where(.so-header--menu) .so-header__group {
		flex-wrap: wrap;
	}
	:where(.so-header--menu) :where(.so-header__sub) :global(.so-header__link) {
		min-height: 48px;
	}
	:where(.so-header--menu) :where(.so-header__sub .so-header__item--current) > :global(.so-header__link) {
		border-inline-start: 2px solid var(--so-header-mark);
		padding-inline-start: calc(var(--so-space-sm) - 2px);
	}

	/* From 1100px: the full bar, unless the links would not fit on one line. */
	@media (min-width: 1100px) {
		.so-header__inner:where(.so-header:not(.so-header--menu) *) {
			align-items: stretch;
			gap: var(--so-space-xl);
			min-height: 5rem;
			padding-block: 0;
		}
		/* The brand is the first cell of the bar, closed off from the links by a full-height hairline. */
		.so-header__brand:where(.so-header:not(.so-header--menu) *) {
			flex: none;
			max-width: 100%;
			align-self: stretch;
			padding-inline-end: var(--so-space-xl);
			border-inline-end: 1px solid var(--so-header-line);
		}
		.so-header__name:where(.so-header:not(.so-header--menu) *) {
			font-size: calc(var(--so-text-h3-size) * 1.2);
		}
		.so-header__search:where(.so-header:not(.so-header--menu) *) {
			align-self: center;
			order: 1;
			margin-inline-start: auto;
		}
		.so-header__nav:where(.so-header:not(.so-header--menu) *) {
			order: 2;
			align-items: stretch;
			margin-inline-start: auto;
		}
		.so-header__nav:where(.so-header__search ~ *):where(.so-header:not(.so-header--menu) *) {
			margin-inline-start: 0;
		}
		.so-header__list:where(.so-header:not(.so-header--menu) *) {
			display: flex;
			align-items: stretch;
			gap: var(--so-space-lg);
		}
		.so-header__item:where(.so-header:not(.so-header--menu) *) {
			display: flex;
			align-items: stretch;
		}
		.so-header__item:where(.so-header:not(.so-header--menu) *)::after {
			content: '';
			position: absolute;
			inset-inline: 0;
			inset-block-end: -1px;
			height: 2px;
			background: transparent;
			pointer-events: none;
		}
		.so-header__item:where(.so-header__sub *):where(.so-header:not(.so-header--menu) *)::after {
			display: none;
		}
		.so-header__item:where(.so-header__item--current):where(.so-header:not(.so-header--menu) *)::after {
			background: var(--so-header-mark);
		}
		.so-header__sub-toggle:where(.so-header:not(.so-header--menu) *) {
			align-self: center;
			width: 28px;
		}
		:where(.so-header__list > .so-header__item) > :global(.so-header__link:where(.so-header:not(.so-header--menu) *)) {
			min-width: 44px;
			min-height: 4rem;
			justify-content: center;
		}
		/* Keep short place names and action labels whole. The observer folds this row before a cell would overflow it. */
		.so-header__nav:where(.so-header--live:not(.so-header--menu) *),
		:where(.so-header--live:not(.so-header--menu) .so-header__inner) :global(.so-header__cta) {
			flex-shrink: 0;
			min-width: max-content;
		}
		/* The submenu: a square panel hanging from the bar's hairline. */
		.so-header__sub:where(.so-header:not(.so-header--menu) *) {
			position: absolute;
			inset-block-start: calc(100% + 1px);
			inset-inline-start: calc(-1 * var(--so-space-md));
			z-index: 1;
			min-width: 15rem;
			max-width: 20rem;
			/* Never past the foot of the window: a long submenu scrolls inside its panel, under the bar and any notice. */
			max-block-size: max(10rem, calc(100vh - var(--so-header-notice, 0px) - max(var(--so-header-offset, 0px), 5rem) - var(--so-space-lg)));
			max-block-size: max(10rem, calc(100dvh - var(--so-header-notice, 0px) - max(var(--so-header-offset, 0px), 5rem) - var(--so-space-lg)));
			overflow-y: auto;
			overscroll-behavior: contain;
			padding-block: var(--so-space-xs);
			border: 1px solid var(--so-header-line);
			background: var(--so-header-panel);
			box-shadow: var(--so-shadow-md);
		}
		.so-header__sub:where(.so-header__group:nth-last-child(-n+2) > *):where(.so-header:not(.so-header--menu) *) {
			inset-inline-start: auto;
			inset-inline-end: 0;
		}
		:where(.so-header__sub) :global(.so-header__link:where(.so-header:not(.so-header--menu) *)) {
			padding-block: var(--so-space-xs);
			padding-inline: var(--so-space-md);
		}
		/* The panel scrolls, so it would cut off a ring drawn outside its links: theirs is drawn inside. */
		:where(.so-header__sub) :global(.so-header__link:where(:focus-visible):where(.so-header:not(.so-header--menu) *)) {
			outline-offset: -3px;
		}
		:where(.so-header__sub .so-header__item--current) > :global(.so-header__link:where(.so-header:not(.so-header--menu) *)) {
			border-inline-start: 2px solid var(--so-header-mark);
			padding-inline-start: calc(var(--so-space-md) - 2px);
		}
		/* The action closes the row: at the end of it on its own, and a link's gap after the links. */
		:where(.so-header__inner) :global(.so-header__cta:where(.so-header:not(.so-header--menu) *)) {
			order: 2;
			align-self: center;
			margin-inline-start: auto;
			font-size: var(--so-text-button-size);
		}
		:where(.so-header__inner) :global(.so-header__cta:where(.so-header__search ~ *):where(.so-header:not(.so-header--menu) *)) {
			margin-inline-start: 0;
		}
		:where(.so-header__inner) :global(.so-header__cta:where(.so-header__nav + *):where(.so-header:not(.so-header--menu) *)) {
			margin-inline-start: calc(var(--so-space-lg) - var(--so-space-xl));
		}
		/* A filled action is the bar's last cell: full height, and its ground runs on to the window's edge, with its label
		   centred in that ground (the same room each side, up to a limit, so a very wide window does not stretch the cell). */
		:where(.so-header__inner) :global(.so-header__cta:where(:not(.so-btn--secondary)):where(.so-header:not(.so-header--menu) *)) {
			align-self: stretch;
			align-items: center;
			min-height: 0;
			margin-inline-end: calc(-1 * var(--so-header-edge));
			padding-inline: clamp(var(--so-space-xl), var(--so-header-edge), calc(2 * var(--so-space-2xl)));
			margin-block-end: -1px;
			border-radius: 0;
		}
		/* The brand, the links and a filled action run the bar's full height, to the window's top edge (and the action to
		   its end), where a ring drawn outside them would be cut off: theirs is drawn inside. The filled action's ring is
		   its label's colour, which is clear on its fill. The brand and the links reach a little past their words each side
		   (taken back by their margins, so nothing moves), so the ring inside them stays clear of the words. */
		.so-header__brand:where(.so-header:not(.so-header--menu) *) {
			margin-inline-start: calc(-1 * var(--so-space-xs));
			padding-inline-start: var(--so-space-xs);
		}
		:where(.so-header__list > .so-header__item) > :global(.so-header__link:where(.so-header:not(.so-header--menu) *)) {
			margin-inline: calc(-1 * var(--so-space-xs));
			padding-inline: var(--so-space-xs);
		}
		.so-header__brand:where(:focus-visible):where(.so-header:not(.so-header--menu) *),
		:where(.so-header__list > .so-header__item) > :global(.so-header__link:where(:focus-visible):where(.so-header:not(.so-header--menu) *)) {
			outline-offset: -4px;
		}
		:where(.so-header__inner) :global(.so-header__cta:where(:focus-visible):where(:not(.so-btn--secondary)):where(.so-header:not(.so-header--menu) *)) {
			outline-color: var(--so-btn-fg, var(--so-color-on-brand));
			outline-offset: -6px;
		}
	}


	/* On paper the action is left out with the navigation and the menu button it sits among on screen. */
	@media print {
		:where(.so-header__inner) :global(.so-header__cta) {
			display: none;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.so-header__item::after {
			transition: background-color 180ms cubic-bezier(0.2, 0, 0, 1);
		}
		.so-header__toggle::before,
		.so-header__toggle::after {
			transition: transform 180ms cubic-bezier(0.2, 0, 0, 1);
		}
		:where(.so-header__sub-toggle) :global(.so-header__sub-icon) {
			transition: transform 180ms cubic-bezier(0.2, 0, 0, 1);
		}
		.so-header__sub:where(:not([hidden])) {
			transition:
				opacity 180ms cubic-bezier(0.16, 1, 0.3, 1),
				translate 180ms cubic-bezier(0.16, 1, 0.3, 1);
		}
		@starting-style {
			.so-header__sub:where(:not([hidden])) {
				opacity: 0;
				translate: 0 -4px;
			}
		}
	}

	/* A wide touch screen: the submenu buttons and the submenus' links are full touch targets. */
	@media (pointer: coarse) and (min-width: 1100px) {
		.so-header__sub-toggle:where(.so-header:not(.so-header--menu) *) {
			width: 44px;
		}
		:where(.so-header__sub) :global(.so-header__link:where(.so-header:not(.so-header--menu) *)) {
			min-height: 44px;
		}
	}

	@media (hover: hover) {
		@media (min-width: 1100px) {
			.so-header__item:where(:hover:not(.so-header__item--current, .so-header__sub *)):where(.so-header:not(.so-header--menu) *)::after {
				background: color-mix(in srgb, var(--so-header-mark) 40%, transparent);
			}
		}
		:where(.so-header__sub) :global(.so-header__link:where([href]:hover)),
		.so-header__sub-toggle:where(:hover),
		.so-header__search:where(:hover) {
			background: color-mix(in srgb, currentColor 7%, transparent);
		}
		.so-header__toggle:where(:hover) {
			border-color: currentColor;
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
		border-radius: var(--so-radius-sm);
		background: color-mix(in srgb, var(--so-color-brand) 14%, transparent);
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
