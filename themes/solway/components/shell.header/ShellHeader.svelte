<script>
	/**
	 * Header, Solway's calm one: an optional notice with its link as a quiet band, then one row on an opaque ground: the
	 * brand (the logo, the site name or both) leading home, the navigation (the site's links, each link marked to show
	 * under the one above in a compact dropdown of the nearest top-level link), an optional link to the site's search
	 * page, an optional telephone link (the practice's number, an icon alone on a narrow screen) and the one
	 * appointment action.
	 *
	 * The action is an outlined button by default, so the page's own appointment button (the hero's, a panel's) is the
	 * one filled action on the screen. It stays in the phone bar beside the menu button at every width, one touch from
	 * anywhere: a label too long for the bar shows its shorter label there, or with none its first word, and the whole
	 * label stays the link's name. The call link stays in the bar at every width, with its number beside the icon on a
	 * tablet while the bar holds it on one line. Wider than a tablet the links sit in the row while it holds them on one
	 * line: the number gives up its words first, and where the links still do not fit they fold into the menu, as on a
	 * tablet, so the row never wraps. Every target is 44px. The ground is solid and the header rests on a hairline,
	 * never a shadow.
	 *
	 * It keeps the behaviour Studio and the theme rely on. The phone menu is a native disclosure (.so-header__menu)
	 * whose open attribute is its only state, and choosing a link, Escape, or a press or focus outside the header closes
	 * it. With no styles of its own the header shows its navigation at every width, so the disclosure is hidden: a theme
	 * that folds the navigation into it on a narrow screen shows it there and hides the navigation while it is closed.
	 * Each submenu opens from the button beside its link, as the disclosure navigation pattern does, and lies open (its
	 * button hidden) until the script starts. The current page's link is marked (and on a page under a link, such as an
	 * entry under its archive, that link is marked as the current part of the site), Cmd+K or Ctrl+K follows the search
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
	import SoIcon from '../runtime/Icon.svelte';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';
	import { searchSite, searchWords } from '../runtime/site-search.js';
	import { fill, fillParts, visitorHome, visitorLanguage, visitorSearch, visitorText, visitorTextLang } from '../runtime/visitor-text.js';

	let {
		siteName = 'Willow Counselling',
		logo = { src: null, alt: '' },
		showSiteName = true,
		logoSize = 'medium',
		links = [],
		ctaLabel = '',
		ctaShortLabel = '',
		ctaLink = null,
		ctaStyle = 'secondary',
		phoneLabel = '',
		phoneLink = null,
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
		arrangement = 'start',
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
		// A cleared parent must not pass its children to the preceding group. Show them as links in their own right.
		let parent;
		for (const item of Array.isArray(links) ? links : []) {
			if (!item?.sub) parent = undefined;
			if (!has(item?.label)) continue;
			if (parent) parent.children.push(item);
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
	/** The route a link to one of the site's own pages leads to, or null for an anchor, another site or nowhere. */
	const routeOf = (link) => (link?.href?.startsWith('/') && !link.href.startsWith('//') && !link.href.includes('#') ? route(link.href.split('?')[0]) : null);
	// A page with no route (an unmatched address) has no current link: an anchor or another site's link, which have no
	// route either, must not match it.
	const isCurrent = (link) => typeof current === 'string' && routeOf(link) === current;
	// On a page the links do not name (an entry of a collection, under its archive), the link to the nearest page above
	// it stands for its place in the site: the longest link whose route the page's sits under. Home is above every
	// page, so it is never taken for one.
	const section = $derived.by(() => {
		if (typeof current !== 'string') return null;
		let best = null;
		for (const item of Array.isArray(links) ? links : []) {
			const to = routeOf(item?.link);
			if (to === current) return null;
			if (to && to !== '/' && current.startsWith(to + '/') && (!best || to.length > best.length)) best = to;
		}
		return best;
	});
	const inSection = (link) => !!section && routeOf(link) === section;
	/** The page's own link is the current page; the link to the part of the site the page is in is current, too. */
	const currentness = (link) => (isCurrent(link) ? 'page' : inSection(link) ? 'true' : undefined);

	// The visible name, when there is one to show. Beside it the logo is decorative, so the brand is announced once; a
	// logo shown alone names the link by its own alternative text.
	const name = $derived(typeof siteName === 'string' ? siteName.trim() : '');
	const nameShown = $derived(!!name && (showSiteName || !logo?.src));
	// A name too long for a phone's bar at full size (a word over eight letters, or more than 18 characters) is set smaller there.
	const nameLong = $derived(name.length > 18 || name.split(/\s+/).some((word) => word.length > 8));
	const logoAlt = $derived(logo?.src && !logo.decorative && typeof logo.alt === 'string' ? logo.alt.trim() : '');

	// The notice's words show it, so clearing them removes it; its link follows once it has a label and somewhere to go.
	const noticeText = $derived(typeof notice === 'string' ? notice.trim() : '');
	const noticeLinked = $derived(!!noticeText && has(noticeLabel) && !!noticeLink?.href);
	const ctaShown = $derived(has(ctaLabel) && !!ctaLink?.href);
	// The telephone link needs a number to read and somewhere to go; a number with no link would be a dead end.
	const phoneShown = $derived(has(phoneLabel) && !!phoneLink?.href);
	// On a phone the bar can carry a shorter label of the same action ("Request"); its full label stays the link's name.
	const shortWords = $derived(ctaShown && has(ctaShortLabel) ? ctaShortLabel.trim() : '');
	// A label longer than 18 characters takes two short lines on a tablet and wider.
	const ctaLong = $derived(ctaShown && ctaLabel.trim().length > 18);
	// The words the phone bar shows: the short label (else the label), or where that is longer than the bar holds
	// beside the brand and the menu button (18 characters, or 8 beside the call or search icon too), its first word, so
	// the action never leaves the bar and the bar never takes a second row.
	const barRoom = $derived(phoneShown || searchRoute ? 8 : 18);
	const barWords = $derived.by(() => {
		if (!ctaShown) return '';
		const words = shortWords || ctaLabel.trim();
		return words.length > barRoom ? words.split(/\s+/)[0] : words;
	});
	// Whether the bar shows other words than the label.
	const ctaShort = $derived(ctaShown && barWords !== ctaLabel.trim());
	// The bar's words are read from the full label when it holds them; otherwise they are read too, so the link's name
	// always contains what it shows.
	const barWordsInLabel = $derived(ctaShown && ctaLabel.toLocaleLowerCase().includes(barWords.toLocaleLowerCase()));
	// Only a header with links has a menu: a button that opens nothing is left out. The action stays out in the bar.
	const hasMenu = $derived(groups.length > 0);

	/**
	 * Wider than a tablet, the brand, the links, the phone link and the action share one row while it holds them on
	 * one line. The script measures it (see measureFit): where the number's words would push a link onto a second line,
	 * the phone link drops to its icon; where the links still do not fit, they fold into the menu (the compact header),
	 * as on a phone or a tablet, and the call link and the action stay in the bar. Until the script has measured, and wherever it
	 * never runs (the review captures, the catalogue's pictures), an estimate from the words makes the same choice for the
	 * widest row: what each part takes there, from the sizes the row's styles give it.
	 */
	const estimate = $derived.by(() => {
		const chars = (value) => (typeof value === 'string' ? value.trim().length : 0);
		// The widest row's content (the content width), less a little for words wider than the estimate takes them.
		const room = 1160 - 16;
		// The brand: the name in the display face, the logo at most 12rem beside it, or the house icon's square.
		const brand = Math.max(44, (nameShown ? chars(name) * 12.5 : 0) + (logo?.src ? 192 + (nameShown ? 12 : 0) : 0));
		// Each link: its words, its padding, and a dropdown's button; the list's gap between them (wider on a row of their own).
		const between = arrangement === 'below' ? 16 : 8;
		const links = groups.length ? groups.reduce((sum, { item, children }) => sum + chars(item?.label) * 7.6 + 24 + (children.length ? 20 : 0), 0) + (groups.length - 1) * between : 0;
		// The action: its words and padding (an outlined one is the visit card, with more), a long label at most 14rem in two lines.
		const action = ctaShown ? (ctaLong ? 224 : chars(ctaLabel) * 7.7 + (ctaStyle === 'secondary' ? 50 : 34)) : 0;
		// The search and phone links' words beside their icons, padded while the number shows its words.
		const search = (padded) => (searchRoute ? chars(text().searchLink) * 7.6 + 28 + (padded ? 16 : 0) : 0);
		const phone = phoneShown ? chars(phoneLabel) * 7.8 + 44 : 0;
		/** The row's width with or without the number's words: each part, and the brand's margin and the gap before each other part. */
		const width = (words) => {
			const controls = [search(words), words ? phone : phoneShown ? 44 : 0, action].filter(Boolean);
			const top = brand + controls.reduce((sum, w) => sum + 16 + w, 0);
			// Links on a ruled row of their own beneath, which starts a little before the content's edge.
			if (arrangement === 'below') return Math.max(top, links - 12);
			return top + 16 + (links ? links + 16 : 0);
		};
		if (width(true) <= room) return 'row';
		if (phoneShown && width(false) <= room) return 'icon';
		return 'menu';
	});
	// What the row measured as, once the script has measured it: 'row' (everything on one line), 'icon' (on one line
	// with the phone link as its icon) or 'menu' (folded); null until then.
	let fit = $state(null);
	// On a tablet, whether the folded bar holds the phone number's words beside its icon on one line; until the script
	// has measured, and wherever it never runs, the icon alone.
	let phoneWords = $state(false);
	const arranged = $derived(fit ?? estimate);
	const compact = $derived(hasMenu && arranged === 'menu');
	// A row with no links to fold that still cannot hold the number's words shows its icon.
	const phoneIcon = $derived(arranged === 'icon' || (!hasMenu && phoneShown && arranged === 'menu'));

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

	/** Whether the row holds everything on one line as it is laid out now: no link on a second line, nothing spilling. */
	function rowFits(row) {
		const items = [...(nav?.querySelector('.so-header__list')?.children ?? [])];
		const first = items[0]?.getBoundingClientRect();
		if (first && items.some((item) => item.getBoundingClientRect().top >= first.bottom - 1)) return false;
		return row.scrollWidth <= row.clientWidth + 1 && (!nav || nav.scrollWidth <= nav.clientWidth + 1);
	}

	/** Whether the folded bar holds its items on one line, the open menu's links aside, and nothing spills. */
	function barFits(row) {
		const brand = row.querySelector(':scope > .so-header__brand')?.getBoundingClientRect();
		if (!brand) return true;
		const items = [...row.children].filter((item) => item !== nav && item.getClientRects().length > 0);
		return items.every((item) => item.getBoundingClientRect().top < brand.bottom - 1) && row.scrollWidth <= row.clientWidth + 1;
	}

	/** On a tablet, lays the bar out for a moment with the number's words and keeps them while it still holds one line. */
	function measureWords(el, row, win) {
		let next = false;
		if (phoneShown && win.matchMedia('(min-width: 768px)').matches) {
			const had = el.classList.contains('so-header--phone-words');
			el.classList.add('so-header--phone-words');
			next = barFits(row);
			if (!had) el.classList.remove('so-header--phone-words');
		}
		if (phoneWords !== next) phoneWords = next;
	}

	/**
	 * Measures how much the row holds at the width it has. For a moment within one task (nothing is painted, and focus
	 * stays where it is) the header lays the row out unfolded, with the number's words and then without them; the row's
	 * width does not depend on which arrangement shows, so the answer does not either, and the two never take turns. A
	 * phone or a tablet always has the menu, by its width; a tablet measures only whether the number's words fit.
	 */
	function measureFit(el) {
		const row = el.querySelector(':scope > .so-header__inner');
		const win = el.ownerDocument.defaultView;
		if (!row) return;
		if (win.matchMedia('(max-width: 1023.98px)').matches) return measureWords(el, row, win);
		// An open submenu hangs below the row and can spill past it; it says nothing about whether the row fits.
		if (openSub !== null) return;
		const had = ['so-header--compact', 'so-header--phone-icon'].filter((name) => el.classList.contains(name));
		el.classList.remove(...had);
		let next = rowFits(row) ? 'row' : null;
		if (!next) {
			el.classList.add('so-header--phone-icon');
			next = rowFits(row) ? 'icon' : 'menu';
			el.classList.remove('so-header--phone-icon');
		}
		el.classList.add(...had);
		// Folding the links away while one of them has focus waits until focus moves on, so it is never lost.
		const active = el.ownerDocument.activeElement;
		if (next === 'menu' && !compact && !!active && !!nav?.contains(active)) return;
		if (next !== 'menu') closeForRow();
		if (fit !== next) fit = next;
	}

	/**
	 * The row taking over closes the menu, which would otherwise show again, open, as soon as the row folds or the page
	 * narrows to a phone's width; focus on its button, which the row hides, moves to the brand.
	 */
	function closeForRow() {
		// The button may have focus while the menu is shut, too (tabbed to, then the window widened).
		const doc = header?.ownerDocument;
		if (doc?.activeElement === toggle && doc.hasFocus()) header.querySelector('.so-header__brand')?.focus({ preventScroll: true });
		if (menu?.open) closeMenu();
	}

	// Measured as the script starts, then (a frame later, once) whenever the row changes width, the brand changes size
	// (a logo loading), the row's contents change (an edited label, the colour scheme switch joining it), the fonts
	// load, the window resizes or focus moves on.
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
		// The links too: a face that arrives late can push one onto a second line without changing the row's width.
		if (nav) resized.observe(nav);
		const changed = new MutationObserver(later);
		changed.observe(row, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['src', 'hidden'] });
		doc.fonts?.addEventListener?.('loadingdone', later);
		el.addEventListener('focusout', later);
		win.addEventListener('resize', later);
		return () => {
			el.removeEventListener('focusout', later);
			win.removeEventListener('resize', later);
			resized.disconnect();
			changed.disconnect();
			doc.fonts?.removeEventListener?.('loadingdone', later);
			win.cancelAnimationFrame(frame);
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

<header class={['so-header', `so-header--surface-${surface}`, `so-header--links-${arrangement}`, sticky && 'so-header--sticky', compact && 'so-header--compact', phoneIcon && 'so-header--phone-icon', phoneWords && 'so-header--phone-words', ctaLong && 'so-header--cta-long', ctaShort && 'so-header--cta-short', so_o?.root, className]} id={so_id} data-search-ignore bind:this={header}>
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
				<span data-so-text={so_text?.('siteName')} class={['so-header__name', nameLong && 'so-header__name--long', so_o?.brand]}>{name}</span>
			{:else if !logo?.src}
				<SoIcon name="house" class="so-header__icon" />
			{/if}
		</a>
		{#if searchRoute}
			<a class="so-header__search" href={resolve(searchRoute)} aria-current={onSearchPage ? 'page' : undefined} aria-haspopup={live && searchOver ? 'dialog' : undefined} onclick={openFinder} bind:this={searchLink}>
				<SoIcon name="search" class="so-header__icon" />
				<span class="so-header__search-label" lang={textLang('searchLink')}>{text().searchLink}</span>
			</a>
		{/if}
		{#if phoneShown}
			<SoLink link={phoneLink} appearance="plain" data-siteorigin-event={phoneLink.event} class={['so-header__phone', so_o?.phone]}>
				<SoIcon name="phone" class="so-header__icon" />
				<span data-so-text={so_text?.('phoneLabel')} class="so-header__phone-label"><bdi>{phoneLabel}</bdi></span>
			</SoLink>
		{/if}
		{#if ctaShown}
			<!-- The whole label is the link's name; a phone's bar shows its own words for it (barWords). -->
			<SoLink
				link={ctaLink}
				appearance={ctaStyle === 'secondary' ? 'secondary' : 'primary'}
				data-siteorigin-event={ctaLink.event}
				class={['so-header__cta', so_o?.action]}
				><span data-so-text={so_text?.('ctaLabel')} class="so-header__cta-full">{ctaLabel}</span><span
					data-so-text={shortWords && barWords === shortWords ? so_text?.('ctaShortLabel') : undefined}
					class="so-header__cta-short"
					aria-hidden={barWordsInLabel ? 'true' : undefined}>{barWords}</span
				></SoLink
			>
		{/if}
		{#if hasMenu}
			<!-- After the bar's other controls, as they are drawn, and just before the links it opens, so focus meets them in
			     the order the eye does. The browser says whether the menu is expanded, so the button's name stays the same either way; its drawing
			     turns from three bars to a cross while the menu is open, so the way to close it is plain to see. -->
			<details class="so-header__menu" hidden bind:this={menu} ontoggle={onMenuToggle}>
				<summary class="so-header__toggle" aria-controls="so-site-nav" bind:this={toggle}
					><svg class="so-header__toggle-icon" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
						><path class="so-header__toggle-open" d="M2 4h16M2 10h16M2 16h16" /><path class="so-header__toggle-close" d="m4.5 4.5 11 11m0-11-11 11" /></svg
					><span class="so-header__toggle-label" lang={textLang('menu')}>{text().menu}</span></summary
				>
			</details>
			<!-- Named by a hidden element rather than aria-label, so the name can be marked as English when it is. -->
			<nav id="so-site-nav" class="so-header__nav" aria-labelledby={navNameId} bind:this={nav}>
				<span id={navNameId} hidden lang={textLang('mainNav')}>{text().mainNav}</span>
				{#if groups.length}
					<ul class={['so-header__list', so_o?.navigation]}>
						{#each groups as { item, children } (item.id)}
							{#if children.length}
								<!-- A link with others under it keeps going to its own page; the button beside it shows and hides them. -->
								<li
									class={['so-header__item', 'so-header__group', [item, ...children].some((c) => currentness(c.link)) && 'so-header__item--current']}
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
										{#each fillParts(text().submenu, { link: item.label }) as part}{#if part.name || !textLang('submenu')}{part.text}{:else}<span lang={textLang('submenu')}>{part.text}</span>{/if}{/each}
									</button>
									<ul id={subId(item.id)} class="so-header__sub" hidden={live ? openSub !== item.id : undefined} inert={live ? openSub !== item.id : undefined}>
										{#each children as child (child.id)}
											<li class={['so-header__item', currentness(child.link) && 'so-header__item--current']}>{@render menuLink(child)}</li>
										{/each}
									</ul>
								</li>
							{:else}
								<li class={['so-header__item', currentness(item.link) && 'so-header__item--current']}>{@render menuLink(item)}</li>
							{/if}
						{/each}
					</ul>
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
		aria-current={currentness(item.link)}
		lang={item.lang}
		hreflang={item.lang}
		dir={item.dir}
		data-siteorigin-event={item.link?.event}
		onclick={item.link?.href ? chose : undefined}
		class={['so-header__link', so_o?.link, currentness(item.link) && so_o?.linkCurrent]}>{item.label}</SoLink
	>
{/snippet}

<style>
	/* The ground: opaque and calm, resting on a hairline (never a shadow). The Background setting picks which ground. */
	.so-header {
		--header-ink: var(--so-color-text);
		--header-quiet: var(--so-color-muted);
		--header-line: color-mix(in srgb, var(--so-color-border) 85%, transparent);
		position: relative;
		z-index: 30;
		background: var(--so-color-background);
		color: var(--header-ink);
		border-block-end: 1px solid var(--header-line);
	}
	.so-header:where(.so-header--surface-surface) {
		background: var(--so-color-surface);
	}
	.so-header:where(.so-header--surface-subtle) {
		background: var(--so-color-surface-alt);
	}
	.so-header:where(.so-header--surface-opening) {
		--header-ground: var(--so-color-opening, var(--so-color-surface-alt));
		--header-ink: var(--so-color-on-opening, var(--so-color-text));
		--header-quiet: var(--so-color-on-opening-muted, var(--so-color-muted));
		--header-line: color-mix(in srgb, var(--header-ink) 18%, transparent);
		--so-surface-ink: var(--header-ink);
		--so-surface-ink-text: var(--header-ground);
		--so-surface-ink-hover: color-mix(in srgb, var(--header-ink) 88%, var(--header-ground));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 60%, transparent);
		background: var(--header-ground);
	}
	.so-header:where(.so-header--surface-inverse) {
		--header-ink: var(--so-color-on-inverse);
		--header-quiet: color-mix(in srgb, var(--so-color-on-inverse) 82%, transparent);
		--header-line: color-mix(in srgb, var(--so-color-on-inverse) 18%, transparent);
		--so-surface-ink: var(--so-color-on-inverse);
		--so-surface-ink-text: var(--so-color-inverse);
		--so-surface-ink-hover: color-mix(in srgb, var(--so-color-on-inverse) 88%, var(--so-color-inverse));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 60%, transparent);
		background: var(--so-color-inverse);
	}
	/* Pinned just far enough above the window's top edge that the notice scrolls away and the row stays. */
	.so-header:where(.so-header--sticky) {
		position: sticky;
		top: calc(0px - var(--so-header-notice, 0px));
	}

	/* The notice: a quiet tinted band, not a coloured alarm. */
	.so-header__notice {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		column-gap: var(--so-space-sm);
		padding: 0 var(--so-container-gutter);
		background: color-mix(in srgb, var(--so-color-brand) 8%, var(--so-color-surface-alt));
		color: var(--so-color-text);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		text-align: center;
	}
	:where(.so-header--surface-subtle) .so-header__notice {
		background: color-mix(in srgb, var(--so-color-brand) 12%, var(--so-color-surface-alt));
	}
	:where(.so-header--surface-opening) .so-header__notice {
		background: color-mix(in srgb, var(--header-ink) 10%, var(--header-ground));
		color: var(--header-ink);
	}
	:where(.so-header--surface-inverse) .so-header__notice {
		background: color-mix(in srgb, var(--so-color-on-inverse) 10%, var(--so-color-inverse));
		color: var(--so-color-on-inverse);
	}
	:where(.so-header__notice) :global(.so-header__notice-link) {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--so-surface-ink, var(--so-color-brand-strong));
		font-weight: var(--so-text-button-weight);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	/* The row. On a phone or a tablet: the brand, then the phone link, the action and the menu button, the menu's links
	   dropping under them when it is open. Wider: the brand, the links, then the search, the phone and the action. */
	.so-header__inner {
		/* The bar's own height, which the menu button holds open, so nothing in it moves as the menu's links drop in. */
		--header-bar: 4rem;
		--header-gap: var(--so-space-sm);
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		column-gap: var(--header-gap);
		width: 100%;
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		min-height: var(--header-bar);
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	/* The row is laid out in its source order: whatever Studio adds to it (the light and dark switch, a cart) sits
	   where Studio puts it, before the menu button. Only the brand and, wider, the links are moved first. */
	.so-header__brand {
		order: -1;
		display: inline-flex;
		align-items: center;
		gap: var(--so-space-sm);
		min-height: 44px;
		margin-inline-end: auto;
		/* Keep the home link usable even when the author widens the gaps between controls. */
		flex: 1 1 0;
		min-width: 44px;
		color: inherit;
		text-decoration: none;
	}
	.so-header__name {
		font-family: var(--so-font-display);
		font-size: calc(var(--so-text-body-size) * 1.4);
		line-height: 1.15;
		font-weight: var(--so-text-button-weight);
		overflow-wrap: anywhere;
		hyphens: manual;
	}
	:where(.so-header__brand) :global(.so-header__logo) {
		display: block;
		inline-size: auto;
		min-inline-size: 0;
		max-inline-size: min(12rem, 100%);
		block-size: 2.25rem;
		object-fit: contain;
		object-position: start;
	}
	:where(.so-header__brand--small) :global(.so-header__logo) {
		block-size: 1.75rem;
	}
	:where(.so-header__brand--large) :global(.so-header__logo) {
		block-size: 3rem;
	}

	/* The phone link and the search link: quiet, a fingertip square on a phone, their words showing from a wide screen. */
	.so-header__search,
	:where(.so-header__inner) :global(.so-header__phone) {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--so-space-xs);
		min-width: 44px;
		min-height: 44px;
		color: inherit;
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-h3-weight);
		text-decoration: none;
	}
	:where(.so-header__inner) :global(.so-header__phone) {
		font-variant-numeric: tabular-nums;
	}
	.so-header__search-label,
	.so-header__phone-label {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	:where(.so-header__inner) :global(.so-header__icon) {
		flex: none;
		width: 1.25rem;
		height: 1.25rem;
	}
	@media (hover: hover) {
		.so-header__search:where(:hover),
		:where(.so-header__inner) :global(.so-header__phone):where(:hover) {
			color: var(--so-surface-ink, var(--so-color-brand));
		}
	}
	.so-header__search:where([aria-current='page']) {
		color: var(--so-surface-ink, var(--so-color-brand));
	}

	/* The action: compact, one filled button. */
	:where(.so-header__inner) :global(.so-header__cta) {
		min-height: 44px;
		padding: var(--so-space-xs) var(--so-space-md);
		font-size: var(--so-text-small-size);
		white-space: nowrap;
	}

	/* The menu button: a fingertip square with three bars (a cross while open), its word (read aloud) not drawn, the
	   browser's marker gone. */
	.so-header__menu {
		display: block;
	}
	.so-header__toggle {
		display: grid;
		place-items: center;
		inline-size: 44px;
		block-size: 44px;
		margin-block: calc((var(--header-bar) - 44px) / 2);
		padding: 0;
		/* The secondary button's edge, as the action beside it has. */
		border: 1px solid var(--so-surface-ink-secondary-edge, var(--so-color-button-secondary-edge, color-mix(in srgb, currentColor 66%, transparent)));
		border-radius: var(--so-radius-button);
		color: inherit;
		list-style: none;
		cursor: pointer;
	}
	.so-header__toggle::-webkit-details-marker {
		display: none;
	}
	.so-header__toggle-icon {
		inline-size: 1.25rem;
		block-size: 1.25rem;
	}
	.so-header__toggle:where(.so-header__menu[open] > *) {
		background: color-mix(in srgb, currentColor 10%, transparent);
	}
	/* Three bars while the menu is shut, a cross while it is open. */
	.so-header__toggle-close {
		display: none;
	}
	.so-header__toggle-open:where(.so-header__menu[open] *) {
		display: none;
	}
	.so-header__toggle-close:where(.so-header__menu[open] *) {
		display: inline;
	}
	.so-header__toggle-label {
		position: absolute;
		inline-size: 1px;
		block-size: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	/* The folded navigation (a phone's, a tablet's): away until the menu is open, then a full row of stacked links. */
	.so-header__nav {
		order: 9;
		flex: 1 0 100%;
		max-height: calc(100dvh - 7rem);
		overflow-y: auto;
		padding-block: var(--so-space-xs) var(--so-space-md);
	}
	.so-header__list {
		display: flex;
		flex-direction: column;
	}
	/* The folded list scrolls, so an outward focus ring on a full-width link would be clipped at its sides: drawn
	   inside the link instead, in the same colour. */
	@media (max-width: 1023.98px) {
		:where(.so-header__list) :global(.so-header__link):where(:focus-visible),
		.so-header__sub-toggle:where(:focus-visible) {
			outline-offset: -2px;
		}
	}
	.so-header__item {
		position: relative;
	}
	.so-header__item:where(.so-header__list > .so-header__item + .so-header__item) {
		border-block-start: 1px solid var(--header-line);
	}
	.so-header__group {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
	}
	:where(.so-header__item) :global(.so-header__link) {
		display: flex;
		align-items: center;
		flex: 1 1 auto;
		min-height: 48px;
		color: inherit;
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-h3-weight);
		text-decoration: none;
	}
	/* The current page: bold and underlined, so it never rests on colour alone. */
	:where(.so-header__item--current) > :global(.so-header__link) {
		color: var(--so-surface-ink, var(--so-color-brand-strong));
		font-weight: var(--so-text-button-weight);
		text-decoration: underline;
		text-decoration-thickness: 2px;
		text-underline-offset: 0.35em;
	}
	@media (hover: hover) {
		:where(.so-header__item) :global(.so-header__link):where(:hover) {
			color: var(--so-surface-ink, var(--so-color-brand));
			text-decoration: underline;
			text-decoration-thickness: 1px;
			text-underline-offset: 0.35em;
		}
	}

	/* A link's dropdown button: a chevron in a fingertip square, its words (read aloud) not drawn. */
	.so-header__sub-toggle {
		position: relative;
		flex: none;
		inline-size: 44px;
		block-size: 44px;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font-size: 0;
		cursor: pointer;
	}
	.so-header__sub-toggle::after {
		content: '';
		position: absolute;
		inset: 0;
		margin: auto;
		inline-size: 1rem;
		block-size: 1rem;
		background: currentColor;
		mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") center / contain no-repeat;
	}
	:where(.so-header__sub-toggle[aria-expanded='true'])::after {
		rotate: 180deg;
	}
	/* On a phone the dropdown is the same list, indented beneath its link. */
	.so-header__sub {
		flex: 1 0 100%;
		padding-inline-start: var(--so-space-md);
		padding-block-end: var(--so-space-xs);
	}
	.so-header__sub:where([hidden]) {
		display: none;
	}
	:where(.so-header__sub .so-header__item) :global(.so-header__link) {
		min-height: 44px;
		color: var(--header-quiet);
	}

	/* A folded desktop menu scrolls just like a phone menu. */
	:where(.so-header--compact .so-header__list) :global(.so-header__link):where(:focus-visible),
	.so-header__sub-toggle:where(.so-header--compact :focus-visible) {
		outline-offset: -2px;
	}

	/* The action's short label is the phone bar's alone. */
	.so-header__cta-short {
		display: none;
	}
	/* The folded bar (a phone's, a tablet's, and the compact header wider): the brand and what stays in it, the search
	   link, the phone link, then the action, then the menu button; with the menu shut, its links are not in the row. */
	.so-header__nav:where(.so-header__inner:has(> .so-header__menu:not([open])) > *) {
		display: none;
	}
	/* A tablet's folded bar keeps the full label beside the phone and the menu button: a long one takes two short lines
	   there rather than pushing the bar onto a second row. The number shows its words while the bar holds them. */
	@media (min-width: 768px) and (max-width: 1023.98px) {
		:where(.so-header--cta-long .so-header__inner) > :global(.so-header__cta) {
			flex: 0 1 auto;
			max-inline-size: 14rem;
			line-height: 1.25;
			white-space: normal;
		}
		.so-header__phone-label:where(.so-header--phone-words *) {
			position: static;
			width: auto;
			height: auto;
			overflow: visible;
			clip-path: none;
		}
		:where(.so-header--phone-words .so-header__inner) :global(.so-header__phone) {
			padding-inline: var(--so-space-xs);
		}
	}
	@media (max-width: 767.98px) {
		/* A wide custom gap can leave less room than the short label expects. Let the label give way before
		   the menu wraps. With extra controls the bar can still break onto two rows. */
		.so-header__inner:where(:has(> .so-header__menu:nth-child(3):not([open]))) {
			flex-wrap: nowrap;
		}
		.so-header__brand:where(:has(~ .so-header__menu:nth-child(3))) {
			min-inline-size: max(44px, min(5rem, 29%));
		}
		:where(.so-header__brand:has(.so-header__name)) :global(.so-header__logo) {
			max-inline-size: 40%;
		}
		:where(.so-header__inner) :global(.so-header__cta) {
			min-inline-size: 44px;
			padding-inline: var(--so-space-sm);
		}
		/* A name keeps to two lines beside the controls, three smaller ones when it is long, ending in an ellipsis; the link still reads it whole. */
		.so-header__name {
			display: -webkit-box;
			-webkit-box-orient: vertical;
			-webkit-line-clamp: 2;
			line-clamp: 2;
			overflow: hidden;
		}
		.so-header__name:where(.so-header__name--long) {
			font-size: var(--so-text-small-size);
			line-height: 1.2;
			-webkit-line-clamp: 3;
			line-clamp: 3;
		}
		@media (max-width: 359.98px) {
			.so-header__brand {
				gap: var(--so-space-xs);
			}
			:where(.so-header__inner) :global(.so-header__cta) {
				padding-inline: var(--so-space-xs);
			}
			.so-header__name:where(.so-header__name--long) {
				font-size: calc(var(--so-text-small-size) * 0.86);
			}
		}
		/* What the bar leaves the action's words: the width less 5rem kept for the brand, each control the bar holds
		   and its gap, and the button's own padding and edge. Past it the words end in an ellipsis, so the bar keeps one
		   row; the brand gives up room below 5rem only where even the shortest words need it. */
		.so-header__inner {
			--header-room: calc(100vw - 2 * var(--so-container-gutter) - 5rem - var(--header-gap) - var(--header-menu, 0px) - var(--header-phone, 0px) - var(--header-search, 0px) - 2 * var(--so-space-sm) - 2px);
		}
		.so-header__inner:where(:has(> .so-header__menu)) {
			--header-menu: calc(44px + var(--header-gap));
		}
		.so-header__inner:where(:global(:has(> .so-header__phone))) {
			--header-phone: calc(44px + var(--header-gap));
		}
		.so-header__inner:where(:has(> .so-header__search)) {
			--header-search: calc(44px + var(--header-gap));
		}
		/* A short label (or a long label's first word): the bar shows it, and the full label stays in the link for a
		   screen reader. */
		.so-header__cta-full {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
		.so-header__cta-short {
			display: block;
			max-inline-size: max(2.5em, min(9rem, var(--header-room)));
			overflow: hidden;
			text-overflow: ellipsis;
		}
	}
	/* The narrowest phones close the bar's gaps a little, so a short label still fits beside the call link. */
	@media (max-width: 399.98px) {
		.so-header__inner {
			--header-gap: var(--so-space-xs);
		}
	}

	@media (max-width: 359.98px) {
		.so-header__inner:where(:has(.so-header__brand :global(.so-header__logo))) {
			--header-gap: var(--so-space-2xs);
		}
	}

	@media (min-width: 768px) {
		.so-header__inner {
			--header-bar: 4.5rem;
		}
	}
	/* A tablet keeps the folded bar, with room for the action's full label. From a small laptop up, unless the row
	   cannot hold them on one line (the compact header), the menu button is gone and the links sit in the row. Every
	   rule here is the row's, so the compact header keeps the folded bar above. */
	@media (min-width: 1024px) {
		/* The links come after the brand on screen but last in the source, after the controls the folded bar draws
		   before its menu button; where the browser can, focus follows the row as it is drawn. */
		.so-header__inner:where(.so-header:not(.so-header--compact) > *) {
			flex-wrap: nowrap;
			reading-flow: flex-visual;
		}
		.so-header__brand:where(.so-header:not(.so-header--compact) *) {
			flex: none;
			margin-inline-end: var(--so-space-md);
		}
		.so-header__menu:where(.so-header:not(.so-header--compact) *) {
			display: none;
		}
		.so-header__nav:where(.so-header:not(.so-header--compact) *) {
			display: block;
			order: -1;
			flex: 1 1 auto;
			min-width: 0;
			max-height: none;
			overflow: visible;
			padding-block: 0;
		}
		.so-header__list:where(.so-header:not(.so-header--compact) *) {
			flex-direction: row;
			flex-wrap: wrap;
			align-items: center;
			column-gap: var(--so-space-xs);
		}
		.so-header__item:where(.so-header:not(.so-header--compact) .so-header__list > .so-header__item + .so-header__item) {
			border-block-start: 0;
		}
		/* Where the links sit: after the brand, in the middle of the room between it and the controls, beside the controls,
		   or on a ruled row of their own beneath. */
		.so-header__list:where(.so-header--links-center:not(.so-header--compact) *) {
			justify-content: center;
		}
		.so-header__list:where(.so-header--links-end:not(.so-header--compact) *) {
			justify-content: flex-end;
		}
		.so-header__inner:where(.so-header--links-below:not(.so-header--compact) > *) {
			flex-wrap: wrap;
		}
		.so-header__brand:where(.so-header--links-below:not(.so-header--compact) *) {
			min-height: var(--header-bar);
			margin-inline-end: auto;
		}
		.so-header__nav:where(.so-header--links-below:not(.so-header--compact) *) {
			order: 9;
			flex: 1 0 100%;
			border-block-start: 1px solid var(--header-line);
		}
		.so-header__list:where(.so-header--links-below:not(.so-header--compact) *) {
			column-gap: var(--so-space-md);
			margin-inline-start: calc(-1 * var(--so-space-sm));
		}
		.so-header__group:where(.so-header:not(.so-header--compact) *) {
			flex-wrap: nowrap;
		}
		:where(.so-header:not(.so-header--compact) .so-header__item) :global(.so-header__link) {
			flex: none;
			min-height: 44px;
			padding-inline: var(--so-space-sm);
			border-radius: var(--so-radius-sm);
		}
		.so-header__sub-toggle:where(.so-header:not(.so-header--compact) *) {
			inline-size: 28px;
			margin-inline-start: calc(-1 * var(--so-space-xs));
		}
		/* The dropdown is a compact surface under its link. It is the one thing in the header that lifts. */
		.so-header__sub:where(.so-header:not(.so-header--compact) *) {
			position: absolute;
			inset-block-start: 100%;
			inset-inline-start: 0;
			z-index: 40;
			min-width: 14rem;
			max-block-size: max(9rem, calc(100dvh - var(--so-header-offset, 4.5rem) - var(--so-space-lg)));
			overflow-y: auto;
			padding: var(--so-space-xs);
			border: 1px solid var(--header-line);
			border-radius: var(--so-radius-md);
			background: var(--so-color-surface);
			color: var(--so-color-text);
			box-shadow: var(--so-shadow-md);
		}
		/* A last dropdown opens toward the page, including when the links sit at the end of the row. */
		.so-header__sub:where(.so-header--links-end:not(.so-header--compact) .so-header__group:last-child > *) {
			inset-inline-start: auto;
			inset-inline-end: 0;
		}
		.so-header__sub:where(.so-header--surface-opening:not(.so-header--compact) *) {
			--so-surface-ink: initial;
			--so-surface-ink-text: initial;
			--so-surface-ink-hover: initial;
			--so-surface-ink-secondary: initial;
			--so-surface-ink-secondary-edge: initial;
		}
		.so-header__sub:where(.so-header--surface-inverse:not(.so-header--compact) *) {
			background: var(--so-color-inverse);
			color: var(--so-color-on-inverse);
		}
		:where(.so-header:not(.so-header--compact) .so-header__sub .so-header__item) :global(.so-header__link) {
			padding-inline: var(--so-space-sm);
			color: inherit;
		}
		@media (hover: hover) {
			:where(.so-header:not(.so-header--compact) .so-header__sub .so-header__item) :global(.so-header__link):where(:hover) {
				background: color-mix(in srgb, var(--so-color-brand) 8%, transparent);
				text-decoration: none;
			}
		}
		/* A long label stays in the row, in two short lines, rather than pushing the links out of it. */
		:where(.so-header--cta-long) :global(.so-header__cta) {
			flex: 0 1 auto;
			max-inline-size: 14rem;
			margin-block-end: 0;
			line-height: 1.25;
			white-space: normal;
		}
	}

	/* From desktop an outlined action is a small visit card: the paper, edge and lift of the card the page opens on,
	   hanging from the top of the page and a little past the header's foot. */
	@media (min-width: 1024px) {
		:where(.so-header:not(.so-header--compact) .so-header__inner) > :global(.so-header__cta:where(.so-btn--secondary)) {
			--so-btn-bg: var(--so-color-card, var(--so-color-surface));
			--so-btn-bg-hover: var(--so-color-card, var(--so-color-surface));
			--so-btn-fg: var(--so-color-brand-strong);
			/* Over the rule of a second row of links. */
			position: relative;
			z-index: 1;
			align-self: flex-start;
			min-height: calc(var(--header-bar) + var(--so-space-sm));
			margin-block-end: calc(-1 * var(--so-space-sm));
			padding: var(--so-space-sm) var(--so-space-lg);
			border: var(--so-border-card, var(--so-border-default));
			border-block-start: 0;
			border-radius: 0 0 var(--so-radius-md) var(--so-radius-md);
			background: var(--so-color-card, var(--so-color-surface));
			color: var(--so-color-brand-strong);
			box-shadow: var(--so-shadow-card, var(--so-shadow-md));
		}
	}

	/* A dropdown's button is a fingertip square on a touch screen, at every width. */
	@media (min-width: 1024px) and (pointer: coarse) {
		.so-header__sub-toggle:where(.so-header:not(.so-header--compact) *) {
			inline-size: 44px;
		}
	}

	/* A wide screen has the room for the words beside the search and phone icons, while the row holds them. */
	@media (min-width: 1100px) {
		.so-header__search-label:where(.so-header:not(.so-header--compact) *),
		.so-header__phone-label:where(.so-header:not(.so-header--compact, .so-header--phone-icon) *) {
			position: static;
			width: auto;
			height: auto;
			overflow: visible;
			clip-path: none;
		}
		:where(.so-header:not(.so-header--compact, .so-header--phone-icon) .so-header__inner) :global(.so-header__phone),
		.so-header__search:where(.so-header:not(.so-header--compact, .so-header--phone-icon) *) {
			padding-inline: var(--so-space-xs);
		}
		.so-header__inner {
			--header-gap: var(--so-space-md);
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
		border: 1px solid color-mix(in srgb, currentColor 66%, transparent);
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
		border-radius: min(0.18em, var(--so-radius-sm));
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
