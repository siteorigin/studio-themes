<script>
	/**
	 * Contact form as an enquiry. Arrangement says how it stands on the page: a short heading and line in a rail beside
	 * one column of fields; a title across the page over two columns of fields; beside a picture that runs to the window's
	 * edge; or as a sheet of paper hung on the wall, the title before it and a way to write directly after it, as a
	 * label hangs beside a work; or on a picture of the ground, the whole enquiry inside a line strung between four pegs,
	 * as a building is set out on its site. A visitor who would rather write directly has one line for it in each. Labels sit above their fields (a hairline-edged box, or a single line where the look sets one), with the privacy notice, one
	 * send button and the form's own messages under them. Choices are drawn on the native inputs themselves, so the
	 * markup stays the contract's.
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
	import { visitorText } from '../runtime/visitor-text.js';
	import { siteAddress } from '../runtime/site-address.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';
	import SoRichText from '../runtime/RichText.svelte';
	import SoTurnstile from '../runtime/Turnstile.svelte';

	let {
		eyebrow = '',
		heading = 'Enquire about a project',
		headingLevel = 'h2',
		lead = 'Tell me what you have in mind, where it is and roughly when. I reply within two working days.',
		directNote = '',
		directLabel = '',
		directLink = null,
		image = null,
		pictureFit = 'cover',
		captionTitle = '',
		caption = '',
		provider = 'endpoint',
		endpoint = '',
		accessKey = '',
		turnstileSiteKey = '',
		formName = 'contact',
		fields,
		submitLabel = '',
		successMessage = '',
		errorMessage = '',
		privacyNotice = [{ type: 'p', spans: [{ text: 'I’ll use your details to reply to your enquiry and arrange a first conversation.' }] }],
		offlineNote = [],
		buttonWidth = 'auto',
		redirect = null,
		variant_tone = 'default',
		variant_layout = 'default',
		so_text,
		so_eager = false,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		so_editing,
		class: className = ''
	} = $props();

	/**
	 * A picture cut to a slot is drawn larger than the slot: a panorama in a square one, three times as wide. So the
	 * width asked for is the whole picture's as it is drawn, from its own shape and the slot's (width over height).
	 */
	const cropped = (image, slot, sizes) => {
		const over = Number(image?.width) / Number(image?.height) / slot;
		return over > 1 ? sizes.replace(/^auto, /, '').replace(/[\d.]+(?=(?:px|vw|rem)(?:,|$))/g, (length) => String(Math.round(Number(length) * over))) : sizes;
	};

	const pictured = $derived((variant_layout === 'picture' || variant_layout === 'wall' || variant_layout === 'site') && (has(image) || so_editing === true));
	const pegged = $derived(variant_layout === 'site' && pictured);
	// Where the words that open the form stand beside it, in widths the owner divides between them.
	const railed = $derived(variant_layout === 'default' || (variant_layout === 'picture' && !pictured));

	const wideButton = $derived(buttonWidth === 'full' || (buttonWidth === 'auto' && variant_layout === 'single'));
	// Share a row only between two consecutive short answers. Files, consent
	// and long answers take the whole line. A hidden field leaves no gap.
	const paired = $derived.by(() => {
		const pairs = new Set();
		if (variant_layout !== 'columns' && variant_layout !== 'site') return pairs;
		let previous;
		for (const field of fields ?? []) {
			if (field.type === 'hidden') continue;
			if (['textarea', 'file', 'checkboxes', 'choice', 'checkbox'].includes(field.type)) {
				previous = undefined;
			} else if (previous) {
				pairs.add(previous);
				pairs.add(field);
				previous = undefined;
			} else previous = field;
		}
		return pairs;
	});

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
	// No one can knowingly agree to an unlabelled checkbox. Other fields can use a
	// translated question number or field type when their label is still empty.
	const unstated = $derived((fields ?? []).some((field) => field.type === 'checkbox' && !has(field.label)));
	const hasFields = $derived((fields ?? []).some((field) => field.type !== 'hidden'));
	const offline = $derived(!connected && has(offlineNote) && !so_editing);
	const offer = $derived(hasFields || offline || so_editing);
	const fieldTypes = { email: 'formTypeEmail', tel: 'formTypePhone', url: 'formTypeUrl', number: 'formTypeNumber', date: 'formTypeDate', time: 'formTypeTime', file: 'formTypeFile' };
	function fieldLabel(field, i) {
		if (has(field.label)) return field.label;
		if (fieldTypes[field.type]) return text()[fieldTypes[field.type]];
		const question = ['choice', 'select', 'checkboxes'].includes(field.type);
		return (question ? text().formQuestion : text().formField).replace('{number}', String(i + 1));
	}

	// Native constraints can't express “at least one of this group” or the visitor's local date.
	const needsScript = $derived(!live && (fields ?? []).some((field) =>
		(field.type === 'checkboxes' && field.required) || (field.type === 'date' && field.minDate?.trim().toLowerCase() === 'today')
	));
	// A required question with no choices could not be answered, and an optional one asks nothing.
	const unchoosable = $derived((fields ?? []).some((field) => ['choice', 'select', 'checkboxes'].includes(field?.type) && !choicesOf(field).length));
	const ready = $derived(hasFields && connected && !ambiguous && !unchoosable && !unstated && !needsScript);
	// A hidden field is sent with the answers and never shown.
	const isHidden = (field) => field?.type === 'hidden';

	// The line under the form: why it cannot send yet, or how sending went.
	const notice = $derived.by(() => {
		if (!connected) return text().formNotConnected;
		if (ambiguous) return text().formDuplicateNames;
		if (unchoosable) return text().formNoChoices;
		if (unstated) return text().formConsentUnstated;
		if (needsScript) return text().formNeedsScript;
		if (status === 'sending') return text().formSendingStatus;
		return status === 'sent' ? successMessage || text().formSent : '';
	});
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

{#snippet required(field)}{#if field.required}<span class="so-form__required" aria-hidden="true">*</span>{/if}{/snippet}

<!-- Read with its control. The browser's words claim no language; a group of checkboxes says what is missing in the
     page's own. -->
{#snippet fieldError(i)}{#if problems[i]}<p class="so-form__error" id={uid + '-' + i + '-error'}>{#if fields?.[i]?.type === 'checkboxes'}{problems[i]}{:else}<bdi lang="" dir="auto">{problems[i]}</bdi>{/if}</p>{/if}{/snippet}

<!-- What the field takes, under its control and read with it (describedBy). -->
{#snippet hint(field, i)}{#if hintOf(field)}<p class={['so-form__hint', so_o?.hint]} id={uid + '-' + i + '-hint'}>{hintOf(field)}</p>{/if}{/snippet}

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
		{#if chosen[i]}<span class="so-form__chosen" aria-hidden="true">{chosen[i]}</span>{/if}
	{:else if field.type === 'file'}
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

<section hidden={!offer && !has(eyebrow) && !has(heading) && !has(lead) && !has(directLabel) && !pictured} class={['so-form', 'so-section', `so-form--tone-${variant_tone}`, `so-form--layout-${variant_layout}`, pegged && 'so-form--pegged', so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
	{#if pegged}
		<div class={['so-form__ground', so_o?.ground]}>
			<SoImage {image} eager={so_eager} sizes="(max-width: 767px) 300vw, 120vw" class="so-form__image" />
		</div>
	{/if}
	<div class={['so-form__inner', so_o?.container]}>
		{#if pictured && !pegged}
			<figure class={['so-form__picture', so_o?.picture, variant_layout === 'picture' && so_o?.pictureRail]}>
				<div class={['so-form__plate', pictureFit === 'contain' && 'so-form__plate--whole', so_o?.plate]}>
					<SoImage {image} eager={so_eager} sizes={`${cropped(image, 4 / 5, '(min-width: 1024px) 50vw')}, ${cropped(image, 5 / 4, '100vw')}`} class={['so-form__image', so_o?.pictureImage]} />
				</div>
				{#if has(captionTitle) || has(caption)}
					<figcaption class={['so-form__caption', so_o?.caption]}>
						{#if has(captionTitle)}<span data-so-text={so_text?.('captionTitle')} class="so-form__work">{captionTitle}</span>{/if}
						{#if has(caption)}<span data-so-text={so_text?.('caption')}>{caption}</span>{/if}
					</figcaption>
				{/if}
			</figure>
		{/if}
		{#if has(eyebrow) || has(heading) || has(lead)}
			<div class={['so-form__intro', so_o?.intro, railed && so_o?.introRail]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['so-form__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
				<!-- A literal tag for each heading level, as the assistant's code check requires of a copy of the form; it names the form. -->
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
		{#if has(directLabel)}
			<p class={['so-form__direct', so_o?.direct]}>
				{#if has(directNote)}<span data-so-text={so_text?.('directNote')} class="so-form__note">{directNote}</span>{/if}
				<SoLink data-so-text={so_text?.('directLabel')} link={directLink} class="so-form__address">{directLabel}</SoLink>
			</p>
		{/if}
		{#if offer}
			<div class={['so-form__body', so_o?.body, railed && so_o?.formRail]}>
				{#if offline}
					<SoRichText data-so-text={so_text?.('offlineNote')} value={offlineNote} class={['so-form__offline', so_o?.offline]} />
				{:else}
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
						aria-label={has(heading) ? undefined : submitLabel || text().formSubmit}
						aria-describedby={!ready && notice ? uid + '-setup' : undefined}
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
							{#if field.type === 'choice' || field.type === 'checkboxes'}
								<!-- Radio buttons are a radio group, so it can say its answer is missing; a group of checkboxes is a group by
								     its legend. Disabled while a message sends: its answers were already taken. Only a radio button says the
								     group is required: a required checkbox would have to be ticked itself. -->
								<fieldset class={['so-form__field', 'so-form__choices', so_o?.fieldGroup]} role={field.type === 'choice' ? 'radiogroup' : undefined} aria-required={field.type === 'choice' && field.required ? 'true' : undefined} aria-invalid={problems[i] ? 'true' : undefined} disabled={status === 'sending'}>
									<legend class={['so-form__label', so_o?.label]}>{fieldLabel(field, i)}{@render required(field)}</legend>
									{#each choicesOf(field) as choice, j (choice.key)}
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
												aria-invalid={problems[i] ? 'true' : undefined}
												aria-describedby={describedBy(field, i)}
												oninput={(event) => edited(i, event)}
											/>
											<span class={['so-form__option-text', so_o?.label]}>{choice.label}</span>
										</label>
									{/each}
									{@render hint(field, i)}
									{@render fieldError(i)}
								</fieldset>
							{:else if isHidden(field)}
								<!-- Never shown: its value, else the page it is sent from, as the router has it now. -->
								<input type="hidden" name={names[i]} value={String(field.value ?? '').trim() || page.url.pathname} />
							{:else if field.type === 'checkbox'}
								<div class={['so-form__field', so_o?.fieldGroup]}>
									<label class="so-form__option">
										<input
											class="so-form__toggle"
											disabled={status === 'sending' || !has(field.label)}
											id={uid + '-' + i}
											type="checkbox"
											name={names[i]}
											value="yes"
											data-field={i}
											data-draft-field={field.id ?? i}
											required={field.required}
											aria-invalid={problems[i] ? 'true' : undefined}
											aria-describedby={describedBy(field, i)}
											oninput={(event) => edited(i, event)}
										/>
										<span class={['so-form__option-text', so_o?.label]}>{fieldLabel(field, i)}{@render required(field)}</span>
									</label>
									{@render hint(field, i)}
									{@render fieldError(i)}
								</div>
							{:else}
								<div class={['so-form__field', so_o?.fieldGroup]} data-paired={paired.has(field) || undefined}>
									<label class={['so-form__label', so_o?.label]} for={uid + '-' + i}>{fieldLabel(field, i)}{@render required(field)}</label>
									<div class="so-form__answer">
										{@render control(field, i)}
										{@render hint(field, i)}
										{@render fieldError(i)}
									</div>
								</div>
							{/if}
						{/each}
						<!-- The spam trap: hidden from people and their screen readers, filled in by bots. Web3Forms' is a checkbox, which
						     is only sent when ticked. -->
						<div class="so-form__trap so-visually-hidden" aria-hidden="true">
							{#if provider === 'web3forms'}
								<input type="checkbox" name={honeypot} tabindex="-1" autocomplete="off" />
							{:else}
								<label>{text().formHoneypot} <input type="text" name={honeypot} tabindex="-1" autocomplete="off" /></label>
							{/if}
						</div>
						{#if has(privacyNotice)}<SoRichText data-so-text={so_text?.('privacyNotice')} value={privacyNotice} class={['so-form__privacy', so_o?.privacy]} />{/if}
						{#if siteKey}<SoTurnstile bind:this={check} {siteKey} />{/if}
						<!-- While a message sends the button keeps its focus and says so; it cannot send again until the reply. -->
						<div class="so-form__actions">
							<button class={['so-btn', 'so-btn--primary', 'so-form__send', wideButton && 'so-form__send--full', so_o?.submit]} type="submit" disabled={!ready || unchecked} aria-disabled={status === 'sending' ? 'true' : undefined}>
								{status === 'sending' ? text().formSending : submitLabel || text().formSubmit}
							</button>
							<!-- Why the form cannot send yet, beside the button it explains. The form names it as its description too, so
							     a screen reader hears it before the first field. -->
							{#if !ready && notice}<p class="so-form__setup" id={uid + '-setup'}>{notice}</p>{/if}
						</div>
					</form>
					<!-- Live regions stay in the page, outside the busy form, so their changes are announced: why the form cannot send
					     yet or how sending goes, and an error. Empty, they show nothing. -->
					<div class="so-form__messages">
						<p class={['so-form__status', `so-form__status--${noticeKind}`, noticeKind === 'sent' && so_o?.feedback]} role="status">{ready ? notice : ''}</p>
						<p class="so-form__status so-form__status--error" role="alert">{#if status === 'error'}{errorMessage || text().formFailed}{/if}</p>
					</div>
				{/if}
			</div>
		{/if}
	</div>
</section>

<style>
	/*
	 * The colours the form draws its controls in, each from the theme's tokens, so a dark section retones every field by
	 * setting these on .so-form.
	 */
	.so-form {
		--so-form-ink: var(--so-color-text);
		--so-form-muted: var(--so-color-muted);
		--so-form-field: var(--so-color-surface);
		--so-form-rule: var(--so-color-border);
		/* A control's edge, not a hairline: 3:1 against the field and the section (WCAG 1.4.11). It is drawn over the
		   field's fill, so at 60% ink the lowest, Clay's field on its muted ground, still clears 3.3:1. */
		--so-form-edge: color-mix(in srgb, var(--so-color-text) 60%, transparent);
		--so-form-edge-hover: color-mix(in srgb, var(--so-color-text) 80%, transparent);
		/* One step raised: a field that is read-only while its message sends. */
		--so-form-raised: color-mix(in srgb, var(--so-color-text) 5%, var(--so-color-surface));
		--so-form-tick: var(--so-color-brand);
		--so-form-on-tick: var(--so-color-on-brand);
		--so-form-error: var(--so-color-error);
		/* In a column of Mullion's split the split owns the band, and sets --nested-band to 0 so this section adds none. */
		padding-block: var(--nested-band, var(--so-space-section));
		padding-inline: var(--nested-band, var(--so-container-gutter));
		container: so-form / inline-size;
		background: var(--so-color-background);
		color: var(--so-form-ink);
		/* With a minimum height taller than the content, the content sits in the middle. */
		align-content: center;
	}
	.so-form:where(.so-form--tone-muted) {
		background: var(--so-color-surface-alt);
	}
	/* On a dark section the fields are a step above the ground rather than white holes in it. */
	.so-form:where(.so-form--tone-inverse) {
		--so-form-ink: var(--so-color-on-inverse);
		--so-form-muted: color-mix(in srgb, var(--so-color-on-inverse) 72%, var(--so-color-inverse));
		--so-form-field: color-mix(in srgb, var(--so-color-on-inverse) 7%, var(--so-color-inverse));
		--so-form-rule: color-mix(in srgb, var(--so-color-on-inverse) 24%, transparent);
		--so-form-edge: color-mix(in srgb, var(--so-color-on-inverse) 55%, transparent);
		--so-form-edge-hover: color-mix(in srgb, var(--so-color-on-inverse) 80%, transparent);
		--so-form-raised: color-mix(in srgb, var(--so-color-on-inverse) 13%, var(--so-color-inverse));
		--so-form-tick: var(--so-color-on-inverse);
		--so-form-on-tick: var(--so-color-inverse);
		--so-form-error: var(--so-color-error-on-inverse);
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
		color-scheme: dark;
	}

	/* Stacked, the heading sits close over the form (a column of a split, a phone), so the first field comes up sooner. */
	.so-form__inner {
		--form-split: 5;
		--form-picture-split: 5;
		--form-sheet-split: 6;
		--form-string-gap: 1.25;
		display: flex;
		flex-direction: column;
		gap: var(--so-space-lg);
		width: 100%;
		max-width: var(--so-container-content);
		margin-inline: auto;
	}
	/* The heading and its line in a rail at the start; the form in the wide column beside it, from desktop up. */
	.so-form__intro {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		min-width: 0;
	}
	.so-form__eyebrow {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
		color: var(--so-form-muted);
	}
	/* Stacked over the form (a column of a split, a phone) the heading is a step quieter; in the rail beside the form it
	   is a section heading. */
	.so-form__heading {
		text-wrap: balance;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
		text-transform: var(--so-text-h3-transform, none);
	}
	.so-form__lead {
		text-wrap: balance;
		max-width: 24em;
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-lead-weight);
		letter-spacing: var(--so-text-lead-tracking);
		color: var(--so-form-muted);
	}

	/* The other way to write: a quiet word, then the address in the ink. */
	.so-form__direct {
		display: flex;
		flex-direction: column;
		align-items: start;
		min-width: 0;
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-form-muted);
	}
	:where(.so-form__direct) :global(.so-form__address) {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		max-width: 100%;
		overflow-wrap: anywhere;
		font-size: var(--so-text-body-size);
		color: var(--so-form-ink);
	}

	/* The picture beside the form, its caption starting at the page's own edge. */
	.so-form__picture {
		min-width: 0;
	}
	.so-form__plate {
		aspect-ratio: 4 / 5;
		background: var(--so-color-surface-alt);
		border-radius: var(--so-radius-picture, var(--so-radius-sm));
		object-fit: cover;
		overflow: hidden;
	}
	:where(.so-form__plate, .so-form__ground) :global(.so-form__image) {
		display: block;
		width: 100%;
		height: 100%;
		aspect-ratio: inherit;
		object-fit: inherit;
		object-position: inherit;
	}
	.so-form__plate:where(.so-form__plate--whole) {
		object-fit: contain;
		background: var(--so-color-mat, var(--so-color-surface-alt));
	}
	.so-form__caption {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--so-space-md);
		margin-block-start: var(--so-space-xs);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-form-muted);
	}
	.so-form__work {
		font-weight: var(--so-text-button-weight);
		color: var(--so-form-ink);
	}

	/* A sheet on the wall: the form on the theme's card surface, in from its edge as a work is in its mat. */
	:where(.so-form--layout-wall) .so-form__body {
		--so-form-field: transparent;
		--so-form-sheet: var(--so-color-surface);
		padding: clamp(var(--so-space-md), 5cqi, var(--so-space-mat, 2.5rem));
		background: var(--so-form-sheet);
	}
	:where(.so-form--layout-wall.so-form--tone-inverse) .so-form__body {
		--so-form-sheet: color-mix(in srgb, var(--so-color-on-inverse) 7%, var(--so-color-inverse));
	}

	/* Set out on its site: the picture is the ground the section stands on, and the enquiry a sheet laid on it, a line
	   strung round it from peg to peg. The string runs a little past each peg, as it does when it is tied off. */
	.so-form:where(.so-form--pegged) {
		position: relative;
		overflow: clip;
		padding-block: calc(var(--so-space-lg) + 2.5rem);
		padding-inline: calc(var(--so-space-md) + 1.25rem);
	}
	.so-form__ground {
		position: absolute;
		inset: 0;
		object-fit: cover;
	}
	:where(.so-form--pegged) .so-form__inner {
		--so-form-field: transparent;
		--form-string: color-mix(in srgb, white 88%, burlywood);
		--form-string-inset: calc(-1rem * min(var(--form-string-gap), 1));
		position: relative;
		max-width: 64rem;
		padding: clamp(var(--so-space-xs), 5cqi, 3rem);
		background: var(--so-color-surface);
	}
	:where(.so-form--pegged.so-form--tone-inverse) .so-form__inner {
		background: color-mix(in srgb, var(--so-color-on-inverse) 7%, var(--so-color-inverse));
	}
	:where(.so-form--pegged) .so-form__inner::before,
	:where(.so-form--pegged) .so-form__inner::after {
		content: '';
		position: absolute;
		pointer-events: none;
	}
	:where(.so-form--pegged) .so-form__inner::before {
		inset: calc(var(--form-string-inset) - 0.5rem);
		background:
			linear-gradient(var(--form-string) 0 0) 0 0.5rem / 100% 2px no-repeat,
			linear-gradient(var(--form-string) 0 0) 0 calc(100% - 0.5rem) / 100% 2px no-repeat,
			linear-gradient(var(--form-string) 0 0) 0.5rem 0 / 2px 100% no-repeat,
			linear-gradient(var(--form-string) 0 0) calc(100% - 0.5rem) 0 / 2px 100% no-repeat;
		filter: drop-shadow(3px 4px 1px color-mix(in srgb, black 50%, transparent));
	}
	:where(.so-form--pegged) .so-form__inner::after {
		--peg: linear-gradient(135deg, color-mix(in oklab, burlywood 65%, white), color-mix(in oklab, burlywood 88%, black));
		inset: calc(var(--form-string-inset) - 0.4375rem);
		background:
			var(--peg) 0 0 / 0.9375rem 0.9375rem no-repeat,
			var(--peg) 100% 0 / 0.9375rem 0.9375rem no-repeat,
			var(--peg) 0 100% / 0.9375rem 0.9375rem no-repeat,
			var(--peg) 100% 100% / 0.9375rem 0.9375rem no-repeat;
		filter: drop-shadow(5px 6px 2px color-mix(in srgb, black 55%, transparent));
	}
	@container so-form (min-width: 56rem) {
		:where(.so-form--pegged) .so-form__inner {
			--form-string-inset: calc(-1rem * var(--form-string-gap));
		}
	}

	.so-form__intro:where(.so-form:not(.so-form--layout-default) *) {
		gap: var(--so-space-md);
	}
	/* As the page's title, the heading takes a title's size, in every arrangement but the plain one. */
	.so-form__heading:where(.so-form:not(.so-form--layout-default) *) {
		font-family: var(--so-text-h1-family);
		font-size: min(var(--so-text-h1-size), max(var(--so-text-h3-size), 14cqi));
		line-height: var(--so-text-h1-line-height);
		font-weight: var(--so-text-h1-weight);
		letter-spacing: var(--so-text-h1-tracking);
	}
	.so-form:where(.so-form--layout-picture, .so-form--layout-wall) {
		padding-block-start: var(--nested-band, var(--so-space-opening, var(--so-space-lg)));
	}
	/* On a phone the picture opens the page edge to edge. */
	@container so-form (max-width: 55.99rem) {
		.so-form__plate {
			aspect-ratio: 5 / 4;
			margin-inline: calc(-1 * var(--nested-band, var(--so-container-gutter)));
			border-radius: 0;
		}
	}

	.so-form__body {
		min-width: 0;
	}
	/* One column: label, field, hint and error stacked, a space between fields. */
	.so-form__form {
		--form-extra: 1;
		display: flex;
		flex-direction: column;
		row-gap: var(--so-space-xs);
	}
	.so-form__field {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		min-width: 0;
		margin: 0;
		/* The grid can share the label row. Only the space below the answer grows. */
		margin-block-end: calc(var(--form-extra) * (var(--so-space-lg) - var(--so-space-xs)));
		padding: 0;
		border: 0;
	}
	.so-form__answer {
		display: flex;
		flex-direction: column;
		row-gap: inherit;
		min-width: 0;
	}
	.so-form__label {
		padding: 0;
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
		font-weight: var(--so-text-eyebrow-weight);
		color: var(--so-form-ink);
	}
	.so-form__required {
		margin-inline-start: var(--so-space-2xs);
		font-weight: var(--so-text-body-weight);
		color: var(--so-form-muted);
	}

	.so-form__control {
		display: block;
		width: 100%;
		min-width: 0;
		min-height: 46px;
		margin: 0;
		padding-block: var(--so-space-xs);
		/* A look whose fields are single lines has no side edges, and its answers start where the line does. */
		--so-form-pad: min(var(--so-space-md), var(--so-space-field-edge, 1px) * 100);
		padding-inline: var(--so-form-pad);
		border: 1px solid var(--so-form-edge);
		border-block-start-width: var(--so-space-field-edge, 1px);
		border-inline-width: var(--so-space-field-edge, 1px);
		border-radius: var(--so-radius-sm);
		background: var(--so-form-field);
		color: var(--so-form-ink);
		font: inherit;
		/* design-lint-allow literal-font-size: a field never drops below 16px, or phones zoom the page when it is focused */
		font-size: max(var(--so-text-body-size), 16px);
		/* Jumped to (the first wrong field), it stops clear of the header with its label in view. */
		scroll-margin-block-start: calc(var(--so-header-offset, 4.5rem) + 3.5rem);
	}
	.so-form__control::placeholder {
		opacity: 1;
		color: var(--so-form-muted);
	}
	.so-form__control:where(textarea) {
		min-height: calc(5lh + 2 * var(--so-space-xs) + 2px);
		resize: vertical;
	}
	/* A dropdown draws its own chevron in the muted ink, at the end the page's text runs to. */
	.so-form__control:where(select) {
		text-overflow: ellipsis;
		appearance: none;
		padding-inline-end: calc(var(--so-form-pad) + var(--so-space-md) + 12px);
		/* One wedge from one gradient, so it has no seam down its middle: twelve pixels wide, six deep. */
		background-image: conic-gradient(from -45deg at 50% 100%, var(--so-form-muted) 90deg, transparent 0);
		background-position: calc(100% - var(--so-form-pad)) 50%;
		background-size: 12px 6px;
		background-repeat: no-repeat;
		opacity: 1;
	}
	.so-form__control:where(select:dir(rtl)) {
		background-position: var(--so-form-pad) 50%;
	}
	@media (forced-colors: active) {
		.so-form__control:where(select) {
			appearance: auto;
			background-image: none;
		}
	}
	@media (hover: hover) {
		.so-form__control:where(:hover:not([readonly], :disabled, [aria-invalid='true'])) {
			border-color: var(--so-form-edge-hover);
		}
	}
	.so-form__control:where(:focus-visible) {
		outline: 2px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: 2px;
	}
	/* Read-only (a dropdown disabled) while its message sends: a raised fill, the words still at full strength. */
	.so-form__control:where([readonly], :disabled) {
		background-color: var(--so-form-raised);
		opacity: 1;
	}
	/* Wrong: a two-pixel edge in the error colour (the second pixel inset, so nothing moves), with the words below. */
	.so-form__control:where([aria-invalid='true']) {
		border-color: var(--so-form-error);
		box-shadow: inset 0 0 0 1px var(--so-form-error);
	}
	/* The browser's autofill keeps the field's own ink and fill: the sheet's where the field has none of its own. */
	.so-form__control:where(:autofill) {
		-webkit-text-fill-color: var(--so-form-ink);
		box-shadow: inset 0 0 0 100vmax color-mix(in srgb, var(--so-form-tick) 6%, var(--so-form-sheet, var(--so-form-field)));
	}
	/* The browser's calendar and clock buttons, drawn in the field's own ink: its own icons follow the page's colour
	   scheme, not the field's, so they all but vanish on a dark look's field. */
	.so-form__control::-webkit-calendar-picker-indicator {
		background: currentColor;
		mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M8 2v4M16 2v4M3 10h18'/%3E%3Cpath d='M3 4h18v18H3z'/%3E%3C/svg%3E") center / 1.125em no-repeat;
		forced-color-adjust: none;
		cursor: pointer;
	}
	.so-form__control:where([type='time'])::-webkit-calendar-picker-indicator {
		mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='12' cy='12' r='10'/%3E%3Cpath d='M12 6v6l4 2'/%3E%3C/svg%3E");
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
		margin-inline: 0 var(--so-space-md);
		padding-block: var(--so-space-2xs);
		padding-inline: var(--so-space-md);
		border: 1px solid var(--so-form-edge);
		border-radius: var(--so-radius-sm);
		background: var(--so-form-raised);
		color: var(--so-form-ink);
		font: inherit;
		cursor: inherit;
	}

	.so-form__hint,
	.so-form__error {
		margin: 0;
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
	}
	/* The whole of an answer its closed dropdown cuts short, on the lines under it: the answer itself, so in the
	   field's own ink, where the hint is quiet. */
	.so-form__chosen {
		display: block;
		letter-spacing: var(--so-text-small-tracking);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		overflow-wrap: anywhere;
	}
	/* A hint keeps to a reading measure, however wide the field it explains. */
	.so-form__hint {
		max-width: 30em;
		color: var(--so-form-muted);
	}
	.so-form__error {
		max-width: 34em;
		font-weight: var(--so-text-eyebrow-weight);
		color: var(--so-form-error);
	}
	/* The privacy notice: small and quiet, its links the theme's own. */
	:where(.so-form__form) > :global(.so-form__privacy) {
		max-width: 42em;
		margin-block-end: var(--so-space-xs);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-form-muted);
	}

	/* A group of choices: its question, then one row a fingertip tall for each answer, the box drawn on the input itself. */
	.so-form__choices {
		min-inline-size: 0;
		gap: 0;
	}
	:where(.so-form__choices) > .so-form__label {
		float: inline-start;
		width: 100%;
		margin-block-end: var(--so-space-xs);
	}
	.so-form__option {
		display: flex;
		align-items: flex-start;
		gap: var(--so-space-md);
		min-height: 44px;
		padding-block: var(--so-space-xs);
		cursor: pointer;
	}
	:where(.so-form__choices:disabled) .so-form__option {
		cursor: default;
	}
	.so-form__option-text {
		cursor: inherit;
		min-width: 0;
	}
	.so-form__toggle {
		appearance: none;
		position: relative;
		flex: none;
		width: 1.125rem;
		height: 1.125rem;
		margin: 0;
		font: inherit;
		margin-block-start: calc((1lh - 1.125rem) / 2);
		border: 1px solid var(--so-form-edge);
		border-radius: var(--so-radius-sm);
		background: var(--so-form-field);
		color: var(--so-form-on-tick);
		cursor: inherit;
	}
	.so-form__toggle:where([type='radio']) {
		border-radius: var(--so-radius-pill);
	}
	.so-form__toggle:where(:checked) {
		border-color: var(--so-form-tick);
		background: var(--so-form-tick);
	}
	/* A tick drawn from two borders, and a radio's dot as a ring of the field's own fill. */
	.so-form__toggle:where([type='checkbox']:checked)::after {
		content: '';
		position: absolute;
		inset-inline-start: 0.31rem;
		inset-block-start: 0.1rem;
		width: 0.3rem;
		height: 0.55rem;
		border: solid currentColor;
		border-width: 0;
		border-inline-end-width: 2px;
		border-block-end-width: 2px;
		transform: rotate(45deg);
	}
	.so-form__toggle:where([type='radio']:checked) {
		box-shadow: inset 0 0 0 0.25rem var(--so-form-sheet, var(--so-form-field));
	}
	.so-form__toggle:where(:focus-visible) {
		outline: 2px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: 2px;
	}
	.so-form__toggle:where([aria-invalid='true']:not(:checked)) {
		border-color: var(--so-form-error);
		box-shadow: inset 0 0 0 1px var(--so-form-error);
	}
	:where(.so-form__choices[aria-invalid='true']) .so-form__toggle:where(:not(:checked)) {
		border-color: var(--so-form-error);
		box-shadow: inset 0 0 0 1px var(--so-form-error);
	}
	.so-form__toggle:where(:disabled:not(:checked)) {
		background: var(--so-form-raised);
	}
	@media (hover: hover) {
		:where(.so-form__option:hover) .so-form__toggle:where(:not(:checked, :disabled, [aria-invalid='true'])) {
			border-color: var(--so-form-edge-hover);
		}
	}
	@media (forced-colors: active) {
		.so-form__toggle:where(:checked) {
			border-color: Highlight;
			background: Highlight;
			color: HighlightText;
		}
	}

	/* Off the start edge, with no size of its own, so nothing measures it as a control on the page. */
	.so-form__trap {
		position: absolute;
		inset-inline-start: -10000px;
		width: 1px;
		height: 1px;
		overflow: hidden;
	}

	/* The action a step further from the last field than the fields are from each other. */
	.so-form__actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--so-space-md);
		margin-block-start: var(--so-space-xs);
	}
	.so-form__form {
		container: controls / inline-size;
	}
	.so-form__send:where(.so-form__send--full) {
		width: 100%;
	}
	@container controls (max-width: 24rem) {
		:where(.so-form__actions) .so-form__send {
			width: 100%;
		}
	}
	/* Not connected yet: a quiet neutral button rather than a faded brand one, so it never competes with the heading,
	   and it neither moves nor changes under the pointer. These two states keep their weight (outside :where()) to
	   outweigh the theme's own hover and press of a button (an element and a class). */
	/* design-lint-allow selector-weight: outweighs the theme's hover and press of a button, as the comment above says */
	.so-form__send:disabled {
		--so-btn-bg: color-mix(in srgb, var(--so-form-ink) 7%, transparent);
		--so-btn-fg: var(--so-form-muted);
		border-color: color-mix(in srgb, var(--so-form-ink) 14%, transparent);
		background: var(--so-btn-bg);
		color: var(--so-btn-fg);
		cursor: not-allowed;
		box-shadow: none;
	}
	/* Sending: the button keeps its colours and its focus, and does not answer the pointer. */
	/* design-lint-allow selector-weight: outweighs the theme's hover and press of a button while sending */
	.so-form__send[aria-disabled='true'] {
		cursor: progress;
		background: var(--so-btn-bg);
	}

	.so-form__messages {
		display: flex;
		flex-direction: column;
	}
	/* Not connected yet: one quiet line beside the button, or under it where there is no room. */
	.so-form__setup {
		flex: 1 1 14rem;
		max-width: 24em;
		margin: 0;
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
		color: var(--so-form-muted);
	}
	.so-form__status {
		max-width: 38em;
		margin: 0;
	}
	.so-form__status:where(:not(:empty)) {
		margin-block-start: var(--so-space-md);
	}
	/* Why it cannot send yet, and that it is sending: small and quiet. That it sent, or did not: the visitor's next step. */
	.so-form__status:where(.so-form__status--setup, .so-form__status--sending) {
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-form-muted);
	}
	.so-form__status:where(.so-form__status--sent, .so-form__status--error) {
		font-weight: var(--so-text-eyebrow-weight);
	}
	.so-form__status:where(.so-form__status--error) {
		color: var(--so-form-error);
	}

	@media (prefers-reduced-motion: no-preference) {
		.so-form__control,
		.so-form__toggle {
			transition:
				border-color 150ms cubic-bezier(0.2, 0, 0, 1),
				background-color 150ms cubic-bezier(0.2, 0, 0, 1);
		}
	}

	/* A phone reads the sheet on the wall before the picture beside it. */
	@container so-form (max-width: 39.99rem) {
		.so-form__picture:where(.so-form--layout-wall *) {
			order: 1;
		}
	}
	/* A tablet keeps the picture beside the words that open the page, the form across the width below them both. */
	@container so-form (min-width: 40rem) and (max-width: 55.99rem) {
		.so-form__inner:where(:has(.so-form__picture)) {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			grid-template-rows: auto 1fr;
			column-gap: var(--so-space-xl);
		}
		.so-form__picture {
			grid-column: 1;
			grid-row: 1 / span 2;
		}
		.so-form__plate {
			aspect-ratio: 1;
			margin-inline-end: 0;
		}
		.so-form__intro:where(.so-form__picture ~ *),
		.so-form__direct:where(.so-form__picture ~ *) {
			grid-column: 2;
		}
		.so-form__body:where(.so-form__picture ~ *) {
			grid-column: 1 / -1;
		}
	}

	/* Wide enough, the heading takes the first columns and the form the later ones. In a column of a split it stays one
	   stack: the heading over the form. */
	@container so-form (min-width: 56rem) {
		.so-form__heading {
		text-wrap: balance;
			font-family: var(--so-text-h2-family);
			font-size: var(--so-text-h2-size);
			line-height: var(--so-text-h2-line-height);
			font-weight: var(--so-text-h2-weight);
			letter-spacing: var(--so-text-h2-tracking);
			text-transform: var(--so-text-h2-transform, none);
		}
		.so-form__heading:where(.so-form:not(.so-form--layout-default) *) {
			font-family: var(--so-text-display-family);
			font-size: var(--so-text-display-size);
			line-height: var(--so-text-display-line-height);
			font-weight: var(--so-text-display-weight);
			letter-spacing: var(--so-text-display-tracking);
		}
		.so-form__inner {
			display: grid;
			grid-template-rows: auto;
			--form-columns: max(2, var(--so-grid-columns));
			--form-span: round(max(1, min(var(--form-columns) - 1, var(--form-columns) * var(--form-split) / 12)), 1);
			grid-template-columns: repeat(var(--form-columns), minmax(0, 1fr));
			align-items: start;
			column-gap: var(--so-grid-gutter);
		}
		.so-form__intro {
			grid-column: 1 / span var(--form-span);
			/* Keep the last track clear inside the rail while it has at least four. The divider stays on the gutter. */
			--form-inset: clamp(0, var(--form-span) - 3, 1);
			padding-inline-end: calc((100% + var(--so-grid-gutter)) * var(--form-inset) / var(--form-span));
		}
		.so-form__body {
			grid-column: calc(var(--form-span) + 1) / -1;
			grid-row: 1 / span 2;
		}
		.so-form__direct {
			grid-column: 1 / span var(--form-span);
		}
		.so-form__inner:where(:has(.so-form__direct)) {
			grid-template-rows: auto 1fr;
		}

		/* A title across the page, the way to write directly at its end, then the form: its line in three columns, its
		   fields two to a row in nine, a long answer across both. */
		:where(.so-form--layout-columns, .so-form--layout-site) .so-form__inner {
			--form-span: max(1, round(var(--form-columns) / 4, 1));
			grid-template-rows: auto;
			row-gap: var(--so-space-xl);
		}
		:where(.so-form--layout-columns, .so-form--layout-site) .so-form__intro {
			display: contents;
		}
		:where(.so-form--layout-columns, .so-form--layout-site) .so-form__eyebrow {
			grid-column: 1 / -1;
			margin-block-end: calc(var(--so-space-xs) - var(--so-space-xl));
		}
		:where(.so-form--layout-columns, .so-form--layout-site) .so-form__heading {
			grid-column: 1 / calc(-1 * var(--form-span) - 1);
			font-size: calc(var(--so-text-display-size) * 1.3);
			line-height: 1;
		}
		:where(.so-form--layout-columns, .so-form--layout-site) .so-form__direct {
			grid-column: calc(-1 * var(--form-span) - 1) / -1;
			grid-row: 1;
			align-self: end;
			align-items: end;
			text-align: end;
			margin-block-end: calc(-1 * var(--so-space-xs));
		}
		:where(:is(.so-form--layout-columns, .so-form--layout-site):has(.so-form__eyebrow)) .so-form__direct {
			grid-row: 2;
		}
		:where(.so-form--layout-columns, .so-form--layout-site) .so-form__lead {
			grid-column: 1 / span var(--form-span);
		}
		:where(.so-form--layout-columns, .so-form--layout-site) .so-form__body {
			grid-column: calc(var(--form-span) + 1) / -1;
			grid-row: auto;
		}
		:where(.so-form--layout-columns, .so-form--layout-site) .so-form__form {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			align-items: start;
			column-gap: var(--so-space-xl);
		}
		:where(:is(.so-form--layout-columns, .so-form--layout-site) .so-form__form) > :where(*) {
			grid-column: 1 / -1;
		}

		/* Paired controls share a baseline even where a translated label needs another
		   line. The answers keep their hints and validation messages underneath. */
		@container controls (min-width: 32rem) {
			:where(.so-form--layout-columns, .so-form--layout-site) .so-form__field:where([data-paired]) {
				grid-column: auto;
				align-self: stretch;
			}
			@supports (grid-template-rows: subgrid) {
				:where(.so-form--layout-columns, .so-form--layout-site) .so-form__field:where([data-paired]) {
					display: grid;
					grid-row: span 2;
					grid-template-rows: subgrid;
				}
				:where(:is(.so-form--layout-columns, .so-form--layout-site) .so-form__field[data-paired]) .so-form__label {
					align-self: end;
				}
			}
		}

		/* Beside a picture: the plate on five columns and out to the window's edge, the words and the form on the other
		   seven; the plate stays in view while a longer form passes it. */
		:where(.so-form--layout-picture) .so-form__inner {
			--form-picture-span: round(max(1, min(var(--form-columns) - 1, var(--form-columns) * var(--form-picture-split) / 12)), 1);
			row-gap: var(--so-space-lg);
			grid-template-rows: auto auto 1fr;
		}
		:where(.so-form--layout-picture) .so-form__picture {
			grid-column: 1 / span var(--form-picture-span);
			grid-row: 1 / span 3;
			position: sticky;
			inset-block-start: var(--so-space-lg);
		}
		:where(.so-form--layout-picture) .so-form__plate {
			max-height: 52rem;
			width: auto;
			margin-inline-start: min(0px, -1 * var(--nested-band, calc(var(--so-container-gutter) + max(0px, (100cqi - var(--so-container-content)) / 2))));
			border-radius: 0;
		}
		:where(.so-form--layout-picture .so-form__inner:has(.so-form__picture)) > .so-form__intro,
		:where(.so-form--layout-picture .so-form__inner:has(.so-form__picture)) > .so-form__direct,
		:where(.so-form--layout-picture .so-form__inner:has(.so-form__picture)) > .so-form__body {
			grid-column: calc(var(--form-picture-span) + 1) / -1;
			grid-row: auto;
		}

		/* On the wall: the title in the first three columns, the sheet in the middle, the direct line after it, standing
		   on the line the sheet ends on. */
		:where(.so-form--layout-wall) .so-form__inner {
			/* The sheet's columns, with as many on either side of it for the words and the picture. */
			--form-columns: max(3, var(--so-grid-columns));
			--form-span: clamp(1, round(var(--form-columns) * (12 - var(--form-sheet-split)) / 24, 1), round(down, (var(--form-columns) - 1) / 2, 1));
			grid-template-rows: auto;
			column-gap: var(--so-grid-gutter);
		}
		:where(.so-form--layout-wall) .so-form__intro {
			grid-row: 1 / span 2;
			align-self: stretch;
			padding-inline-end: 0;
		}
		:where(.so-form--layout-wall) .so-form__lead {
			margin-block-start: auto;
		}
		:where(.so-form--layout-wall .so-form__direct) :global(.so-form__address) {
			font-size: var(--so-text-small-size);
		}
		/* Three columns of words: no larger than leaves a long word whole. */
		:where(.so-form--layout-wall) .so-form__heading {
			font-size: calc(var(--so-text-h1-size) * 0.84);
		}
		:where(.so-form--layout-wall) .so-form__body {
			grid-column: calc(var(--form-span) + 1) / calc(-1 * var(--form-span) - 1);
			grid-row: 1 / span 2;
		}
		:where(.so-form--layout-wall:not(:has(.so-form__intro))) .so-form__body {
			grid-column-start: 1;
		}
		:where(.so-form--layout-wall) .so-form__picture {
			grid-column: calc(-1 * var(--form-span) - 1) / -1;
			grid-row: 1;
		}
		:where(.so-form--layout-wall) .so-form__direct {
			grid-column: calc(-1 * var(--form-span) - 1) / -1;
			grid-row: 2;
			align-self: end;
			margin-block-end: calc(-1 * var(--so-space-xs));
		}
		:where(.so-form--layout-single) .so-form__inner {
			display: flex;
			max-width: var(--so-container-reading);
			align-items: stretch;
		}
		:where(.so-form--layout-single) .so-form__intro {
			padding-inline-end: 0;
		}
		:where(.so-form--layout-single) .so-form__heading {
			font-size: var(--so-text-h1-size);
		}
		:where(:is(.so-form--layout-columns, .so-form--layout-site):not(:has(.so-form__direct))) .so-form__heading,
		:where(:is(.so-form--layout-columns, .so-form--layout-site):not(:has(.so-form__lead))) .so-form__body {
			grid-column: 1 / -1;
		}
		/* Alone, the form starts at the start edge and keeps to a reading width. */
		.so-form__body:where(:only-child) {
			grid-column: 1 / span round(var(--form-columns) * 2 / 3, 1);
		}
	}
	:where(.so-form) :global(.so-form__offline) {
		max-width: 34em;
	}
	.so-form__send {
		/* Even in an inset sheet, leave most of the line for the button label. */
		padding-inline: min(1.4em, 9cqi);
	}
	.so-form__control:where([type='file'])::file-selector-button {
		max-width: 100%;
		white-space: normal;
		overflow-wrap: anywhere;
	}
</style>
