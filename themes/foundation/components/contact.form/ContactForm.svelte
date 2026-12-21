<script>
	/**
	 * Contact form that sends messages to an external form service: an HTTPS form endpoint (Formspree, Basin,
	 * Getform and similar), Web3Forms or Netlify Forms.
	 *
	 * Without JavaScript it is an ordinary form post, checked by the browser, which takes spaces alone as an answer to a
	 * required question: the form service has to refuse those. With JavaScript it checks the fields
	 * itself, shows what is wrong under each one and moves to the first, then sends in the background and reports
	 * the result in place. A hidden honeypot field catches most spam bots. Until the form is connected to a
	 * service it says so and cannot be sent: it never pretends to send. The same goes for two fields that share
	 * a name, whose answers the service could not tell apart, and for a single-choice question or dropdown with
	 * nothing to choose from.
	 *
	 * With a Cloudflare Turnstile site key, a form that sends to a form service's endpoint or Web3Forms shows Turnstile's
	 * check and sends its token, which the service verifies with the secret key in its own settings. Without a token
	 * nothing is sent, and the check says why. Netlify Forms and the site's own API endpoints take no check.
	 *
	 * A single-choice field is a group of radio buttons, each sent as the value its choice was given when it was
	 * first named. A checkbox is sent as "yes" when ticked and not at all otherwise; a required one must be ticked.
	 * A dropdown asks the same question in one control: until the visitor picks, it shows its placeholder or the
	 * site's words for choosing, and sends an empty answer. A date or a time is the browser's own picker, sent as the
	 * browser gives it (2026-03-14, 09:30). A number and a web address are the browser's own inputs for them, checked by
	 * the browser. A group of checkboxes asks a question with any number of answers: each ticked answer is sent under the
	 * question's name (as one list for Netlify Forms, and as one line for Web3Forms, which take a question once), and a
	 * required one needs the live page to check that at least one is ticked. A file is the browser's own chooser, offering the
	 * kinds of file the field accepts, and sends the whole form as parts, the way files travel. A hidden field is never
	 * shown: it is sent with the answers as its value, or without one as the path of the page the form was sent from,
	 * which tells the forms on a collection's pages apart.
	 *
	 * The privacy notice is a line of text, with optional links, above the send button: how the answers are used, and where the
	 * privacy policy is. Once a message is sent the form can take the visitor to another page (a thank-you page, which
	 * analytics can count) instead of saying so in place: a page of the site or a web address, in the same tab, and only
	 * from the page it was sent on.
	 *
	 * data-keep-draft and data-draft-field let the site's layout keep a message the visitor has not sent with
	 * its place in the tab's history (src/lib/siteorigin/runtime/drafts.js), so Back brings it back. The form tells
	 * it when a send starts (draftsendstart) and when it fails (draftsendfailed), and shows a message it gives back as sending while that message's
	 * first send is still on its way (draftsendstate), so the visitor cannot send it twice.
	 *
	 * Once a service has taken a message, a siteorigin:form-submitted event on the document tells the site's analytics,
	 * with the form's name (formName, which also names a Netlify form) and never an answer.
	 */
	import { flushSync, tick } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { has, isDate } from '../runtime/util.js';
	import { visitorText } from '../runtime/visitor-text.js';
	import { siteAddress } from '../runtime/site-address.js';
	import SoImage from '../runtime/Image.svelte';
	import SoRichText from '../runtime/RichText.svelte';
	import SoTurnstile from '../runtime/Turnstile.svelte';

	let {
		eyebrow = 'Contact',
		heading = 'Send us a message',
		headingLevel = 'h2',
		lead = 'Which rooms are you working on? Tell us what you’d like to change and when you hope to start.',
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
		fieldStyle = 'boxed',
		pairFields = true,
		messageRows = 5,
		buttonAlign = 'auto',
		variant_layout = 'default',
		variant_tone = 'default',
		so_text,
		so_eager = false,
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
	// A required question with no choices could not be answered, and an optional one asks nothing.
	const unchoosable = $derived((fields ?? []).some((field) => ['choice', 'select', 'checkboxes'].includes(field?.type) && !choicesOf(field).length));
	// Never ask a visitor to agree to an empty statement. A group that needs at least
	// one tick also needs the page's check, since native required would insist on every box.
	const unstated = $derived((fields ?? []).some((field) => field?.type === 'checkbox' && !has(field.label)));
	const needsScript = $derived(!live && (fields ?? []).some((field) => field?.type === 'checkboxes' && field.required));
	const ready = $derived(connected && !ambiguous && !unchoosable && !unstated && !needsScript);
	const buttonLabel = $derived(has(submitLabel) ? submitLabel : text().formSubmit);
	const intro = $derived(has(eyebrow) || has(heading) || has(lead));

	// Short answers (a name, an email address, a phone number) pair up side by side on a wide form. In a run of an odd
	// number of them the first takes the whole row, so no field is left alone in half of one.
	// A hidden field takes no place, so the fields either side of it pair as though it were not there.
	const isHidden = (field) => field?.type === 'hidden';
	const isShort = (field) => !['textarea', 'choice', 'checkboxes', 'checkbox', 'file', 'hidden'].includes(field?.type);
	const paired = $derived.by(() => {
		if (!pairFields) return [];
		const out = [];
		let run = [];
		const close = () => {
			run.forEach((i, k) => (out[i] = !(run.length % 2 && k === 0)));
			run = [];
		};
		(fields ?? []).forEach((field, i) => (isHidden(field) ? undefined : isShort(field) ? run.push(i) : close()));
		close();
		return out;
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

	// A missing label must never leave a control unnamed. These are the site's own
	// words, separate from the stable field names the form service expects.
	function labelOf(field, i) {
		if (has(field.label)) return field.label;
		const words = text();
		const types = {
			email: words.formTypeEmail,
			tel: words.formTypePhone,
			url: words.formTypeUrl,
			number: words.formTypeNumber,
			date: words.formTypeDate,
			time: words.formTypeTime,
			file: words.formTypeFile
		};
		if (Object.hasOwn(types, field.type)) return types[field.type];
		const prompt = ['checkbox', 'checkboxes', 'choice', 'select'].includes(field.type) ? words.formQuestion : words.formField;
		return prompt.replaceAll('{number}', String(i + 1));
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
	// The line under a visible field's control that says what it takes ("Weekdays only"), or '' for none.
	const hintOf = (field) => (isHidden(field) ? '' : String(field?.hint ?? '').trim());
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
		// still takes the message (#2159); a chosen file keeps its name and goes, empty or not.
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
			rows={messageRows}
			style:--answer-rows={messageRows}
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
				<option value="">{has(field.placeholder) ? field.placeholder : text().formChoose}</option>
				{#each choicesOf(field) as choice (choice.key)}
					<option value={choice.value} data-draft-choice={choice.id || undefined}>{choice.label}</option>
				{/each}
			</select>
		</span>
		{#if chosen[i]}<span class="so-form__chosen" aria-hidden="true">{chosen[i]}</span>{/if}
	{:else if field.type === 'file'}
		<!-- A file chooser cannot be read-only, so it is disabled while a message sends: its file was already taken. A
		     chosen file cannot be given back to a page, so it is no part of a kept draft. -->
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
			dir={VERBATIM.includes(field.type) || field.type === 'tel' ? 'ltr' : undefined}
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
		<span class={['so-form__send-label', status === 'sending' && 'so-form__send-label--off']} aria-hidden={status === 'sending' ? 'true' : undefined}>{buttonLabel}</span>
		<span class={['so-form__send-label', status !== 'sending' && 'so-form__send-label--off']} aria-hidden={status !== 'sending' ? 'true' : undefined}>{text().formSending}</span>
	</button>
{/snippet}

<section
	class={[
		'so-form', 'so-section',
		`so-form--tone-${variant_tone}`,
		`so-form--layout-${variant_layout}`,
		`so-form--fields-${fieldStyle}`,
		`so-form--button-${buttonAlign}`,
		so_o?.root,
		className
	]}
	id={so_id}
	data-appear={so_appear}
	data-appear-stagger={so_stagger}
>
	<div class={['so-form__inner', intro && (variant_layout === 'default' || variant_layout === 'form-first') && 'so-form__inner--split', so_o?.container]}>
		{#if intro}
			<div class={['so-form__intro', so_o?.intro]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['so-form__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
				{#if has(heading)}
					<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</svelte:element>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['so-form__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
		{/if}
		<div class={['so-form__body', so_o?.body]}>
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
				aria-label={has(heading) ? undefined : buttonLabel}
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
						{@const choices = choicesOf(field)}
						{@const pictured = field.choiceImage?.src && choices.length >= 2 && choices.length <= 4}
						<!-- Disabled while a message sends, as the text fields are read-only: its answers were already taken. -->
						<!-- Radio buttons are a radio group, so it can say its answer is missing; each button is read with the group's
						     problem. A group of checkboxes is a group by its legend. -->
						<fieldset class={['so-form__field', 'so-form__choices', so_o?.fieldRow, pictured && so_o?.pictureGroup]} role={field.type === 'choice' ? 'radiogroup' : undefined} aria-required={field.type === 'choice' && field.required ? 'true' : undefined} aria-invalid={problems[i] ? 'true' : undefined} disabled={status === 'sending'}>
							<legend class={['so-form__label', so_o?.label]}>
								{labelOf(field, i)}{@render required(field)}
								{#if field.type === 'checkboxes' && field.required}<span class="so-visually-hidden"> {text().formChooseSome}</span>{/if}
							</legend>
							<div class={['so-form__options', pictured && 'so-form__options--pictured']}>
								{#if pictured}
									<SoImage image={field.choiceImage} eager={so_eager} sizes="100vw" class={['so-form__panorama', so_o?.panorama]} />
								{/if}
								{#each choices as choice, j (choice.key)}
									<!-- The radio button covers its whole row, so the row is the target; the circle is drawn beside the words. -->
									<label class={['so-form__option', so_o?.label]}>
										<!-- A required checkbox would have to be ticked itself, so only a radio button says the group is required. -->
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
										<span class="so-form__option-text">{choice.label}</span>
									</label>
								{/each}
								{@render hint(field, i)}
							</div>
							{@render fieldError(i)}
						</fieldset>
					{:else if isHidden(field)}
						<!-- Never shown, so it has no row: its value, else the page it is sent from, as the router has it now. -->
						<input type="hidden" name={names[i]} value={String(field.value ?? '').trim() || page.url.pathname} />
					{:else if field.type === 'checkbox'}
						<div class={['so-form__field', so_o?.fieldRow]}>
							<label class={['so-form__option', 'so-form__check', so_o?.label]}>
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
								<span class="so-form__option-text">{labelOf(field, i)}{@render required(field)}</span>
							</label>
							{@render hint(field, i)}
							{@render fieldError(i)}
						</div>
					{:else}
						<div class={['so-form__field', so_o?.fieldRow, paired[i] && 'so-form__field--paired']}>
							<label class={['so-form__label', so_o?.label]} for={uid + '-' + i}>{labelOf(field, i)}{@render required(field)}</label>
							<!-- A hint shares the control's row of the field, as a file's shares its chooser's. -->
							{#if field.type !== 'file' && hintOf(field)}<div class="so-form__hinted">{@render control(field, i)}{@render hint(field, i)}</div>{:else}{@render control(field, i)}{/if}
							{@render fieldError(i)}
						</div>
					{/if}
				{/each}
				<div class="so-form__trap" aria-hidden="true">
					{#if provider === 'web3forms'}
						<!-- Web3Forms' trap is a checkbox, which is only sent when ticked. -->
						<input class="so-form__bait" type="checkbox" name={honeypot} tabindex="-1" autocomplete="off" />
					{:else}
						<label>{text().formHoneypot} <input class="so-form__bait" type="text" name={honeypot} tabindex="-1" autocomplete="off" /></label>
					{/if}
				</div>
				{#if has(privacyNotice)}<SoRichText data-so-text={so_text?.('privacyNotice')} value={privacyNotice} class={['so-form__privacy', so_o?.privacy]} />{/if}
				{#if siteKey}<SoTurnstile bind:this={check} {siteKey} />{/if}
				<div class="so-form__actions">{@render send()}</div>
			</form>
			<!-- Live regions stay in the page, outside the busy form, so their changes are announced. Empty, they take no room. -->
			<div class="so-form__messages">
				<p class={['so-form__status', 'so-form__status--' + noticeKind]} role="status">{#if notice}{#if noticeKind === 'setup' || noticeKind === 'sent'}{@render mark(noticeKind)}{/if}<span>{notice}</span>{/if}</p>
				<p class="so-form__status so-form__status--error" role="alert">{#if status === 'error'}{@render mark('error')}<span>{has(errorMessage) ? errorMessage : text().formFailed}</span>{/if}</p>
			</div>
		</div>
	</div>
</section>


<style>
	/*
	 * The colours a form draws its controls in, each from the theme's tokens, so another theme (or a dark section)
	 * retones every field by setting these on .so-form.
	 */
	.so-form {
		--so-form-ink: var(--so-color-text);
		--so-form-muted: var(--so-color-muted);
		--so-form-field: var(--so-color-surface);
		/* A control's edge, not a hairline: 3:1 against the field and the section (WCAG 1.4.11). */
		--so-form-edge: color-mix(in srgb, var(--so-color-text) 55%, transparent);
		--so-form-edge-hover: color-mix(in srgb, var(--so-color-text) 80%, transparent);
		/* One step raised: a field that is read-only while its message sends. */
		--so-form-raised: color-mix(in srgb, var(--so-color-text) 5%, var(--so-color-surface));
		--so-form-tick: var(--so-color-brand);
		--so-form-on-tick: var(--so-color-on-brand);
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
	/* On a dark section the fields are a step above the ground rather than white holes in it, and the browser draws
	   its own parts of them (the caret, autofill) for a dark page. */
	.so-form:where(.so-form--tone-inverse) {
		--so-form-ink: var(--so-color-on-inverse);
		--so-form-muted: color-mix(in srgb, var(--so-color-on-inverse) 78%, var(--so-color-inverse));
		--so-form-field: color-mix(in srgb, var(--so-color-on-inverse) 7%, var(--so-color-inverse));
		--so-form-edge: color-mix(in srgb, var(--so-color-on-inverse) 45%, transparent);
		--so-form-edge-hover: color-mix(in srgb, var(--so-color-on-inverse) 75%, transparent);
		--so-form-raised: color-mix(in srgb, var(--so-color-on-inverse) 13%, var(--so-color-inverse));
		--so-form-tick: var(--so-color-on-inverse);
		--so-form-on-tick: var(--so-color-inverse);
		--so-form-error: var(--so-color-error-on-inverse);
		background: var(--so-color-inverse);
		color-scheme: dark;
	}

	.so-form__inner {
		--form-split: 5;
		container: enquiry / inline-size;
		display: grid;
		gap: var(--so-space-2xl);
		max-width: var(--so-container-reading);
		margin-inline: auto;
	}
	/* The heading in a rail at the start and the form in the wide column beside it, as a contact page reads. */
	:where(.so-form--layout-wide) .so-form__inner,
	.so-form__inner:where(.so-form__inner--split) {
		max-width: var(--so-container-content);
	}
	@media (min-width: 1024px) {
		.so-form__inner:where(.so-form__inner--split) {
			grid-template-columns: calc((100% - var(--so-space-2xl)) * var(--form-split) / 12) minmax(0, 1fr);
			column-gap: var(--so-space-2xl);
			align-items: start;
		}
		:where(.so-form--layout-form-first) .so-form__inner:where(.so-form__inner--split) {
			grid-template-columns: minmax(0, 1fr) calc((100% - var(--so-space-2xl)) * var(--form-split) / 12);
		}
		:where(.so-form--layout-form-first .so-form__inner--split) .so-form__body {
			order: -1;
		}
	}

	/* The eyebrow sits on the heading; the lead takes a step of its own, larger from desktop. */
	.so-form__intro {
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
	}
	:where(.so-form--layout-centered) .so-form__intro {
		align-items: center;
		text-align: center;
	}
	.so-form__eyebrow {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
		color: var(--so-color-brand);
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
		text-transform: var(--so-text-h2-transform, none);
	}
	.so-form__lead {
		max-width: 30em;
		margin-block-start: var(--so-space-xs);
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		letter-spacing: var(--so-text-lead-tracking);
		color: var(--so-form-muted);
	}
	@media (min-width: 1024px) {
		.so-form__lead {
			margin-block-start: var(--so-space-md);
		}
	}

	/* A narrow section or enlarged text can leave a desktop split narrower than
	   a phone. Both parts then need the full row. */
	@container enquiry (width < 56rem) {
		.so-form__intro,
		.so-form__body {
			grid-column: 1 / -1;
			order: 0;
		}
	}
	.so-form__body {
		container: answers / inline-size;
		min-width: 0;
	}
	.so-form__form {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		column-gap: var(--so-space-lg);
	}
	/*
	 * Label to control 8px, the error 4px under the control, and fields 24px apart (the 8px gap before the error's
	 * line and 16px under it), so each control groups with its own label. Every field takes three rows of the form
	 * (label, control, error), shared with the field beside it, so two paired controls stay level when one label
	 * wraps to a second line.
	 */
	.so-form__field {
		display: grid;
		grid-template-rows: subgrid;
		grid-row: span 3;
		grid-column: 1 / -1;
		row-gap: var(--so-space-xs);
		min-width: 0;
		margin-block-end: var(--so-space-md);
	}
	/* A checkbox's row carries its own padding too, so its field keeps the same 24px to what follows as a text field. */
	.so-form__field:where(:has(> .so-form__check)) {
		margin-block-end: var(--so-space-xs);
	}
	@container answers (min-width: 24rem) {
		.so-form__field:where(.so-form__field--paired) {
			grid-column: span 1;
		}
	}
	.so-form__label {
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
		font-weight: var(--so-text-button-weight);
		color: var(--so-form-ink);
	}
	:where(.so-form__field) > .so-form__label {
		align-self: end;
	}
	.so-form__required {
		margin-inline-start: var(--so-space-2xs);
		font-weight: var(--so-text-body-weight);
		color: var(--so-form-muted);
		/* A mark, not a word: in a label set large it keeps to the size of a note. */
		font-size: min(1em, var(--so-text-h3-size));
	}

	/* Moved to as the first answer to put right, a field or a choice stops far enough under the site header to keep its
	   label in view. */
	.so-form__control,
	.so-form__toggle {
		scroll-margin-block-start: calc(var(--so-header-offset, 4.5rem) + 3.5rem);
	}
	.so-form__control {
		display: block;
		width: 100%;
		min-width: 0;
		min-height: 46px;
		margin: 0;
		padding-block: var(--so-space-xs);
		padding-inline: var(--so-space-md);
		border: 1px solid var(--so-form-edge);
		border-radius: var(--so-radius-sm);
		background: var(--so-form-field);
		color: var(--so-form-ink);
		font: inherit;
	}
	:where(.so-form--fields-underline) .so-form__control {
		border: 0;
		border-block-end: 1px solid var(--so-form-edge);
		border-radius: 0;
		min-height: max(46px, calc(1lh + var(--so-space-lg)));
	}
	.so-form__control::placeholder {
		color: var(--so-form-muted);
		opacity: 1;
	}
	/* Keep room for the chosen number of lines, including when someone resizes the answer by hand. */
	.so-form__control:where(textarea) {
		height: calc(var(--answer-rows) * 1lh + 2 * var(--so-space-xs) + 2px);
		min-height: calc(var(--answer-rows) * 1lh + 2 * var(--so-space-xs) + 2px);
		resize: vertical;
		scrollbar-color: color-mix(in srgb, var(--so-form-muted) 70%, transparent) transparent;
	}
	/* A dropdown keeps room at its end for the chevron its wrapper draws, so a fill set on the field never covers it. */
	.so-form__control:where(select) {
		appearance: none;
		padding-inline-end: calc(var(--so-space-md) + 18px);
		/* Disabled while its message sends, it keeps its words at full strength, as a read-only field does. */
		opacity: 1;
	}
	/* The chevron in the muted ink, at the end the page's text runs to. */
	.so-form__select {
		position: relative;
		display: block;
		min-width: 0;
	}
	/* At the top of a field's control row, however tall a hint beside it makes that row, so the chevron stays centred on
	   the dropdown, and an empty wrapper (its dropdown hidden) takes no height to draw one in. */
	:where(.so-form__field) > .so-form__select {
		align-self: start;
	}
	.so-form__select::after {
		content: '';
		position: absolute;
		inset-block: 0;
		inset-inline-end: var(--so-space-md);
		width: 10px;
		background-image: linear-gradient(45deg, transparent 50%, var(--so-form-muted) 50%), linear-gradient(135deg, var(--so-form-muted) 50%, transparent 50%);
		background-position:
			left center,
			right center;
		background-size: 5px 5px;
		background-repeat: no-repeat;
		pointer-events: none;
	}
	/* Forced colours drop the drawn chevron, so the browser draws its own arrow. */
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
	/* The theme's focus ring, following the field's corners. */
	.so-form__control:where(:focus-visible) {
		outline: 2px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: 2px;
	}
	/* Read-only (a dropdown disabled) while its message sends: a raised fill, the words still at full strength. */
	:where(.so-form__field, .so-form__upload, .so-form__hinted, .so-form__select) > .so-form__control:where([readonly], :disabled) {
		background-color: var(--so-form-raised);
		opacity: 1;
	}
	/* Wrong: a two-pixel edge in the error colour (the second pixel inset, so nothing moves), with the words and a mark
	   below, so it never rests on colour alone. */
	.so-form__control:where([aria-invalid='true']) {
		border-color: var(--so-form-error);
		box-shadow: inset 0 0 0 1px var(--so-form-error);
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
	/* Email addresses and phone numbers are typed left to right, whichever way the page runs, and start at the side
	   the page's text does. */
	.so-form__control:where([type='email'], [type='tel'], [type='url']) {
		direction: ltr;
	}
	:where(.so-form__field:dir(rtl)) .so-form__control:where([type='email'], [type='tel'], [type='url']) {
		/* The control's own direction is left to right, so its end is the right, where the page's text starts. */
		text-align: end;
	}
	/* A file chooser: the browser's button in the form's raised tone, then the name of the file chosen. */
	.so-form__control:where([type='file']) {
		cursor: pointer;
	}
	.so-form__control:where([type='file'])::file-selector-button {
		margin-block: 0;
		margin-inline: 0 var(--so-space-xs);
		padding-block: var(--so-space-2xs);
		padding-inline: var(--so-space-xs);
		border: 1px solid var(--so-form-edge);
		border-radius: min(var(--so-radius-sm), 4px);
		background: var(--so-form-raised);
		color: var(--so-form-ink);
		font: inherit;
		cursor: inherit;
	}
	.so-form__control:where([type='file']:disabled) {
		cursor: default;
	}
	/* A control and its hint (a chooser and what it takes) share the control's row of the field. */
	.so-form__upload,
	.so-form__hinted {
		min-width: 0;
	}
	/* What a field takes, under its control and read with it. */
	.so-form__hint {
		margin: 0;
		margin-block-start: var(--so-space-2xs);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-form-muted);
	}
	/* The whole of an answer its closed dropdown cuts short, on the lines under it: the answer itself, so in the
	   field's own ink, where the hint is quiet. */
	.so-form__chosen {
		display: block;
		margin-block-start: var(--so-space-2xs);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		overflow-wrap: anywhere;
	}
	/* The privacy notice, across the form above its button: small and quiet, its links the theme's own. */
	:where(.so-form__form) > :global(.so-form__privacy) {
		grid-column: 1 / -1;
		margin-block: 0 var(--so-space-xs);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-form-muted);
	}
	:where(.so-form__form) > :global(.so-form__privacy) :global(p) {
		margin: 0;
	}
	:where(.so-form__form) > :global(.so-form__privacy) :global(* + *) {
		margin-block-start: var(--so-space-2xs);
	}

	.so-form__error {
		display: flex;
		align-items: flex-start;
		gap: var(--so-space-xs);
		max-width: 34em;
		margin: 0;
		margin-block-start: calc(var(--so-space-2xs) - var(--so-space-xs));
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-button-weight);
		color: var(--so-form-error);
	}
	/* Choice rows have their own spacing. After a hint there is no row gap
	   for the error to pull up into. */
	:where(.so-form__choices:has(.so-form__hint)) .so-form__error {
		margin-block-start: var(--so-space-2xs);
	}
	/* A mark one line tall, level with the first line of a message that wraps. */
	.so-form__mark {
		flex: none;
		width: 1.05em;
		height: 1.05em;
		margin-block-start: calc((1lh - 1.05em) / 2);
	}

	/* The options' own rows carry the space under the question, so the group adds none, and its last row's padding
	   stands in for half the space below it. */
	.so-form__choices {
		min-inline-size: 0;
		margin: 0;
		margin-block-end: var(--so-space-xs);
		row-gap: 0;
		padding: 0;
		border: 0;
	}
	/* Floated, the legend lays out as an ordinary first line rather than breaking into the group's edge. */
	:where(.so-form__choices) > .so-form__label {
		float: inline-start;
		width: 100%;
		padding: 0;
	}
	.so-form__options {
		display: flex;
		flex-direction: column;
	}
	/* Each choice is a row at least 44px tall, all of it the target; the box sits on the first line of its words. */
	.so-form__option {
		position: relative;
		display: flex;
		align-items: flex-start;
		gap: var(--so-space-xs);
		min-height: 44px;
		padding-block: var(--so-space-xs);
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

	/* With a picture, the question leads into the scene and its hint follows the captions. */
	:where(.so-form__choices:has(.so-form__options--pictured)) > .so-form__label {
		padding-inline: var(--so-space-lg);
		font-size: var(--so-text-lead-size);
		font-weight: var(--so-text-lead-weight);
		color: var(--so-form-muted);
		text-align: center;
		text-wrap: balance;
	}
	/* One continuous photograph. Each label covers its share of the picture and its caption.
	   Keep the whole width of the picture as it crops, so its divisions stay over their answers. */
	.so-form__options:where(.so-form__options--pictured) {
		--answers: 2;
		container-type: inline-size;
		display: grid;
		grid-template-columns: repeat(var(--answers), minmax(0, 1fr));
		margin-block: var(--so-space-lg);
	}
	.so-form__options:where(.so-form__options--pictured):where(:has(> :nth-of-type(3):is(label))) {
		--answers: 3;
	}
	.so-form__options:where(.so-form__options--pictured):where(:has(> :nth-of-type(4):is(label))) {
		--answers: 4;
	}
	/* The picture is the first row, as tall as its shape makes it, and every answer stands over that row and its caption's. */
	:where(.so-form__options--pictured) :global(.so-form__panorama) {
		grid-area: 1 / 1 / 2 / -1;
		width: 100%;
		height: auto;
		aspect-ratio: 100 / 38;
		object-fit: cover;
	}
	:where(.so-form__options--pictured) .so-form__option {
		--shade: transparent;
		--caption: var(--so-form-field);
		--ring: none;
		isolation: isolate;
		grid-area: 1 / 1 / span 2;
		display: grid;
		grid-template-rows: subgrid;
		grid-template-columns: auto minmax(0, auto);
		row-gap: 0;
		background: var(--shade);
		min-width: 0;
		justify-content: center;
		padding-block: 0 var(--so-space-md);
		padding-inline: var(--so-space-xs);
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		text-align: center;
		overflow-wrap: anywhere;
	}
	:where(.so-form__options--pictured) .so-form__option:where(:nth-of-type(2)) {
		grid-column-start: 2;
	}
	:where(.so-form__options--pictured) .so-form__option:where(:nth-of-type(3)) {
		grid-column-start: 3;
	}
	:where(.so-form__options--pictured) .so-form__option:where(:nth-of-type(4)) {
		grid-column-start: 4;
	}
	/* The caption's ground, from the picture's lower edge down, and the ring round picture and caption together. */
	:where(.so-form__options--pictured) .so-form__option::before,
	:where(.so-form__options--pictured) .so-form__option::after {
		content: '';
		position: absolute;
		z-index: -1;
		inset: 0;
	}
	:where(.so-form__options--pictured) .so-form__option::before {
		grid-row-start: 2;
		background: var(--caption);
	}
	:where(.so-form__options--pictured) .so-form__option::after {
		box-shadow: var(--ring);
	}
	:where(.so-form__options--pictured .so-form__option) > .so-form__box {
		grid-area: 2 / 1;
		--box-drop: var(--so-space-md);
	}
	:where(.so-form__options--pictured .so-form__option) > .so-form__option-text {
		grid-area: 2 / 2;
		margin-block-start: var(--so-space-md);
	}
	:where(.so-form__options--pictured) .so-form__hint {
		grid-column: 1 / -1;
		margin-block-start: var(--so-space-md);
		padding-inline: var(--so-space-lg);
		text-align: center;
		text-wrap: balance;
		font-size: var(--so-text-body-size);
	}
	@container (max-width: 720px) {
		:where(.so-form__options--pictured) :global(.so-form__panorama) {
			aspect-ratio: 2 / 1;
		}
		/* The circle stands over its words, each on a row of its own. */
		:where(.so-form__options--pictured) .so-form__option {
			grid-row-end: span 3;
			grid-template-columns: minmax(0, 1fr);
			justify-items: center;
			padding-inline: var(--so-space-2xs);
			font-size: var(--so-text-body-size);
			text-wrap: balance;
		}
		:where(.so-form__options--pictured .so-form__option) > .so-form__box {
			--box-drop: var(--so-space-xs);
		}
		:where(.so-form__options--pictured .so-form__option) > .so-form__option-text {
			grid-area: 3 / 1;
			margin-block-start: var(--so-space-xs);
		}
	}
	@container (max-width: 380px) {
		:where(.so-form__options--pictured) .so-form__option {
			font-size: var(--so-text-small-size);
		}
	}
	@media (hover: hover) {
		:where(.so-form__options--pictured) .so-form__option:where(:hover:has(:enabled)) {
			--ring: inset 0 0 0 2px var(--so-form-ink);
		}
	}
	:where(.so-form__options--pictured:has(:checked)) .so-form__option:where(:not(:has(:checked))) {
		--shade: color-mix(in srgb, var(--so-color-inverse) 40%, transparent);
	}
	:where(.so-form__options--pictured) .so-form__option:where(:has(:checked)) {
		--ring: inset 0 0 0 var(--so-space-2xs) var(--so-form-tick);
		--caption: var(--so-form-tick);
		color: var(--so-form-on-tick);
	}
	:where(.so-form__options--pictured) .so-form__option:where(:has(:focus-visible)) {
		outline: 2px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: -2px;
	}

	/* The box drawn for a checkbox or radio button. Its states, in the order they give way to one another. */
	.so-form__box {
		--choice-size: 1.125rem;
		position: relative;
		display: grid;
		place-items: center;
		flex: none;
		width: var(--choice-size);
		height: var(--choice-size);
		margin-block-start: calc(var(--box-drop, 0px) + (1lh - var(--choice-size)) / 2);
		border: 1px solid var(--so-form-edge);
		border-radius: min(var(--so-radius-sm), 4px);
		background: var(--so-form-field);
		color: var(--so-form-on-tick);
	}
	/* Forced colours drop fills and shadows: the drawn boxes take the system's colours. */
	@media (forced-colors: active) {
		.so-form__box {
			forced-color-adjust: none;
			border-color: CanvasText;
			background: Canvas;
			color: Canvas;
		}
	}
	.so-form__box:where(.so-form__box--radio) {
		/* A radio stays round even on a site with square corners. */
		border-radius: calc(var(--choice-size) / 2);
	}
	:where(.so-form__toggle:checked) + .so-form__box {
		border-color: var(--so-form-tick);
		background: var(--so-form-tick);
	}
	/* The chosen radio button: a dot in the field's own fill ringing it. */
	:where(.so-form__toggle:checked) + .so-form__box:where(.so-form__box--radio) {
		box-shadow: inset 0 0 0 0.3rem var(--so-form-field);
	}
	:where(.so-form__toggle:focus-visible) + .so-form__box {
		outline: 2px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: 2px;
	}
	:where(.so-form__toggle[aria-invalid='true']:not(:checked), .so-form__choices[aria-invalid='true'] .so-form__toggle:not(:checked)) + .so-form__box {
		border-color: var(--so-form-error);
		box-shadow: inset 0 0 0 1px var(--so-form-error);
	}
	:where(.so-form__toggle:disabled:not(:checked)) + .so-form__box {
		background: var(--so-form-raised);
	}
	/* Hover anywhere on the row: an empty box's edge a step darker and its fill raised, a ticked one's fill a step
	   lighter, so the pointer always shows what a click would change. In forced colours the system's colours stay. */
	@media (hover: hover) and (forced-colors: none) {
		:where(.so-form__option:hover .so-form__toggle:not(:checked, :disabled, [aria-invalid='true'], .so-form__choices[aria-invalid='true'] *)) + .so-form__box {
			border-color: var(--so-form-edge-hover);
			background: var(--so-form-raised);
		}
		:where(.so-form__option:hover .so-form__toggle:checked:not(:disabled)) + .so-form__box {
			border-color: color-mix(in srgb, var(--so-form-tick) 88%, var(--so-form-field));
			background: color-mix(in srgb, var(--so-form-tick) 88%, var(--so-form-field));
		}
	}
	/* Pressed: an empty radio's edge takes the tick colour it is about to fill with. */
	@media (forced-colors: none) {
		:where(.so-form__option:active .so-form__toggle:not(:checked, :disabled, [aria-invalid='true'], .so-form__choices[aria-invalid='true'] *)) + .so-form__box:where(.so-form__box--radio) {
			border-color: var(--so-form-tick);
		}
	}
	/* Over a selected caption the usual focus colour might disappear. Use the caption’s ink. */
	@media (forced-colors: none) {
		:where(.so-form__options--pictured .so-form__toggle:checked) + .so-form__box {
			border-color: var(--so-form-on-tick);
			background: var(--so-form-on-tick);
			color: var(--so-form-tick);
			outline-color: var(--so-form-on-tick);
		}
		:where(.so-form__options--pictured .so-form__toggle:checked) + .so-form__box:where(.so-form__box--radio) {
			box-shadow: inset 0 0 0 0.25rem var(--so-form-tick);
		}
	}
	.so-form__tick {
		width: 0.8rem;
		height: 0.8rem;
		opacity: 0;
	}
	:where(.so-form__toggle:checked + .so-form__box) .so-form__tick {
		opacity: 1;
	}
	/* The tick grows in from half size as it appears, and a pressed box gives a little (in 80ms; the release takes the
	   150ms tone change). Under reduced motion only the colours change. */
	@media (prefers-reduced-motion: no-preference) {
		.so-form__box {
			transition:
				border-color 150ms cubic-bezier(0.2, 0, 0, 1),
				background-color 150ms cubic-bezier(0.2, 0, 0, 1),
				box-shadow 150ms cubic-bezier(0.2, 0, 0, 1),
				scale 150ms cubic-bezier(0.2, 0, 0, 1);
		}
		:where(.so-form__option:active .so-form__toggle:not(:disabled)) + .so-form__box {
			scale: 0.9;
			transition-duration: 80ms;
		}
		.so-form__tick {
			scale: 0.5;
			transition:
				opacity 150ms cubic-bezier(0.2, 0, 0, 1),
				scale 150ms cubic-bezier(0.2, 0, 0, 1);
		}
		:where(.so-form__toggle:checked + .so-form__box) .so-form__tick {
			scale: 1;
		}
		.so-form__control {
			transition:
				border-color 150ms cubic-bezier(0.2, 0, 0, 1),
				box-shadow 150ms cubic-bezier(0.2, 0, 0, 1),
				background-color 150ms cubic-bezier(0.2, 0, 0, 1);
		}
	}

	/* Off the start edge (off the end, a right-to-left page would scroll to it), with no size of its own, so nothing
	   measures it as a control on the page. */
	.so-form__trap {
		position: absolute;
		inset-inline-start: -10000px;
		width: 1px;
		height: 1px;
		overflow: hidden;
	}
	.so-form__bait {
		width: 0;
		height: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}

	/* The action a step further from the last field than the fields are from each other. */
	:where(.so-form--layout-centered.so-form--button-auto) .so-form__actions,
	:where(.so-form--button-center) .so-form__actions {
		justify-content: center;
	}
	:where(.so-form--button-end) .so-form__actions {
		justify-content: end;
	}
	.so-form__actions {
		grid-column: 1 / -1;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--so-space-md);
		margin-block-start: var(--so-space-xs);
	}
	.so-form__send {
		display: inline-grid;
		align-items: center;
		justify-items: center;
	}
	:where(.so-form--button-fill) .so-form__send {
		width: 100%;
	}
	/* A phone's send button spans the form, under the thumb. */
	@media (max-width: 767.98px) {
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
		transform: none;
		translate: none;
	}
	/* Sending: the button keeps its colours and its focus, and does not answer the pointer. */
	/* design-lint-allow selector-weight: outweighs the theme's hover and press of a button while sending */
	.so-form__send[aria-disabled='true'] {
		cursor: progress;
		background: var(--so-btn-bg);
		transform: none;
		translate: none;
	}
	/* Both labels share one cell, so the button keeps its width while it sends. */
	.so-form__send-label {
		grid-area: 1 / 1;
	}
	.so-form__send-label:where(.so-form__send-label--off) {
		visibility: hidden;
	}

	.so-form__status {
		display: flex;
		align-items: flex-start;
		gap: var(--so-space-xs);
		max-width: 38em;
		margin: 0;
	}
	:where(.so-form--layout-centered.so-form--button-auto) .so-form__status,
	:where(.so-form--button-center) .so-form__status {
		justify-content: center;
		margin-inline: auto;
	}
	:where(.so-form--button-end) .so-form__status {
		margin-inline-start: auto;
		justify-content: end;
	}
	.so-form__status:where(:not(:empty)) {
		margin-block-start: var(--so-space-md);
	}
	/* Why it cannot send yet: the state of the form, said in one quiet line by its button. */
	.so-form__status:where(.so-form__status--setup) {
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-form-muted);
	}
	/* That it is sending: small and quiet. That it sent, or did not: the visitor's next step. */
	.so-form__status:where(.so-form__status--sending) {
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-form-muted);
	}
	.so-form__status:where(.so-form__status--sent, .so-form__status--error) {
		font-weight: var(--so-text-button-weight);
	}
	.so-form__status:where(.so-form__status--error) {
		color: var(--so-form-error);
	}

	/* Forced colours: a ticked box in the system's highlight, its focus ring and a wrong box's thicker edge in a system
	   colour of their own (adjustment is off on the box), and a wrong field's thicker edge as an outline. */
	@media (forced-colors: active) {
		:where(.so-form__toggle:checked) + .so-form__box {
			border-color: Highlight;
			background: Highlight;
			color: HighlightText;
		}
		:where(.so-form__toggle:checked) + .so-form__box:where(.so-form__box--radio) {
			box-shadow: inset 0 0 0 0.3rem Canvas;
		}
		:where(.so-form__toggle:focus-visible) + .so-form__box {
			outline-color: CanvasText;
		}
		:where(.so-form__toggle[aria-invalid='true']:not(:checked), .so-form__choices[aria-invalid='true'] .so-form__toggle:not(:checked)) + .so-form__box {
			border-color: CanvasText;
			box-shadow: inset 0 0 0 1px CanvasText;
		}
		.so-form__control:where([aria-invalid='true']:not(:focus-visible)) {
			outline: 1px solid CanvasText;
			outline-offset: -2px;
		}
	}
</style>
