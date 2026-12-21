<script>
	/**
	 * The enquiry form, set for a practice or studio: a heading and one orienting sentence, then a single column of
	 * fields with their labels above, a quiet note (such as "please do not send medical details"), the privacy line
	 * directly above the send button, and the form's own messages under it. From desktop the introduction hangs in a
	 * rail beside the form. Two more layouts set the form on the visit card: beside its introduction, or one centred
	 * column under it, the card hanging from the foot of the ground, so a page can open on its own enquiry. Questions
	 * sets what it asks as the page's large type on the ground itself, and keeps the questions there when it cannot send.
	 * Until it is connected, a notice above the fields says so in a visitor's words, with the
	 * practice's phone and email where the form is given them. On the published site a form that cannot send (not
	 * connected, or set up so it cannot be answered) shows only that notice, with the reason, under its introduction:
	 * no fields to fill in for nothing. In the editor's Edit the fields stay, with the send button drawn as unavailable.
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
	import SoRichText from '../runtime/RichText.svelte';
	import SoTurnstile from '../runtime/Turnstile.svelte';
	import SoLink from '../runtime/Link.svelte';
	import SoIcon from '../runtime/Icon.svelte';

	let {
		eyebrow = '',
		heading = 'Ask about an appointment',
		headingLevel = 'h2',
		lead = 'Tell us when you’d like to come in and how best to reach you. We’ll get in touch to agree a time.',
		provider = 'endpoint',
		endpoint = '',
		accessKey = '',
		turnstileSiteKey = '',
		formName = 'contact',
		fields,
		showSuggestions = false,
		suggestFor = '',
		suggestions = [],
		submitLabel = '',
		successMessage = '',
		errorMessage = '',
		note = 'Leave out medical history and other private details. We can talk about those at your appointment.',
		privacyNotice = [],
		offlineMessage = 'Online enquiries are unavailable. Please call or email to arrange a visit.',
		offlinePhone = '',
		offlineEmail = '',
		redirect = null,
		variant_tone = 'default',
		variant_layout = 'default',
		so_text,
		so_editing,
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
	// One short text question can suggest answers, including times from the same collection as a timetable.
	// Match the field name, so reordering or relabelling never moves the suggestions to a different question.
	const suggested = $derived(showSuggestions && has(suggestFor) && !ambiguous
		? (fields ?? []).findIndex((field) => field.type === 'text' && field.name?.trim() === suggestFor.trim())
		: -1);
	const answers = $derived.by(() => {
		const words = (part) => String(part ?? '').replace(/\s+/gu, ' ').trim();
		const unique = new Set();
		if (suggested >= 0) {
			for (const item of suggestions ?? []) {
				if (words(item.title)) unique.add([item.before, item.title, item.after].map(words).filter(Boolean).join(' · '));
			}
		}
		return [...unique];
	});
	// A required question with no choices could not be answered, and an optional one asks nothing.
	const unchoosable = $derived((fields ?? []).some((field) => ['choice', 'select', 'checkboxes'].includes(field?.type) && !choicesOf(field).length));
	// A form made up only of hidden fields has nothing for the visitor to answer.
	const hasFields = $derived((fields ?? []).some((field) => field.type !== 'hidden'));
	const ready = $derived(hasFields && connected && !ambiguous && !unchoosable);
	// A hidden field is sent with the answers and never shown.
	const isHidden = (field) => field?.type === 'hidden';
	// A missing visible label must still leave the control with a name, in the page language as a last resort.
	function fieldLabel(field, i) {
		if (has(field.label)) return field.label;
		if (has(field.placeholder)) return field.placeholder;
		return String(field.name ?? '').replace(/[-_]+/g, ' ').trim() || text().formField.replace('{number}', String(i + 1));
	}

	// The line under the form: why it cannot send yet, or how sending went. A form that is not connected says so above
	// its fields instead, before anyone starts typing.
	const notice = $derived.by(() => {
		if (!connected) return '';
		if (!hasFields) return text().formNotConnected;
		if (ambiguous) return text().formDuplicateNames;
		if (unchoosable) return text().formNoChoices;
		if (status === 'sending') return text().formSendingStatus;
		if (status === 'sent') return has(successMessage) ? successMessage : text().formSent;
		return '';
	});
	const noticeKind = $derived(!ready ? 'setup' : status);
	// The ways to ask instead, while the form cannot send: a number to call (its digits, and a leading +) and an address.
	const phone = $derived(String(offlinePhone ?? '').trim());
	// An extension is not dialled, and an international number written with its trunk prefix ("+44 (0)20") drops it.
	const phoneDigits = $derived(phone.split(/\s*(?:ext\.?|extension|x|#)\s*\d/i)[0].replace(/\(0\)/g, '').replace(/[^\d+]/g, ''));
	const email = $derived(String(offlineEmail ?? '').trim());
	const phoneLink = $derived(/\d/.test(phoneDigits) ? { href: 'tel:' + phoneDigits } : null);
	const emailLink = $derived(/^[^\s@]+@[^\s@]+$/.test(email) ? { href: 'mailto:' + email.replace(/[#?%]/g, encodeURIComponent) } : null);
	// A form that cannot send shows visitors only its notice and the ways to ask instead, so nobody writes out a message
	// that cannot go; in the editor's Edit the owner still sees its fields as they are.
	const fallback = $derived(!ready && !so_editing);
	// What the form asks about, apart from who is asking: the Questions layout sets these large, sent or not.
	const asks = (field) => has(field.label) && !['name', 'email', 'tel', 'hidden', 'file', 'checkbox'].includes(field.type) && field.name !== 'name';
	const asked = $derived((fields ?? []).filter(asks));
	// What the notice says: the setting's words (else the site's own) while the form is not connected, else why its
	// setup keeps it from sending.
	const offlineText = $derived(!connected || !hasFields ? (has(offlineMessage) ? offlineMessage : text().formNotConnected) : ambiguous ? text().formDuplicateNames : text().formNoChoices);
	// What the disabled send button is explained by: the notice above the fields, or the setup line under the form.
	const sendDescribedBy = $derived(!connected ? uid + '-offline' : !ready ? uid + '-status' : undefined);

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
			list={suggested === i && answers.length ? uid + '-suggestions' : undefined}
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

{#snippet offline()}
	{#if !connected || fallback}
		<!-- Said before the fields, so nobody writes out a message first; on the published site, in their place. The ways
		     that do work come first and large, then why. -->
		<div class={['so-form__offline', so_o?.offline]} id={uid + '-offline'}>
			{#if phoneLink || emailLink}
				<ul class="so-form__ways">
					{#if phoneLink}<li class="so-form__way"><SoIcon name="phone" class="so-form__way-icon" /><SoLink link={phoneLink} appearance="link" class="so-form__way-link"><bdi>{phone}</bdi></SoLink></li>{/if}
					{#if emailLink}<li class="so-form__way"><SoIcon name="mail" class="so-form__way-icon" /><SoLink link={emailLink} appearance="link" class="so-form__way-link"><!-- It may break after its @ and nowhere else. --><span>{#each String(email).split(/(?<=@)/) as part, i (i)}{#if i}<wbr />{/if}{part}{/each}</span></SoLink></li>{/if}
				</ul>
			{/if}
			<p data-so-text={connected ? undefined : so_text?.('offlineMessage')} class="so-form__offline-text">{offlineText}</p>
			{#if fallback && (phoneLink || emailLink)}
				<!-- What to leave out of a message holds for a call or an email too. -->
				{#if has(note)}<p data-so-text={so_text?.('note')} class={['so-form__note', so_o?.note]}>{note}</p>{/if}
				{#if has(privacyNotice)}<SoRichText value={privacyNotice} class="so-form__privacy" />{/if}
			{/if}
		</div>
	{/if}
{/snippet}

<section class={['so-form', 'so-section', `so-form--tone-${variant_tone}`, variant_layout === 'questions' ? 'so-form--layout-default so-form--layout-questions' : `so-form--layout-${variant_layout}`, so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
	<div class={['so-form__inner', 'so-container', so_o?.container]}>
		{#if has(eyebrow) || has(heading) || has(lead) || (variant_layout === 'questions' && (!connected || fallback))}
			<div class={['so-form__intro', so_o?.intro]}>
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
				{#if variant_layout === 'questions'}{@render offline()}{/if}
			</div>
		{/if}
		{#if !fallback || variant_layout !== 'questions' || asked.length}
		<div class={['so-form__body', !['default', 'questions'].includes(variant_layout) && 'so-surface', so_o?.body, variant_layout === 'centered' && so_o?.centeredForm]}>
		{#if variant_layout !== 'questions'}{@render offline()}{/if}
		{#if fallback && variant_layout === 'questions' && asked.length}
			<!-- What the form would ask, so the visitor has the answers ready when they call or write. -->
			<ol class="so-form__asks" role="list">
				{#each asked as field (field.id)}
					<li class="so-form__ask">
						<p class={['so-form__label', 'so-form__label--ask', so_o?.label]}>{field.label}</p>
						{#if ['choice', 'checkboxes', 'select'].includes(field.type) && choicesOf(field).length}
							<ul class="so-form__answers" role="list">{#each choicesOf(field) as choice (choice.key)}<li>{choice.label}</li>{/each}</ul>
						{:else if suggested >= 0 && fields[suggested] === field && answers.length && answers.length <= 6}
							<!-- Keep a short list of names to hand while calling. Leave long timetables on their own page. -->
							<ul class="so-form__answers" role="list">{#each answers as answer (answer)}<li>{answer}</li>{/each}</ul>
						{/if}
						{#if hintOf(field)}<p class="so-form__hint">{hintOf(field)}</p>{/if}
					</li>
				{/each}
			</ol>
		{/if}
		{#if !fallback}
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
			{#if has(note)}<p data-so-text={so_text?.('note')} class={['so-form__note', so_o?.note]}>{note}</p>{/if}
			{#each fields as field, i (field.id)}
				{#if field.type === 'choice' || field.type === 'checkboxes'}
					<!-- Radio buttons are a radio group, so it can say its answer is missing; a group of checkboxes is a group by
					     its legend. Disabled while a message sends: its answers were already taken. Only a radio button says the
					     group is required: a required checkbox would have to be ticked itself. -->
					<fieldset class="so-form__field so-form__choices" role={field.type === 'choice' ? 'radiogroup' : undefined} aria-required={field.type === 'choice' && field.required ? 'true' : undefined} aria-invalid={problems[i] ? 'true' : undefined} disabled={status === 'sending'}>
						<legend class={['so-form__label', asks(field) && 'so-form__label--ask', so_o?.label]}>{fieldLabel(field, i)}{@render required(field)}</legend>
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
					<div class="so-form__field">
						<label class="so-form__option">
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
							<span class={['so-form__option-text', so_o?.label]}>{fieldLabel(field, i)}{@render required(field)}</span>
						</label>
						{@render hint(field, i)}
						{@render fieldError(i)}
					</div>
				{:else}
					<div class="so-form__field">
						<label class={['so-form__label', asks(field) && 'so-form__label--ask', so_o?.label]} for={uid + '-' + i}>{fieldLabel(field, i)}{@render required(field)}</label>
						{@render control(field, i)}
						{@render hint(field, i)}
						{@render fieldError(i)}
					</div>
				{/if}
			{/each}
			{#if answers.length}
				<datalist id={uid + '-suggestions'}>
					{#each answers as answer (answer)}
						<option value={answer}></option>
					{/each}
				</datalist>
			{/if}
			<!-- The spam trap: hidden from people and their screen readers, filled in by bots. Web3Forms' is a checkbox, which
			     is only sent when ticked. -->
			<div class="so-form__trap so-visually-hidden" aria-hidden="true">
				{#if provider === 'web3forms'}
					<input type="checkbox" name={honeypot} tabindex="-1" autocomplete="off" />
				{:else}
					<label>{text().formHoneypot} <input type="text" name={honeypot} tabindex="-1" autocomplete="off" /></label>
				{/if}
			</div>
			{#if has(privacyNotice)}<SoRichText data-so-text={so_text?.('privacyNotice')} value={privacyNotice} class="so-form__privacy" />{/if}
			{#if siteKey}<SoTurnstile bind:this={check} {siteKey} />{/if}
			<!-- While a message sends the button keeps its focus and says so; it cannot send again until the reply. Until the
			     form can send at all it is drawn as unavailable, and read with the notice that says why. -->
			<div class="so-form__actions">
				<button class={['so-btn', 'so-btn--primary', 'so-form__send', !ready && 'so-form__send--off', so_o?.submit]} type="submit" disabled={!ready || unchecked} aria-disabled={status === 'sending' ? 'true' : undefined} aria-describedby={sendDescribedBy}>
					{status === 'sending' ? text().formSending : has(submitLabel) ? submitLabel : text().formSubmit}
				</button>
			</div>
		</form>
		<!-- Live regions stay in the page, outside the busy form, so their changes are announced: why the form cannot send
		     yet or how sending goes, and an error. Empty, they show nothing. -->
		<div class="so-form__messages">
			<p class={['so-form__status', `so-form__status--${noticeKind}`]} id={uid + '-status'} role="status">{notice}</p>
			<p class="so-form__status so-form__status--error" role="alert">{#if status === 'error'}{has(errorMessage) ? errorMessage : text().formFailed}{/if}</p>
		</div>
		{/if}
		</div>
		{/if}
	</div>
</section>

<style>
	:where(.so-form) {
		--sx-quiet: var(--so-color-muted);
		--sx-error: var(--so-color-error);
		--sx-rule: var(--so-color-border);
		--sx-panel: var(--so-color-surface);
	}
	/* Each tone paints its ground; the quiet text, hairline and panel ground follow it. */
	:where(.so-form--tone-default) {
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	:where(.so-form--tone-muted) {
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-text);
	}
	:where(.so-form--tone-inverse) {
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
		--sx-quiet: color-mix(in srgb, var(--so-color-on-inverse) 80%, var(--so-color-inverse));
		--sx-rule: color-mix(in srgb, var(--so-color-on-inverse) 22%, transparent);
		--sx-panel: color-mix(in srgb, var(--so-color-on-inverse) 7%, transparent);
		--sx-error: var(--so-color-error-on-inverse);
	}
	:where(.so-form--tone-opening) {
		background-color: var(--so-color-opening, var(--so-color-surface-alt));
		color: var(--so-color-on-opening, var(--so-color-text));
		--sx-quiet: var(--so-color-on-opening-muted, var(--so-color-muted));
		--sx-error: var(--so-color-on-opening, var(--so-color-text));
		--sx-rule: color-mix(in srgb, currentColor 30%, transparent);
		--sx-panel: transparent;
	}
	.so-form {
		align-content: center;
		padding-block: var(--so-space-section);
	}

	/* The intro: a sentence-case eyebrow, a modest heading, one orienting sentence. */
	.so-form__intro {
		display: grid;
		gap: var(--so-space-xs);
		max-width: 40rem;
		min-width: 0;
	}
	.so-form__eyebrow {
		color: var(--so-surface-ink, var(--so-color-brand));
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
	}
	.so-form__heading {
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-transform: var(--so-text-h2-transform);
	}
	.so-form__lead {
		max-width: 27em;
		color: var(--sx-quiet);
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-lead-weight);
		letter-spacing: var(--so-text-lead-tracking);
	}
	.so-form__eyebrow:where(.so-form--tone-opening .so-form__eyebrow) {
		color: var(--so-color-opening-label, var(--so-color-brand));
	}
	.so-form__heading:where(h1) {
		font-family: var(--so-text-h1-family);
		font-size: var(--so-text-h1-size);
		line-height: var(--so-text-h1-line-height);
		font-weight: var(--so-text-h1-weight);
		letter-spacing: var(--so-text-h1-tracking);
		text-wrap: balance;
	}
	.so-form__inner {
		--form-split: 4;
		display: grid;
		gap: var(--so-space-xl);
	}
	.so-form__body {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-md);
		max-width: 40rem;
		min-width: 0;
	}
	.so-form__form {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		min-width: 0;
		gap: var(--so-space-lg);
	}

	/* On the visit card: the theme's paper, edge and shadow. The ground stops a step above the card's foot. */
	.so-form:where(:not(.so-form--layout-default)) {
		--form-hang: var(--so-space-2xl);
		--form-ground: var(--so-color-background);
		padding-block: var(--so-space-2xl) 0;
		background: linear-gradient(var(--form-ground), var(--form-ground)) top / 100% calc(100% - var(--form-hang)) no-repeat var(--so-color-background);
	}
	.so-form:where(.so-form--tone-opening:not(.so-form--layout-default)) {
		--form-ground: var(--so-color-opening, var(--so-color-surface-alt));
	}
	.so-form:where(.so-form--tone-muted:not(.so-form--layout-default)) {
		--form-ground: var(--so-color-surface-alt);
	}
	.so-form:where(.so-form--tone-inverse:not(.so-form--layout-default)) {
		--form-ground: var(--so-color-inverse);
	}
	.so-form__body:where(:not(.so-form--layout-default) > .so-form__inner > .so-form__body) {
		--sx-quiet: var(--so-color-muted);
		--sx-error: var(--so-color-error);
		--sx-rule: var(--so-color-border);
		--sx-panel: transparent;
		padding: clamp(var(--so-space-lg), 4cqi, var(--so-space-xl));
		border: var(--so-border-card, var(--so-border-default));
		border-radius: var(--so-radius-lg);
		background: var(--so-color-card, var(--so-color-surface));
		color: var(--so-color-text);
		box-shadow: var(--so-shadow-card, var(--so-shadow-md));
	}
	.so-form__inner:where(.so-form--layout-centered .so-form__inner) {
		justify-items: center;
	}
	.so-form__intro:where(.so-form--layout-centered .so-form__intro) {
		justify-items: center;
		text-align: center;
	}
	.so-form__body:where(.so-form--layout-centered .so-form__body) {
		width: 100%;
		max-width: 44rem;
	}

	/* A field: its label above, a rounded control a fingertip tall, a visible ring on focus. The component draws all of
	   it itself, so it looks the same on any theme's site. */
	.so-form__field {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-xs);
		min-width: 0;
	}
	.so-form__label {
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-button-weight);
	}
	.so-form__required {
		margin-inline-start: var(--so-space-xs);
		color: var(--sx-error);
	}
	.so-form__control {
		display: block;
		min-width: 0;
		box-sizing: border-box;
		width: 100%;
		min-height: 3rem;
		padding: var(--so-space-xs) var(--so-space-md);
		border: 1px solid color-mix(in srgb, var(--so-color-text) 66%, transparent);
		border-radius: var(--so-radius-md);
		background-color: var(--so-color-surface);
		color: var(--so-color-text);
		font: inherit;
		line-height: 1.4;
		/* The first wrong field, jumped to, keeps its label in view under the pinned header. */
		scroll-margin-block-start: calc(var(--so-header-offset, 4.5rem) + 3.5rem);
	}
	.so-form__control:where([type='file']) {
		padding: var(--so-space-xs);
	}
	.so-form__control::file-selector-button {
		min-height: 44px;
		max-width: 100%;
		margin-inline-end: var(--so-space-xs);
		padding-inline: var(--so-space-md);
		border: 0;
		border-radius: calc(var(--so-radius-md) - var(--so-space-xs));
		background: var(--so-color-surface-alt);
		color: var(--so-color-text);
		font: inherit;
		cursor: pointer;
	}
	.so-form__control:where(textarea) {
		min-height: 8rem;
		resize: vertical;
	}
	.so-form__control:where([aria-invalid='true']) {
		border-color: var(--so-color-error);
	}
	.so-form__control::placeholder {
		color: var(--so-color-muted);
		opacity: 1;
	}
	.so-form__control:where(:focus-visible) {
		outline: 2px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: 2px;
	}
	.so-form__hint {
		max-inline-size: 27em;
		color: var(--sx-quiet);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
	}
	/* The whole of an answer its closed dropdown cuts short, on the lines under it: the answer itself, so in the
	   field's own ink, where the hint is quiet. */
	.so-form__chosen {
		display: block;
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		overflow-wrap: anywhere;
	}
	.so-form__error {
		display: flex;
		gap: var(--so-space-xs);
		color: var(--sx-error);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-button-weight);
	}
	/* Choices: each answer a whole row to press, so a thumb finds it. */
	.so-form__choices {
		display: grid;
		gap: var(--so-space-xs);
		margin: 0;
		padding: 0;
		border: 0;
		min-width: 0;
	}
	.so-form__option {
		display: flex;
		align-items: center;
		min-height: 44px;
		cursor: pointer;
	}
	/* Keep the mark on the field's start edge. The entire input has a 44px target and the words work too. */
	.so-form__toggle {
		appearance: none;
		display: grid;
		place-items: center;
		flex: none;
		width: 44px;
		height: 44px;
		margin: 0;
		margin-inline-start: calc(0.625rem - 22px);
		padding: 0;
		border: 0;
		background: transparent;
		color: inherit;
		cursor: inherit;
		scroll-margin-block-start: calc(var(--so-header-offset, 4.5rem) + 3.5rem);
	}
	.so-form__toggle::before {
		content: '';
		box-sizing: border-box;
		width: 1.25rem;
		height: 1.25rem;
		border: 1px solid color-mix(in srgb, currentColor 72%, transparent);
		border-radius: min(var(--so-radius-md), 0.3rem);
	}
	.so-form__toggle:where([type='radio'])::before {
		border-radius: var(--so-radius-pill);
	}
	.so-form__toggle:where(:focus-visible) {
		outline: 2px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: calc(0.625rem - 19px);
	}
	.so-form__toggle:where(:checked)::before {
		border-color: currentColor;
		background-color: currentColor;
		mask:
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='3.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12.5l4.5 4.5L19 7.5'/%3E%3C/svg%3E") center / 0.875rem no-repeat,
			linear-gradient(black, black);
		mask-composite: exclude;
	}
	.so-form__toggle:where([type='radio']:checked)::before {
		mask: radial-gradient(circle, transparent 0.2rem, black 0.25rem);
	}
	.so-form__toggle:where([aria-invalid='true'])::before {
		border-color: var(--sx-error, var(--so-color-error));
	}
	@media (forced-colors: active) {
		.so-form__toggle {
			appearance: auto;
			margin-inline-start: 0;
			margin-inline-end: var(--so-space-xs);
			outline-offset: 2px;
		}
		.so-form__toggle::before {
			content: none;
		}
	}

	.so-form__label:where(legend) {
		padding: 0;
		margin-block-end: var(--so-space-xs);
	}

	.so-form__trap {
		display: none;
	}
	/* A short note sits beside a rule. */
	.so-form__note {
		max-inline-size: 28em;
		padding-inline-start: var(--so-space-md);
		border-inline-start: 2px solid var(--so-surface-ink, var(--so-color-brand));
		color: var(--sx-quiet);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
	}
	:is(.so-form__note, .so-form__lead):where(:dir(rtl)) {
		max-inline-size: 22em;
	}
	/* Privacy follows the ways to get in touch, including the alternatives when the form is off. */
	:where(.so-form__form, .so-form__offline) :global(.so-form__privacy) {
		max-inline-size: 27em;
		color: var(--sx-quiet);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
	}
	.so-form__send {
		justify-self: start;
		min-height: 3rem;
	}
	.so-form__send:where([aria-disabled='true']) {
		cursor: progress;
	}
	.so-form__send:where(:disabled) {
		cursor: not-allowed;
	}
	/* A form that cannot send: no fill, the quiet text and a dashed edge in it (3:1 and more on every tone), so it never
	   reads as a live button. The button's own colours are set through its variables, so hovering paints nothing. */
	.so-form__send--off {
		--so-btn-bg: transparent;
		--so-btn-bg-hover: transparent;
		--so-btn-fg: var(--sx-quiet);
		border-color: var(--sx-quiet);
		border-style: dashed;
	}

	/* The notice of a form that cannot send yet: a framed panel above the fields, in the page's own text colour, with
	   the ways to ask instead above its sentence, each a fingertip tall. */
	.so-form__offline {
		display: grid;
		gap: var(--so-space-md);
		padding: var(--so-space-lg);
		border: 1px solid var(--sx-rule);
		border-radius: var(--so-radius-md);
		background-color: var(--sx-panel);
	}
	.so-form__offline:where(.so-form:not(.so-form--layout-default) .so-form__offline) {
		padding: 0;
		border: 0;
	}
	.so-form__offline-text {
		max-width: 27em;
	}
	.so-form__offline-text:where(.so-form__ways + .so-form__offline-text) {
		padding-block-start: var(--so-space-md);
		border-block-start: 1px solid var(--sx-rule);
		color: var(--sx-quiet);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
	}
	/* The number and the address are what the visitor came for, so they take a heading's size. */
	.so-form__ways {
		display: grid;
		row-gap: var(--so-space-xs);
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	/* Reading size on a phone, so a long address needs no break but the one after its @. */
	@media (max-width: 479.98px) {
		.so-form__ways {
			font-size: var(--so-text-body-size);
			line-height: var(--so-text-body-line-height);
		}
	}
	.so-form__way {
		display: flex;
		align-items: center;
		gap: var(--so-space-xs);
		min-height: 2.75rem;
		min-width: 0;
	}
	:global(.so-form__way-icon) {
		flex: none;
		color: var(--so-surface-ink, var(--so-color-brand));
	}
	:global(.so-form__way-link) {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		font-weight: var(--so-text-button-weight);
		overflow-wrap: anywhere;
	}

	/* Questions: what is asked is as large as a section's heading, its choices beneath it in a run. */
	.so-form__asks {
		display: grid;
		gap: var(--so-space-2xl);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.so-form__ask {
		display: grid;
		gap: var(--so-space-xs);
		min-width: 0;
	}
	.so-form__label--ask:where(.so-form--layout-questions *) {
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-wrap: balance;
	}
	.so-form__hint:where(.so-form--layout-questions .so-form__label--ask ~ .so-form__hint) {
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
	}
	.so-form__answers {
		display: flex;
		flex-wrap: wrap;
		gap: var(--so-space-xs) var(--so-space-lg);
		margin: 0;
		padding: 0;
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		list-style: none;
	}
	:where(.so-form__answers) li {
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.so-form__form:where(.so-form--layout-questions *) {
		gap: var(--so-space-xl);
	}
	.so-form__offline:where(.so-form--layout-questions *) {
		margin-block-start: var(--so-space-md);
		padding: 0;
		border: 0;
		background-color: transparent;
	}

	/* What the form says of itself: only a message that has words gets a frame. */
	/* Live regions must stay available to screen readers, even before their first message. */
	.so-form__messages:where(:not(:has(.so-form__status:not(:empty)))) {
		position: absolute;
	}
	.so-form__status {
		max-inline-size: 27em;
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
	}
	.so-form__status--error {
		color: var(--sx-error);
		font-weight: var(--so-text-button-weight);
	}
	.so-form__status:where(:not(:empty)) {
		padding: var(--so-space-md);
		border: 1px solid var(--sx-rule);
		border-radius: var(--so-radius-md);
		background-color: var(--sx-panel);
	}
	.so-form__status--sent:where(:not(:empty)) {
		border-color: var(--so-surface-ink, var(--so-color-brand));
	}
	.so-form__status--error:where(:not(:empty)) {
		border-color: var(--sx-error);
	}

	@media (min-width: 768px) {
		.so-form:where(:not(.so-form--layout-default)) {
			padding-block-start: var(--so-space-section);
		}
	}
	@media (min-width: 1024px) {
		.so-form__inner:where(:not(.so-form--layout-centered) > .so-form__inner) {
			grid-template-columns: calc((100% - var(--so-space-xl)) * var(--form-split) / 12) minmax(0, 1fr);
			column-gap: var(--so-space-xl);
			align-items: start;
		}
		:is(.so-form__intro, .so-form__body):where(:not(.so-form--layout-centered) > .so-form__inner > *) {
			max-width: none;
		}
		:is(.so-form__body, .so-form__intro):where(:only-child) {
			grid-column: 1 / -1;
			width: 100%;
			max-width: 40rem;
			justify-self: center;
		}
		.so-form__intro:where(:not(.so-form--layout-centered) > .so-form__inner > .so-form__intro) {
			position: sticky;
			inset-block-start: calc(var(--so-header-offset, 4.5rem) + var(--so-space-lg));
		}
		.so-form__body:where(.so-form--layout-card .so-form__body) {
			align-self: end;
		}
		.so-form__intro:where(.so-form--layout-card .so-form__intro) {
			padding-block-end: calc(var(--form-hang) + var(--so-space-2xl));
		}
	}
</style>
