<script>
	/**
	 * Contact form that sends messages to an external form service: an HTTPS form endpoint (Formspree, Basin,
	 * Getform and similar), Web3Forms or Netlify Forms.
	 *
	 * Two layouts. Ledger is the heading in a rail beside the form. Desk is the whole enquiry page: the heading and
	 * a line on when to expect a reply, then the direct ways to reach the place (each a tappable call or email, which
	 * is how an enquiry gets made before the form is connected), the form in a raised panel, and a numbered "what
	 * happens next" under the routes on a wide screen and under the form on a phone.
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
	 * required one needs at least one ticked once the page is live. A file is the browser's own chooser, offering the
	 * kinds of file the field accepts, and sends the whole form as parts, the way files travel. A hidden field is never
	 * shown: it is sent with the answers as its value, or without one as the path of the page the form was sent from,
	 * which tells the forms on a collection's pages apart.
	 *
	 * The privacy notice is a line of text, with links, above the send button: how the answers are used, and where the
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
	 *
	 * A field can start with what the visitor chose on the page that sent them here (its prefillFrom): the home, room or
	 * tour an action asked about, or the action's own words ("Ask about similar homes"), which the action's link carries
	 * in the address (?waypost-about=…&waypost-ask=…). A dropdown or single choice picks the one choice of that label or
	 * value, and a text field takes the words, once the page is live and only while the field is unanswered, so an answer
	 * the visitor gave and Back brought back stays theirs. Back and Forward carry nothing, and the address drops them once
	 * used, so a return to this page never chooses again what the visitor has since changed or cleared. A link without
	 * them opens the form as it is.
	 */
	import { flushSync, tick } from 'svelte';
	import { resolve } from '$app/paths';
	import { navigating, page } from '$app/state';
	import { afterNavigate, replaceState } from '$app/navigation';
	import { has, isDate } from '../runtime/util.js';
	import { visitorText, visitorTextLang } from '../runtime/visitor-text.js';
	import { siteAddress } from '../runtime/site-address.js';
	import SoRichText from '../runtime/RichText.svelte';
	import SoIcon from '../runtime/Icon.svelte';
	import SoLink from '../runtime/Link.svelte';
	import SoTurnstile from '../runtime/Turnstile.svelte';

	let {
		eyebrow = 'Get in touch',
		heading = 'Send us an enquiry',
		headingLevel = 'h2',
		lead = 'Tell us what you have in mind and the best way to reach you. We will reply to agree the details.',
		routesHeading = '',
		routes = [],
		nextHeading = '',
		next = [],
		optionalLabel = 'optional',
		setupNote = '',
		formLabel = '',
		provider = 'endpoint',
		endpoint = '',
		accessKey = '',
		turnstileSiteKey = '',
		formName = 'contact',
		fields,
		pairFields = true,
		submitLabel = 'Send enquiry',
		successMessage = 'Thank you. We have your enquiry and will reply to agree the details.',
		errorMessage = 'We could not send your enquiry. Please try again.',
		privacyNotice = [],
		redirect = null,
		variant_tone = 'default',
		variant_layout = 'ledger',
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
	// An unfinished field still needs a visible name, including a choice group and its legend.
	const fieldLabel = (field, i) => has(field?.label) ? field.label : has(field?.name) ? field.name : text().formField.replace('{number}', String(Number(i) + 1));
	const hasFields = $derived((fields ?? []).some((field) => field?.type !== 'hidden'));
	// Each arrival on a page, the form's first included: a form in the header or footer stays as the visitor moves on.
	let visits = 0;
	// Set while the page after sending waits for the analytics' reports (count).
	let leaving = null;
	// The visitor moved on: a send's wait for the page after sending no longer holds this form back.
	afterNavigate(() => (visits++, (leaving = null)));
	let status = $state('idle');
	// The first wrong field's label and problem, said in a live region: a field that already has focus gets no announcement from moving focus to it.
	let announce = $state('');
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
	const textLang = visitorTextLang();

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
	const intro = $derived(has(eyebrow) || has(heading) || has(lead));
	// The desk layout: the page's one enquiry, as the heading, the direct ways to reach the place (a call or an email
	// that works whether or not this form is connected), the form in a panel, and what happens once it is sent.
	const desk = $derived(['desk', 'panel', 'key', 'direct', 'sheet'].includes(variant_layout));
	const named = (route) => has(route.label) || has(route.value);
	const described = (step) => has(step.title) || has(step.text);
	const hasRoutes = $derived(desk && Array.isArray(routes) && routes.some(named));
	const hasNext = $derived(desk && Array.isArray(next) && next.some(described));
	// Keep a full-height colour panel even when its last one or two parts have been removed.
	const panelRows = $derived(Number(intro) + Number(hasRoutes) + Number(hasNext));
	const layout = $derived(desk ? variant_layout : 'ledger');
	// A link that goes somewhere: the editor holds its type and target, the built site its address.
	const linked = (link) => !!link && (typeof link.href === 'string' ? link.href.trim() !== '' : !!link.type && link.type !== 'none' && String(link.target ?? '').trim() !== '');
	// A telephone number, which reads left to right on a page in any direction.
	const dialled = (link) => link?.type === 'tel' || (typeof link?.href === 'string' && link.href.startsWith('tel:'));
	// While the form sends nowhere, the ways in that do work (a call, an email) stand in the form's own place.
	const ways = $derived(hasRoutes && !ready ? routes.filter((route) => named(route) && linked(route.link)) : []);
	const formBesideAside = $derived(hasNext && (layout === 'key' || layout === 'direct'));
	const headingBesideLead = $derived((layout === 'direct' || layout === 'sheet') && has(heading) && has(lead));

	// Short answers (a name, an email address, a phone number) pair up side by side on a wide form. In a run of an odd
	// number of them the first takes the whole row, so no field is left alone in half of one.
	// A hidden field takes no place, so the fields either side of it pair as though it were not there.
	const isHidden = (field) => field?.type === 'hidden';
	const isShort = (field) => !['textarea', 'choice', 'checkboxes', 'checkbox', 'file', 'hidden'].includes(field?.type);
	const paired = $derived.by(() => {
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
	const notice = $derived(!connected ? text().formNotConnected : ambiguous ? text().formDuplicateNames : unchoosable ? text().formNoChoices : status === 'sending' ? text().formSendingStatus : status === 'sent' ? has(successMessage) ? successMessage : text().formSent : '');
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

	// The key a field named like this is sent under (the same slug its own control gets).
	const fieldNameOf = (name) => fieldName({ name }, 0);

	// The field's own control: its input, or the first radio button of its group, whose validity is the group's.
	const controlOf = (form, i) => form.querySelector('[data-field="' + i + '"]');
	// What the browser says is wrong with a field's answer, or '' when nothing is. Its words are in the browser's
	// language, which the page cannot read, so where they show they claim none and take their own direction.
	function problemOf(form, i) {
		const control = controlOf(form, i);
		// A date that must come after another (a departure after its arrival): the browser's own custom validity,
		// worded by the author, so it is checked, shown and focused like any other problem.
		if (fields?.[i]?.type === 'date' && has(fields[i].after) && control) {
			const other = form.elements[fieldNameOf(fields[i].after)];
			const early = !!control.value && !!other?.value && control.value <= other.value;
			control.setCustomValidity(early ? String(fields[i].afterMessage || '').trim() || 'Choose a later date.' : '');
		}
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
	// The day after another date field's answer, by position: what a date that must come after it starts from.
	let afterMin = $state({});
	const dayAfter = (value) => {
		const next = new Date(value + 'T00:00:00Z');
		next.setUTCDate(next.getUTCDate() + 1);
		return next.toISOString().slice(0, 10);
	};
	function limitsOf(field, i) {
		const clean = (value) => String(value ?? '').trim();
		if (field?.type === 'date') {
			const earliest = clean(field.minDate);
			const latest = isDate(clean(field.maxDate)) ? clean(field.maxDate) : undefined;
			const later = (a, b) => (a && b ? (a > b ? a : b) : a || b);
			const first = earliest.toLowerCase() === 'today' ? today : isDate(earliest) ? earliest : undefined;
			const min = later(first, isDate(afterMin[i] ?? '') ? afterMin[i] : undefined);
			// A start that comes from today or from another answer, and passes the latest date, leaves no date to choose: both limits stay, so the browser says so.
			return min && latest && min > latest ? (min === first && first !== today ? {} : { min, max: latest }) : { min, max: latest };
		}
		if (field?.type === 'number') {
			const number = (value) => (/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:e[-+]?\d+)?$/i.test(clean(value)) && Number.isFinite(Number(clean(value))) ? clean(value) : undefined);
			let [min, max] = [number(field.minNumber), number(field.maxNumber)];
			// Whole numbers count from a whole number: the least rounds up and the greatest down.
			if (field.wholeNumbers) {
				if (min !== undefined) min = String(Math.ceil(Number(min)));
				if (max !== undefined) max = String(Math.floor(Number(max)));
				// No whole number between the two: keep them as written, so the browser says so.
				if (min !== undefined && max !== undefined && Number(min) > Number(max)) [min, max] = [number(field.minNumber), number(field.maxNumber)];
			}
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
		// A field another date must come after: those that already show a problem are checked again.
		(fields ?? []).forEach((other, j) => {
			if (j === i || other?.type !== 'date' || !has(other.after) || fieldNameOf(other.after) !== names[i]) return;
			// Its picker starts the day after this answer.
			const answer = event.currentTarget.value;
			if (isDate(answer)) afterMin[j] = dayAfter(answer);
			else delete afterMin[j];
		});
		// The pickers' new limits reach the inputs before any problem is read from them.
		flushSync();
		(fields ?? []).forEach((other, j) => {
			if (j === i || !problems[j] || other?.type !== 'date' || !has(other.after) || fieldNameOf(other.after) !== names[i]) return;
			const problem = problemOf(event.currentTarget.form, j);
			if (problem) problems[j] = problem;
			else delete problems[j];
		});
		if (!problems[i]) return;
		const problem = problemOf(event.currentTarget.form, i);
		if (problem) problems[i] = problem;
		else delete problems[i];
	}

	// A date picker reads today again as it opens, and one that must come after another date reads that date from its
	// control: a draft the browser restored (Back to the page) fills the controls without an input event.
	function opened(i, event) {
		today = localDay();
		const after = fields?.[i]?.after;
		if (!has(after)) return;
		const source = event.currentTarget.form?.elements.namedItem(fieldNameOf(after));
		const answer = source && 'value' in source ? source.value : '';
		if (isDate(answer)) afterMin[i] = dayAfter(answer);
		else delete afterMin[i];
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

	// What an action on the page before carries in the address: what it asks about, and its own words.
	const CARRIED = { about: 'waypost-about', ask: 'waypost-ask' };
	// The field types that can start with a carried answer: a choice from the list, or the words themselves.
	const CARRIES = ['select', 'choice', 'text', 'textarea'];
	let formElement = $state();
	let carrying = 0;
	// After SvelteKit gives back a draft (on Back, after these hooks; on arriving, just after them), so a carried answer
	// only ever fills a field the draft left unanswered. Read from the address now: another form on the page may drop it first.
	// Back and Forward return to answers the visitor already had, which may be a choice they cleared: nothing is carried then.
	afterNavigate((navigation) => {
		cancelAnimationFrame(carrying);
		const url = navigation.to?.url;
		if (so_editing || navigation.type === 'popstate' || !url || !Object.values(CARRIED).some((key) => url.searchParams.has(key))) return;
		const given = { about: url.searchParams.get(CARRIED.about) ?? '', ask: url.searchParams.get(CARRIED.ask) ?? '' };
		carrying = requestAnimationFrame(() => carry(given, url));
	});
	$effect(() => () => cancelAnimationFrame(carrying));

	// Where the one choice a carried answer names is among the field's choices, by its label (the words a visitor reads, as a
	// listing's title is), else by the value it is sent as, ignoring case and the spaces at either end: -1 for none, and
	// when two would do. A renamed choice keeps its first label as its value, so the label comes first.
	function choiceFor(field, answer) {
		const want = answer.trim().toLowerCase();
		const choices = choicesOf(field);
		for (const key of ['label', 'value']) {
			const found = choices.flatMap((choice, at) => (choice[key].trim().toLowerCase() === want ? [at] : []));
			if (found.length) return found.length === 1 ? found[0] : -1;
		}
		return -1;
	}

	// Fills each field that takes a carried answer and has none yet, with no input event: the visitor has not answered.
	function carry(given, url) {
		const form = formElement;
		if (!form?.isConnected || so_editing || status === 'sending') return;
		let picked = false;
		(fields ?? []).forEach((field, i) => {
			const answer = Object.hasOwn(given, field?.prefillFrom ?? '') ? given[field.prefillFrom].trim() : '';
			if (!answer || !CARRIES.includes(field.type ?? 'text')) return;
			const control = controlOf(form, i);
			if (!control) return;
			if (field.type === 'select' || field.type === 'choice') {
				const at = choiceFor(field, answer);
				if (at < 0) return;
				if (field.type === 'select') {
					// The dropdown's first option is the empty one.
					if (control.selectedOptions[0]?.value || !control.options[at + 1]) return;
					control.options[at + 1].selected = true;
					picked = true;
				} else {
					const buttons = [...(control.closest('fieldset')?.querySelectorAll('input[type="radio"]') ?? [])];
					if (buttons.some((button) => button.checked) || !buttons[at]) return;
					buttons[at].checked = true;
				}
			} else if (!control.value) control.value = answer.slice(0, 500);
		});
		if (picked) readers.forEach((read) => read());
		// The address as it was before: the carried answers are used. Only while the visitor is still on that visit.
		if (location.href !== url.href || navigating.type) return;
		const left = new URL(location.href);
		Object.values(CARRIED).forEach((key) => left.searchParams.delete(key));
		replaceState(left, page.state).catch(() => {});
	}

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
		announce = '';
		if (first !== undefined) {
			await tick();
			const control = controlOf(form, first);
			// Moving focus reads the field and its problem; the status line is for a field that already has focus.
			if (control && document.activeElement === control) announce = fieldLabel(fields[first], first) + ': ' + found[first];
			if (status === 'sent' || status === 'error') status = 'idle';
			control?.focus();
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

{#snippet required(field)}{#if field.required}<span class="so-form__required" aria-hidden="true"> *</span>{:else if has(optionalLabel)}<span class="so-form__optional">{' '}({optionalLabel})</span>{/if}{/snippet}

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
			name={names[i]}
			data-field={i}
			data-draft-field={field.id ?? i}
			required={field.required}
			readonly={status === 'sending'}
			aria-invalid={problems[i] ? 'true' : undefined}
			aria-describedby={describedBy(field, i)}
			autocomplete={AUTOCOMPLETE[field.type] ?? (names[i] === 'name' ? 'name' : undefined)}
			inputmode={field.type === 'number' ? (field.wholeNumbers ? 'numeric' : 'decimal') : undefined}
			step={field.type === 'number' ? (field.wholeNumbers ? '1' : 'any') : undefined}
			min={limits[i]?.min}
			max={limits[i]?.max}
			onfocus={field.type === 'date' ? (event) => opened(i, event) : undefined}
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
		<span class={['so-form__send-label', status === 'sending' && 'so-form__send-label--off']} aria-hidden={status === 'sending' ? 'true' : undefined}>{has(submitLabel) ? submitLabel : text().formSubmit}</span>
		<span class={['so-form__send-label', status !== 'sending' && 'so-form__send-label--off']} aria-hidden={status !== 'sending' ? 'true' : undefined}>{text().formSending}</span>
	</button>
{/snippet}

{#if intro || hasRoutes || hasFields || hasNext || so_editing}
	<section class={['so-form', 'so-section', `so-form--tone-${variant_tone}`, `so-form--layout-${layout}`, desk && 'so-form--enquiry', so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
		<div style:--form-panel-rows={layout === 'panel' ? Math.max(1, panelRows) : undefined} class={['so-form__inner', intro && !desk && 'so-form__inner--split', desk && 'so-form__inner--enquiry', layout === 'key' && !hasRoutes && !hasNext && 'so-form__inner--key-title', layout === 'desk' && 'so-form__inner--desk', so_o?.container]}>
			{#if intro}
				<div class={['so-form__intro', so_o?.intro, (layout === 'ledger' || layout === 'desk') && so_o?.introColumn]}>
					{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['so-form__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
					<!-- The heading's level is the placement's choice; a literal tag for each, so project copies keep the same heading choices. -->
					{#if has(heading)}
						<div class={['so-form__heading-cell', headingBesideLead && so_o?.headingColumn]}>
							{#if headingLevel === 'h1'}<h1 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h1>
							{:else if headingLevel === 'h3'}<h3 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h3>
							{:else if headingLevel === 'h4'}<h4 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h4>
							{:else if headingLevel === 'h5'}<h5 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h5>
							{:else if headingLevel === 'h6'}<h6 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h6>
							{:else}<h2 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h2>
							{/if}
						</div>
					{/if}
					{#if has(lead)}
						<div class={['so-form__lead-cell', headingBesideLead && so_o?.leadColumn]}>
							<p data-so-text={so_text?.('lead')} class={['so-form__lead', so_o?.lead]}>{lead}</p>
						</div>
					{/if}
				</div>
			{/if}
			{#if hasRoutes}
				<div class="so-form__routes">
					{#if has(routesHeading)}<p data-so-text={so_text?.('routesHeading')} class="so-form__aside-label">{routesHeading}</p>{/if}
					<ul class={['so-form__route-list', so_o?.routes]} role="list">
						{#each routes as route (route.id)}
							{#if named(route)}
								<li class={['so-form__route', so_o?.route, so_oi?.[route.id]?.route]}>
									{#if linked(route.link)}
										<SoLink link={route.link} appearance="plain" class={['so-form__route-row', has(route.icon) && 'so-form__route-row--icon']}>
											{#if has(route.icon)}<span class="so-form__route-icon"><SoIcon name={route.icon} /></span>{/if}
											<span data-so-text={so_text?.('routes.label', route.id)} class="so-form__route-label">{route.label}</span>
											<span data-so-text={so_text?.('routes.value', route.id)} class="so-form__route-value so-form__route-value--link" dir={dialled(route.link) ? 'ltr' : undefined}>{#each String(route.value ?? '').split(/(?=@)/) as part, k}{#if k}<wbr />{/if}{part}{/each}</span>
											<svg class="so-form__route-go" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8h9M8.5 4l4 4-4 4" /></svg>
										</SoLink>
									{:else}
										<div class={['so-form__route-row', has(route.icon) && 'so-form__route-row--icon']}>
											{#if has(route.icon)}<span class="so-form__route-icon"><SoIcon name={route.icon} /></span>{/if}
											<span data-so-text={so_text?.('routes.label', route.id)} class="so-form__route-label">{route.label}</span>
											<span data-so-text={so_text?.('routes.value', route.id)} class="so-form__route-value">{route.value}</span>
										</div>
									{/if}
								</li>
							{/if}
						{/each}
					</ul>
				</div>
			{/if}
			{#if hasFields}
				<div class={['so-form__body', so_o?.panel, intro && (layout === 'ledger' || layout === 'desk') && so_o?.formPanelColumn, formBesideAside && so_o?.formColumn]}>
					<!-- Not connected: said first, where the visitor starts, with the way in that does work. A static line, so it is not announced twice. -->
					{#if desk && !ready}
						<div class="so-form__setup" id={uid + '-setup'}>
							<p class="so-form__setup-text">{@render mark('setup')}<span>{notice}{#if !connected && has(setupNote)}{' '}{setupNote}{/if}</span></p>
							{#if ways.length}
								<ul class="so-form__ways" role="list">
									{#each ways as way (way.id)}<li><SoLink link={way.link} appearance="plain" class="so-form__way"><bdi>{has(way.value) ? way.value : way.label}</bdi></SoLink></li>{/each}
								</ul>
							{/if}
						</div>
					{/if}
					<form
						bind:this={formElement}
						class={['so-form__form', so_o?.form]}
						method="POST"
						action={nativeAction}
						enctype={sendsFiles ? 'multipart/form-data' : undefined}
						data-project-endpoint={provider === 'endpoint' && action && !/^https:/i.test(action) ? '' : undefined}
						name={provider === 'netlify' ? netlifyName : undefined}
						data-netlify={provider === 'netlify' ? 'true' : undefined}
						netlify-honeypot={provider === 'netlify' ? honeypot : undefined}
						aria-labelledby={has(heading) ? uid + '-heading' : undefined}
						aria-label={has(heading) ? undefined : has(formLabel) ? formLabel : has(submitLabel) ? submitLabel : text().formSubmit}
						aria-describedby={!ready ? uid + '-setup' : undefined}
						aria-busy={status === 'sending'}
						novalidate={live || undefined}
						data-keep-draft
						ondraftsendstate={(event) => (status = event.detail === 'sending' ? 'sending' : 'idle')}
						onsubmit={submit}
						onreset={() => (afterMin = {})}
					>
						{#if provider === 'netlify'}<input type="hidden" name="form-name" value={netlifyName} />{/if}
						{#if provider === 'web3forms'}<input type="hidden" name="access_key" value={key} />{/if}
						{#if nativeRedirect}<input type="hidden" name="redirect" value={nativeRedirect} />{/if}
						{#each fields as field, i (field.id)}
							{#if field.type === 'choice' || field.type === 'checkboxes'}
								<!-- Disabled while a message sends, as the text fields are read-only: its answers were already taken. -->
								<!-- Radio buttons are a radio group, so it can say its answer is missing; each button is read with the group's
								     problem. A group of checkboxes is a group by its legend. -->
								<fieldset class="so-form__field so-form__choices" role={field.type === 'choice' ? 'radiogroup' : undefined} aria-required={field.type === 'choice' && field.required ? 'true' : undefined} aria-invalid={problems[i] ? 'true' : undefined} disabled={status === 'sending'}>
									<!-- A checkbox in a required group is not itself required, so the group says so in its name, in the page's words. -->
									<legend class={['so-form__label', so_o?.label]}>{fieldLabel(field, i)}{@render required(field)}{#if field.type === 'checkboxes' && field.required}<span class="so-visually-hidden" lang={textLang('formChooseSome')}>{' '}{text().formChooseSome}</span>{/if}</legend>
									<div class="so-form__options">
										{#each choicesOf(field) as choice, j (choice.key)}
											<!-- The radio button covers its whole row, so the row is the target; the circle is drawn beside the words. -->
											<label class="so-form__option">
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
												<span class={['so-form__option-text', so_o?.label]}>{choice.label}</span>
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
						<p id={!desk && !ready ? uid + '-setup' : undefined} class={['so-form__status', 'so-form__status--' + noticeKind]} role="status">{#if notice && !(desk && noticeKind === 'setup')}{#if noticeKind === 'setup' || noticeKind === 'sent'}{@render mark(noticeKind)}{/if}<span>{notice}</span>{/if}</p>
						<p class="so-visually-hidden" role="status">{announce}</p>
						<p class="so-form__status so-form__status--error" role="alert">{#if status === 'error'}{@render mark('error')}<span>{has(errorMessage) ? errorMessage : text().formFailed}</span>{/if}</p>
					</div>
				</div>
			{/if}
			{#if hasNext}
				<div class={['so-form__next', so_o?.nextPanel, formBesideAside && so_o?.asideColumn]}>
					{#if has(nextHeading)}<p data-so-text={so_text?.('nextHeading')} class="so-form__aside-label">{nextHeading}</p>{/if}
					<ol class={['so-form__steps', so_o?.steps]} role="list">
						{#each next as step (step.id)}
							{#if described(step)}
								<li class={['so-form__step', so_o?.step, so_oi?.[step.id]?.step]}>
									<span class="so-form__step-title" data-so-text={so_text?.('next.title', step.id)}>{step.title}</span>
									{#if has(step.text)}<span class="so-form__step-text" data-so-text={so_text?.('next.text', step.id)}>{step.text}</span>{/if}
								</li>
							{/if}
						{/each}
					</ol>
				</div>
			{/if}
		</div>
	</section>
{:else if so_id}
	<span id={so_id}></span>
{/if}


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
		/* The rules the rail and the form hang from. */
		--so-form-strong: var(--so-color-text);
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
	   what is left to it (a file chooser, a list that opens) for a dark page. */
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
		--so-form-strong: var(--so-color-on-inverse);
		background: var(--so-color-inverse);
		color-scheme: dark;
	}

	.so-form__inner {
		--form-split: 4;
		--form-panel-intro-width: 11;
		--form-sheet-share: 6;
		--form-aside-split: 8;
		display: grid;
		gap: var(--so-space-2xl);
		max-width: var(--so-container-reading);
		margin-inline: auto;
	}
	/* The heading in a rail at the start and the form in the wide column beside it, each hung from a strong rule, as a
	   contact page reads. Stacked, the rail's rule is the only one. */
	.so-form__inner:where(.so-form__inner--split) {
		max-width: var(--so-container-content);
	}
	@media (min-width: 1024px) {
		.so-form__inner:where(.so-form__inner--split) {
			grid-template-columns: calc((100% - var(--so-space-2xl)) * var(--form-split) / 12) minmax(0, 1fr);
			column-gap: var(--so-space-2xl);
			align-items: start;
		}
		.so-form__body:where(.so-form__inner--split > *) {
			padding-block-start: var(--so-space-lg);
			border-block-start: 1px solid var(--so-form-strong);
		}
	}

	/* The eyebrow sits on the heading; the lead takes a step of its own. */
	.so-form__intro {
		--form-heading-split: 7;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		padding-block-start: var(--so-space-lg);
		border-block-start: 1px solid var(--so-form-strong);
	}
	.so-form__heading-cell,
	.so-form__lead-cell {
		display: contents;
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
		color: var(--so-form-mark, var(--so-color-accent));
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
		margin-block-start: var(--so-space-md);
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		letter-spacing: var(--so-text-lead-tracking);
		color: var(--so-form-muted);
	}

	.so-form__body {
		container: enquiry / inline-size;
		min-width: 0;
	}
	.so-form__form {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		column-gap: var(--so-space-lg);
	}
	/*
	 * Label to control 8px, the error 8px under the control, and fields 24px apart (the 8px gap before the error's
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
	@container enquiry (min-width: 29rem) {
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
	/* A control keeps its own height when the field beside it has a hint under its control (which makes the shared row
	   taller), so paired controls stay level along their top edge. */
	:where(.so-form__field) > .so-form__control,
	:where(.so-form__field) > .so-form__hinted {
		align-self: start;
	}
	.so-form__required {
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
		padding-inline: var(--so-space-md);
		border: 1px solid var(--so-form-edge);
		border-radius: var(--so-radius-sm);
		background: var(--so-form-field);
		color: var(--so-form-ink);
		font: inherit;
	}
	/* The first field to put right is scrolled to with its label in view, not under the header. */
	.so-form__control,
	.so-form__toggle {
		scroll-margin-block-start: calc(var(--so-header-offset, 4.5rem) + 3.5rem);
	}
	/* The muted tone at full strength: it is already the faintest ink that stays readable on the field. */
	.so-form__control::placeholder {
		color: var(--so-form-muted);
		opacity: 1;
	}
	/* Opens five lines tall and is never dragged shorter than that (the lines, the padding and the edge); longer text
	   scrolls under a scrollbar in the muted tone rather than the browser's grey. */
	.so-form__control:where(textarea) {
		min-height: calc(5lh + 2 * var(--so-space-xs) + 2px);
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
		outline-offset: 3px;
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
		padding-block: var(--so-space-xs);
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
		margin-block-start: var(--so-space-xs);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-form-muted);
	}
	/* The whole of an answer its closed dropdown cuts short, on the lines under it: the answer itself, so in the
	   field's own ink, where the hint is quiet. */
	.so-form__chosen {
		display: block;
		margin-block-start: var(--so-space-xs);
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
		margin-block-start: var(--so-space-xs);
	}

	.so-form__error {
		display: flex;
		align-items: flex-start;
		gap: var(--so-space-xs);
		max-width: 34em;
		margin: 0;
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

	/* The box drawn for a checkbox or radio button. Its states, in the order they give way to one another. */
	.so-form__box {
		position: relative;
		display: grid;
		place-items: center;
		pointer-events: none;
		flex: none;
		width: 1.125rem;
		height: 1.125rem;
		margin-block-start: calc((1lh - 1.125rem) / 2);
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
		border-radius: var(--so-radius-pill);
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
		outline-offset: 3px;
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
		--so-btn-fg: color-mix(in srgb, var(--so-form-ink) 84%, transparent);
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
		font-weight: var(--so-text-button-weight);
	}
	.so-form__status:where(.so-form__status--error) {
		color: var(--so-form-error);
	}

	/*
	 * Desk: the page's one enquiry. On a phone: heading and lead, the direct routes (a call and an email, each a
	 * full-width row), the form in its panel, then what happens next. From 1024px the heading, routes and next steps
	 * stack in the rail and the panel takes the wide column beside them, level with the heading, so the form is on the
	 * first screen.
	 */
	/* Stacked (a phone, a tablet): the source order is the reading order, so there is nothing to place. */
	.so-form__inner:where(.so-form__inner--enquiry) {
		max-width: var(--so-container-content);
		gap: var(--so-space-xl);
	}
	/* The heading of a page, not of a band: the theme's page-title size. */
	:where(.so-form--enquiry) .so-form__heading:where(h1) {
		font-family: var(--so-text-h1-family);
		font-size: var(--so-text-h1-size);
		line-height: var(--so-text-h1-line-height);
		font-weight: var(--so-text-h1-weight);
		letter-spacing: var(--so-text-h1-tracking);
		text-transform: var(--so-text-h1-transform, none);
	}
	:where(.so-form--enquiry) .so-form__lead {
		margin-block-start: var(--so-space-xs);
	}

	/* The small label over the routes and over the steps. */
	.so-form__aside-label {
		margin: 0 0 var(--so-space-xs);
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
		color: var(--so-form-muted);
	}

	.so-form__route-list,
	.so-form__steps {
		display: grid;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	/* A route is a row, and the whole row is the link (or, with no link, plain text): the icon, then the label over the
	   value. Touch-sized, and its focus ring is the row's. */
	.so-form__route {
		border-block-start: 1px solid color-mix(in srgb, var(--so-form-ink) 22%, transparent);
	}
	.so-form__route:where(:last-child) {
		border-block-end: 1px solid color-mix(in srgb, var(--so-form-ink) 22%, transparent);
	}
	:where(.so-form__route) :global(.so-form__route-row),
	.so-form__route-row {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		row-gap: 2px;
		align-items: start;
		padding-block: var(--so-space-xs);
		color: var(--so-form-ink);
		text-decoration: none;
	}
	:where(.so-form__route) :global(.so-form__route-row--icon),
	.so-form__route-row:where(.so-form__route-row--icon) {
		grid-template-columns: 1.5rem minmax(0, 1fr);
		column-gap: var(--so-space-md);
	}
	/* A way in is a touch target and says so with a trailing arrow; an address or hours are facts, set tighter. */
	:where(.so-form__route) :global(.so-form__route-row:where(a)) {
		min-height: 44px;
		padding-block: var(--so-space-md);
		grid-template-columns: minmax(0, 1fr) auto;
		column-gap: var(--so-space-xs);
		align-items: center;
	}
	/* With an icon, a way in keeps the facts' gap after it, so the words of every row start on one line. */
	:where(.so-form__route) :global(.so-form__route-row--icon:where(a)) {
		grid-template-columns: 1.5rem minmax(0, 1fr) auto;
		column-gap: var(--so-space-md);
	}
	.so-form__route-go {
		grid-row: 1 / span 2;
		grid-column: -2 / -1;
		inline-size: 1rem;
		block-size: 1rem;
		color: var(--so-form-muted);
	}
	/* The arrow points the way the line reads. */
	.so-form__route-go:where(:dir(rtl)) {
		transform: scaleX(-1);
	}
	.so-form__route-icon {
		grid-row: 1 / span 2;
		display: grid;
		place-items: center;
		inline-size: 1.5rem;
		block-size: 1.5rem;
		margin-block-start: 2px;
		color: var(--so-form-mark, var(--so-color-brand));
	}
	:where(.so-form--tone-inverse) .so-form__route-icon {
		color: var(--so-form-mark, var(--so-color-accent));
	}
	:where(.so-form__route-icon) :global(svg) {
		inline-size: 100%;
		block-size: 100%;
	}
	/* Missing details leave a single line in the middle of a route, beside its icon and arrow. */
	.so-form__route-label:where(:empty),
	.so-form__route-value:where(:empty),
	.so-form__step-title:where(:empty) {
		display: none;
	}
	.so-form__route-label {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
		color: var(--so-form-muted);
	}
	.so-form__route-value {
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		overflow-wrap: anywhere;
	}
	/* The ways in read at the lead size, the facts at body size. */
	.so-form__route-value:where(.so-form__route-value--link) {
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
	}
	/* In the narrow rail beside the panel (1024 to 1279px) a way in reads at body size, so an address keeps one line. */
	@media (min-width: 1024px) and (max-width: 1279.98px) {
		.so-form__route-value:where(.so-form__route-value--link) {
			font-size: var(--so-text-body-size);
			line-height: var(--so-text-body-line-height);
		}
	}
	.so-form__route-label,
	.so-form__route-value {
		grid-column: 1;
	}
	/* A telephone number reads left to right on any page, and keeps to the start of its row. */
	.so-form__route-value:where([dir='ltr']) {
		justify-self: start;
	}
	:global(:where(.so-form__route-row--icon)) > .so-form__route-label,
	:global(:where(.so-form__route-row--icon)) > .so-form__route-value {
		grid-column: 2;
	}
	@media (hover: hover) {
		:where(.so-form__route) :global(:where(a.so-form__route-row:hover) .so-form__route-value) {
			text-decoration: underline;
			text-underline-offset: 0.2em;
		}
	}
	:where(.so-form__route) :global(.so-form__route-row:where(a:focus-visible)) {
		outline: 2px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: 3px;
	}

	/* The form's panel: a raised sheet on the section's ground, with a strong rule at its head, as the rest of the
	   theme's panels. */
	:where(.so-form--layout-desk > .so-form__inner) > .so-form__body {
		padding: var(--so-space-lg);
		background: var(--so-form-field);
		border: 1px solid color-mix(in srgb, var(--so-form-ink) 18%, transparent);
		border-block-start: 2px solid var(--so-form-strong);
	}

	/* What happens next: numbered, a line each. */
	.so-form__steps {
		counter-reset: so-form-step;
		gap: var(--so-space-md);
	}
	.so-form__step {
		display: grid;
		grid-template-columns: 2rem minmax(0, 1fr);
		column-gap: var(--so-space-xs);
		counter-increment: so-form-step;
	}
	.so-form__step::before {
		content: counter(so-form-step);
		grid-row: 1 / span 2;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: 1;
		color: var(--so-form-mark, var(--so-color-brand));
	}
	:where(.so-form--tone-inverse) .so-form__step::before {
		color: var(--so-form-mark, var(--so-color-accent));
	}
	.so-form__step-title {
		font-weight: var(--so-text-button-weight);
		line-height: var(--so-text-body-line-height);
	}
	.so-form__step-text {
		color: var(--so-form-muted);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
	}

	/* Not connected: the first thing over the fields it explains, with the ways in that do work at a size to press. */
	.so-form__setup {
		display: grid;
		gap: var(--so-space-xs);
		margin: 0 0 var(--so-space-lg);
		padding-block: var(--so-space-md);
		border-block: 1px solid color-mix(in srgb, var(--so-form-ink) 22%, transparent);
	}
	.so-form__setup-text {
		display: flex;
		align-items: flex-start;
		gap: var(--so-space-xs);
		margin: 0;
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-form-muted);
	}
	.so-form__ways {
		display: flex;
		flex-wrap: wrap;
		column-gap: var(--so-space-lg);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	:where(.so-form__ways) :global(.so-form__way) {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-weight: var(--so-text-button-weight);
		color: var(--so-form-ink);
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
		overflow-wrap: anywhere;
	}
	.so-form__optional {
		font-weight: var(--so-text-body-weight);
		color: var(--so-form-muted);
	}

	/* A tablet's panel stays a form's width, not the page's. */
	@media (min-width: 768px) and (max-width: 1023.98px) {
		:where(.so-form--layout-desk > .so-form__inner) > .so-form__body {
			max-inline-size: 44rem;
		}
	}
	@media (min-width: 1024px) {
		.so-form__inner:where(.so-form__inner--desk) {
			grid-template-columns: calc((100% - var(--so-space-2xl)) * var(--form-split) / 12) minmax(0, 1fr);
			grid-template-rows: auto auto 1fr;
			column-gap: var(--so-space-2xl);
			row-gap: var(--so-space-xl);
			align-items: start;
		}
		/* The rail's parts take the first column in turn; the panel spans the rows beside them. */
		:where(.so-form__inner--desk) > .so-form__intro,
		:where(.so-form__inner--desk) > .so-form__routes,
		:where(.so-form__inner--desk) > .so-form__next {
			grid-column: 1;
		}
		:where(.so-form__inner--desk) > .so-form__body {
			grid-column: 2;
			grid-row: 1 / span 3;
		}
		:where(.so-form--layout-desk > .so-form__inner) > .so-form__body {
			padding: var(--so-space-lg);
		}
	}
	@media (min-width: 1280px) {
		:where(.so-form--layout-desk > .so-form__inner) > .so-form__body {
			padding: var(--so-space-xl);
		}
	}

	/* An address is one word: in a narrow column, or on a small phone, it is set small enough to keep its line. */
	@media (max-width: 399.98px) {
		.so-form__route-value:where(.so-form__route-value--link):where(:not([dir='ltr'])) {
			font-size: var(--so-text-small-size);
			line-height: var(--so-text-body-line-height);
		}
	}

	/*
	 * The other enquiry pages, each the same parts in another arrangement: a panel of colour beside the form (panel), the
	 * form first with a tall key column at its end (key), the telephone and the office large over the form (direct), and
	 * three ruled columns like a drawing sheet (sheet). On a phone each is the heading, the ways in, the form, then what
	 * follows it. The grounds run to the window's edge and the words keep to the content edge.
	 */
	.so-form:where(.so-form--layout-panel, .so-form--layout-key, .so-form--layout-direct) {
		--form-edge: max(var(--so-container-gutter), calc((100cqw - var(--so-container-content)) / 2));
		padding: 0;
		background: var(--so-color-background);
	}
	.so-form:where(.so-form--tone-muted):where(.so-form--layout-panel, .so-form--layout-key, .so-form--layout-direct) {
		background: var(--so-color-surface-alt);
	}
	.so-form:where(.so-form--tone-inverse):where(.so-form--layout-panel, .so-form--layout-key, .so-form--layout-direct) {
		background: var(--so-color-inverse);
	}
	.so-form__inner:where(.so-form--layout-panel > *, .so-form--layout-key > *, .so-form--layout-direct > *) {
		container-type: inline-size;
		max-width: none;
		gap: 0;
	}
	:is(.so-form__intro, .so-form__routes, .so-form__body, .so-form__next):where(.so-form--layout-panel *, .so-form--layout-key *, .so-form--layout-direct *) {
		padding-block: var(--so-space-xl);
		padding-inline: var(--form-edge);
		border-block-start: 0;
	}
	/* The parts that stand on a ground of their own take its ink, and so do their icons, rules and focus rings. */
	:is(.so-form__intro, .so-form__routes):where(.so-form--layout-panel *, .so-form--layout-direct *),
	.so-form__next:where(.so-form--layout-panel *) {
		--so-form-ink: var(--so-color-intro-text, var(--so-color-text));
		--so-form-muted: var(--so-color-intro-text, var(--so-color-text));
		--so-form-mark: var(--so-color-intro-text, var(--so-color-brand));
		--so-surface-ink: var(--so-form-ink);
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 64%, transparent);
		background: var(--so-color-intro, var(--so-color-surface-alt));
		color: var(--so-form-ink);
	}
	.so-form__intro:where(.so-form__inner--key-title > *),
	:is(.so-form__routes, .so-form__next):where(.so-form--layout-key *) {
		--so-form-ink: var(--so-color-key-text, var(--so-color-text));
		--so-form-muted: var(--so-color-key-text, var(--so-color-text));
		--so-form-mark: var(--so-color-key-text, var(--so-color-brand));
		--so-surface-ink: var(--so-form-ink);
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 64%, transparent);
		background: var(--so-color-key, var(--so-color-surface-alt));
		color: var(--so-form-ink);
	}
	.so-form__routes:where(.so-form--layout-panel *, .so-form--layout-direct *):where(:not(:first-child)) {
		padding-block-start: 0;
	}
	/* The telephone leads this page, so its number is in the display face. */
	:where(.so-form--layout-direct) .so-form__route-value:where([dir='ltr']) {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		font-variant-numeric: lining-nums tabular-nums;
	}
	.so-form__eyebrow:where(.so-form--layout-panel *, .so-form--layout-direct *, .so-form__inner--key-title *) {
		color: currentColor;
	}
	.so-form__steps:where(.so-form--layout-sheet *) {
		gap: 0;
	}
	.so-form__step:where(.so-form--layout-sheet *) {
		padding-block: var(--so-space-md);
		border-block-start: 1px solid color-mix(in srgb, var(--so-form-ink) 22%, transparent);
	}

	/* A direct contact page can remain useful with just its routes. */
	.so-form__inner:where(:not(:has(> .so-form__body))) {
		display: flex;
		flex-direction: column;
	}
	@media (min-width: 1024px) {
		/* Panel: the colour takes the start of the window from top to bottom; the form is on the page beside it. */
		.so-form__inner:where(.so-form--layout-panel > *) {
			grid-template-columns: minmax(0, calc(100% * var(--form-panel-intro-width) / 24)) minmax(0, 1fr);
			grid-template-rows: repeat(var(--form-panel-rows), auto);
			align-content: stretch;
		}
		:is(.so-form__intro, .so-form__routes, .so-form__next):where(.so-form--layout-panel *) {
			grid-column: 1;
			padding-inline: var(--form-edge) var(--so-space-2xl);
		}
		:is(.so-form__intro, .so-form__routes, .so-form__next):where(.so-form--layout-panel *):where(:first-child) {
			padding-block-start: var(--so-space-2xl);
		}
		.so-form__next:where(.so-form--layout-panel *):where(.so-form__intro ~ *, .so-form__routes ~ *) {
			padding-block-start: 0;
		}
		.so-form__body:where(.so-form--layout-panel *) {
			grid-column: 2;
			grid-row: 1 / -1;
			padding-block: var(--so-space-2xl);
			padding-inline: var(--so-space-2xl) var(--form-edge);
		}

		.so-form__inner:where(.so-form--layout-key > *, .so-form--layout-direct > *) {
			grid-template-columns: minmax(0, calc(100% * var(--form-aside-split) / 12)) minmax(0, 1fr);
			/* A wider form borrows some of the aside's outer inset so its text still has room. */
			--form-aside-edge: max(var(--so-container-gutter), calc(var(--form-edge) - max(0, var(--form-aside-split) - 8) * 100cqw / 12));
		}

		/* Key: the heading and the form at the start, the key colour down the end. */
		.so-form__inner:where(.so-form--layout-key > *) {
			grid-template-rows: auto 1fr;
		}
		.so-form__inner:where(.so-form__inner--key-title) {
			grid-template-columns: minmax(0, 1fr) minmax(0, calc(100% * var(--form-aside-split) / 12));
			grid-template-rows: auto;
		}
		.so-form__intro:where(.so-form--layout-key *) {
			padding-block: var(--so-space-2xl) var(--so-space-lg);
			padding-inline: var(--form-edge) var(--so-space-2xl);
		}
		.so-form__body:where(.so-form--layout-key *) {
			grid-column: 1;
			grid-row: 2;
			padding-block: 0 var(--so-space-2xl);
			padding-inline: var(--form-edge) var(--so-space-2xl);
		}
		:is(.so-form__routes, .so-form__next):where(.so-form--layout-key *) {
			grid-column: 2;
			padding-inline: var(--so-space-xl) var(--form-aside-edge);
		}
		.so-form__routes:where(.so-form--layout-key *) {
			grid-row: 1;
			padding-block: var(--so-space-2xl) var(--so-space-lg);
		}
		/* What happens next is a route down the rest of the colour: its stages are spaced over the form's whole height,
		   large numbers joined by a line, so a long form never leaves the column empty beneath them. */
		.so-form__next:where(.so-form--layout-key *) {
			display: flex;
			flex-direction: column;
			grid-row: 2;
			padding-block: 0 var(--so-space-2xl);
		}
		.so-form__steps:where(.so-form--layout-key *) {
			flex: 1;
			grid-auto-rows: 1fr;
			gap: 0;
		}
		.so-form__step:where(.so-form--layout-key *) {
			position: relative;
			grid-template-columns: 3.5rem minmax(0, 1fr);
			grid-template-rows: auto 1fr;
			row-gap: var(--so-space-xs);
			padding-block-end: var(--so-space-lg);
		}
		.so-form__step:where(.so-form--layout-key *)::before {
			font-size: var(--so-text-h1-size);
			line-height: 1;
		}
		.so-form__step:where(.so-form--layout-key *):where(:not(:last-child))::after {
			content: '';
			position: absolute;
			inset-block: calc(var(--so-text-h1-size) + var(--so-space-xs)) var(--so-space-xs);
			inset-inline-start: 0.75rem;
			border-inline-start: 2px solid currentColor;
		}
		.so-form__step-title:where(.so-form--layout-key *) {
			font-family: var(--so-text-h3-family);
			font-size: var(--so-text-h3-size);
			line-height: var(--so-text-h3-line-height);
			font-weight: var(--so-text-h3-weight);
			letter-spacing: var(--so-text-h3-tracking);
		}
		.so-form__step-text:where(.so-form--layout-key *) {
			font-size: var(--so-text-body-size);
			line-height: var(--so-text-body-line-height);
		}

		/* Direct: the heading with its lead beside it, the ways in as one ruled row, then the form beside what follows. */
		:is(.so-form__intro, .so-form__routes):where(.so-form--layout-direct *) {
			grid-column: 1 / -1;
		}
		.so-form__intro:where(.so-form--layout-direct *) {
			display: grid;
			grid-template-columns: minmax(0, calc((100% - var(--so-space-2xl)) * var(--form-heading-split) / 12)) minmax(0, 1fr);
			column-gap: var(--so-space-2xl);
			align-items: end;
			padding-block: var(--so-space-2xl) var(--so-space-xl);
		}
		:is(.so-form__eyebrow, .so-form__heading-cell):where(.so-form--layout-direct .so-form__intro > *) {
			grid-column: 1;
		}
		:is(.so-form__heading-cell, .so-form__lead-cell):where(.so-form--layout-direct *, .so-form--layout-sheet *) {
			display: flow-root;
			min-inline-size: 0;
		}
		.so-form__lead-cell:where(.so-form--layout-direct *, .so-form--layout-sheet *) {
			grid-column: 2;
		}
		.so-form__lead:where(.so-form--layout-direct *) {
			max-width: 26em;
			margin: 0;
		}
		.so-form__route-list:where(.so-form--layout-direct *) {
			grid-auto-flow: column;
			grid-auto-columns: auto;
			justify-content: space-between;
			column-gap: var(--so-space-lg);
			border-block-start: 1px solid color-mix(in srgb, var(--so-form-ink) 40%, transparent);
		}
		.so-form__route:where(.so-form--layout-direct *):where(:nth-child(n)) {
			border: 0;
			max-inline-size: 19rem;
		}
		.so-form__route-value:where(.so-form--layout-direct *):where(:not([dir='ltr'])) {
			font-size: var(--so-text-body-size);
			line-height: var(--so-text-body-line-height);
		}
		.so-form__route-row:where(.so-form--layout-direct *),
		:where(.so-form--layout-direct .so-form__route) :global(.so-form__route-row:where(:nth-child(n))) {
			align-items: start;
			padding-block: var(--so-space-md) 0;
		}
		/* The row reads as the office's card: its arrows would stand between the facts. */
		.so-form__route-go:where(.so-form--layout-direct *, .so-form--layout-sheet *) {
			display: none;
		}
		:where(:is(.so-form--layout-direct, .so-form--layout-sheet) .so-form__route) :global(.so-form__route-row--icon:where(:nth-child(n))) {
			grid-template-columns: 1.5rem minmax(0, 1fr);
			column-gap: var(--so-space-xs);
		}
		.so-form__route-value:where(.so-form--layout-direct *, .so-form--layout-sheet *):where(.so-form__route-value--link):where(:not([dir='ltr'])):where(:nth-child(n)) {
			font-size: var(--so-text-small-size);
			line-height: var(--so-text-body-line-height);
		}
		.so-form__body:where(.so-form--layout-direct *) {
			grid-column: 1;
			padding-block: var(--so-space-2xl) var(--so-space-2xl);
			padding-inline: var(--form-edge) var(--so-space-2xl);
		}
		.so-form__next:where(.so-form--layout-direct *) {
			grid-column: 2;
			grid-row: 3;
			padding-block: var(--so-space-2xl);
			padding-inline: 0 var(--form-aside-edge);
		}
		/* The two columns start on the same row, with or without either part above. */
		.so-form__next:where(.so-form--layout-direct .so-form__inner:is(:not(:has(> .so-form__intro)), :not(:has(> .so-form__routes))) > *) {
			grid-row: 2;
		}
		.so-form__next:where(.so-form--layout-direct .so-form__inner:not(:has(> .so-form__intro, > .so-form__routes)) > *) {
			grid-row: 1;
		}
		.so-form__body:where(.so-form--layout-direct .so-form__inner:not(:has(> .so-form__next)) > *) {
			grid-column: 1 / -1;
			padding-inline: var(--form-edge);
			inline-size: 100%;
			max-inline-size: calc(var(--so-container-reading) + 2 * var(--form-edge));
			justify-self: center;
		}

		/* Sheet: the title block across the top, and under it the ways in, the form and what follows in ruled columns. */
		.so-form__inner:where(.so-form--layout-sheet > *) {
			--form-sheet-wing: calc(100% * (12 - var(--form-sheet-share)) / 24);
			grid-template-columns: minmax(0, var(--form-sheet-wing)) minmax(0, 1fr) minmax(0, var(--form-sheet-wing));
			gap: 0;
		}
		.so-form__intro:where(.so-form--layout-sheet *) {
			grid-column: 1 / -1;
			display: grid;
			grid-template-columns: minmax(0, calc((100% - var(--so-space-2xl)) * var(--form-heading-split) / 12)) minmax(0, 1fr);
			column-gap: var(--so-space-2xl);
			align-items: end;
			padding-block: 0 var(--so-space-xl);
			border-block-start: 0;
		}
		.so-form__eyebrow:where(.so-form--layout-sheet *),
		.so-form__heading-cell:where(.so-form--layout-sheet *) {
			grid-column: 1;
		}
		.so-form__lead-cell:where(.so-form--layout-sheet *) {
			grid-row: 1 / span 2;
		}
		:is(.so-form__routes, .so-form__body, .so-form__next):where(.so-form--layout-sheet *) {
			padding-block: var(--so-space-lg) 0;
			border-block-start: 1px solid var(--so-form-strong);
		}
		.so-form__routes:where(.so-form--layout-sheet *) {
			padding-inline-end: var(--so-space-lg);
		}
		.so-form__body:where(.so-form--layout-sheet *) {
			grid-column: 2;
			padding-inline: var(--so-space-xl);
			border-inline: 1px solid color-mix(in srgb, var(--so-form-ink) 22%, transparent);
		}
		.so-form__next:where(.so-form--layout-sheet *) {
			grid-column: 3;
			padding-inline-start: var(--so-space-lg);
		}
		.so-form__route-value:where(.so-form--layout-sheet *):where(:nth-child(n)) {
			font-size: var(--so-text-body-size);
			line-height: var(--so-text-body-line-height);
		}
		/* One missing wing turns a three-part sheet into two ruled columns. */
		.so-form__body:where(.so-form--layout-sheet .so-form__inner:not(:has(> .so-form__routes)) > *) {
			grid-column-start: 1;
			grid-column-end: 3;
			padding-inline-start: 0;
			border-inline-start: 0;
		}
		.so-form__body:where(.so-form--layout-sheet .so-form__inner:not(:has(> .so-form__next)) > *) {
			grid-column-end: -1;
			padding-inline-end: 0;
			border-inline-end: 0;
		}
		.so-form__body:where(.so-form--layout-sheet .so-form__inner:not(:has(> .so-form__routes, > .so-form__next)) > *) {
			inline-size: 100%;
			max-inline-size: var(--so-container-reading);
			justify-self: center;
		}
		:is(.so-form__routes, .so-form__next):where(.so-form--layout-key *):where(:not(:has(~ .so-form__next)):not(.so-form__routes ~ .so-form__next)) {
			grid-row: 1 / -1;
			padding-block: var(--so-space-2xl);
		}
		.so-form__body:where(.so-form--layout-key *):where(:not(.so-form__intro ~ *)) {
			grid-row: 1 / -1;
			padding-block-start: var(--so-space-2xl);
		}
		.so-form__body:where(.so-form__inner--key-title > *) {
			grid-column: 2;
			grid-row: 1;
			padding-block: var(--so-space-2xl);
			padding-inline: var(--so-space-2xl) var(--form-edge);
		}
		.so-form__intro:where(.so-form__inner--key-title > *) {
			padding-inline-start: var(--form-aside-edge);
		}
		.so-form__inner:where(.so-form--layout-panel > *, .so-form--layout-key > *, .so-form--layout-desk > *):where(:has(> .so-form__body:only-child)) {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: auto;
			max-inline-size: var(--so-container-reading);
		}
		.so-form__body:where(.so-form--layout-panel *, .so-form--layout-key *, .so-form--layout-desk *):where(:only-child) {
			grid-area: auto;
			padding-inline: var(--so-space-lg);
		}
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
