<script>
	/**
	 * Contact form: an eyebrow, a heading and supporting copy in a rail at the start, and the form on a white panel at
	 * the end: labelled fields (short answers in pairs), an optional privacy notice and the send button, with the
	 * form's own messages under it. Handover groups the fields in reading order and puts the reply at the end.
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
	 *
	 * Three layouts set it open on the page, for a page that is all form: the fields alone, on the
	 * section's own ground; the same with its choices as tags; and a prompt, asked a line at a time. The fields, their names and their checks are the same in every one.
	 */
	import { flushSync, tick } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { has, isDate } from '../runtime/util.js';
	import { visitorText } from '../runtime/visitor-text.js';
	import { siteAddress } from '../runtime/site-address.js';
	import SoLink from '../runtime/Link.svelte';
	import SoRichText from '../runtime/RichText.svelte';
	import SoTurnstile from '../runtime/Turnstile.svelte';

	let {
		eyebrow = 'Contact',
		heading = 'Send us a message',
		headingLevel = 'h2',
		lead = 'Tell us what you need and we will reply by email.',
		firstHeading = 'Your details',
		secondHeading = 'Your question',
		firstGroupSize = 2,
		replyHeading = 'With us',
		replyText = '',
		contacts = [],
		insteadText = 'You can write to',
		insteadLabel = '',
		insteadLink = null,
		provider = 'endpoint',
		endpoint = '',
		accessKey = '',
		turnstileSiteKey = '',
		formName = 'contact',
		fields,
		submitLabel = '',
		successMessage = '',
		errorMessage = '',
		privacyNotice = [],
		redirect = null,
		pairFields = true,
		fullButton = false,
		variant_tone = 'default',
		variant_layout = 'default',
		so_text,
		so_editing,
		so_oi,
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
	/** Where to write while the form cannot send: its own address, or the first one listed beside the form. */
	const contactShown = (contact) => so_editing || has(contact.value);
	const hasContacts = $derived((contacts ?? []).some(contactShown));
	const first = $derived((contacts ?? []).find((contact) => has(contact.value)));
	const instead = $derived(has(insteadLabel) ? { label: insteadLabel, link: insteadLink } : { label: first?.value, link: first?.link });
	const handover = $derived(variant_layout === 'handover' && showForm);
	const open = $derived(['split', 'page', 'prompt', 'options'].includes(variant_layout));
	// When switching an ordinary form to Handover, its existing supporting copy can introduce the reply.
	const leadAsReply = $derived(handover && has(lead) && !has(replyText) && !hasContacts);
	const hasReply = $derived(handover && (leadAsReply || has(replyText) || hasContacts));
	const introLead = $derived(has(lead) && !leadAsReply);
	const hasIntro = $derived(has(eyebrow) || has(heading) || introLead || (!handover && hasContacts) || (!showForm && has(insteadLabel)));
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
	// Answers a few words long, which sit two to a row beside each other on a wide form.
	const SHORT = ['text', 'email', 'tel', 'url', 'number', 'date', 'time', 'select'];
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
	// A hidden field is sent with the answers and never shown.
	const isHidden = (field) => field?.type === 'hidden';
	const asking = $derived((fields ?? []).some((field) => !isHidden(field)));
	const showForm = $derived(asking || so_editing);
	const unstated = $derived((fields ?? []).some((field) => field.type === 'checkbox' && !has(field.label)));
	// HTML can require one radio button or one checkbox, but not any one of a group of checkboxes.
	const needsScript = $derived(!live && (fields ?? []).some((field) => field.type === 'checkboxes' && field.required));
	const ready = $derived(asking && connected && !ambiguous && !unchoosable && !unstated && !needsScript);
	function fieldLabel(field, i) {
		if (has(field.label)) return field.label;
		const words = text();
		if (field.type === 'choice' || field.type === 'checkboxes' || field.type === 'select') return words.formQuestion.replace('{number}', i + 1);
		const type = { email: words.formTypeEmail, tel: words.formTypePhone, url: words.formTypeUrl, number: words.formTypeNumber, date: words.formTypeDate, time: words.formTypeTime, file: words.formTypeFile };
		return type[field.type] || words.formField.replace('{number}', i + 1);
	}
	// Keep neighbours in pairs, never half a row for an odd field. Hidden values do not count.
	const paired = $derived.by(() => {
		const result = new Set();
		if (!pairFields || handover || variant_layout === 'prompt') return result;
		let waiting = -1;
		(fields ?? []).forEach((field, i) => {
			if (isHidden(field)) return;
			if (!SHORT.includes(field.type)) waiting = -1;
			else if (waiting < 0) waiting = i;
			else {
				result.add(waiting);
				result.add(i);
				waiting = -1;
			}
		});
		return result;
	});
	// Split by visible answers only. Keep every field's original index for validation and drafts.
	const secondStart = $derived.by(() => {
		let count = 0;
		return (fields ?? []).findIndex((field) => !isHidden(field) && ++count > firstGroupSize);
	});

	// The line under the form: why it cannot send yet, or how sending went.
	const notice = $derived.by(() => {
		if (!connected) return text().formNotConnected;
		if (ambiguous) return text().formDuplicateNames;
		if (unchoosable) return text().formNoChoices;
		if (unstated) return text().formConsentUnstated;
		if (needsScript) return text().formNeedsScript;
		if (status === 'sending') return text().formSendingStatus;
		if (status === 'sent') return has(successMessage) ? successMessage : text().formSent;
		return '';
	});
	const noticeKind = $derived(!ready ? 'setup' : status === 'error' ? 'idle' : status);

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

{#snippet required(field)}
	{#if field.required}
		<span class="so-form__required" aria-hidden="true">*</span>
		{#if field.type === 'checkboxes'}<span class="so-visually-hidden">{text().formChooseSome}</span>{/if}
	{/if}
{/snippet}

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
			dir={['tel', 'email', 'url'].includes(field.type) ? 'ltr' : undefined}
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

{#snippet answers(start, end)}
	{#each fields ?? [] as field, i (field.id)}
		{#if i >= start && i < end}
			{#if field.type === 'choice' || field.type === 'checkboxes'}
				<!-- Radio buttons are a radio group, so it can say its answer is missing; a group of checkboxes is a group by
				     its legend. Disabled while a message sends: its answers were already taken. Only a radio button says the
				     group is required: a required checkbox would have to be ticked itself. -->
				<fieldset class="so-form__field so-form__choices" role={field.type === 'choice' ? 'radiogroup' : undefined} aria-required={field.type === 'choice' && field.required ? 'true' : undefined} aria-invalid={problems[i] ? 'true' : undefined} disabled={status === 'sending'}>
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
								aria-describedby={describedBy(field, i)}
								oninput={(event) => edited(i, event)}
							/>
							<span class="so-form__mark" aria-hidden="true"></span>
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
						<span class="so-form__mark" aria-hidden="true"></span>
						<span class={['so-form__option-text', so_o?.label]}>{fieldLabel(field, i)}{@render required(field)}</span>
					</label>
					{@render hint(field, i)}
					{@render fieldError(i)}
				</div>
			{:else}
				<div class={['so-form__field', paired.has(i) && 'so-form__field--short']}>
					<label class={['so-form__label', so_o?.label]} for={uid + '-' + i}>{fieldLabel(field, i)}{@render required(field)}</label>
					<div class="so-form__answer">
						{@render control(field, i)}
						{@render hint(field, i)}
						{@render fieldError(i)}
					</div>
				</div>
			{/if}
		{/if}
	{/each}
{/snippet}

{#snippet delivery()}
	{#if has(privacyNotice)}<SoRichText data-so-text={so_text?.('privacyNotice')} value={privacyNotice} class={['so-form__privacy', so_o?.privacy]} />{/if}
	{#if siteKey}<SoTurnstile bind:this={check} {siteKey} />{/if}
	<!-- While a message sends the button keeps its focus and says so; it cannot send again until the reply. -->
	<div class="so-form__actions">
		<button class={['so-btn', 'so-btn--primary', 'so-form__send', so_o?.submit]} type="submit" disabled={!ready || unchecked} aria-disabled={status === 'sending' ? 'true' : undefined}>
			{status === 'sending' ? text().formSending : has(submitLabel) ? submitLabel : text().formSubmit}
		</button>
	</div>
{/snippet}

{#snippet alternateAddress()}
	<p class="so-form__instead">
		{#if has(insteadText)}<span data-so-text={so_text?.('insteadText')}>{insteadText}</span>{/if}
		<SoLink link={instead.link} appearance={has(instead.link) ? 'link' : 'plain'} dir="auto" class="so-form__instead-link">{instead.label}</SoLink>
	</p>
{/snippet}

{#if showForm || hasContacts || has(insteadLabel)}
<section class={['so-form', 'so-section', `so-form--tone-${variant_tone}`, `so-form--layout-${showForm ? variant_layout : 'default'}`, paired.size && 'so-form--paired', fullButton && 'so-form--full', ((showForm && variant_layout === 'split' && hasIntro) || hasReply) && 'so-form--ends-on-stage', so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
	<div class={['so-form__inner', !hasIntro && 'so-form__inner--bare', so_o?.container]}>
		{#if hasIntro}
			<div class={['so-form__intro', hasReply && has(heading) && introLead && 'so-form__intro--paired', so_o?.intro]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['so-form__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
				<!-- A literal heading names the form at the chosen level. -->
				{#if has(heading)}
					{#if headingLevel === 'h1'}<h1 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h1>
					{:else if headingLevel === 'h3'}<h3 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h3>
					{:else if headingLevel === 'h4'}<h4 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h4>
					{:else if headingLevel === 'h5'}<h5 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h5>
					{:else if headingLevel === 'h6'}<h6 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h6>
					{:else}<h2 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h2>
					{/if}
				{/if}
				{#if introLead}<p data-so-text={so_text?.('lead')} class={['so-form__lead', so_o?.lead]}>{lead}</p>{/if}
				{#if !handover && hasContacts}
					<ul class={['so-form__contacts', so_o?.contacts]}>
						{#each contacts as contact (contact.id)}
							{#if contactShown(contact)}
								<li class={['so-form__contact', so_o?.contactRow, so_oi?.[contact.id]?.contactRow]}>
									<span data-so-text={so_text?.('contacts.label', contact.id)} class="so-form__contact-label">{contact.label}</span>
									<SoLink data-so-text={so_text?.('contacts.value', contact.id)} link={contact.link} appearance="plain" dir="auto" class="so-form__contact-value">{contact.value}</SoLink>
								</li>
							{/if}
						{/each}
					</ul>
				{/if}
				{#if !showForm && has(insteadLabel) && insteadLabel !== first?.value}
					{@render alternateAddress()}
				{/if}
			</div>
		{/if}
		{#if showForm}
			<div class={['so-form__panel', open ? 'so-form__panel--open' : 'so-surface', hasReply && 'so-form__panel--reply', so_o?.panel]}>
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
					aria-label={!has(heading) ? (has(submitLabel) ? submitLabel : text().formSubmit) : undefined}
					aria-busy={status === 'sending'}
					novalidate={live || undefined}
					data-keep-draft
					ondraftsendstate={(event) => (status = event.detail === 'sending' ? 'sending' : 'idle')}
					onsubmit={submit}
				>
					{#if provider === 'netlify'}<input type="hidden" name="form-name" value={netlifyName} />{/if}
					{#if provider === 'web3forms'}<input type="hidden" name="access_key" value={key} />{/if}
					{#if nativeRedirect}<input type="hidden" name="redirect" value={nativeRedirect} />{/if}
					{#if handover}
						<fieldset class={['so-form__group', so_o?.firstGroup]}>
							{#if has(firstHeading)}<legend class={['so-form__step', so_o?.step]} data-so-text={so_text?.('firstHeading')}>{firstHeading}</legend>{/if}
							{@render answers(0, secondStart < 0 ? fields?.length : secondStart)}
						</fieldset>
						{#if secondStart >= 0}
							<fieldset class={['so-form__group', so_o?.secondGroup]}>
								{#if has(secondHeading)}<legend class={['so-form__step', so_o?.step]} data-so-text={so_text?.('secondHeading')}>{secondHeading}</legend>{/if}
								{@render answers(secondStart, fields.length)}
							</fieldset>
						{/if}
					{:else}
						{@render answers(0, fields?.length)}
					{/if}
					<!-- The spam trap: hidden from people and their screen readers, filled in by bots. Web3Forms' is a checkbox, which
					     is only sent when ticked. -->
					<div class="so-form__trap so-visually-hidden" aria-hidden="true" inert>
						{#if provider === 'web3forms'}
							<input class="so-form__bait" type="checkbox" name={honeypot} tabindex="-1" autocomplete="off" />
						{:else}
							<label>{text().formHoneypot} <input class="so-form__bait" type="text" name={honeypot} tabindex="-1" autocomplete="off" /></label>
						{/if}
					</div>
					{#if handover}
						<div class="so-form__handoff">{@render delivery()}</div>
					{:else}
						{@render delivery()}
					{/if}
				</form>
				<!-- Live regions stay in the page, outside the busy form, so their changes are announced: why the form cannot send
				     yet or how sending goes, and an error. Empty, they show nothing. -->
				<div class={['so-form__messages', !ready && 'so-form__messages--setup']}>
					<p class={['so-form__status', `so-form__status--${noticeKind}`]} role="status">{notice}</p>
					{#if !connected && has(instead.label) && (!handover || has(insteadLabel))}
						{@render alternateAddress()}
					{/if}
					<p class="so-form__status so-form__status--error" role="alert">{#if status === 'error'}{has(errorMessage) ? errorMessage : text().formFailed}{/if}</p>
				</div>
				{#if hasReply}
					<div class={['so-form__reply', so_o?.reply]}>
						{#if has(replyHeading)}<p class={['so-form__step', so_o?.step]} data-so-text={so_text?.('replyHeading')}>{replyHeading}</p>{/if}
						{#if leadAsReply}
							<p class={['so-form__promise', so_o?.promise]} data-so-text={so_text?.('lead')}>{lead}</p>
						{:else if has(replyText)}
							<p class={['so-form__promise', so_o?.promise]} data-so-text={so_text?.('replyText')}>{replyText}</p>
						{/if}
						<!-- Written out again, since Studio finds a list's items only where the list itself stands. -->
						{#if hasContacts}
							<ul class={['so-form__contacts', so_o?.contacts]}>
								{#each contacts as contact (contact.id)}
									{#if contactShown(contact)}
										<li class={['so-form__contact', so_o?.contactRow, so_oi?.[contact.id]?.contactRow]}>
											<span data-so-text={so_text?.('contacts.label', contact.id)} class="so-form__contact-label">{contact.label}</span>
											<SoLink data-so-text={so_text?.('contacts.value', contact.id)} link={contact.link} appearance="plain" dir="auto" class="so-form__contact-value">{contact.value}</SoLink>
										</li>
									{/if}
								{/each}
							</ul>
						{/if}
					</div>
				{/if}
			</div>
		{/if}
	</div>
</section>
{/if}

<style>
	/*
	 * The band sets the colours of an open form. A form with a panel uses its own surface instead.
	 * Inputs and rows of choices stay on that surface, apart from tags and the terminal prompt.
	 */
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
	}
	.so-form {
		overflow-wrap: anywhere;
		align-content: center;
		padding-block: var(--so-space-section);
	}
	.so-form__inner {
		--form-split: 6;
		grid-template-columns: minmax(0, 1fr);
		display: grid;
		gap: var(--so-space-2xl);
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}

	/* The rail: a mono eyebrow, the heading and the lead hang together at the start. */
	.so-form__intro {
		display: grid;
		align-content: start;
		justify-items: start;
		gap: var(--so-space-xs);
	}
	.so-form__eyebrow {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
		color: var(--so-color-muted);
	}
	:where(.so-form--tone-inverse) .so-form__eyebrow {
		color: var(--so-color-accent);
	}
	.so-form__heading {
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-transform: var(--so-text-h2-transform);
		max-width: 16em;
	}
	.so-form__lead {
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-lead-weight);
		letter-spacing: var(--so-text-lead-tracking);
		color: var(--so-color-muted);
		max-width: 28em;
	}
	:where(.so-form--tone-inverse) .so-form__lead {
		color: color-mix(in srgb, var(--so-color-on-inverse) 74%, var(--so-color-inverse));
	}

	/* The panel: one white surface for the whole form, on its hairline. */
	.so-form__panel {
		--form-work: 8;
		--form-ink: var(--so-color-text);
		--form-quiet: var(--so-color-muted);
		--form-pointer: var(--so-color-brand);
		align-content: center;
		--form-edge: color-mix(in srgb, var(--so-color-muted) 86%, var(--so-color-border));
		min-width: 0;
		padding: var(--so-space-md);
		border: var(--so-border-default);
		border-radius: var(--so-radius-lg);
		background-color: var(--so-color-surface);
		color: var(--so-color-text);
	}
	.so-form__answer {
		min-width: 0;
	}
	.so-form__panel:where(.so-form--paired *) {
		container-type: inline-size;
	}
	.so-form__form {
		--form-first: 8;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-lg) var(--so-space-md);
	}
	/* Everything spans the form's width unless it is a short answer on a wide form. */
	:where(.so-form__form) > :global(*) {
		grid-column: 1 / -1;
	}
	.so-form__field {
		display: block;
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}

	.so-form__label {
		max-width: 100%;
		display: block;
		margin-block-end: var(--so-space-xs);
		padding: 0;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-small-tracking);
		color: var(--so-color-text);
	}
	.so-form__required {
		margin-inline-start: var(--so-space-2xs);
		color: var(--so-color-muted);
	}

	/* Fields: strong edge, white fill, 10px corners, a ring that cannot be missed. */
	.so-form__control {
		/* Moved to from below, a field stops far enough under the site's header to keep its label in view. */
		scroll-margin-block-start: calc(var(--so-header-offset, 4.5rem) + 3.5rem);
		display: block;
		width: 100%;
		min-width: 0;
		min-height: 3rem;
		margin: 0;
		padding: var(--so-space-xs) var(--so-space-md);
		border: 1px solid var(--form-edge);
		border-radius: var(--so-radius-md);
		background-color: var(--so-color-surface);
		color: var(--so-color-text);
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: 1.4;
		font-weight: var(--so-text-body-weight);
		letter-spacing: var(--so-text-body-tracking);
		box-shadow: var(--so-shadow-sm);
		transition: border-color 150ms cubic-bezier(0.2, 0, 0, 1), box-shadow 150ms cubic-bezier(0.2, 0, 0, 1);
	}
	/* The browser draws its own parts of a field for a light page. Autofill keeps the field's own fill and ink, and the
	   calendar and clock buttons are drawn in that ink, so both hold in a dark look. */
	.so-form__control:where(:autofill) {
		-webkit-text-fill-color: var(--so-color-text);
		box-shadow: inset 0 0 0 100vmax color-mix(in srgb, var(--so-color-brand) 6%, var(--so-color-surface));
	}
	.so-form__control::-webkit-calendar-picker-indicator {
		background: currentColor;
		mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M8 2v4M16 2v4M3 10h18'/%3E%3Cpath d='M3 4h18v18H3z'/%3E%3C/svg%3E") center / 1.125em no-repeat;
		forced-color-adjust: none;
		cursor: pointer;
	}
	.so-form__control:where([type='time'])::-webkit-calendar-picker-indicator {
		mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='12' cy='12' r='10'/%3E%3Cpath d='M12 6v6l4 2'/%3E%3C/svg%3E");
	}
	.so-form__control::placeholder {
		color: var(--so-color-muted);
	}
	.so-form__control:where(textarea) {
		padding-block: var(--so-space-md);
		min-height: 9rem;
		resize: vertical;
	}
	.so-form__control:where(:focus-visible, :focus) {
		outline: 2px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: 1px;
		border-color: var(--so-color-focus);
	}
	.so-form__control:where([aria-invalid='true']) {
		border-color: var(--so-color-error);
	}
	.so-form__control:where([readonly], :disabled) {
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-muted);
		cursor: progress;
	}
	/* The dropdown's own arrow is hidden; a drawn chevron sits at the end, clear of clicks. */
	.so-form__select {
		position: relative;
		display: block;
	}
	.so-form__select::after {
		content: '';
		position: absolute;
		inset-inline-end: var(--so-space-md);
		inset-block-start: 50%;
		width: 0.5rem;
		height: 0.5rem;
		border-inline-end: 2px solid var(--so-color-muted);
		border-block-end: 2px solid var(--so-color-muted);
		transform: translateY(-70%) rotate(45deg);
		pointer-events: none;
	}
	.so-form__control:where(select) {
		appearance: none;
		padding-inline-end: calc(2 * var(--so-space-lg));
		cursor: pointer;
	}
	.so-form__control:where([type='file']) {
		padding: var(--so-space-2xs);
		cursor: pointer;
	}
	.so-form__control:where([type='file'])::file-selector-button {
		margin-inline-end: var(--so-space-xs);
		padding: var(--so-space-xs) var(--so-space-xs);
		border: 1px solid var(--form-edge);
		border-radius: var(--so-radius-md);
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-text);
		font: inherit;
		font-weight: var(--so-text-h3-weight);
		cursor: pointer;
	}

	/* Choices: one joined list, each answer a full-width row; the one picked takes the brand edge. */
	.so-form__choices {
		display: block;
		min-width: 0;
	}
	/* The native input is as large as its label. The visible mark is separate, so the entire
	   option can show focus without shrinking the target to the width of the mark. */
	.so-form__option {
		display: flex;
		position: relative;
		align-items: center;
		max-width: 100%;
		gap: var(--so-space-xs);
		min-height: max(3rem, 46px);
		cursor: pointer;
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: 1.4;
		letter-spacing: var(--so-text-body-tracking);
	}
	:where(.so-form__choices) .so-form__option {
		padding: var(--so-space-xs) var(--so-space-md);
		border: 1px solid var(--so-color-border);
		background-color: var(--so-color-surface);
		color: var(--so-color-text);
	}
	:where(.so-form__choices) .so-form__option:where(:not(:first-of-type)) {
		margin-block-start: -1px;
	}
	:where(.so-form__choices) .so-form__option:where(:first-of-type) {
		border-start-start-radius: var(--so-radius-md);
		border-start-end-radius: var(--so-radius-md);
	}
	:where(.so-form__choices) .so-form__option:where(:last-of-type) {
		border-end-start-radius: var(--so-radius-md);
		border-end-end-radius: var(--so-radius-md);
	}
	:where(.so-form__choices) .so-form__option:where(:has(:checked)) {
		z-index: 1;
		border-color: var(--so-color-brand);
		background-color: color-mix(in srgb, var(--so-color-brand) 6%, var(--so-color-surface));
	}
	:where(.so-form__choices[aria-invalid='true']) .so-form__option {
		border-color: var(--so-color-error);
	}
	.so-form__bait {
		width: 0;
		height: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}
	.so-form__toggle {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: inherit;
		scroll-margin-block-start: calc(var(--so-header-offset, 4.5rem) + 3.5rem);
	}
	.so-form__option:where(:has(:disabled)) {
		cursor: progress;
	}
	.so-form__option:where(:has(:focus-visible)) {
		z-index: 2;
		outline: 2px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: 2px;
	}
	.so-form__mark {
		flex: none;
		width: 1.25rem;
		height: 1.25rem;
		border: 1px solid var(--so-color-muted);
		border-radius: min(var(--so-radius-md), 0.375rem);
		background: var(--so-color-surface);
		cursor: inherit;
	}
	.so-form__mark:where([type='radio'] + *) {
		border-radius: var(--so-radius-pill);
	}
	.so-form__mark:where(:checked + *) {
		border-color: var(--so-color-brand);
		background: var(--so-color-brand);
	}
	/* A consent box can sit directly on the stage, even when the stage is the brand colour. */
	:where(.so-form__field:not(.so-form__choices)) .so-form__mark:where(:checked + *) {
		border-color: var(--form-pointer);
	}
	.so-form__mark:where([type='checkbox']:checked + *)::before {
		content: '';
		display: block;
		height: 100%;
		background: var(--so-color-on-brand);
		mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3.75 8.25 6.75 11.25 12.25 5'/%3E%3C/svg%3E") center / contain no-repeat;
	}
	/* The chosen radio button: a dot, with the field's own fill ringing it. */
	.so-form__mark:where([type='radio']:checked + *) {
		background: radial-gradient(circle, var(--so-color-brand) 0 42%, var(--so-color-surface) 46%);
	}
	.so-form__mark:where([aria-invalid='true']:not(:checked) + *, .so-form__choices[aria-invalid='true'] *) {
		border-color: var(--so-color-error);
	}
	@media (forced-colors: active) {
		.so-form__mark {
			forced-color-adjust: none;
			background: Canvas;
			border-color: CanvasText;
		}
		.so-form__mark:where(:checked + *) {
			background: Highlight;
			border-color: Highlight;
		}
		.so-form__mark:where([type='checkbox']:checked + *)::before {
			background: HighlightText;
		}
		.so-form__mark:where([type='radio']:checked + *) {
			background: radial-gradient(circle, Highlight 0 42%, Canvas 46%);
		}
	}
	/* The neighbouring rows share a one-pixel edge. Keep focus inside the light row.
	   Tags and standalone boxes instead take their outline on the surrounding band. */
	:where(.so-form:not(.so-form--layout-options) .so-form__choices) .so-form__option:where(:has(:focus-visible)) {
		outline-color: var(--so-color-focus);
		outline-offset: -4px;
	}
	.so-form__option-text {
		min-width: 0;
	}

	.so-form__hint,
	.so-form__error {
		margin-block-start: var(--so-space-2xs);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
	}
	/* The whole of an answer its closed dropdown cuts short, on the lines under it: the answer itself, so in the
	   field's own ink, where the hint is quiet. */
	.so-form__chosen {
		display: block;
		margin-block-start: var(--so-space-2xs);
		letter-spacing: var(--so-text-small-tracking);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		overflow-wrap: anywhere;
	}
	.so-form__error {
		display: flex;
		align-items: baseline;
		gap: var(--so-space-xs);
		font-weight: var(--so-text-h3-weight);
		color: var(--so-color-error);
	}
	/* The bang says "error" without colour: a filled round mark, level with the first line. */
	.so-form__error::before {
		content: '!';
		flex: none;
		display: inline-grid;
		place-items: center;
		width: 1.15em;
		height: 1.15em;
		border-radius: var(--so-radius-md);
		background-color: var(--so-color-error);
		color: var(--so-color-surface);
		font-size: 0.85em;
		line-height: 1;
		transform: translateY(0.15em);
	}

	:where(.so-form__form) :global(.so-form__privacy) {
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
		max-width: 42em;
	}
	.so-form__actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--so-space-md);
	}
	.so-form__send {
		overflow-wrap: anywhere;
		max-width: 100%;
		min-height: 3rem;
	}
	.so-form__send:where(:disabled, [aria-disabled='true']) {
		cursor: not-allowed;
		box-shadow: none;
	}
	.so-form__send:where(:disabled) {
		--so-btn-bg-hover: var(--so-btn-bg);
		--so-btn-bg: var(--so-color-surface-alt);
		--so-btn-fg: var(--so-color-muted);
		border-color: var(--so-color-border);
	}
	.so-form__send:where([aria-disabled='true']) {
		cursor: progress;
	}

	/* Messages: empty ones take no room; the live regions stay in the page for screen readers. */
	.so-form__status {
		margin: 0;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
	}
	.so-form__status:where(:not(:empty)) {
		margin-block-start: var(--so-space-md);
		padding: var(--so-space-xs) var(--so-space-md);
		border: 1px solid var(--so-color-border);
		border-radius: var(--so-radius-md);
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-text);
	}
	.so-form__status--sent:where(:not(:empty)) {
		border-color: color-mix(in srgb, var(--so-color-brand) 45%, var(--so-color-border));
		background-color: color-mix(in srgb, var(--so-color-brand) 7%, var(--so-color-surface));
		font-weight: var(--so-text-h3-weight);
	}
	.so-form__status--error:where(:not(:empty)) {
		border-color: color-mix(in srgb, var(--so-color-error) 50%, var(--so-color-border));
		background-color: color-mix(in srgb, var(--so-color-error) 6%, var(--so-color-surface));
		color: var(--so-color-error);
		font-weight: var(--so-text-h3-weight);
	}

	@media (min-width: 768px) {
		.so-form__panel {
			padding: var(--so-space-lg);
		}
		.so-form__send {
			min-width: min(100%, 12rem);
		}
	}
	/* Each pair shares a label row, even with long labels and hints. Measure the actual column
	   after the editor has moved the divider, instead of assuming a wide page means a wide form. */
	@container (min-width: 30rem) {
		.so-form__form:where(.so-form--paired *) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.so-form__field--short {
			display: grid;
			grid-column: auto;
			grid-row: span 2;
			grid-template-rows: subgrid;
			row-gap: 0;
		}
		:where(.so-form__field--short) .so-form__label {
			align-self: end;
		}
	}
	.so-form__send:where(.so-form--full *) {
		width: 100%;
	}
	@media (min-width: 1024px) {
		.so-form__inner {
			--form-columns: max(2, var(--so-grid-columns));
			--form-span: round(max(1, min(var(--form-columns) - 1, var(--form-columns) * var(--form-split) / 12)), 1);
			grid-template-columns: repeat(var(--form-columns), minmax(0, 1fr));
			column-gap: var(--so-grid-gutter);
			align-items: start;
		}
		.so-form__intro {
			grid-column: 1 / span var(--form-span);
			/* Keep the last track clear inside the rail while it has at least four. The divider stays on the gutter. */
			--form-inset: clamp(0, var(--form-span) - 3, 1);
			padding-inline-end: calc((100% + var(--so-grid-gutter)) * var(--form-inset) / var(--form-span));
		}
		.so-form__panel {
			grid-column: calc(var(--form-span) + 1) / -1;
		}
		/* No rail: the panel takes the reading width, at the start. */
		.so-form__inner--bare {
			grid-template-columns: minmax(0, var(--so-container-reading));
		}
		.so-form__panel:where(.so-form__inner--bare *),
		.so-form__intro:where(:only-child) {
			grid-column: 1 / -1;
		}
	}
	@media (max-width: 767.98px) {
		.so-form__send {
			width: 100%;
		}
	}

	/* Product stage: the section opens a page on the theme's stage colour. */
	:where(.so-form--tone-stage) {
		background-color: var(--so-color-stage, var(--so-color-brand));
		background-image: repeating-radial-gradient(
			circle at 10% 115%,
			transparent 0 calc(var(--so-space-stage-ring, 72px) - 1.5px),
			var(--so-color-stage-line, transparent) calc(var(--so-space-stage-ring, 72px) - 1px) var(--so-space-stage-ring, 72px)
		);
		color: var(--so-color-on-stage, var(--so-color-on-brand));
		--so-surface-ink: var(--so-color-stage-action, var(--so-color-on-brand));
		--so-surface-ink-text: var(--so-color-on-stage-action, var(--so-color-brand-strong));
		--so-surface-ink-hover: color-mix(in srgb, var(--so-color-stage-action, var(--so-color-on-brand)) 88%, var(--so-color-stage, var(--so-color-brand)));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 60%, transparent);
	}
	.so-form__eyebrow:where(.so-form--tone-stage *), .so-form__lead:where(.so-form--tone-stage *) {
		color: color-mix(in srgb, var(--so-color-on-stage, var(--so-color-on-brand)) 84%, var(--so-color-stage, var(--so-color-brand)));
	}
	/* Opening a page, the heading is the page's title, at the size every other page's title takes. */
	.so-form__heading:where(h1) {
		font-family: var(--so-text-h1-family);
		font-size: var(--so-text-h1-size);
		line-height: var(--so-text-h1-line-height);
		font-weight: var(--so-text-h1-weight);
		letter-spacing: var(--so-text-h1-tracking);
	}
	.so-form__heading:where(h1):where(.so-form--tone-stage *, .so-form--layout-split *, .so-form--layout-centered *) {
		font-size: var(--so-text-display-size);
		line-height: var(--so-text-display-line-height);
		letter-spacing: var(--so-text-display-tracking);
	}
	.so-form__panel:where(.so-form--tone-stage *) {
		border-color: transparent;
		border-radius: var(--so-radius-lg);
		box-shadow: var(--so-shadow-frame, var(--so-shadow-lg));
	}

	/* Addresses under the words: a ruled list, the label small over the value. */
	.so-form__contacts {
		display: grid;
		justify-self: stretch;
		margin-block-start: var(--so-space-lg);
		border-block-start: 1px solid color-mix(in srgb, currentColor 30%, transparent);
	}
	.so-form__contact {
		display: grid;
		gap: var(--so-space-2xs);
		padding-block: var(--so-space-md);
		border-block-end: 1px solid color-mix(in srgb, currentColor 30%, transparent);
	}
	.so-form__contact-label {
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-color-muted);
	}
	.so-form__contact-label:where(.so-form--tone-inverse *) {
		color: color-mix(in srgb, var(--so-color-on-inverse) 74%, var(--so-color-inverse));
	}
	.so-form__contact-label:where(.so-form--tone-stage *, .so-form--layout-split *) {
		color: color-mix(in srgb, var(--so-color-on-stage, var(--so-color-on-brand)) 84%, var(--so-color-stage, var(--so-color-brand)));
	}
	:where(.so-form__contact) :global(.so-form__contact-value) {
		justify-self: start;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
		color: inherit;
		overflow-wrap: anywhere;
	}
	/* A linked address is a 44px target: it pads out and the neighbours' spacing takes it back. */
	:where(.so-form__contact) :global(a.so-form__contact-value) {
		padding-block: var(--so-space-xs);
		margin-block: calc(var(--so-space-xs) * -1);
	}
	@media (hover: hover) {
		:where(.so-form__contact) :global(a.so-form__contact-value):where(:hover) {
			text-decoration: underline;
			text-underline-offset: 0.2em;
		}
	}

	/* Split: the form open on the page at the start, the words on the stage at the end, out to the page's edge. On a
	   phone the words' stage sits across the top. */
	.so-form:where(.so-form--layout-split) {
		overflow: clip;
	}
	.so-form__intro:where(.so-form--layout-split *) {
		--so-surface-ink: var(--so-color-stage-action, var(--so-color-on-brand));
		--so-surface-ink-text: var(--so-color-on-stage-action, var(--so-color-brand-strong));
		--so-surface-ink-hover: color-mix(in srgb, var(--so-color-stage-action, var(--so-color-on-brand)) 88%, var(--so-color-stage, var(--so-color-brand)));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 60%, transparent);
		position: relative;
		isolation: isolate;
		color: var(--so-color-on-stage, var(--so-color-on-brand));
	}
	.so-form__intro:where(.so-form--layout-split *)::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset-block: -100vh calc(var(--so-space-lg) * -1);
		inset-inline: -100vw;
		background-color: var(--so-color-stage, var(--so-color-brand));
		background-image: repeating-radial-gradient(
			circle at 70% 100%,
			transparent 0 calc(var(--so-space-stage-ring, 72px) - 1.5px),
			var(--so-color-stage-line, transparent) calc(var(--so-space-stage-ring, 72px) - 1px) var(--so-space-stage-ring, 72px)
		);
	}
	.so-form__intro:where(.so-form--tone-stage.so-form--layout-split *)::before {
		content: none;
	}
	.so-form__lead:where(.so-form--layout-split *),
	.so-form__eyebrow:where(.so-form--layout-split *) {
		color: color-mix(in srgb, var(--so-color-on-stage, var(--so-color-on-brand)) 84%, var(--so-color-stage, var(--so-color-brand)));
	}
	.so-form__panel:where(.so-form--layout-split *) {
		padding: var(--so-space-md) 0 0;
	}
	@media (min-width: 1024px) {
		.so-form__intro:where(.so-form--layout-split *) {
			align-self: stretch;
			grid-column: calc(var(--form-columns) - var(--form-span) + 1) / -1;
			grid-row: 1;
			padding-inline: var(--so-space-2xl) 0;
		}
		.so-form__intro:where(.so-form--layout-split *)::before {
			inset-block: -100vh;
			inset-inline: 0 -100vw;
		}
		.so-form__panel:where(.so-form--layout-split :not(.so-form__inner--bare) > .so-form__panel) {
			grid-column: 1 / calc(var(--form-columns) - var(--form-span) + 1);
			grid-row: 1;
			padding-block: 0;
			padding-inline: 0 var(--so-space-2xl);
		}
	}

	/* Centred: the words over the form, one column down the middle. */
	.so-form__inner:where(.so-form--layout-centered *) {
		grid-template-columns: minmax(0, 1fr);
		max-width: calc(46rem + 2 * var(--so-container-gutter));
		row-gap: var(--so-space-lg);
	}
	.so-form__intro:where(.so-form--layout-centered *) {
		grid-column: 1;
		justify-items: center;
		padding-inline: 0;
		text-align: center;
	}
	.so-form__panel:where(.so-form--layout-centered *) {
		grid-column: 1;
		padding: var(--so-space-lg);
		border-radius: var(--so-radius-lg);
	}
	.so-form__contacts:where(.so-form--layout-centered *) {
		grid-template-columns: repeat(auto-fit, minmax(min(16rem, 100%), 1fr));
		margin-block-start: var(--so-space-md);
		border: 0;
	}
	.so-form__contact:where(.so-form--layout-centered *) {
		justify-items: center;
		padding-block: var(--so-space-xs);
		border: 0;
	}
	:where(.so-form--layout-centered .so-form__contact) :global(.so-form__contact-value) {
		justify-self: center;
	}
	@media (min-width: 768px) {
		.so-form__panel:where(.so-form--layout-centered *) {
			padding: var(--so-space-lg);
		}
	}

	/* Not connected yet: said quietly under the button, with the address to use meanwhile on the line after it. */
	.so-form__messages:where(.so-form__messages--setup) {
		gap: 0;
		margin-block-start: var(--so-space-md);
	}
	.so-form__status:where(.so-form__messages--setup *):where(:not(:empty)) {
		margin: 0;
		padding: 0;
		border: 0;
		background: none;
	}
	.so-form__instead {
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		overflow-wrap: anywhere;
	}
	/* The alternative address remains easy to tap as it wraps. */
	:where(.so-form__instead) :global(.so-form__instead-link) {
		display: inline-flex;
		align-items: center;
		max-width: 100%;
		min-height: 44px;
	}
	:where(.so-form__contact) :global(a.so-form__contact-value) {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}

	/* Three ways to set the form open on the page, with no panel round it, its words above it. The panel's own surface is
	   the section's, so on the stage its labels, notes and button take the stage's inks. */
	.so-form:where(.so-form--layout-page, .so-form--layout-options, .so-form--layout-prompt) {
		padding-block: var(--so-space-2xl) var(--so-space-section);
	}
	.so-form__inner:where(.so-form--layout-page *, .so-form--layout-options *, .so-form--layout-prompt *) {
		grid-template-columns: minmax(0, 1fr);
		row-gap: var(--so-space-lg);
	}
	.so-form__intro:where(.so-form--layout-page *, .so-form--layout-options *, .so-form--layout-prompt *) {
		grid-column: 1;
		padding-inline: 0;
	}
	.so-form__heading:where(h1):where(.so-form--layout-page *, .so-form--layout-options *, .so-form--layout-prompt *) {
		max-width: none;
		font-size: var(--so-text-display-size);
		line-height: var(--so-text-display-line-height);
		letter-spacing: var(--so-text-display-tracking);
	}
	.so-form__panel:where(.so-form--layout-page *, .so-form--layout-options *, .so-form--layout-prompt *) {
		grid-column: 1;
		padding: 0;
	}
	.so-form__panel--open {
		border: 0;
		border-radius: 0;
		background: none;
		box-shadow: none;
		color: inherit;
	}
	.so-form__panel--open:where(.so-form--tone-stage *) {
		--form-ink: var(--so-color-on-stage, var(--so-color-on-brand));
		--form-quiet: color-mix(in srgb, var(--form-ink) 84%, var(--so-color-stage, var(--so-color-brand)));
		--form-pointer: var(--form-ink);
		--form-edge: var(--form-ink);
	}
	.so-form__panel--open:where(.so-form--tone-inverse *) {
		--form-ink: var(--so-color-on-inverse);
		--form-quiet: color-mix(in srgb, var(--form-ink) 74%, var(--so-color-inverse));
		--form-pointer: var(--form-ink);
		--form-edge: var(--form-ink);
	}
	.so-form__label:where(.so-form__panel--open *),
	.so-form__required:where(.so-form__panel--open *) {
		color: var(--form-ink);
	}
	.so-form__error:where(:is(.so-form--tone-stage, .so-form--tone-inverse) .so-form__panel--open *) {
		padding: var(--so-space-2xs) var(--so-space-xs);
		border-radius: var(--so-radius-md);
		background-color: var(--so-color-surface);
	}
	.so-form__hint,
	.so-form__instead,
	.so-form__status:where(.so-form__messages--setup *):where(:not(:empty)),
	:where(.so-form__form) :global(.so-form__privacy) {
		color: var(--form-quiet);
	}
	.so-form__contacts:where(.so-form--layout-page *, .so-form--layout-options *, .so-form--layout-prompt *) {
		display: flex;
		flex-wrap: wrap;
		gap: var(--so-space-xs) var(--so-space-2xl);
		margin-block-start: 0;
		border: 0;
	}
	.so-form__contact:where(.so-form--layout-page *, .so-form--layout-options *, .so-form--layout-prompt *) {
		gap: 0;
		padding: 0;
		border: 0;
	}

	/* Open on the page: the fields alone on the section's own ground, each with a strong edge. */
	.so-form__control:where(.so-form--layout-page *) {
		border-color: var(--so-color-text);
		box-shadow: none;
	}

	/* Choices as tags, the way an app offers them: each as wide as its words, and filled once it is chosen. */
	.so-form__choices:where(.so-form--layout-options *) {
		display: flex;
		flex-wrap: wrap;
		gap: var(--so-space-xs);
	}
	:where(.so-form__choices:where(.so-form--layout-options *)) .so-form__label {
		flex: 0 0 100%;
	}
	:where(.so-form__choices:where(.so-form--layout-options *)) :is(.so-form__hint, .so-form__error) {
		flex: 0 0 100%;
		margin-block-start: 0;
	}
	:where(.so-form__choices:where(.so-form--layout-options *)) .so-form__option {
		min-height: 3rem;
		margin-block-start: 0;
		padding: var(--so-space-xs) var(--so-space-md);
		border: 1px solid var(--form-edge);
		border-radius: var(--so-radius-lg);
		background-color: transparent;
		color: var(--form-ink);
	}
	:where(.so-form__choices:where(.so-form--layout-options *)) .so-form__option:where(:has(:checked)) {
		border-color: var(--so-color-surface);
		background-color: var(--so-color-surface);
		box-shadow: 0 0 0 1px var(--form-edge);
		color: var(--so-color-text);
	}

	/* Asked a line at a time, as a terminal asks: the question at the start, the answer typed after it. */
	.so-form__form:where(.so-form--layout-prompt *) {
		grid-template-columns: minmax(0, 1fr);
		gap: 0;
	}
	.so-form__field:where(.so-form--layout-prompt *) {
		display: grid;
		grid-column: 1 / -1;
		column-gap: var(--so-space-lg);
		padding-block: var(--so-space-md);
		border-block-end: 1px solid var(--form-edge);
	}
	:where(.so-form__field:where(.so-form--layout-prompt *)) .so-form__label {
		margin: 0;
		font-family: var(--so-font-mono, ui-monospace, monospace);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
	}
	:where(.so-form__field:where(.so-form--layout-prompt *)) .so-form__label::before {
		content: '? ' / '';
		color: var(--form-pointer);
	}
	.so-form__control:where(.so-form--layout-prompt *) {
		min-height: 3.25rem;
		padding-inline: var(--so-space-xs);
		border-color: transparent;
		border-radius: 0;
		background: none;
		box-shadow: none;
		font-family: var(--so-font-mono, ui-monospace, monospace);
		font-size: var(--so-text-lead-size);
		color: var(--form-pointer);
	}
	.so-form__control:where(.so-form--layout-prompt *)::placeholder {
		color: var(--form-quiet);
	}
	.so-form__select:where(.so-form--layout-prompt *)::after {
		border-color: var(--form-quiet);
	}
	.so-form__control:where(.so-form--layout-prompt *):where(select) {
		padding-inline-end: calc(2 * var(--so-space-lg));
	}
	:where(.so-form__control:where(.so-form--layout-prompt *)) :is(option) {
		background: var(--so-color-surface);
		color: var(--so-color-text);
	}
	:where(.so-form--layout-prompt .so-form__form) :global(.so-form__privacy),
	.so-form__actions:where(.so-form--layout-prompt *) {
		margin-block-start: var(--so-space-lg);
	}
	.so-form__choices:where(.so-form--layout-prompt *) {
		display: block;
	}
	:where(.so-form__choices:where(.so-form--layout-prompt *)) .so-form__label {
		margin-block-end: var(--so-space-xs);
	}
	/* Whatever edge a layout draws, the field being answered and the one that is wrong keep theirs. */
	.so-form__control:where(.so-form--layout-page *, .so-form--layout-options *, .so-form--layout-prompt *):where(:focus-visible, :focus) {
		border-color: var(--so-color-focus);
	}
	.so-form__control:where(.so-form--layout-page *, .so-form--layout-options *, .so-form--layout-prompt *):where([aria-invalid='true']) {
		border-color: var(--so-color-error);
	}
	@media (min-width: 768px) {
		.so-form__field:where(.so-form--layout-prompt *) {
			grid-template-columns: minmax(0, 14rem) minmax(0, 1fr);
			align-items: baseline;
		}
		.so-form__field:where(.so-form--layout-prompt :has(> .so-form__option)) {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (min-width: 1024px) {
		.so-form__contacts:where(.so-form--layout-page *, .so-form--layout-options *, .so-form--layout-prompt *) {
			margin-block-start: var(--so-space-xs);
		}
	}

	/* Handover. The question and sender share the page. Only the recipient takes the stage. */
	.so-form:where(.so-form--layout-handover) {
		overflow: clip;
	}
	:where(.so-form--layout-handover) .so-form__inner {
		--form-gap: var(--so-space-lg);
		grid-template-columns: minmax(0, 1fr);
	}
	:where(.so-form--layout-handover) .so-form__intro {
		grid-column: 1;
		padding-inline: 0;
		min-inline-size: 0;
	}
	:where(.so-form--layout-handover) .so-form__heading:where(h1) {
		font-family: var(--so-text-display-family);
		font-size: var(--so-text-display-size);
		font-weight: var(--so-text-display-weight);
		line-height: var(--so-text-display-line-height);
		letter-spacing: var(--so-text-display-tracking);
		text-transform: var(--so-text-display-transform);
	}
	:where(.so-form--layout-handover) .so-form__panel {
		--form-edge: var(--so-color-muted);
		--form-path: var(--so-space-lg);
		position: relative;
		display: grid;
		grid-column: 1;
		grid-template-columns: minmax(0, 1fr);
		padding: 0;
		border: 0;
		border-radius: 0;
	}
	:where(.so-form--layout-handover.so-form--tone-default) .so-form__panel {
		background: var(--so-color-background);
	}
	:where(.so-form--layout-handover.so-form--tone-muted) .so-form__panel {
		background: var(--so-color-surface-alt);
	}
	:where(.so-form--layout-handover:is(.so-form--tone-inverse, .so-form--tone-stage)) .so-form__panel {
		padding: var(--so-space-lg);
	}
	:where(.so-form--layout-handover) .so-form__form {
		min-inline-size: 0;
		gap: var(--so-space-lg) var(--form-gap);
	}
	.so-form__group {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-lg);
		min-inline-size: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}
	.so-form__step {
		position: relative;
		inline-size: 100%;
		padding: 0;
		margin-block-end: var(--so-space-lg);
		font-family: var(--so-text-display-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-h3-tracking);
		overflow-wrap: anywhere;
	}
	:where(.so-form__group) .so-form__field:where(:has(textarea):not(.so-form__field--short)) {
		display: flex;
		flex-direction: column;
		flex: 1 0 auto;
	}
	/* The question is what the page is for: room for a paragraph or two before it scrolls. */
	:where(.so-form__group) .so-form__answer:where(:has(textarea)) {
		display: flex;
		flex-direction: column;
		flex: 1 0 auto;
	}
	:where(.so-form__group) .so-form__control:where(textarea) {
		flex: 1 0 auto;
		min-block-size: clamp(13rem, 9rem + 12vw, 20rem);
	}
	:where(.so-form__group) .so-form__control {
		min-inline-size: 0;
	}
	.so-form__handoff {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-lg);
		align-self: start;
	}
	:where(.so-form__handoff) .so-form__send {
		min-inline-size: 0;
		inline-size: 100%;
		overflow-wrap: anywhere;
	}
	:where(.so-form__handoff) .so-form__send:where(:disabled) {
		--so-btn-bg-hover: var(--so-btn-bg);
		border-color: var(--form-edge);
	}

	/* Draw the stage beyond the content gutter, leaving the focus rings inside the section. */
	.so-form__reply {
		--form-stage: var(--so-color-stage, var(--so-color-brand));
		--form-ring: var(--so-space-stage-ring, var(--so-space-3xl));
		--so-surface-ink: var(--so-color-on-stage, var(--so-color-on-brand));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 60%, transparent);
		color: var(--so-color-on-stage, var(--so-color-on-brand));
		position: relative;
		isolation: isolate;
		min-inline-size: 0;
		margin-block-start: var(--so-space-2xl);
		padding-block-start: var(--so-space-2xl);
	}
	.so-form__reply::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset-block: 0 -100vmax;
		inset-inline: -100vw;
		background-color: var(--form-stage);
		background-image: repeating-radial-gradient(circle at 50% 0,
			transparent 0 calc(var(--form-ring) - 1.5px),
			var(--so-color-stage-line, transparent) calc(var(--form-ring) - 1px) var(--form-ring));
	}
	.so-form__promise {
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-wrap: balance;
		max-inline-size: 15em;
	}
	:where(.so-form__reply) .so-form__contacts {
		margin-block-start: var(--so-space-lg);
	}
	:where(.so-form__reply) .so-form__contact-label {
		color: inherit;
	}

	/* On a phone one stroke beside the fields changes ink as the work changes hands. */
	@media (max-width: 767.98px) {
		:where(.so-form--layout-handover) .so-form__panel {
			padding-inline-start: var(--form-path);
		}
		:where(.so-form--layout-handover) .so-form__panel::before,
		.so-form__reply::after {
			content: '';
			position: absolute;
			inset-inline-start: 0;
			inset-block: var(--so-space-xs) 0;
			border-inline-start: 2px solid var(--so-color-brand);
		}
		.so-form__reply::after {
			inset-inline-start: calc(-1 * var(--form-path));
			inset-block: 0 auto;
			block-size: calc(var(--so-space-2xl) + var(--so-space-xs));
			border-color: currentColor;
		}
		.so-form__step::before {
			content: '';
			position: absolute;
			inset-inline-start: calc(-1 * var(--form-path) - var(--so-space-2xs));
			inset-block-start: var(--so-space-xs);
			inline-size: var(--so-space-xs);
			block-size: var(--so-space-xs);
			border: 1px solid var(--so-color-brand);
			border-radius: var(--so-radius-pill);
			background: var(--so-color-brand);
			box-sizing: content-box;
		}
		:where(.so-form__reply) .so-form__step::before {
			border: 0;
			border-inline-end: 2px solid;
			border-block-end: 2px solid;
			border-radius: 0;
			background: none;
			transform: rotate(45deg);
		}
		:where(.so-form__reply) .so-form__step:where(:dir(rtl))::before {
			transform: rotate(-45deg);
		}
		:where(.so-form__group + .so-form__group) .so-form__step {
			margin-block-start: var(--so-space-md);
		}
	}

	@media (min-width: 768px) {
		/* The last row pairs the live message with Send while keeping it outside the busy form. */
		:where(.so-form--layout-handover) .so-form__panel {
			gap: var(--so-space-lg) var(--form-gap);
		}
		:where(.so-form--layout-handover) .so-form__form {
			grid-area: 1 / 1 / 3 / 2;
			grid-template-columns: minmax(0, calc((100% - var(--form-gap)) * var(--form-first) / 12)) minmax(0, 1fr);
			grid-template-rows: subgrid;
		}
		.so-form__group:where(:not(:only-of-type)) {
			grid-column: auto;
		}
		.so-form__handoff {
			grid-area: 2 / 2;
		}
		:where(.so-form--layout-handover) .so-form__messages {
			grid-area: 2 / 1;
			z-index: 1;
			/* As narrow as the first group goes, so it never runs under Send. */
			inline-size: calc((100% - var(--form-gap)) / 2);
			align-self: center;
			margin: 0;
		}
		:where(.so-form--layout-handover) .so-form__status:where(:not(:empty)) {
			margin: 0;
		}
		.so-form__reply {
			grid-column: 1 / -1;
			margin-block-start: var(--so-space-lg);
		}
		/* The line grows in the space left by the legend, so long titles can still wrap. */
		:where(.so-form__group) .so-form__step {
			display: flex;
			align-items: center;
			gap: var(--so-space-md);
		}
		:where(.so-form__group) .so-form__step::after {
			content: '';
			flex: 1 0 var(--so-space-lg);
			border-block-start: 2px solid var(--so-color-brand);
		}
		:where(.so-form__group) .so-form__step::before {
			content: '';
			position: absolute;
			inset-inline-end: 0;
			inline-size: var(--so-space-xs);
			block-size: var(--so-space-xs);
			border-inline-end: 2px solid var(--so-color-brand);
			border-block-end: 2px solid var(--so-color-brand);
			transform: rotate(-45deg);
		}
		.so-form__step:where(:dir(rtl))::before {
			transform: rotate(45deg);
		}
	}

	@media (min-width: 1024px) {
		/* Line up the lead with the answer below it: the two rows share the page's columns, and the form, whose width is
		   set on the panel, is what sizes the first. Nothing else in that column may widen it. */
		.so-form__inner:where(:has(> .so-form__intro--paired + .so-form__panel--reply)) {
			--form-pad: 0px;
			container-type: inline-size;
			grid-template-columns: auto minmax(0, 1fr);
			column-gap: var(--form-gap);
		}
		.so-form__inner:where(:is(.so-form--tone-inverse, .so-form--tone-stage) *) {
			--form-pad: var(--so-space-lg);
		}
		.so-form__intro--paired {
			grid-column: 1 / -1;
			grid-template-columns: subgrid;
			column-gap: var(--form-gap);
			align-items: center;
		}
		:where(.so-form__intro--paired) .so-form__eyebrow {
			grid-column: 1 / -1;
		}
		:where(.so-form__intro--paired) .so-form__heading {
			grid-column: 1;
			justify-self: stretch;
			contain: inline-size;
			margin-inline-end: calc(var(--form-pad) / -3);
		}
		:where(.so-form__intro--paired) .so-form__lead {
			padding-inline-start: calc(var(--form-gap) + var(--form-pad) / 3);
		}
		.so-form__panel--reply {
			grid-template-columns: minmax(0, calc((100% - var(--form-gap)) * var(--form-work) / 12)) minmax(0, 1fr);
			padding-block-start: var(--so-space-2xl);
		}
		.so-form__panel--reply:where(.so-form__intro--paired + *) {
			grid-column: 1 / -1;
			grid-template-columns: subgrid;
		}
		.so-form__form:where(.so-form__intro--paired + .so-form__panel--reply > *) {
			inline-size: calc((100cqi - 2 * var(--form-pad) - var(--form-gap)) * var(--form-work) / 12);
		}
		.so-form__messages:where(.so-form__intro--paired + .so-form__panel--reply > *) {
			contain: inline-size;
		}
		.so-form__reply {
			grid-area: 1 / 2 / 3 / 3;
			margin: 0;
			padding-block-start: 0;
			padding-inline-start: var(--form-gap);
		}
		.so-form__reply::before {
			inset-block-start: calc(-1 * var(--so-space-2xl));
			inset-inline: 0 -100vw;
			background-image: repeating-radial-gradient(circle at 0 calc(var(--so-space-2xl) + var(--so-space-md)),
				transparent 0 calc(var(--form-ring) - 1.5px),
				var(--so-color-stage-line, transparent) calc(var(--form-ring) - 1px) var(--form-ring));
		}
		.so-form__reply:where(:dir(rtl))::before {
			transform: scaleX(-1);
		}
		/* Carry the second arrow across the seam, changing ink exactly at the stage edge. */
		:where(.so-form__panel--reply .so-form__group:last-of-type) .so-form__step {
			z-index: 1;
		}
		:where(.so-form__panel--reply .so-form__group:last-of-type) .so-form__step::after {
			margin-inline-end: calc(-1 * var(--form-gap));
			box-shadow: var(--so-space-md) 0 var(--so-color-on-stage, var(--so-color-on-brand));
		}
		:where(.so-form__panel--reply .so-form__group:last-of-type) .so-form__step:where(:dir(rtl))::after {
			box-shadow: calc(-1 * var(--so-space-md)) 0 var(--so-color-on-stage, var(--so-color-on-brand));
		}
		:where(.so-form__panel--reply .so-form__group:last-of-type) .so-form__step::before {
			inset-inline-end: calc(-1 * (var(--form-gap) + var(--so-space-md)));
			border-color: var(--so-color-on-stage, var(--so-color-on-brand));
		}
	}
	@media (min-width: 1280px) {
		:where(.so-form--layout-handover) .so-form__inner {
			--form-gap: var(--so-space-2xl);
		}
	}
</style>
