<script>
	/**
	 * Contact form: the strong move is the ruled rail. The heading sits in a start rail and the form hangs from one ink
	 * rule in the wide column beside it: labels above, square 44px fields, a visible required mark, error words with a
	 * mark under the field they belong to, and one truthful line under the send button about what happens next.
	 *
	 * The Layout option puts the parts in another order for another kind of enquiry. Ways to reach you first sets the
	 * phone and email across the page on the theme's strong ground, as large as a heading, with the form under them; Form
	 * first gives the form the start of the page and the ways to reach you and what happens next a panel of their own down
	 * its end; Lines in, one line out runs many thick lines into the form and one out of it, down past each step to a solid
	 * block; A cable to the last step runs a bundle down the page, its bright cable plugged into the form and every step
	 * after it; Letter is one column, read from top to bottom. Each of them opens a page: its heading is a page heading.
	 *
	 * Its behaviour is the contract's, and Studio reads parts of this source as written (the service settings, how
	 * fields are named, the refusals, the WebMCP pieces): keep them as they are when restyling. The form sends to a form
	 * service's HTTPS endpoint (or one of the site's own /api/ endpoints), to Web3Forms or to Netlify Forms, and cannot
	 * send until it is connected, while two fields share a name, or while a question has nothing to choose. Without
	 * JavaScript it is an ordinary post the browser checks, which takes spaces alone as an answer (the form service has
	 * to refuse those); with it, the form checks each field, says what is wrong under
	 * it and moves to the first, then sends in the background and says how it went. A honeypot catches most bots, and a
	 * Turnstile site key adds Cloudflare's check for a service that verifies it. Once sent it can take the visitor to a
	 * page of the site or a web address, and it tells the site's analytics (siteorigin:form-submitted, by form name) and
	 * the site's draft keeper (data-keep-draft, draftsendstart, draftsendfailed, draftsendstate).
	 */
	import { flushSync, tick } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { has, isDate } from '../runtime/util.js';
	import { fill, visitorText } from '../runtime/visitor-text.js';
	import { siteAddress } from '../runtime/site-address.js';
	import SoRichText from '../runtime/RichText.svelte';
	import SoTurnstile from '../runtime/Turnstile.svelte';
	import SoIcon from '../runtime/Icon.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = 'Contact',
		heading = 'Send us a message',
		headingLevel = 'h2',
		lead = 'What would you like to discuss? A few lines are enough. Please leave out confidential details.',
		steps = [],
		stepsHeading = 'What happens next',
		contacts = [],
		contactsHeading = 'Prefer to write or call?',
		provider = 'endpoint',
		endpoint = '',
		accessKey = '',
		turnstileSiteKey = '',
		formName = 'contact',
		fields,
		submitLabel = '',
		successMessage = '',
		errorMessage = '',
		privacyNotice = [{ type: 'p', spans: [{ text: 'We use your details to reply to this enquiry.' }] }],
		redirect = null,
		whatNext = '',
		variant_tone = 'default',
		variant_layout = 'default',
		pairFields = true,
		pinIntroduction = true,
		so_text,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const uid = $props.id();
	// Each arrival on a page, the form's first included: a form in the header or footer stays as the visitor moves on.
	let visits = 0;
	// Set while the page after sending waits for the analytics' reports (count).
	let leaving = null;
	// The visitor moved on: a send's wait for the page after sending no longer holds this form back.
	afterNavigate(() => (visits++, (leaving = null)));
	let status = $state('idle');
	// What is wrong with each field, by its position, from the last attempt to send.
	let problems = $state({});
	// The browser checks the fields until the page is live; from then on the form does, so it can say what is wrong.
	let live = $state(false);
	// The visitor's own date, once the page is live: a date field whose earliest date is "today" takes the day it is
	// filled in, never the day the site was built, so without JavaScript it has no earliest date. A form left open past
	// midnight moves it on when a date field is focused, so its picker offers the right days, and again when it is sent.
	let today = $state();
	$effect(() => {
		live = true;
		today = localDay();
	});
	// What the form says of its own progress, in the language of the page.
	const text = visitorText();

	// Keep a visible name for every control, even while an author is clearing a label.
	function fieldLabel(field, i) {
		if (has(field.label)) return field.label;
		const question = ['choice', 'select', 'checkboxes', 'checkbox'].includes(field.type);
		return fill(question ? text().formQuestion : text().formField, { number: i + 1 });
	}

	const HONEYPOT = { endpoint: '_gotcha', web3forms: 'botcheck', netlify: 'bot-field' };
	// Names the services or the form itself use; a visible field never takes one of them.
	const RESERVED = ['_gotcha', 'botcheck', 'bot-field', 'form-name', 'access_key', 'subject', 'from_name', 'redirect', 'cf-turnstile-response'];
	const AUTOCOMPLETE = { email: 'email', tel: 'tel', url: 'url' };
	// The short answers an input of their own type takes; any other is text.
	const INPUT_TYPES = ['email', 'tel', 'url', 'number', 'date', 'time'];
	// Answers typed exactly as they are written: never corrected, capitalised, or left with a space at either end.
	const VERBATIM = ['email', 'url'];
	const honeypot = $derived(HONEYPOT[provider] ?? '_gotcha');
	const key = $derived(String(accessKey ?? '').trim());
	const netlifyName = $derived(String(formName ?? '').trim());
	const action = $derived(provider === 'web3forms' ? 'https://api.web3forms.com/submit' : provider === 'endpoint' ? endpointAction(endpoint) : undefined);
	const connected = $derived(provider === 'netlify' ? !!netlifyName : provider === 'web3forms' ? !!key : !!action);
	// Turnstile's site key, while the form sends to a service that can verify its token. The check itself, once it is there.
	const siteKey = $derived(connected && /^https:\/\//i.test(action ?? '') ? String(turnstileSiteKey ?? '').trim() : '');
	let check = $state();
	// Until the page is live a form with the check cannot send: the browser would post it without a token.
	const unchecked = $derived(!!siteKey && !live);
	// The key each answer is sent under. Two answers under one key reach the service as one field twice.
	// Netlify Forms keeps every answer to a group of checkboxes only under a list's name, which ends in [].
	const names = $derived((fields ?? []).map((field, i) => fieldName(field, i) + (provider === 'netlify' && field?.type === 'checkboxes' ? '[]' : '')));
	const ambiguous = $derived(new Set(names.map((name) => name.replace(/\[\]$/, ''))).size < names.length);
	// A required question with no choices could not be answered, and an optional one asks nothing.
	const unchoosable = $derived((fields ?? []).some((field) => ['choice', 'select', 'checkboxes'].includes(field?.type) && !choicesOf(field).length));
	const ready = $derived(connected && !ambiguous && !unchoosable);
	/* The layouts that draw the way from an enquiry to its answer. */
	const routed = $derived(variant_layout === 'through' || variant_layout === 'cable');
	const intro = $derived(has(eyebrow) || has(heading) || has(lead));
	// The rail beside the form: its heading, what happens once it is sent, and the ways to write or call instead.
	const shownSteps = $derived((steps ?? []).filter((step) => has(step?.title) || has(step?.text)));
	const shownContacts = $derived((contacts ?? []).filter((item) => has(item?.value)));
	const rail = $derived(intro || shownSteps.length > 0 || shownContacts.length > 0);
	// A way to write or call goes somewhere; an address or opening hours are words. On a phone only the first kind comes
	// before the form, so the fields start sooner, and the rest follows what happens next.
	const reachable = (item) => !!item?.link?.href;
	// In the compact directory keep short labels in line. A long label or address
	// gets the whole row so that the last letters stay with the rest of the word.
	const compactContact = (item) => (item.label?.length ?? 0) <= 10 && item.value.length <= 28;
	// Set an address with no spaces according to its column width.
	const oneWord = (value) => /^\S{12,}$/.test(String(value ?? ''));
	// While the form cannot send, the ways that do work stand right under its status: the firm's own email and phone.
	const directRoutes = $derived(shownContacts.filter((item) => /^(mailto:|tel:)/i.test(item?.link?.href ?? '')).slice(0, 2));
	const later = $derived(shownContacts.filter((item) => !reachable(item)));
	const allLater = $derived(later.length === shownContacts.length);
	// The rail's own headings sit one level under the form's.
	const subLevel = $derived(`h${Math.min(6, Number(String(headingLevel ?? 'h2').slice(1)) + 1 || 3)}`);

	// Short answers (a name, an email address, a phone number) pair up side by side on a wide form. In a run of an odd
	// number of them the first takes the whole row, so no field is left alone in half of one.
	// A hidden field takes no place, so the fields either side of it pair as though it were not there.
	// A hidden field is sent with the answers and never shown.
	const isHidden = (field) => field?.type === 'hidden';
	// The first field drawn: a group heading above it needs no rule of its own, the form's ink rule being right above it.
	/** The guided form opens on its first question with choices. */
	const firstChoice = $derived((fields ?? []).findIndex((field) => field.type === 'choice' || field.type === 'checkboxes'));
	const firstShown = $derived((fields ?? []).findIndex((field) => !isHidden(field)));
	// An even number of answers of a word or two can pair up on a phone; longer ones, or an odd number, keep a row each.
	const shortChoices = (field) => {
		const list = choicesOf(field);
		return list.length > 1 && list.length % 2 === 0 && list.every((choice) => choice.label.length <= 14);
	};
	// Three as short share one row where there is room for a pair of fields.
	const threeShort = (field) => choicesOf(field).length === 3 && choicesOf(field).every((choice) => choice.label.length <= 14);
	const isShort = (field) => !['textarea', 'choice', 'checkboxes', 'checkbox', 'file', 'hidden'].includes(field?.type);
	const paired = $derived.by(() => {
		const out = [];
		let run = [];
		const close = () => {
			run.forEach((i, k) => (out[i] = !(run.length % 2 && k === 0)));
			run = [];
		};
		// A group heading starts a new run, so a field never pairs across it.
		(fields ?? []).forEach((field, i) => {
			if (isHidden(field)) return;
			if (has(field?.group)) close();
			if (isShort(field)) run.push(i);
			else close();
		});
		close();
		return out;
	});

	// The line under the form: why it cannot send yet, or how sending went.
	const notice = $derived(!connected ? text().formNotConnected : ambiguous ? text().formDuplicateNames : unchoosable ? text().formNoChoices : status === 'sending' ? text().formSendingStatus : status === 'sent' ? successMessage.trim() || text().formSent : '');
	const noticeKind = $derived(!ready ? 'setup' : status);

	// A file travels as one of the form's parts, which a form without one has no need of.
	const sendsFiles = $derived((fields ?? []).some((field) => field?.type === 'file'));
	// Where the visitor goes once their message is sent, or undefined to stay and read the sent message.
	const destination = $derived(destinationOf(redirect));
	// Without JavaScript the service answers the post itself. Netlify Forms shows the page of the site the form's action
	// names, and Web3Forms goes to a full HTTPS address it is given; the form never posts the answers anywhere else.
	const nativeAction = $derived(provider === 'netlify' && destination && !/^https?:/i.test(destination) ? sitePath(destination) : action);
	const nativeRedirect = $derived(provider === 'web3forms' ? fullAddress(redirect) : undefined);

	// A page of the site (through resolve(), so the site also works under a sub-path) or a web address. An email address,
	// a phone number or a place on this page is nowhere to go after sending.
	function destinationOf(link) {
		const address = typeof link?.href === 'string' ? link.href.trim() : '';
		if (address.startsWith('/') && !address.startsWith('//')) return resolve(address);
		try {
			const url = new URL(address);
			return (url.protocol === 'https:' || url.protocol === 'http:') && !!url.hostname ? url.href : undefined;
		} catch {
			return undefined;
		}
	}

	// The page after sending as a full HTTPS address, for Web3Forms: a web address as it is, or a page of the site at the
	// site's address (its Public URL, with any sub-path), which a site without one has none of. The link's own path, not
	// resolve()'s, so the sub-path comes from the address alone, in the editor's preview too.
	function fullAddress(link) {
		const address = typeof link?.href === 'string' ? link.href.trim() : '';
		const ofSite = address.startsWith('/') && !address.startsWith('//');
		try {
			const url = new URL(ofSite ? (siteAddress ? siteAddress.replace(/\/+$/, '') + address : '') : address);
			return url.protocol === 'https:' && !!url.hostname ? url.href : undefined;
		} catch {
			return undefined;
		}
	}

	// A page of the site as a path from its root, which resolve() may give relative to the page being rendered.
	function sitePath(address) {
		const url = new URL(address, page.url);
		return url.pathname + url.search + url.hash;
	}

	/**
	 * Tells the site's analytics that a message went (the published website's integrations listen on the document), by
	 * the form's name, never by an answer. A service may hand over its report as a promise: the page after sending waits
	 * for those a moment, so leaving does not cut a report off, and never longer.
	 */
	function count() {
		const reports = [];
		const detail = { form: netlifyName || 'contact', waitUntil: (report) => void reports.push(report) };
		// The prototype method, in case a form on the page is named "dispatchEvent" (the document's named forms outweigh it).
		EventTarget.prototype.dispatchEvent.call(document, new CustomEvent('siteorigin:form-submitted', { detail }));
		return reports.length ? Promise.race([Promise.allSettled(reports), new Promise((done) => setTimeout(done, 1000))]) : null;
	}

	// Takes the visitor to the page after sending, unless they have since moved on: to another page, or away and back to
	// this one.
	function leave(form, from) {
		if (destination && form.isConnected && location.href === from.href && visits === from.visits) location.assign(destination);
	}

	// Where an endpoint form sends: a form service's full HTTPS address, or one of the site's own API endpoints
	// (/api/contact), which a Node.js server runs, resolved against where the site is published.
	function endpointAction(value) {
		const address = String(value ?? '').trim();
		if (/^\/api(?:\/[A-Za-z0-9._~-]+)+\/?$/.test(address) && !address.split('/').some((part) => part === '.' || part === '..')) return resolve(address);
		try {
			const url = new URL(address);
			return url.protocol === 'https:' && !!url.hostname ? address : undefined;
		} catch {
			return undefined;
		}
	}

	function fieldName(field, i) {
		const slug = (
			String(field.name || field.label || '')
				.toLowerCase()
				.normalize('NFC')
				.match(/(?:[\p{L}\p{N}]\p{M}*|_)+/gu) ?? []
		).join('-');
		const name = slug || 'field-' + (i + 1);
		return RESERVED.includes(name) ? name + '-field' : name;
	}

	// The answers a single-choice field offers: each one's id, its label and the value it is sent as. The key keeps a
	// ticked radio button with its choice when the choices are reordered.
	function choicesOf(field) {
		const keys = new Set();
		return (Array.isArray(field?.options) ? field.options : [])
			.filter((choice) => choice && String(choice.label ?? '').trim())
			.map((choice, j) => {
				const id = String(choice.id ?? '');
				let key = id;
				for (let n = j; !key || keys.has(key); n++) key = '#' + n;
				keys.add(key);
				return { id, key, label: String(choice.label), value: String(choice.value || choice.label) };
			});
	}

	// The field's own control: its input, or the first radio button of its group, whose validity is the group's.
	const controlOf = (form, i) => form.querySelector('[data-field="' + i + '"]');
	// What the browser says is wrong with a field's answer, or '' when nothing is. Its words are in the browser's
	// language, which the page cannot read, so where they show they claim none and take their own direction.
	function problemOf(form, i) {
		const control = controlOf(form, i);
		// A group of checkboxes is answered by any one of them. The browser would require every box, so none is marked
		// required and the form checks the group, in the page's own words.
		if (fields?.[i]?.type === 'checkboxes') return fields[i].required && control && !control.closest('fieldset').querySelector(':checked') ? text().formChooseSome : '';
		// The browser takes spaces and line breaks for an answer. A required question does not, and says what the browser
		// says of an empty one: a copy of the control, emptied, has those words.
		if (control?.willValidate && control.required && ['text', 'tel', 'textarea'].includes(control.type) && control.value && !control.value.trim()) {
			const blank = control.cloneNode();
			blank.value = '';
			return blank.validationMessage;
		}
		return control && !control.validity.valid ? control.validationMessage : '';
	}
	// A date field's earliest and latest dates, and a number field's least and greatest numbers, as the browser's own
	// min and max, which it checks with JavaScript or without. A limit that is not a date or a number is left out, and so
	// is a fixed pair the wrong way round. An earliest date of "today" past the latest date leaves no date to choose,
	// which the visitor is told when they choose one.
	const limits = $derived((fields ?? []).map(limitsOf));
	function limitsOf(field) {
		const clean = (value) => String(value ?? '').trim();
		if (field?.type === 'date') {
			const earliest = clean(field.minDate);
			const latest = isDate(clean(field.maxDate)) ? clean(field.maxDate) : undefined;
			if (earliest.toLowerCase() === 'today') return { min: today, max: latest };
			const min = isDate(earliest) ? earliest : undefined;
			return min && latest && min > latest ? {} : { min, max: latest };
		}
		if (field?.type === 'number') {
			const number = (value) => (/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:e[-+]?\d+)?$/i.test(clean(value)) && Number.isFinite(Number(clean(value))) ? clean(value) : undefined);
			const [min, max] = [number(field.minNumber), number(field.maxNumber)];
			return min !== undefined && max !== undefined && Number(min) > Number(max) ? {} : { min, max };
		}
		return {};
	}
	// The visitor's date as a date field writes it (2026-03-14), in their own time zone.
	function localDay() {
		const now = new Date();
		return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n, k) => String(n).padStart(k ? 2 : 4, '0')).join('-');
	}

	// The line under a visible field's control that says what it takes ("Weekdays only"), or '' for none.
	const hintOf = (field) => (isHidden(field) ? '' : String(field?.hint ?? '').trim());
	// The ids of what describes a field's control: its hint, then what is wrong with it.
	const describedBy = (field, i) => [hintOf(field) && uid + '-' + i + '-hint', problems[i] && uid + '-' + i + '-error'].filter(Boolean).join(' ') || undefined;

	// The sent or error message describes the last attempt; once the visitor edits again it no longer does. A field
	// that was wrong keeps saying what is wrong with it now, and loses its message as soon as its answer is right.
	function edited(i, event) {
		if (status === 'sent' || status === 'error') status = 'idle';
		if (!problems[i]) return;
		const problem = problemOf(event.currentTarget.form, i);
		if (problem) problems[i] = problem;
		else delete problems[i];
	}

	// A closed dropdown shows its answer on one line. An answer too long for it is written out in full under it, so the
	// visitor reads what they chose without opening it again; screen readers hear it from the dropdown itself.
	let chosen = $state({});
	// What sets the width of a line of text, copied from a dropdown to a hidden line of its answer to measure it.
	const TYPE = ['font-family', 'font-size', 'font-style', 'font-weight', 'font-stretch', 'font-variant', 'font-feature-settings', 'font-variation-settings', 'font-kerning', 'font-size-adjust', 'letter-spacing', 'word-spacing', 'text-transform', 'direction'];
	// Whether a choice's label is wider than the closed dropdown's room for it, in the dropdown's own type and language,
	// in layout pixels (a scaled form scales both alike). The browser keeps a few pixels of its own inside the padding,
	// and more for an arrow it draws itself (Safari's dropdowns, or forced colours), so a label within them of the edge
	// counts as cut short too. A dropdown the theme draws that grows with its answer (field-sizing: content) holds just
	// its answer, so only a label wider than that is cut short.
	function cutShort(select, label) {
		if (!select.getClientRects().length) return false;
		const style = getComputedStyle(select);
		const line = document.createElement('span');
		for (const name of TYPE) line.style.setProperty(name, style.getPropertyValue(name));
		line.style.cssText += '; position: absolute; inset-block-start: 0; inset-inline-start: 0; visibility: hidden; white-space: pre;';
		line.textContent = label;
		select.after(line);
		const width = line.offsetWidth;
		line.remove();
		const kept = style.appearance && style.appearance !== 'none' ? 36 : style.getPropertyValue('field-sizing') === 'content' ? -2 : 6;
		return width > select.clientWidth - parseFloat(style.paddingInlineStart) - parseFloat(style.paddingInlineEnd) - kept;
	}
	// Reads a dropdown's answer again whenever it may have changed or lost room: a choice, the form cleared, its choices
	// edited, a new width, a font arriving, and an answer given back by the draft keeper (which picks it with no event)
	// on Back or Forward or on arriving at the page again, which happens after afterNavigate and before the next frame.
	const readers = new Set();
	afterNavigate(() => readers.forEach((read) => read()));
	const readBack = (i) => (select) => {
		let frame = 0;
		let gone = false;
		const read = () => {
			if (gone) return;
			const option = select.selectedOptions[0];
			const label = option?.value ? option.label.trim() : '';
			const shown = label && cutShort(select, label) ? label : '';
			if (chosen[i] !== shown) chosen[i] = shown;
		};
		const later = () => {
			cancelAnimationFrame(frame);
			if (!gone) frame = requestAnimationFrame(read);
		};
		const sized = new ResizeObserver(later);
		const edits = new MutationObserver(later);
		const form = select.form;
		const fonts = document.fonts;
		sized.observe(select);
		edits.observe(select, { childList: true, subtree: true, characterData: true });
		select.addEventListener('change', read);
		form?.addEventListener('reset', later);
		window.addEventListener('pageshow', later);
		window.addEventListener('popstate', later);
		fonts?.addEventListener?.('loadingdone', later);
		fonts?.ready?.then(later);
		readers.add(later);
		later();
		return () => {
			gone = true;
			cancelAnimationFrame(frame);
			sized.disconnect();
			edits.disconnect();
			select.removeEventListener('change', read);
			form?.removeEventListener('reset', later);
			window.removeEventListener('pageshow', later);
			window.removeEventListener('popstate', later);
			fonts?.removeEventListener?.('loadingdone', later);
			readers.delete(later);
			delete chosen[i];
		};
	};

	// An email address pasted with a space at either end would fail the browser's check, so the field drops it when
	// the visitor moves on. Only the ends: the address's own case and characters are left as typed.
	function trimmed(i, event) {
		const input = event.currentTarget;
		if (input.value === input.value.trim()) return;
		input.value = input.value.trim();
		edited(i, event);
	}

	async function submit(event) {
		event.preventDefault();
		if (!ready || status === 'sending' || leaving) return;
		const form = event.currentTarget;
		// The visit the message is sent from: a reply that comes once the visitor has moved on never takes them elsewhere.
		const from = { href: location.href, visits };
		// A form left open past midnight: an earliest date of "today" moves on, and reaches the fields' own limits (a
		// focus may have moved it on in this same task without them), before the answers are checked.
		flushSync(() => (today = localDay()));
		// Every field's problem at once, then focus on the first, which reads its label and its problem.
		const found = {};
		(fields ?? []).forEach((_, i) => {
			const problem = problemOf(form, i);
			if (problem) found[i] = problem;
		});
		problems = found;
		const first = Object.keys(found)[0];
		if (first !== undefined) {
			if (status === 'sent' || status === 'error') status = 'idle';
			await tick();
			controlOf(form, first)?.focus();
			return;
		}
		// With Turnstile's check, nothing goes without a token of its own: the check says what is missing, and has focus.
		const token = siteKey ? check?.take() : '';
		if (siteKey && !token) {
			if (status === 'sent' || status === 'error') status = 'idle';
			await tick();
			check?.focus();
			return;
		}
		// The site's layout keeps the message as on its way from here until the reset, or draftsendfailed, says how it went.
		EventTarget.prototype.dispatchEvent.call(form, new Event('draftsendstart', { bubbles: true }));
		// The message as sent. The fields stay read-only until the reply, so the reset after a successful
		// send can never discard something the visitor typed in the meantime.
		const data = new FormData(form);
		// Bots fill in every field; people never see this one. Drop the message quietly.
		if (data.get(honeypot)) {
			HTMLFormElement.prototype.reset.call(form);
			status = 'sent';
			check?.renew();
			return;
		}
		if (provider === 'web3forms') {
			// Where Web3Forms sends a visitor without JavaScript; here the form goes there itself once it hears back.
			data.delete('redirect');
			// Web3Forms takes a question once: a group of checkboxes goes as its ticked answers on one line.
			(fields ?? []).forEach((field, i) => field?.type === 'checkboxes' && data.has(names[i]) && data.set(names[i], data.getAll(names[i]).join(', ')));
		}
		// A chooser nobody used still adds an unnamed, empty file. Leave it out, so a service whose plan takes no files
		// still takes the message; a chosen file keeps its name and goes, empty or not.
		const sent = new FormData();
		for (const [key, value] of data) if (typeof value === 'string' || value.name || value.size) sent.append(key, value);
		if (token) sent.set('cf-turnstile-response', token);
		const attached = [...sent.values()].some((value) => typeof value !== 'string');
		status = 'sending';
		try {
			const response =
				provider === 'netlify'
					? await fetch(
							location.pathname,
							// A file goes as one of the form's parts, with the boundary the browser gives them.
							attached ? { method: 'POST', body: sent } : { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(sent).toString() }
						)
					: await fetch(action, { method: 'POST', headers: { Accept: 'application/json' }, body: sent });
			if (!response.ok) throw new Error(String(response.status));
			// The prototype method, in case a field is named "reset".
			HTMLFormElement.prototype.reset.call(form);
			status = 'sent';
		} catch {
			status = 'error';
			// Heard by the site's layout even after the form has left the page. The prototype method, in case a field
			// is named "dispatchEvent".
			EventTarget.prototype.dispatchEvent.call(form, new Event('draftsendfailed'));
			return;
		} finally {
			// The service has used the token, however it answered.
			check?.renew();
		}
		// Only a message the service took: never a failed send, a refused one, or the honeypot's quiet drop above.
		const reported = count();
		if (reported && destination) {
			// The visitor is on their way to the page after sending: nothing else is sent meanwhile.
			const wait = (leaving = {});
			await reported;
			if (leaving === wait) leaving = null;
		}
		leave(form, from);
	}
</script>

{#snippet mark(kind)}<svg class="so-form__mark" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{#if kind === 'sent'}<path d="M13.25 4.75 6.5 11.5 2.75 7.75" />{:else if kind === 'setup'}<circle cx="8" cy="8" r="6.25" /><path d="M8 7.5v3.75" /><circle cx="8" cy="4.9" r="0.9" fill="currentColor" stroke="none" />{:else}<circle cx="8" cy="8" r="6.25" /><path d="M8 4.75v3.75" /><circle cx="8" cy="11.1" r="0.9" fill="currentColor" stroke="none" />{/if}</svg>{/snippet}

{#snippet required(field)}{#if field.required}<span class="so-form__required" aria-hidden="true">*</span>{/if}{/snippet}

<!-- Under the control, and read with it: the visitor hears it when the form moves them back to the field. The browser's
     words claim no language; a group of checkboxes says what is missing in the page's own. -->
{#snippet fieldError(i)}{#if problems[i]}<p class="so-form__error" id={uid + '-' + i + '-error'}>{@render mark('error')}<span>{#if fields?.[i]?.type === 'checkboxes'}{problems[i]}{:else}<bdi lang="" dir="auto">{problems[i]}</bdi>{/if}</span></p>{/if}{/snippet}

<!-- What the field takes, under its control and read with it (describedBy). -->
{#snippet hint(field, i)}{#if hintOf(field)}<p class="so-form__hint" id={uid + '-' + i + '-hint'}>{hintOf(field)}</p>{/if}{/snippet}

<!-- A text field's own control. While a message sends, a text field is read-only; a dropdown or a file chooser, which
     cannot be, is disabled. A chosen file cannot be given back to a page, so it is no part of a kept draft. -->
{#snippet control(field, i)}
	{#if field.type === 'textarea'}
		<textarea
			class={['so-form__control', so_o?.field]}
			id={uid + '-' + i}
			name={names[i]}
			data-field={i}
			data-draft-field={field.id ?? i}
			required={field.required}
			readonly={status === 'sending'}
			aria-invalid={problems[i] ? 'true' : undefined}
			aria-describedby={describedBy(field, i)}
			rows="5"
			placeholder={field.placeholder || undefined}
			oninput={(event) => edited(i, event)}
		></textarea>
	{:else if field.type === 'select'}
		<!-- A dropdown cannot be read-only, so it is disabled while a message sends: its answer was already taken. -->
		<span class="so-form__select">
			<select
				class={['so-form__control', so_o?.field]}
				id={uid + '-' + i}
				name={names[i]}
				data-field={i}
				data-draft-field={field.id ?? i}
				required={field.required}
				disabled={status === 'sending'}
				aria-invalid={problems[i] ? 'true' : undefined}
				aria-describedby={describedBy(field, i)}
				oninput={(event) => edited(i, event)}
				{@attach readBack(i)}
			>
				<!-- Empty, so a required question is not answered until a choice is picked; picked again, an optional one is cleared. -->
				<option value="">{field.placeholder || text().formChoose}</option>
				{#each choicesOf(field) as choice (choice.key)}
					<option value={choice.value} data-draft-choice={choice.id || undefined}>{choice.label}</option>
				{/each}
			</select>
		</span>
		{#if chosen[i]}<span class="so-form__chosen" aria-hidden="true">{chosen[i]}</span>{/if}
	{:else if field.type === 'file'}
		<div class="so-form__upload">
			<input
				class={['so-form__control', so_o?.field]}
				id={uid + '-' + i}
				type="file"
				name={names[i]}
				data-field={i}
				accept={String(field.accept ?? '').trim() || undefined}
				required={field.required}
				disabled={status === 'sending'}
				aria-invalid={problems[i] ? 'true' : undefined}
				aria-describedby={describedBy(field, i)}
				oninput={(event) => edited(i, event)}
			/>
			{@render hint(field, i)}
		</div>
	{:else}
		<input
			class={['so-form__control', so_o?.field]}
			id={uid + '-' + i}
			type={INPUT_TYPES.includes(field.type) ? field.type : 'text'}
			name={names[i]}
			data-field={i}
			data-draft-field={field.id ?? i}
			required={field.required}
			readonly={status === 'sending'}
			aria-invalid={problems[i] ? 'true' : undefined}
			aria-describedby={describedBy(field, i)}
			autocomplete={AUTOCOMPLETE[field.type] ?? (names[i] === 'name' ? 'name' : undefined)}
			inputmode={field.type === 'number' ? 'decimal' : undefined}
			step={field.type === 'number' ? 'any' : undefined}
			min={limits[i]?.min}
			max={limits[i]?.max}
			onfocus={field.type === 'date' ? () => (today = localDay()) : undefined}
			spellcheck={VERBATIM.includes(field.type) ? 'false' : undefined}
			autocapitalize={VERBATIM.includes(field.type) ? 'none' : undefined}
			placeholder={field.placeholder || undefined}
			oninput={(event) => edited(i, event)}
			onblur={VERBATIM.includes(field.type) ? (event) => trimmed(i, event) : undefined}
		/>
	{/if}
{/snippet}

<!-- While a message sends the button keeps its place and its focus; both labels share one cell, so it keeps its width. -->
{#snippet send()}
	<button class={['so-btn', 'so-btn--primary', 'so-form__send', so_o?.submit]} type="submit" disabled={!ready || unchecked} aria-disabled={status === 'sending' ? 'true' : undefined}>
		<span class={['so-form__send-label', status === 'sending' && 'so-form__send-label--off']} aria-hidden={status === 'sending' ? 'true' : undefined}>{submitLabel.trim() || text().formSubmit}</span>
		<span class={['so-form__send-label', status !== 'sending' && 'so-form__send-label--off']} aria-hidden={status !== 'sending' ? 'true' : undefined}>{text().formSending}</span>
	</button>
{/snippet}

<!-- What the form is for; then the ways to write or call; then what happens once it is sent. -->
{#snippet purpose()}
	{#if intro}
		<div class="so-form__intro">
			{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['so-form__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
			<!-- The chosen heading names the form. -->
			{#if has(heading)}
				{#if headingLevel === 'h1'}<h1 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h1>
				{:else if headingLevel === 'h3'}<h3 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h3>
				{:else if headingLevel === 'h4'}<h4 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h4>
				{:else if headingLevel === 'h5'}<h5 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h5>
				{:else if headingLevel === 'h6'}<h6 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h6>
				{:else}<h2 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h2>
				{/if}
			{/if}
			{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['so-form__lead', so_o?.lead]}>{lead}</p>{/if}
		</div>
	{/if}
{/snippet}

{#snippet ways()}
	{#if has(contactsHeading)}<svelte:element this={subLevel} data-so-text={so_text?.('contactsHeading')} class="so-form__aside-heading">{contactsHeading}</svelte:element>{/if}
	<dl class="so-form__direct-list">
		{#each shownContacts as item, i (item.id ?? i)}
			<div class={['so-form__direct-row', compactContact(item) && 'so-form__direct-row--short', !reachable(item) && 'so-form__direct-row--later']}>
				<dt class="so-form__direct-term">
					{#if has(item.icon)}<span class="so-form__direct-icon" aria-hidden="true"><SoIcon name={item.icon} /></span>{/if}
					<span data-so-text={so_text?.('contacts.label', item.id)}>{item.label}</span>
				</dt>
				<dd class={['so-form__direct-value', oneWord(item.value) && 'so-form__direct-value--fit']} style:--so-form-letters={oneWord(item.value) ? item.value.length : undefined}>
					<SoLink data-so-text={so_text?.('contacts.value', item.id)} link={item.link} appearance="link" class="so-form__direct-link">{item.value}</SoLink>
				</dd>
			</div>
		{/each}
	</dl>
{/snippet}

{#snippet after()}
	{#if has(stepsHeading)}<svelte:element this={subLevel} data-so-text={so_text?.('stepsHeading')} class="so-form__aside-heading">{stepsHeading}</svelte:element>{/if}
	<ol class="so-form__step-list">
		{#each shownSteps as step, i (step.id ?? i)}
			<li class="so-form__step">
				<span class="so-form__step-number" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
				<span class="so-form__step-words">
					{#if has(step.title)}<span data-so-text={so_text?.('steps.title', step.id)} class="so-form__step-title">{step.title}</span>{/if}
					{#if has(step.text)}<span data-so-text={so_text?.('steps.text', step.id)} class="so-form__step-text">{step.text}</span>{/if}
				</span>
			</li>
		{/each}
	</ol>
{/snippet}

<section class={['so-form', 'so-section', `so-form--tone-${variant_tone}`, rail && `so-form--layout-${variant_layout}`, so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
	<div class={['so-form__inner', rail && 'so-form__inner--split', so_o?.container]}>
		{#if rail}
		<!-- The rail: what the form is for, what happens once it is sent, and the ways to write or call instead. It rides
		     beside a long form on a wide screen; on a narrow one the ways to write or call come before the first field and
		     the steps after the button. -->
		{#if variant_layout !== 'default'}
			{@render purpose()}
			{#if shownContacts.length}
				<div class={['so-form__aside', 'so-form__direct', allLater && 'so-form__direct--later', so_o?.contactPanel, variant_layout === 'desk' && so_o?.deskPanel, (variant_layout === 'guided' || variant_layout === 'sheet') && so_o?.contactColumn]}>{@render ways()}</div>
			{/if}
			{#if variant_layout === 'cable'}
				<!-- The same cables twice: a narrow screen keeps them at one width, so only the wide ones can be moved. -->
				<div class="so-form__cable so-form__cable--narrow" aria-hidden="true"></div>
				<div class={['so-form__cable', 'so-form__cable--wide', so_o?.cableColumn]} aria-hidden="true"></div>
			{/if}
			{#if shownSteps.length && !routed}
				<div class={['so-form__aside', 'so-form__steps', so_o?.nextSteps, variant_layout === 'direct' && so_o?.stepsColumn, (variant_layout === 'guided' || variant_layout === 'sheet') && so_o?.footColumn]}>{@render after()}</div>
			{/if}
		{:else}
			<div class={['so-form__rail', pinIntroduction && 'so-form__rail--pinned', so_o?.intro]}>
				{@render purpose()}
				{#if shownContacts.length}<div class={['so-form__aside', 'so-form__direct', allLater && 'so-form__direct--later', so_o?.contactPanel]}>{@render ways()}</div>{/if}
				{#if shownSteps.length}<div class={['so-form__aside', 'so-form__steps', so_o?.nextSteps]}>{@render after()}</div>{/if}
			</div>
		{/if}
		{/if}
		<div class={['so-form__body', so_o?.body, variant_layout === 'direct' && so_o?.formColumn, variant_layout === 'desk' && so_o?.deskForm, variant_layout === 'through' && so_o?.routeForm, variant_layout === 'cable' && so_o?.cableForm]}>
			<form
				class={['so-form__form', so_o?.form]}
				method="POST"
				action={nativeAction}
				enctype={sendsFiles ? 'multipart/form-data' : undefined}
				data-project-endpoint={provider === 'endpoint' && action && !/^https:/i.test(action) ? '' : undefined}
				name={provider === 'netlify' ? netlifyName : undefined}
				data-netlify={provider === 'netlify' ? 'true' : undefined}
				netlify-honeypot={provider === 'netlify' ? honeypot : undefined}
				aria-labelledby={has(heading) ? uid + '-heading' : undefined}
				aria-busy={status === 'sending'}
				novalidate={live || undefined}
				data-keep-draft
				ondraftsendstate={(event) => (status = event.detail === 'sending' ? 'sending' : 'idle')}
				onsubmit={submit}
			>
				{#if provider === 'netlify'}<input type="hidden" name="form-name" value={netlifyName} />{/if}
				{#if provider === 'web3forms'}<input type="hidden" name="access_key" value={key} />{/if}
				{#if nativeRedirect}<input type="hidden" name="redirect" value={nativeRedirect} />{/if}
				{#each fields as field, i (field.id)}
					<!-- A long form changes subject here: a heading across the form, one level under the form's own. -->
					{#if has(field.group) && !isHidden(field)}<svelte:element this={subLevel} data-so-text={so_text?.('fields.group', field.id)} class={['so-form__group', i === firstShown && 'so-form__group--first']}>{field.group}</svelte:element>{/if}
					{#if field.type === 'choice' || field.type === 'checkboxes'}
						<!-- Radio buttons are a radio group, so it can say its answer is missing; a group of checkboxes is a group by
						     its legend. Disabled while a message sends: its answers were already taken. Only a radio button says the
						     group is required: a required checkbox would have to be ticked itself. -->
						<fieldset class={['so-form__field', 'so-form__choices', variant_layout === 'guided' && i === firstChoice && so_o?.choiceGroup]} role={field.type === 'choice' ? 'radiogroup' : undefined} aria-required={field.type === 'choice' && field.required ? 'true' : undefined} aria-invalid={problems[i] ? 'true' : undefined} disabled={status === 'sending'}>
							<!-- A required group of checkboxes says how many it takes, in its legend so it is read with the group, unless
							     the owner's own hint under it already says so. -->
							<legend class={['so-form__label', so_o?.label]}>{fieldLabel(field, i)}{@render required(field)}{#if field.type === 'checkboxes' && field.required && !hintOf(field)}<span class="so-form__legend-note">{text().formChooseSome}</span>{/if}</legend>
							<div class={['so-form__options', shortChoices(field) && 'so-form__options--short', threeShort(field) && 'so-form__options--three']}>
								{#each choicesOf(field) as choice, j (choice.key)}
									<!-- The input covers its whole row, so the row is the target; the box is drawn beside the words. -->
									<label class="so-form__option">
										<input
											class="so-form__toggle"
											type={field.type === 'choice' ? 'radio' : 'checkbox'}
											name={names[i]}
											value={choice.value}
											data-field={j === 0 ? i : undefined}
											data-draft-field={field.id ?? i}
											data-draft-choice={choice.id || undefined}
											required={field.type === 'choice' && field.required}
											aria-describedby={describedBy(field, i)}
											oninput={(event) => edited(i, event)}
										/>
										{#if field.type === 'choice'}
											<span class="so-form__box so-form__box--radio" aria-hidden="true"></span>
										{:else}
											<span class="so-form__box" aria-hidden="true"
												><svg class="so-form__tick" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.75 8.25 6.75 11.25 12.25 5" /></svg></span
											>
										{/if}
										<span class={['so-form__option-text', so_o?.label]}>{choice.label}</span>
									</label>
								{/each}
							</div>
							{@render hint(field, i)}
							{@render fieldError(i)}
						</fieldset>
					{:else if isHidden(field)}
						<!-- Never shown, so it has no row: its value, else the page it is sent from, as the router has it now. -->
						<input type="hidden" name={names[i]} value={String(field.value ?? '').trim() || page.url.pathname} />
					{:else if field.type === 'checkbox'}
						<div class="so-form__field">
							<label class="so-form__option so-form__check">
								<input
									class="so-form__toggle"
									id={uid + '-' + i}
									type="checkbox"
									name={names[i]}
									value="yes"
									data-field={i}
									data-draft-field={field.id ?? i}
									required={field.required}
									disabled={status === 'sending'}
									aria-invalid={problems[i] ? 'true' : undefined}
									aria-describedby={describedBy(field, i)}
									oninput={(event) => edited(i, event)}
								/>
								<span class="so-form__box" aria-hidden="true"
									><svg class="so-form__tick" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.75 8.25 6.75 11.25 12.25 5" /></svg></span
								>
								<span class={['so-form__option-text', so_o?.label]}>{fieldLabel(field, i)}{@render required(field)}</span>
							</label>
							{@render hint(field, i)}
							{@render fieldError(i)}
						</div>
					{:else}
						<div class={['so-form__field', pairFields && paired[i] && 'so-form__field--paired']}>
							<label class={['so-form__label', so_o?.label]} for={uid + '-' + i}>{fieldLabel(field, i)}{@render required(field)}</label>
							<!-- A hint shares the control's row of the field, as a file's shares its chooser's. -->
							{#if field.type !== 'file' && hintOf(field)}<div class="so-form__hinted">{@render control(field, i)}{@render hint(field, i)}</div>{:else}{@render control(field, i)}{/if}
							{@render fieldError(i)}
						</div>
					{/if}
				{/each}
				<!-- The spam trap: hidden from people and their screen readers, filled in by bots. Web3Forms' is a checkbox, which
				     is only sent when ticked. -->
				<div class="so-form__trap so-visually-hidden" aria-hidden="true">
					{#if provider === 'web3forms'}
						<input class="so-form__bait" type="checkbox" name={honeypot} tabindex="-1" autocomplete="off" />
					{:else}
						<label>{text().formHoneypot} <input class="so-form__bait" type="text" name={honeypot} tabindex="-1" autocomplete="off" /></label>
					{/if}
				</div>
				{#if has(privacyNotice)}<SoRichText data-so-text={so_text?.('privacyNotice')} value={privacyNotice} class="so-form__privacy" />{/if}
				{#if siteKey}<SoTurnstile bind:this={check} {siteKey} />{/if}
				<div class="so-form__actions">
					{@render send()}
					<!-- A form that cannot send yet says so beside its button, small, with the way that does work. -->
					{#if noticeKind === 'setup' && notice}<p class={['so-form__status', 'so-form__status--setup', 'so-form__setup']}>{@render mark('setup')}<span class="so-form__setup-words">{notice}{#if directRoutes.length}<SoLink link={directRoutes[0].link} appearance="link" class="so-form__meanwhile-link">{directRoutes[0].value}</SoLink>{/if}</span></p>{/if}
					{#if has(whatNext) && ready}<p data-so-text={so_text?.('whatNext')} class={['so-form__next', so_o?.next]}>{whatNext}</p>{/if}
				</div>
			</form>
			<!-- Live regions stay in the page, outside the busy form, so their changes are announced: why the form cannot send
			     yet or how sending goes, and an error. Empty, they take no room. -->
			<div class="so-form__messages">
				<p class={['so-form__status', `so-form__status--${noticeKind}`]} role="status">{#if notice && noticeKind !== 'setup'}{#if noticeKind === 'sent'}{@render mark(noticeKind)}{/if}<span>{notice}</span>{/if}</p>
				<p class="so-form__status so-form__status--error" role="alert">{#if status === 'error'}{@render mark('error')}<span>{errorMessage.trim() || text().formFailed}</span>{/if}</p>
			</div>
		</div>
		<!-- The form is the first stage of the route, so the rest of it follows. -->
		{#if routed && shownSteps.length}
			<div class={['so-form__aside', 'so-form__steps', so_o?.nextSteps, variant_layout === 'through' && so_o?.routeSteps]}>{@render after()}</div>
		{/if}
		{#if later.length}
			<!-- In one column, the address and hours follow what happens next; beside the form they stay in the rail. They are
			     the same ways to reach you, so hiding that part hides them here too. -->
			<div class={['so-form__aside', 'so-form__direct', 'so-form__direct--after', so_o?.contactPanel]}>
				{#if allLater && has(contactsHeading)}<svelte:element this={subLevel} class="so-form__aside-heading">{contactsHeading}</svelte:element>{/if}
				<dl class="so-form__direct-list">
					{#each later as item, i (item.id ?? i)}
						<div class="so-form__direct-row">
							<dt class="so-form__direct-term">
								{#if has(item.icon)}<span class="so-form__direct-icon" aria-hidden="true"><SoIcon name={item.icon} /></span>{/if}
								<span>{item.label}</span>
							</dt>
							<dd class="so-form__direct-value">{item.value}</dd>
						</div>
					{/each}
				</dl>
			</div>
		{/if}
	</div>
</section>

<style>
	/*
	 * The colours a form draws its controls in, each from the core tokens, so another theme (or the dark tone) retones
	 * every field by setting these on .so-form.
	 */
	.so-form {
		--so-form-ink: var(--so-color-text);
		--so-form-focus: var(--so-color-focus);
		--so-form-muted: var(--so-color-muted);
		--so-form-field: var(--so-color-surface);
		/* A control's edge, not a hairline: 3:1 against the field and the section (WCAG 1.4.11). */
		--so-form-edge: color-mix(in srgb, var(--so-color-text) 52%, var(--so-color-border));
		--so-form-edge-hover: color-mix(in srgb, var(--so-color-text) 85%, transparent);
		/* One step raised: a field that is read-only while its message sends. */
		--so-form-raised: color-mix(in srgb, var(--so-color-text) 5%, var(--so-color-surface));
		--so-form-tick: var(--so-color-brand);
		--so-form-on-tick: var(--so-color-on-brand);
		/* The rules of the section: one ink rule above the form, hairlines inside it. */
		--so-form-rule: color-mix(in srgb, currentColor 16%, transparent);
		/* What is wrong: the words, their mark and the edges of what to put right. */
		--so-form-error: var(--so-color-error);
		padding-block: var(--so-space-section);
		padding-inline: var(--so-container-gutter);
		background: var(--so-color-background);
		color: var(--so-form-ink);
		/* With a minimum height taller than the content, the content sits in the middle. */
		align-content: center;
	}
	.so-form:where(.so-form--tone-muted) {
		background: var(--so-color-surface-alt);
	}
	/* On the dark band the fields are a step above the ground rather than white holes in it, and the browser draws its
	   own parts of them (the caret, autofill) for a dark page. */
	.so-form:where(.so-form--tone-inverse) {
		--so-form-ink: var(--so-color-on-inverse);
		--so-form-focus: var(--so-color-on-inverse);
		--so-form-muted: color-mix(in srgb, var(--so-color-on-inverse) 86%, var(--so-form-field));
		--so-form-field: color-mix(in srgb, var(--so-color-on-inverse) 7%, var(--so-color-inverse));
		--so-form-edge: color-mix(in srgb, var(--so-color-on-inverse) 62%, transparent);
		--so-form-edge-hover: color-mix(in srgb, var(--so-color-on-inverse) 80%, transparent);
		--so-form-raised: color-mix(in srgb, var(--so-color-on-inverse) 13%, var(--so-color-inverse));
		--so-form-tick: var(--so-color-on-inverse);
		--so-form-on-tick: var(--so-color-inverse);
		--so-form-error: var(--so-color-error-on-inverse);
		background: var(--so-color-inverse);
		color-scheme: dark;
	}

	/* In one column the parts sit a step closer, so the first field is reached sooner. */
	.so-form__inner {
		--form-split: 4;
		--form-steps-split: 4;
		--form-panel-split: 4;
		--form-contact-split: 4;
		--form-route-split: 8;
		--form-cable-split: 2;
		display: grid;
		gap: var(--so-space-lg);
		max-width: var(--so-container-reading);
		margin-inline: auto;
	}
	/* The rail at the start and the form in the wide column beside it. */
	.so-form__inner:where(.so-form__inner--split) {
		max-width: var(--so-container-content);
	}
	/* In one column the rail's parts take their own places: what the form is for, the ways to write or call (so a
	   visitor who would rather not fill it in never has to scroll past it), the form, then what happens once it is sent. */
	.so-form__rail {
		display: contents;
	}
	.so-form__intro {
		order: 1;
	}
	.so-form__direct {
		order: 2;
	}
	.so-form__body {
		order: 3;
	}
	.so-form__steps {
		order: 4;
	}
	.so-form__direct--after {
		order: 5;
	}
	@media (min-width: 1024px) {
		/* On the site's grid, so the form hangs from the same line as the theme's other ruled lists: the rail takes
		   four of twelve columns to start and the form the rest. */
		.so-form__inner:where(.so-form__inner--split) {
			--form-columns: max(2, var(--so-grid-columns));
			--form-line: calc(round(max(1, min(var(--form-columns) - 1, var(--form-columns) * var(--form-split) / 12)), 1) + 1);
			grid-template-columns: repeat(var(--form-columns), minmax(0, 1fr));
			column-gap: var(--so-grid-gutter);
			row-gap: var(--so-space-xl);
			align-items: start;
		}
		:where(.so-form__inner--split) > .so-form__rail {
			grid-column: 1 / var(--form-line);
		}
		:where(.so-form__inner--split) > .so-form__body {
			grid-column: var(--form-line) / -1;
		}
		/* Beside the form the rail is one column of its own, in reading order: what the form is for, the ways to write or
		   call, then what happens next. */
		.so-form__rail {
			display: flex;
			flex-direction: column;
			gap: var(--so-space-xl);
		}
	}
	/* In a window tall enough to hold the whole rail it rides down with a long form, so the ways to write or call stay
	   in view; in a shorter one it scrolls with the page, so nothing in it is ever out of reach. */
	@media (min-width: 1024px) and (min-height: 56rem) {
		.so-form__rail:where(.so-form__rail--pinned) {
			position: sticky;
			inset-block-start: calc(var(--so-header-offset, 4.5rem) + var(--so-space-lg));
		}
	}

	/* The rail: the eyebrow, the heading, the lead. */
	.so-form__intro {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		max-width: 34rem;
	}
	.so-form__eyebrow {
		display: flex;
		align-items: flex-start;
		gap: var(--so-space-xs);
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
		color: var(--so-color-brand);
	}
	:where(.so-form--tone-inverse, .so-form--layout-cable) .so-form__eyebrow {
		/* On a dark ground the words take the ground's own ink. */
		color: inherit;
	}
	.so-form__heading {
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-transform: var(--so-text-h2-transform, none);
	}
	.so-form__lead {
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		font-weight: var(--so-text-body-weight);
		letter-spacing: var(--so-text-body-tracking);
		color: var(--so-form-muted);
	}

	/* The rail's lists: a label, then rows hung from a hairline. */
	.so-form__aside {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		max-width: 34rem;
	}
	.so-form__aside-heading {
		margin: 0;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-button-weight);
		letter-spacing: var(--so-text-small-tracking);
		color: var(--so-form-ink);
	}
	.so-form__step-list,
	.so-form__direct-list {
		margin: 0;
		padding: 0;
		list-style: none;
		border-block-start: 1px solid var(--so-form-rule);
	}
	/* What happens once it is sent: numbered rows, the figures small and tabular in their own column. */
	.so-form__step {
		display: grid;
		grid-template-columns: 2rem minmax(0, 1fr);
		column-gap: var(--so-space-xs);
		padding-block: var(--so-space-md);
		border-block-end: 1px solid var(--so-form-rule);
	}
	.so-form__step-number {
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-variant-numeric: tabular-nums;
		color: var(--so-form-muted);
	}
	.so-form__step-words {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		min-width: 0;
	}
	.so-form__step-title {
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-button-weight);
		color: var(--so-form-ink);
	}
	.so-form__step-text {
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-form-muted);
		text-wrap: pretty;
	}
	/* The ways to write or call: a compact ruled panel, each label over its value (a link where it has somewhere to go),
	   so a long email address or an address keeps the row's whole width in a narrow rail. */
	.so-form__direct-row {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		row-gap: var(--so-space-xs);
		padding-block: var(--so-space-md);
		border-block-end: 1px solid var(--so-form-rule);
	}
	/* A phone can show a short method and its value on one line, except in
	   narrow rails or when the directory itself is split in two. */
	@media (max-width: 767.98px) {
		.so-form__direct-list:where(:not(.so-form--layout-letter *, .so-form--layout-direct *)) {
			container: directory / inline-size;
		}
		@container directory (min-width: 20rem) {
			.so-form__direct-row:where(.so-form__direct-row--short) {
				grid-template-columns: 6.5rem minmax(0, 1fr);
				align-items: baseline;
				column-gap: var(--so-space-xs);
			}
		}
	}
	.so-form__direct-term {
		display: flex;
		align-items: baseline;
		gap: var(--so-space-xs);
		margin: 0;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-form-muted);
	}
	.so-form__direct-icon {
		flex: none;
		align-self: center;
		display: inline-flex;
	}
	.so-form__direct-value {
		min-width: 0;
		margin: 0;
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		font-variant-numeric: tabular-nums;
		overflow-wrap: anywhere;
		text-wrap: pretty;
	}
	/* Fit a short address to its measure. Longer ones can wrap at the full small type size. */
	.so-form__direct-value--fit {
		container-type: inline-size;
	}
	:where(.so-form__direct-value--fit) :global(a.so-form__direct-link) {
		font-size: min(1em, max(var(--so-text-small-size) * 0.94, 100cqi / (var(--so-form-letters) * 0.57)));
		unicode-bidi: plaintext;
		text-wrap: balance;
	}
	/* The link can borrow the row's padding, keeping the text on its baseline. */
	:where(.so-form__direct-value) :global(a.so-form__direct-link) {
		display: inline-flex;
		align-items: center;
		max-width: 100%;
		min-height: 44px;
		margin-block: min(0px, calc((44px - 1lh) / -2));
		overflow-wrap: anywhere;
	}
	.so-form__direct-term :where(span) {
		min-width: 0;
	}

	/* The form hangs from one ink rule. */
	.so-form__body {
		min-width: 0;
		padding-block-start: var(--so-space-lg);
		border-block-start: 1px solid currentColor;
	}
	.so-form__form {
		container: enquiry / inline-size;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		align-items: start;
		gap: var(--so-space-lg);
		column-gap: var(--so-space-lg);
	}
	/* Where a long form changes subject: a small heading across the form on a hairline, with room above it. */
	.so-form__group {
		grid-column: 1 / -1;
		margin: 0;
		margin-block-start: var(--so-space-md);
		padding-block-start: var(--so-space-lg);
		border-block-start: 1px solid var(--so-form-rule);
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		font-weight: var(--so-text-button-weight);
		letter-spacing: var(--so-text-body-tracking);
		color: var(--so-form-ink);
	}
	/* The first group needs no rule: the form's own ink rule is right above it. */
	.so-form__group:where(.so-form__group--first) {
		margin-block-start: 0;
		padding-block-start: 0;
		border-block-start: 0;
	}
	/* Label above, control below, what it takes and what is wrong under that. */
	.so-form__field {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		grid-column: 1 / -1;
		min-width: 0;
	}
	@container enquiry (min-width: 32rem) {
		.so-form__field:where(.so-form__field--paired) {
			grid-column: span 1;
		}
	}
	.so-form__label {
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-button-weight);
		letter-spacing: var(--so-text-small-tracking);
		color: var(--so-form-ink);
	}
	.so-form__legend-note {
		display: block;
		margin-block-start: var(--so-space-xs);
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-small-weight);
		line-height: var(--so-text-small-line-height);
		color: var(--so-form-muted);
	}
	/* The control announces its required state to screen readers. */
	.so-form__required {
		margin-inline-start: 2px;
		font-weight: var(--so-text-small-weight);
		color: var(--so-form-ink);
	}

	/* Square, 44px tall, 4px corners. */
	/* Moved to from below, a field or the first answer of a question stops far enough under the site header to keep its
	   label in view; a question's may be large, with a note under it. */
	.so-form__control {
		scroll-margin-block-start: calc(var(--so-header-offset, 4.5rem) + 3.5rem);
	}
	.so-form__toggle {
		scroll-margin-block-start: calc(var(--so-header-offset, 4.5rem) + 7rem);
	}
	.so-form__control {
		display: block;
		width: 100%;
		min-width: 0;
		min-height: 44px;
		margin: 0;
		padding-block: var(--so-space-xs);
		padding-inline: var(--so-space-md);
		border: 1px solid var(--so-form-edge);
		border-radius: var(--so-radius-sm);
		background: var(--so-form-field);
		color: var(--so-form-ink);
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		letter-spacing: var(--so-text-body-tracking);
	}
	.so-form__control::placeholder {
		color: var(--so-form-muted);
		opacity: 1;
	}
	/* Five lines tall at least; longer text scrolls under a scrollbar in the muted tone. */
	.so-form__control:where(textarea) {
		min-height: calc(5lh + 2 * var(--so-space-xs) + 2px);
		resize: vertical;
		scrollbar-color: color-mix(in srgb, var(--so-form-muted) 70%, transparent) transparent;
	}
	/* A dropdown keeps room at its end for the chevron its wrapper draws. */
	.so-form__control:where(select) {
		appearance: none;
		padding-inline-end: calc(var(--so-space-md) + var(--so-space-lg));
		/* Disabled while its message sends, it keeps its words at full strength, as a read-only field does. */
		opacity: 1;
	}
	.so-form__select {
		position: relative;
		display: block;
		min-width: 0;
	}
	.so-form__select::after {
		content: '';
		position: absolute;
		inset-block: 0;
		inset-inline-end: var(--so-space-md);
		width: 10px;
		background-image: linear-gradient(45deg, transparent 50%, var(--so-form-muted) 50%), linear-gradient(135deg, var(--so-form-muted) 50%, transparent 50%);
		background-position: left center, right center;
		background-size: 5px 5px;
		background-repeat: no-repeat;
		pointer-events: none;
	}
	@media (forced-colors: active) {
		.so-form__control:where(select) {
			appearance: auto;
		}
		.so-form__select::after {
			display: none;
		}
	}
	/* Hover only where typing is possible: the edge one step darker. */
	@media (hover: hover) {
		:where(.so-form__field, .so-form__upload, .so-form__hinted, .so-form__select) > .so-form__control:where(:hover:not([readonly], :disabled, [aria-invalid='true'])) {
			border-color: var(--so-form-edge-hover);
		}
	}
	.so-form__control:where(:focus-visible) {
		border-color: var(--so-form-ink);
		outline: 2px solid var(--so-form-focus);
		outline-offset: 2px;
	}
	/* Read-only while its message sends: a raised fill, the words still at full strength. */
	:where(.so-form__field, .so-form__upload, .so-form__hinted, .so-form__select) > .so-form__control:where([readonly], :disabled) {
		background-color: var(--so-form-raised);
		opacity: 1;
	}
	/* Wrong: a two-pixel edge in the error colour (the padding gives the pixel back, so nothing moves), with the words and
	   a mark below, so it never rests on colour alone. */
	.so-form__control:where([aria-invalid='true']) {
		padding-block: calc(var(--so-space-xs) - 1px);
		padding-inline: calc(var(--so-space-md) - 1px);
		border-width: 2px;
		border-color: var(--so-form-error);
	}
	/* The browser's autofill keeps the field's own fill and ink. */
	.so-form__control:where(:autofill) {
		-webkit-text-fill-color: var(--so-form-ink);
		box-shadow: inset 0 0 0 100vmax color-mix(in srgb, var(--so-form-tick) 6%, var(--so-form-field));
	}
	/* The browser's calendar and clock buttons, drawn in the field's own ink: its own icons follow the page's colour
	   scheme, not the field's, so they all but vanish on a dark look's field. */
	.so-form__control::-webkit-calendar-picker-indicator {
		background: currentColor;
		mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M8 2v4M16 2v4M3 10h18'/%3E%3Cpath d='M3 4h18v18H3z'/%3E%3C/svg%3E") center / 1.125em no-repeat;
		forced-color-adjust: none;
		cursor: pointer;
	}
	.so-form__control:where([type='time'])::-webkit-calendar-picker-indicator {
		mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='12' cy='12' r='10'/%3E%3Cpath d='M12 6v6l4 2'/%3E%3C/svg%3E");
	}
	/* Email addresses and phone numbers are typed left to right, whichever way the page runs. */
	.so-form__control:where([type='email'], [type='tel'], [type='url']) {
		direction: ltr;
	}
	:where(.so-form__field:dir(rtl)) .so-form__control:where([type='email'], [type='tel'], [type='url']) {
		text-align: end;
	}
	.so-form__control:where([type='file']) {
		cursor: pointer;
	}
	.so-form__control:where([type='file'])::file-selector-button {
		margin-block: 0;
		margin-inline: 0 var(--so-space-xs);
		padding-block: var(--so-space-xs);
		padding-inline: var(--so-space-xs);
		border: 1px solid var(--so-form-edge);
		border-radius: var(--so-radius-sm);
		background: var(--so-form-raised);
		color: var(--so-form-ink);
		font: inherit;
		cursor: inherit;
	}
	.so-form__control:where([type='file']:disabled) {
		cursor: default;
	}
	.so-form__upload,
	.so-form__hinted {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		min-width: 0;
	}
	.so-form__hint {
		margin: 0;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
		color: var(--so-form-muted);
	}
	/* The whole of an answer its closed dropdown cuts short, on the lines under it: the answer itself, so in the
	   field's own ink, where the hint is quiet. */
	.so-form__chosen {
		display: block;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
		overflow-wrap: anywhere;
	}
	/* The privacy notice, across the form above its button: small and quiet. */
	:where(.so-form__form) > :global(.so-form__privacy) {
		grid-column: 1 / -1;
		margin: 0;
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-form-muted);
	}
	:where(.so-form__form) > :global(.so-form__privacy) :global(p) {
		margin: 0;
	}
	:where(.so-form__form) > :global(.so-form__privacy) :global(* + *) {
		margin-block-start: var(--so-space-xs);
	}

	/* What is wrong, in words and a mark, in the error colour, under the field. */
	.so-form__error {
		display: flex;
		align-items: flex-start;
		gap: var(--so-space-xs);
		max-width: 34em;
		margin: 0;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-button-weight);
		color: var(--so-form-error);
	}
	/* A mark one line tall, level with the first line of a message that wraps. */
	.so-form__mark {
		flex: none;
		width: 1.05em;
		height: 1.05em;
		margin-block-start: calc((1lh - 1.05em) / 2);
	}

	/* A question with several answers: the question, then each answer a row at least 44px tall, all of it the target. */
	.so-form__choices {
		min-inline-size: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}
	:where(.so-form__choices) > .so-form__label {
		float: inline-start;
		width: 100%;
		padding: 0;
	}
	/* Short answers sit side by side where the form is wide enough, so a list of them is not a column of rows. */
	.so-form__options {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 13rem), 1fr));
		column-gap: var(--so-space-lg);
	}
	/* Short answers pair up from a phone's width, each half still wide enough for its words. */
	@container enquiry (min-width: 18rem) {
		.so-form__options:where(.so-form__options--short) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	/* Three short answers share one row. */
	@container enquiry (min-width: 32rem) {
		.so-form__options:where(.so-form__options--three) {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	/* Four answers make two even rows of two rather than three and one left over. */
	@container enquiry (min-width: 32rem) {
		.so-form__options:where(:has(> :nth-child(4):last-child)) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.so-form__option {
		position: relative;
		display: flex;
		align-items: flex-start;
		gap: var(--so-space-xs);
		min-height: 44px;
		padding-block: var(--so-space-xs);
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		cursor: pointer;
	}
	:where(.so-form__choices:disabled) .so-form__option {
		cursor: default;
	}
	.so-form__option-text {
		min-width: 0;
	}
	.so-form__toggle {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: inherit;
	}
	.so-form__toggle:where(:focus-visible) {
		outline: none;
	}
	.so-form__toggle:where(:disabled) {
		cursor: default;
	}

	/* The box drawn for a checkbox or radio button: square like every control, its tick in the action colour. */
	.so-form__box {
		position: relative;
		display: grid;
		place-items: center;
		flex: none;
		width: 1.25rem;
		height: 1.25rem;
		margin-block-start: calc((1lh - 1.25rem) / 2);
		border: 1px solid var(--so-form-edge);
		border-radius: var(--so-radius-sm);
		background: var(--so-form-field);
		color: var(--so-form-on-tick);
	}
	@media (forced-colors: active) {
		.so-form__box {
			forced-color-adjust: none;
			border-color: CanvasText;
			background: Canvas;
			color: Canvas;
		}
	}
	.so-form__box:where(.so-form__box--radio) {
		border-radius: var(--so-radius-pill);
	}
	:where(.so-form__toggle:checked) + .so-form__box {
		border-color: var(--so-form-tick);
		background: var(--so-form-tick);
	}
	/* The chosen radio button: a dot in the field's own fill ringing it. */
	:where(.so-form__toggle:checked) + .so-form__box:where(.so-form__box--radio) {
		background: radial-gradient(circle, var(--so-form-field) 0 28%, var(--so-form-tick) 32%);
	}
	:where(.so-form__toggle:focus-visible) + .so-form__box {
		outline: 2px solid var(--so-form-focus);
		outline-offset: 2px;
	}
	:where(.so-form__toggle[aria-invalid='true']:not(:checked), .so-form__choices[aria-invalid='true'] .so-form__toggle:not(:checked)) + .so-form__box {
		border-width: 2px;
		border-color: var(--so-form-error);
	}
	:where(.so-form__toggle:disabled:not(:checked)) + .so-form__box {
		background: var(--so-form-raised);
	}
	@media (hover: hover) and (forced-colors: none) {
		:where(.so-form__option:hover .so-form__toggle:not(:checked, :disabled, [aria-invalid='true'], .so-form__choices[aria-invalid='true'] *)) + .so-form__box {
			border-color: var(--so-form-edge-hover);
			background: var(--so-form-raised);
		}
		:where(.so-form__option:hover .so-form__toggle:checked:not(:disabled)) + .so-form__box {
			border-color: color-mix(in srgb, var(--so-form-tick) 88%, var(--so-form-field));
		}
	}
	.so-form__tick {
		width: 0.85rem;
		height: 0.85rem;
		opacity: 0;
	}
	:where(.so-form__toggle:checked + .so-form__box) .so-form__tick {
		opacity: 1;
	}
	@media (prefers-reduced-motion: no-preference) {
		.so-form__box {
			transition:
				border-color 150ms cubic-bezier(0.2, 0, 0, 1),
				background-color 150ms cubic-bezier(0.2, 0, 0, 1);
		}
		.so-form__tick {
			transition: opacity 150ms cubic-bezier(0.2, 0, 0, 1);
		}
		.so-form__control {
			transition:
				border-color 150ms cubic-bezier(0.2, 0, 0, 1),
				background-color 150ms cubic-bezier(0.2, 0, 0, 1);
		}
	}

	/* The spam trap's bait takes no size of its own, so nothing measures it as a control on the page. */
	.so-form__bait {
		width: 0;
		height: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}

	/* The send button, and one truthful line under it. */
	.so-form__actions {
		display: flex;
		flex-direction: column;
		align-items: start;
		gap: var(--so-space-xs);
		grid-column: 1 / -1;
		padding-block-start: var(--so-space-md);
		border-block-start: 1px solid var(--so-form-rule);
	}
	.so-form__send {
		display: inline-grid;
		align-items: center;
		justify-items: center;
	}
	/* Both labels share one cell, so the button keeps its width while it sends. */
	.so-form__send-label {
		grid-area: 1 / 1;
	}
	.so-form__send-label:where(.so-form__send-label--off) {
		visibility: hidden;
	}
	/* A phone's send button spans the form, under the thumb. */
	@media (max-width: 767.98px) {
		:where(.so-form__actions) .so-form__send {
			width: 100%;
		}
	}
	.so-form__next {
		max-width: 34em;
		margin: 0;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
		color: var(--so-form-muted);
	}
	/* Not connected yet: a quiet neutral button rather than a faded brand one, which neither moves nor changes under the
	   pointer. These two states keep their weight to outweigh the theme's own hover and press of a button. */
	/* design-lint-allow selector-weight: outweighs the theme's hover and press of a button, as the comment above says */
	.so-form__send:disabled {
		--so-btn-bg: color-mix(in srgb, var(--so-form-ink) 7%, transparent);
		--so-btn-fg: var(--so-form-ink);
		border-color: color-mix(in srgb, var(--so-form-ink) 14%, transparent);
		background: var(--so-btn-bg);
		color: var(--so-btn-fg);
		cursor: not-allowed;
		transform: none;
	}
	/* Sending: the button keeps its colours and its focus, and does not answer the pointer. */
	/* design-lint-allow selector-weight: outweighs the theme's hover and press of a button while sending */
	.so-form__send[aria-disabled='true'] {
		cursor: progress;
		background: var(--so-btn-bg);
		transform: none;
	}

	/* How it went: that it is sending or cannot send yet is small and quiet; that it sent, or did not, is a ruled panel
	   with its mark, the visitor's next step. Empty, a status takes no room. */
	.so-form__messages {
		display: grid;
		gap: var(--so-space-md);
	}
	.so-form__status {
		display: flex;
		align-items: flex-start;
		gap: var(--so-space-xs);
		max-width: 38em;
		margin: 0;
	}
	.so-form__status:where(:not(:empty)) {
		margin-block-start: var(--so-space-md);
	}
	.so-form__status:where(.so-form__setup) {
		margin-block: 0;
	}
	.so-form__status:where(.so-form__status--setup, .so-form__status--sending) {
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-form-muted);
	}
	/* Until the form is connected, a quiet line beside the button says so and gives the way to write that does work. */
	.so-form__status:where(.so-form__setup) {
		max-width: 46em;
		color: var(--so-form-muted);
	}
	.so-form__status:where(.so-form__status--sent, .so-form__status--error):where(:not(:empty)) {
		padding: var(--so-space-md);
		border: 1px solid var(--so-form-tick);
		border-radius: var(--so-radius-md);
		background: var(--so-form-field);
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		font-weight: var(--so-text-button-weight);
		color: var(--so-form-ink);
	}
	.so-form__status:where(.so-form__status--error):where(:not(:empty)) {
		border-color: var(--so-form-error);
		color: var(--so-form-error);
	}

	/* Forced colours: a ticked box in the system's highlight, a wrong field's thicker edge as an outline. */
	@media (forced-colors: active) {
		:where(.so-form__toggle:checked) + .so-form__box {
			border-color: Highlight;
			background: Highlight;
			color: HighlightText;
		}
		:where(.so-form__toggle:focus-visible) + .so-form__box {
			outline-color: CanvasText;
		}
		.so-form__control:where([aria-invalid='true']:not(:focus-visible)) {
			outline: 1px solid CanvasText;
			outline-offset: -2px;
		}
	}

	/* Last, so they outweigh the displays above: in one column the words-only rows (an address, the hours) wait until
	   after the form; beside it they stay in the rail and the copy after the form is not drawn. */
	@media (max-width: 1023.98px) {
		.so-form__direct-row:where(.so-form__direct-row--later),
		.so-form__direct:where(.so-form__direct--later) {
			display: none;
		}
	}
	/* The guided form's first question is what its heading promises, so on a phone it comes before the other ways to write. */
	@media (max-width: 1023.98px) {
		.so-form__direct:where(.so-form--layout-guided .so-form__direct) {
			order: 4;
		}
		.so-form__steps:where(.so-form--layout-guided .so-form__steps) {
			order: 5;
		}
	}
	@media (min-width: 1024px) {
		.so-form__direct:where(.so-form__direct--after) {
			display: none;
		}
	}

	/* ---- The layouts that open a page: the heading at a page heading's size ---- */
	.so-form__heading:where(.so-form--layout-direct .so-form__heading, .so-form--layout-desk .so-form__heading, .so-form--layout-letter .so-form__heading, .so-form--layout-guided .so-form__heading, .so-form--layout-sheet .so-form__heading, .so-form--layout-through .so-form__heading, .so-form--layout-cable .so-form__heading) {
		font-family: var(--so-text-h1-family);
		font-size: calc(var(--so-text-h1-size) * 1.08);
		line-height: var(--so-text-h1-line-height);
		font-weight: var(--so-text-h1-weight);
		letter-spacing: var(--so-text-h1-tracking);
		text-transform: var(--so-text-h1-transform, none);
		text-wrap: balance;
	}
	.so-form__lead:where(.so-form--layout-direct .so-form__lead, .so-form--layout-desk .so-form__lead, .so-form--layout-letter .so-form__lead, .so-form--layout-guided .so-form__lead, .so-form--layout-sheet .so-form__lead, .so-form--layout-through .so-form__lead, .so-form--layout-cable .so-form__lead) {
		max-width: 34em;
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-lead-weight);
	}
	.so-form:where(.so-form--layout-direct, .so-form--layout-desk, .so-form--layout-letter, .so-form--layout-guided, .so-form--layout-sheet, .so-form--layout-through, .so-form--layout-cable) {
		--form-bleed: max(var(--so-container-gutter), calc((100vw - var(--so-container-content)) / 2));
		padding-block-start: var(--so-space-2xl);
		overflow-x: clip;
	}
	.so-form__intro:where(.so-form--layout-direct .so-form__intro, .so-form--layout-letter .so-form__intro) {
		max-width: none;
	}
	/* The strong ground, edge to edge: the ways to write or call in its own ink. */
	.so-form__direct:where(.so-form--layout-direct .so-form__direct, .so-form--layout-desk .so-form__direct) {
		--so-form-ink: var(--so-color-on-field, var(--so-color-on-inverse));
		--so-form-muted: color-mix(in srgb, currentColor 84%, transparent);
		--so-form-rule: color-mix(in srgb, currentColor 26%, transparent);
		--so-surface-ink: var(--so-color-on-field, var(--so-color-on-inverse));
		--so-surface-ink-text: var(--so-color-field, var(--so-color-inverse));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 62%, transparent);
		max-width: none;
		margin-inline: calc(-1 * var(--so-container-gutter));
		padding-block: var(--so-space-lg);
		padding-inline: var(--so-container-gutter);
		background: var(--so-color-field, var(--so-color-inverse));
		color: var(--so-form-ink);
	}
	/* Each way to reach you as large as a section's heading. */
	.so-form__direct-value:where(.so-form--layout-direct .so-form__direct-value) {
		font-family: var(--so-text-h2-family);
		font-size: calc(var(--so-text-h2-size) * 0.8);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		overflow-wrap: anywhere;
	}
	.so-form__direct-value:where(.so-form--layout-desk .so-form__direct-value) {
		font-family: var(--so-text-h3-family);
		/* An address as long as a firm's own stays on one line of the panel. */
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
	}
	/* In one column the ways to write are a short row rather than a list. */
	.so-form__direct-list:where(.so-form--layout-letter .so-form__direct-list) {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
		column-gap: var(--so-grid-gutter);
	}
	.so-form__direct:where(.so-form--layout-letter .so-form__direct),
	.so-form__steps:where(.so-form--layout-letter .so-form__steps) {
		max-width: none;
	}
	.so-form__inner:where(.so-form--layout-letter .so-form__inner) {
		max-width: 46rem;
		gap: var(--so-space-xl);
	}
	@media (min-width: 1024px) {
		.so-form__inner:where(.so-form--layout-letter .so-form__inner) {
			display: flex;
			flex-direction: column;
			align-items: stretch;
		}
		.so-form__step-list:where(.so-form--layout-letter .so-form__step-list) {
			/* Side by side in the form's full measure; one under another where it shares the page with a picture. */
			display: grid;
			grid-template-columns: repeat(auto-fit, minmax(clamp(12rem, (42rem - 100%) * 999, 100%), 1fr));
			column-gap: var(--so-grid-gutter);
		}

		/* Ways to reach you first. */
		.so-form__inner:where(.so-form--layout-direct .so-form__inner--split) {
			--form-line: calc(round(max(1, min(var(--form-columns) - 1, var(--form-columns) * var(--form-steps-split) / 12)), 1) + 1);
			row-gap: 0;
		}
		.so-form__intro:where(.so-form--layout-direct .so-form__intro) {
			grid-row: 1;
			grid-column: 1 / -1;
			padding-block-end: var(--so-space-xl);
		}
		.so-form__direct:where(.so-form--layout-direct .so-form__direct) {
			grid-row: 2;
			grid-column: 1 / -1;
			margin-block-end: var(--so-space-section);
			margin-inline: calc(-1 * var(--form-bleed));
			padding-block: var(--so-space-xl);
			padding-inline: var(--form-bleed);
		}
		.so-form__direct-list:where(.so-form--layout-direct .so-form__direct-list) {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			column-gap: var(--so-grid-gutter);
			border-block-start: 0;
		}
		.so-form__direct-row:where(.so-form--layout-direct .so-form__direct-row) {
			padding-block: var(--so-space-md);
			border-block-start: 1px solid currentColor;
			border-block-end: 0;
		}
		.so-form__direct-value:where(.so-form--layout-direct .so-form__direct-value) {
			font-size: var(--so-text-h2-size);
		}
		.so-form__steps:where(.so-form--layout-direct .so-form__steps) {
			grid-row: 3;
			grid-column: 1 / var(--form-line);
			max-width: none;
			padding-inline-end: var(--so-space-lg);
		}
		.so-form__body:where(.so-form--layout-direct .so-form__body) {
			grid-row: 3;
			grid-column: var(--form-line) / -1;
		}
		.so-form__body:where(.so-form--layout-direct .so-form__inner:not(:has(.so-form__steps)) .so-form__body) {
			grid-column: 1 / -1;
		}

		/* Form first: the panel is the section's own end, from its top edge to its foot. */
		.so-form__inner:where(.so-form--layout-desk .so-form__inner--split) {
			position: relative;
			--form-line: calc(round(max(1, min(var(--form-columns) - 1, var(--form-columns) * var(--form-panel-split) / 12)), 1) + 1);
			--form-end: calc(var(--form-columns) - var(--form-line) + 2);
			grid-template-rows: auto auto minmax(0, 1fr);
			row-gap: 0;
		}
		.so-form__inner:where(.so-form--layout-desk .so-form__inner--split)::before {
			content: '';
			grid-row: 1 / -1;
			grid-column: var(--form-end) / -1;
			align-self: stretch;
			margin-block: calc(-1 * var(--so-space-2xl)) calc(-1 * var(--so-space-section));
			margin-inline-end: calc(-1 * var(--form-bleed));
			background: var(--so-color-field, var(--so-color-inverse));
		}
		.so-form__intro:where(.so-form--layout-desk .so-form__intro) {
			grid-row: 1;
			grid-column: 1 / calc(var(--form-end) - 1);
			max-width: none;
			padding-block-end: var(--so-space-xl);
		}
		.so-form__body:where(.so-form--layout-desk .so-form__body) {
			grid-row: 2 / -1;
			grid-column: 1 / var(--form-end);
			/* A column stays clear before the panel, the rule over the form included. */
			--form-clear: calc((100% + var(--so-grid-gutter)) / (var(--form-end) - 1));
			position: relative;
			padding-inline-end: var(--form-clear);
			border-block-start-color: transparent;
		}
		.so-form__body:where(.so-form--layout-desk .so-form__body)::before {
			content: '';
			position: absolute;
			inset-block-start: -1px;
			inset-inline: 0 var(--form-clear);
			border-block-start: 1px solid currentColor;
		}
		.so-form__direct:where(.so-form--layout-desk .so-form__direct),
		.so-form__steps:where(.so-form--layout-desk .so-form__steps) {
			--so-form-ink: var(--so-color-on-field, var(--so-color-on-inverse));
			--so-form-muted: color-mix(in srgb, currentColor 84%, transparent);
			--so-form-rule: color-mix(in srgb, currentColor 26%, transparent);
			grid-column: var(--form-end) / -1;
			max-width: none;
			margin-inline: 0;
			padding-block: 0;
			padding-inline: clamp(var(--so-space-md), 8%, var(--so-space-xl)) 0;
			background: var(--so-color-field, var(--so-color-inverse));
			color: var(--so-form-ink);
		}
		.so-form__direct:where(.so-form--layout-desk .so-form__direct) {
			grid-row: 1 / span 2;
			padding-block-end: var(--so-space-xl);
		}
		.so-form__steps:where(.so-form--layout-desk .so-form__steps) {
			grid-row: 3;
		}
		.so-form__steps:where(.so-form--layout-desk .so-form__inner:not(:has(.so-form__direct)) .so-form__steps) {
			grid-row: 1 / -1;
		}
	}
	/* ---- A guided choice: the form's first question is the opening, its answers large cells on the strong field ---- */
	.so-form__intro:where(.so-form--layout-guided .so-form__intro, .so-form--layout-sheet .so-form__intro) {
		max-width: none;
	}
	.so-form__body:where(.so-form--layout-guided .so-form__body, .so-form--layout-sheet .so-form__body) {
		padding-block-start: 0;
		border-block-start: 0;
	}
	.so-form__choices:where(.so-form--layout-guided .so-form__choices:first-of-type) {
		--so-form-ink: var(--so-color-on-field, var(--so-color-on-inverse));
		--so-form-focus: var(--so-color-on-field, var(--so-color-on-inverse));
		--so-form-muted: color-mix(in srgb, currentColor 84%, transparent);
		--so-form-edge: var(--so-color-on-field, var(--so-color-on-inverse));
		--so-form-edge-hover: var(--so-color-on-field, var(--so-color-on-inverse));
		--so-form-field: var(--so-color-field, var(--so-color-inverse));
		--so-form-tick: var(--so-color-on-field, var(--so-color-on-inverse));
		--so-form-on-tick: var(--so-color-field, var(--so-color-inverse));
		--so-form-error: currentColor;
		--so-surface-ink: var(--so-color-on-field, var(--so-color-on-inverse));
		--so-surface-ink-text: var(--so-color-field, var(--so-color-inverse));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 62%, transparent);
		margin-inline: calc(-1 * var(--form-bleed));
		padding-block: var(--so-space-xl);
		padding-inline: var(--form-bleed);
		background: var(--so-color-field, var(--so-color-inverse));
		color: var(--so-form-ink);
	}
	:where(.so-form--layout-guided .so-form__choices:first-of-type) > .so-form__label {
		margin-block-end: var(--so-space-lg);
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
	}
	.so-form__legend-note:where(.so-form--layout-guided .so-form__choices:first-of-type .so-form__legend-note) {
		margin-block-start: var(--so-space-xs);
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		font-weight: var(--so-text-body-weight);
		letter-spacing: var(--so-text-body-tracking);
		color: inherit;
	}
	.so-form__options:where(.so-form--layout-guided .so-form__choices:first-of-type .so-form__options) {
		clear: both;
		grid-template-columns: minmax(0, 1fr);
		gap: 0;
		border-block-start: 1px solid currentColor;
	}
	.so-form__option:where(.so-form--layout-guided .so-form__choices:first-of-type .so-form__option) {
		min-height: 4rem;
		align-items: center;
		border-block-end: 1px solid currentColor;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
	}
	.so-form__box:where(.so-form--layout-guided .so-form__choices:first-of-type .so-form__box) {
		width: 1.75rem;
		height: 1.75rem;
		margin-block-start: 0;
	}

	/* ---- A specification sheet: each subject a stage of its own, its name large in the margin and its questions beside it ---- */
	.so-form__group:where(.so-form--layout-sheet .so-form__group) {
		border-block-start-color: var(--so-form-ink);
		font-family: var(--so-text-h2-family);
		font-size: calc(var(--so-text-h2-size) * 0.8);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
	}
	.so-form__group:where(.so-form--layout-sheet .so-form__group--first) {
		padding-block-start: var(--so-space-lg);
		border-block-start: 1px solid var(--so-form-ink);
	}
	@media (min-width: 1024px) {
		.so-form__inner:where(.so-form--layout-guided .so-form__inner--split, .so-form--layout-sheet .so-form__inner--split) {
			--form-line: calc(round(max(1, min(var(--form-columns) - 1, var(--form-columns) * var(--form-contact-split) / 12)), 1) + 1);
			row-gap: var(--so-space-xl);
		}
		.so-form__intro:where(.so-form--layout-guided .so-form__intro, .so-form--layout-sheet .so-form__intro) {
			grid-row: 1;
			grid-column: 1 / -1;
		}
		.so-form__body:where(.so-form--layout-guided .so-form__body) {
			grid-row: 2;
			grid-column: 1 / -1;
		}
		/* After the choice, what is left of the form is short: its fields stand in a row of three. */
		.so-form__options:where(.so-form--layout-guided .so-form__choices:first-of-type .so-form__options) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			column-gap: var(--so-grid-gutter);
			border-block-start: 0;
		}
		.so-form__option:where(.so-form--layout-guided .so-form__choices:first-of-type .so-form__option) {
			min-height: 5.5rem;
			border-block-start: 1px solid currentColor;
			border-block-end: 0;
			font-family: var(--so-text-h2-family);
			font-size: calc(var(--so-text-h2-size) * 0.8);
			font-weight: var(--so-text-h2-weight);
			letter-spacing: var(--so-text-h2-tracking);
		}
		.so-form__direct:where(.so-form--layout-guided .so-form__direct) {
			grid-row: 3;
			grid-column: 1 / var(--form-line);
			max-width: none;
		}
		.so-form__steps:where(.so-form--layout-guided .so-form__steps) {
			grid-row: 3;
			grid-column: var(--form-line) / -1;
			max-width: none;
		}
		.so-form__body:where(.so-form--layout-sheet .so-form__body) {
			grid-row: 2;
			grid-column: 1 / -1;
		}
		.so-form__direct:where(.so-form--layout-sheet .so-form__direct) {
			grid-row: 3;
			grid-column: 1 / var(--form-line);
			max-width: none;
		}
		.so-form__steps:where(.so-form--layout-sheet .so-form__steps) {
			grid-row: 3;
			grid-column: var(--form-line) / -1;
			max-width: none;
		}
		/* The names keep a column to themselves: each spans more rows than a stage has, and a row nothing stands in is no height. */
		.so-form__form:where(.so-form--layout-sheet .so-form__form:has(> .so-form__group--first)) {
			position: relative;
			grid-template-columns: repeat(3, minmax(0, 1fr));
			row-gap: 0;
		}
		.so-form__group:where(.so-form--layout-sheet .so-form__form:has(> .so-form__group--first) .so-form__group) {
			grid-row: span 12;
			grid-column: 1;
			margin: 0;
			padding-block: var(--so-space-lg);
			border: 0;
		}
		.so-form__group:where(.so-form--layout-sheet .so-form__form:has(> .so-form__group--first) .so-form__group)::before {
			content: '';
			position: absolute;
			inset-inline: 0;
			margin-block-start: calc(-1 * var(--so-space-lg));
			border-block-start: 1px solid var(--so-form-ink);
		}
		.so-form__field:where(.so-form--layout-sheet .so-form__form:has(> .so-form__group--first) .so-form__field) {
			grid-column: 2 / -1;
			padding-block: var(--so-space-lg);
		}
		.so-form__field:where(.so-form--layout-sheet .so-form__form:has(> .so-form__group--first) .so-form__field--paired) {
			grid-column: auto;
		}
		.so-form__field:where(.so-form--layout-sheet .so-form__form:has(> .so-form__group--first) .so-form__field + .so-form__field) {
			padding-block-start: var(--so-space-xs);
		}
		.so-form__field:where(.so-form--layout-sheet .so-form__form:has(> .so-form__group--first) .so-form__group + .so-form__field--paired + .so-form__field--paired) {
			padding-block-start: var(--so-space-lg);
		}
		:where(.so-form--layout-sheet .so-form__form:has(> .so-form__group--first)) > :global(.so-form__privacy) {
			grid-column: 2 / -1;
			padding-block-end: var(--so-space-lg);
		}
		.so-form__actions:where(.so-form--layout-sheet .so-form__form:has(> .so-form__group--first) .so-form__actions) {
			grid-column: 2 / -1;
		}
	}
	/* ---- Lines in, one line out: everything going on runs into the form, and one line leaves it for the last step ---- */
	.so-form__intro:where(.so-form--layout-through .so-form__intro, .so-form--layout-cable .so-form__intro),
	.so-form__direct:where(.so-form--layout-through .so-form__direct, .so-form--layout-cable .so-form__direct),
	.so-form__steps:where(.so-form--layout-through .so-form__steps, .so-form--layout-cable .so-form__steps) {
		max-width: none;
	}
	.so-form__step-number:where(.so-form--layout-through .so-form__step-number, .so-form--layout-cable .so-form__step-number) {
		display: none;
	}
	.so-form__step-title:where(.so-form--layout-through .so-form__step-title, .so-form--layout-cable .so-form__step-title) {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
		text-wrap: balance;
	}
	.so-form__step-text:where(.so-form--layout-through .so-form__step-text, .so-form--layout-cable .so-form__step-text) {
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
	}
	.so-form__direct-value:where(.so-form--layout-through .so-form__direct-value, .so-form--layout-cable .so-form__direct-value) {
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-h3-weight);
		overflow-wrap: anywhere;
	}
	.so-form__inner:where(.so-form--layout-through .so-form__inner) {
		--form-lane: 1.375rem;
		--form-lane-line: 0.875rem;
		row-gap: 0;
	}
	.so-form__direct:where(.so-form--layout-through .so-form__direct) {
		padding-block-start: var(--so-space-md);
	}
	.so-form__body:where(.so-form--layout-through .so-form__body) {
		position: relative;
		margin-block-start: calc(var(--so-space-xs) + 2.25rem);
		padding: var(--so-space-lg) var(--so-space-md);
		border: 0;
		background: var(--so-color-surface);
	}
	.so-form__body:where(.so-form--layout-through.so-form--tone-inverse .so-form__body) {
		background: var(--so-form-field);
	}
	/* Down into the form on a phone, across into it beside the words on a wide screen. */
	.so-form__body:where(.so-form--layout-through .so-form__body)::before {
		content: '';
		position: absolute;
		inset-block: -2.25rem auto;
		inset-inline: 0;
		height: 2.25rem;
		background: repeating-linear-gradient(to right, currentColor 0 var(--form-lane-line), transparent var(--form-lane-line) var(--form-lane));
	}
	.so-form__step-list:where(.so-form--layout-through .so-form__step-list) {
		border: 0;
	}
	.so-form__aside-heading:where(.so-form--layout-through .so-form__steps .so-form__aside-heading) {
		padding-block-start: var(--so-space-lg);
		padding-inline-start: calc(var(--form-lane-line) + var(--so-space-md));
	}
	.so-form__steps:where(.so-form--layout-through .so-form__steps) {
		position: relative;
		gap: 0;
	}
	.so-form__steps:where(.so-form--layout-through .so-form__steps)::before {
		content: '';
		position: absolute;
		inset-block: 0;
		inset-inline-start: 0;
		width: var(--form-lane-line);
		background: currentColor;
	}
	.so-form__step:where(.so-form--layout-through .so-form__step) {
		grid-template-columns: minmax(0, 1fr);
		padding-block: var(--so-space-md);
		padding-inline-start: calc(var(--form-lane-line) + var(--so-space-md));
		border: 0;
	}
	/* Where the line ends. */
	.so-form__step:where(.so-form--layout-through .so-form__step:last-child, .so-form--layout-cable .so-form__step:last-child) {
		--so-form-ink: var(--so-color-inverse);
		--so-form-muted: currentColor;
		position: relative;
		background: var(--so-color-accent);
		color: var(--so-form-ink);
	}
	.so-form__step:where(.so-form--layout-through .so-form__step:last-child) {
		margin-block-start: var(--so-space-xs);
		padding: var(--so-space-md);
	}
	@media (min-width: 1024px) {
		.so-form__inner:where(.so-form--layout-through .so-form__inner--split) {
			--form-lane: 2.75rem;
			--form-lane-line: 1.75rem;
			--form-line: calc(round(max(1, min(var(--form-columns) - 1, var(--form-columns) * var(--form-route-split) / 12)), 1) + 1);
			row-gap: 0;
			align-items: stretch;
		}
		.so-form__intro:where(.so-form--layout-through .so-form__intro) {
			grid-column: 1 / var(--form-line);
			padding-inline-end: var(--so-space-xl);
		}
		.so-form__direct:where(.so-form--layout-through .so-form__direct) {
			grid-column: var(--form-line) / -1;
			padding-block-start: 0;
		}
		.so-form__body:where(.so-form--layout-through .so-form__body) {
			grid-row: 2;
			grid-column: 1 / var(--form-line);
			--form-run: 9rem;
			margin-block-start: var(--so-space-xl);
			margin-inline-start: var(--form-run);
			padding: var(--so-space-xl);
		}
		.so-form__body:where(.so-form--layout-through .so-form__body)::before {
			inset-block: 0;
			inset-inline: calc(-1 * (var(--form-run) + var(--form-bleed))) 100%;
			height: auto;
			background: repeating-linear-gradient(to bottom, currentColor 0 var(--form-lane-line), transparent var(--form-lane-line) var(--form-lane));
		}
		.so-form__steps:where(.so-form--layout-through .so-form__steps) {
			grid-row: 2;
			grid-column: var(--form-line) / -1;
			margin-block-start: var(--so-space-xl);
			padding-block-start: var(--form-lane-line);
		}
		/* Out of the form, and down. */
		.so-form__steps:where(.so-form--layout-through .so-form__steps)::after {
			content: '';
			position: absolute;
			inset-block-start: 0;
			inset-inline: calc(-1 * var(--so-grid-gutter)) 0;
			width: calc(var(--so-grid-gutter) + var(--form-lane-line));
			height: var(--form-lane-line);
			background: currentColor;
		}
		.so-form__step-list:where(.so-form--layout-through .so-form__step-list) {
			display: flex;
			flex: 1;
			flex-direction: column;
			justify-content: space-between;
		}
		.so-form__step:where(.so-form--layout-through .so-form__step:last-child) {
			padding: var(--so-space-lg) var(--so-space-md);
		}
		.so-form__step-title:where(.so-form--layout-through .so-form__step-title) {
			font-size: calc(var(--so-text-h2-size) * 0.86);
			line-height: var(--so-text-h2-line-height);
		}
	}

	/* ---- A cable to the last step: a bundle down the page, its bright one plugged into the form and each step ---- */
	.so-form:where(.so-form--layout-cable) {
		--so-form-ink: var(--so-color-on-inverse);
		--so-form-focus: var(--so-color-on-inverse);
		--so-form-muted: color-mix(in srgb, var(--so-color-on-inverse) 82%, var(--so-color-inverse));
		--so-surface-ink: var(--so-color-on-inverse);
		--so-surface-ink-text: var(--so-color-inverse);
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 62%, transparent);
		padding-block: 0;
		background: var(--so-color-inverse);
	}
	.so-form__inner:where(.so-form--layout-cable .so-form__inner) {
		/* The other cables: the brand colour, lifted far enough to be seen on a dark ground of any look. */
		--form-strand-colour: color-mix(in oklab, var(--so-color-brand) 60%, var(--so-color-on-inverse));
		--form-strand: 0.5rem;
		--form-strand-pitch: 0.75rem;
		--form-bundle: 2.25rem;
		--form-plug: var(--so-space-md);
		grid-template-columns: calc(var(--form-bundle) - var(--so-container-gutter)) minmax(0, 1fr);
		grid-template-rows: repeat(5, auto);
		gap: 0;
	}
	:where(.so-form--layout-cable .so-form__inner) > :not(.so-form__cable) {
		grid-column: 2;
		margin-inline-start: var(--form-plug);
	}
	/* The bright one lies nearest the page's words, so nothing it reaches for crosses another. */
	.so-form__cable {
		grid-column: 1;
		grid-row: 1 / -1;
		margin-inline-start: calc(-1 * var(--form-bleed));
		position: relative;
		background: repeating-linear-gradient(to right, var(--form-strand-colour) 0 var(--form-strand), transparent var(--form-strand) var(--form-strand-pitch));
	}
	.so-form__cable::after {
		content: '';
		position: absolute;
		inset-block: 0;
		inset-inline-end: 0;
		width: var(--form-strand);
		background: var(--so-color-accent);
		/* The ground shows between it and its neighbour. */
		box-shadow: 0 0 0 calc(var(--form-strand-pitch) - var(--form-strand)) var(--so-color-inverse);
		clip-path: inset(0 0 0 calc(var(--form-strand) - var(--form-strand-pitch)));
	}
	.so-form__intro:where(.so-form--layout-cable .so-form__intro) {
		padding-block: var(--so-space-xl) var(--so-space-md);
	}
	.so-form__direct:where(.so-form--layout-cable .so-form__direct) {
		padding-block-end: var(--so-space-lg);
	}
	.so-form__body:where(.so-form--layout-cable .so-form__body) {
		--so-form-ink: var(--so-color-text);
		--so-form-focus: var(--so-color-focus);
		--so-form-muted: var(--so-color-muted);
		--so-surface-ink: initial;
		--so-surface-ink-text: initial;
		--so-surface-ink-secondary: initial;
		--so-surface-ink-secondary-edge: initial;
		/* A form on the page's own ground whatever the tone, so its controls are the page's too. */
		--so-form-field: var(--so-color-surface);
		--so-form-edge: color-mix(in srgb, var(--so-color-text) 52%, var(--so-color-border));
		--so-form-edge-hover: color-mix(in srgb, var(--so-color-text) 85%, transparent);
		--so-form-raised: color-mix(in srgb, var(--so-color-text) 5%, var(--so-color-surface));
		--so-form-tick: var(--so-color-brand);
		--so-form-on-tick: var(--so-color-on-brand);
		--so-form-error: var(--so-color-error);
		position: relative;
		margin-inline-end: calc(-1 * var(--form-bleed));
		padding-block: var(--so-space-lg);
		padding-inline: var(--so-space-md) var(--form-bleed);
		border: 0;
		background: var(--so-color-background);
		color: var(--so-form-ink);
	}
	.so-form__body:where(.so-form--layout-cable .so-form__body)::before,
	.so-form__step:where(.so-form--layout-cable .so-form__step)::before {
		content: '';
		position: absolute;
		inset-block-start: var(--so-space-xl);
		inset-inline-start: calc(-1 * var(--form-plug));
		width: var(--form-plug);
		height: var(--form-strand);
		background: var(--so-color-accent);
	}
	.so-form__steps:where(.so-form--layout-cable .so-form__steps) {
		gap: 0;
	}
	.so-form__aside-heading:where(.so-form--layout-cable .so-form__steps .so-form__aside-heading) {
		padding-block: var(--so-space-lg) 0;
		padding-inline-start: var(--so-space-md);
	}
	.so-form__step-list:where(.so-form--layout-cable .so-form__step-list) {
		border: 0;
	}
	.so-form__step:where(.so-form--layout-cable .so-form__step) {
		position: relative;
		grid-template-columns: minmax(0, 1fr);
		margin-inline-end: calc(-1 * var(--form-bleed));
		padding-block: var(--so-space-lg);
		padding-inline: var(--so-space-md) var(--form-bleed);
		border: 0;
	}
	.so-form__step-title:where(.so-form--layout-cable .so-form__step-title) {
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
	}
	.so-form__step:where(.so-form--layout-cable .so-form__step)::before {
		inset-block-start: calc(var(--so-space-lg) + (var(--so-text-h2-size) * var(--so-text-h2-line-height) - var(--form-strand)) / 2);
		width: calc(var(--form-plug) + var(--so-space-xs));
	}
	.so-form__step:where(.so-form--layout-cable .so-form__step:last-child) {
		padding-block: var(--so-space-xl);
	}
	.so-form__step:where(.so-form--layout-cable .so-form__step:last-child)::before {
		inset-block: 0;
		width: var(--form-plug);
		height: auto;
	}
	@media (max-width: 1023.98px) {
		.so-form__cable:where(.so-form__cable--wide) {
			display: none;
		}
	}
	@media (min-width: 1024px) {
		.so-form__inner:where(.so-form--layout-cable .so-form__inner--split) {
			--form-strand: 0.875rem;
			--form-strand-pitch: 1.25rem;
			--form-plug: var(--so-space-2xl);
			--form-line: calc(round(max(1, min(var(--form-columns) - 1, var(--form-columns) * var(--form-cable-split) / 12)), 1) + 1);
			grid-template-columns: repeat(var(--form-columns), minmax(0, 1fr));
			grid-template-rows: repeat(4, auto);
			row-gap: 0;
			align-items: stretch;
		}
		.so-form__cable {
			grid-column: 1 / var(--form-line);
		}
		.so-form__cable:where(.so-form__cable--narrow) {
			display: none;
		}
		:where(.so-form--layout-cable .so-form__inner--split) > :not(.so-form__cable) {
			grid-column: var(--form-line) / -1;
		}
		.so-form__intro:where(.so-form--layout-cable .so-form__intro) {
			grid-row: 1;
			padding-block: var(--so-space-2xl) var(--so-space-lg);
		}
		.so-form__direct:where(.so-form--layout-cable .so-form__direct) {
			grid-row: 2;
			padding-block-end: var(--so-space-xl);
		}
		.so-form__direct-list:where(.so-form--layout-cable .so-form__direct-list) {
			display: grid;
			grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
			column-gap: var(--so-grid-gutter);
		}
		.so-form__body:where(.so-form--layout-cable .so-form__body) {
			grid-row: 3;
			padding-block: var(--so-space-xl);
			padding-inline-start: var(--so-space-xl);
		}
		.so-form__steps:where(.so-form--layout-cable .so-form__steps) {
			grid-row: 4;
		}
		.so-form__aside-heading:where(.so-form--layout-cable .so-form__steps .so-form__aside-heading),
		.so-form__step:where(.so-form--layout-cable .so-form__step) {
			padding-inline-start: var(--so-space-xl);
		}
		.so-form__step-words:where(.so-form--layout-cable .so-form__step-words) {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			column-gap: var(--so-space-xl);
			align-items: baseline;
		}
	}
	.so-form__setup-words {
		display: flex;
		flex: 1 1 auto;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 var(--so-space-xs);
		min-width: 0;
	}
	:where(.so-form__setup-words) :global(.so-form__meanwhile-link) {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		margin-block: calc((44px - 1lh) / -2);
		color: var(--so-form-ink);
		font-weight: var(--so-text-button-weight);
		overflow-wrap: anywhere;
	}
</style>
