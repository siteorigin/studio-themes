<script>
	/**
	 * Rondo's look: a one-column form of square, strong-edged fields (a 1px ink edge, 2px with a focus ring), labels set
	 * above them in the label face and what a field takes between its label and its control. From desktop a rail takes
	 * the first five of twelve columns and stays beside the form: the heading, then the direct route on the page's one
	 * solid field (details: the email set large and linked, then a ruled row for each other way in or next step), and
	 * the form starts on the half-way column a step lower. On a phone the rail comes first. A note can sit beside the
	 * send button; a sent message is a ruled line with a small accent tile, an error a panel with a heavy edge that
	 * offers the rail's first linked method.
	 *
	 * That is the default arrangement, with the details beside the form. Six others change what leads:
	 * - Form first: the form at the start, wide, and the rail at the end as a tall solid field running off the page.
	 * - Email first: the heading and the first way to write, at title size, across the page, the form beneath.
	 * - Sheet: the rail across the top as a strip of facts, then each question on a ruled row, its label beside it.
	 * - Brief: the first long answer steps over the picture, with the direct route at its side.
	 * - Ticket: the questions in the ruled boxes of a printed job ticket, the send button on its stub past a perforation.
	 * - Panel: the section on the solid field, the form standing on paper and out of the field's foot.
	 *
	 * Until the form can send, the fields take no answers. The reason sits under the disabled button.
	 *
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
	 */
	import { flushSync, tick } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { has, isDate } from '../runtime/util.js';
	import { visitorText, fill } from '../runtime/visitor-text.js';
	import { siteAddress } from '../runtime/site-address.js';
	import SoRichText from '../runtime/RichText.svelte';
	import SoTurnstile from '../runtime/Turnstile.svelte';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = 'Contact',
		heading = 'Send us a message',
		headingLevel = 'h2',
		lead = 'Tell us what you do, what you need and roughly when.',
		image = { src: null, alt: '' },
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
		directHeading = 'Rather write directly?',
		details = [],
		actionNote = 'We reply within two working days.',
		variant_tone = 'default',
		variant_layout = 'default',
		so_text,
		so_oi,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		so_eager = false,
		class: className = ''
	} = $props();

	const uid = $props.id();
	// The line under the button that says how sending went, brought into view (never focused) when a long form leaves
	// it below the screen.
	let messages = $state();
	$effect(() => {
		if (status === 'sent' || status === 'error') messages?.scrollIntoView?.({ block: 'nearest' });
	});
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
	const unstated = $derived((fields ?? []).some((field) => field?.type === 'checkbox' && !has(field.label) && !has(field.hint)));
	const ready = $derived(connected && !ambiguous && !unchoosable && !unstated);
	const intro = $derived(has(eyebrow) || has(heading) || has(lead));
	// The direct route beside the form: the ways to reach the business without it (an email set large, a reply time,
	// what happens next), on one solid field in the rail. The first method with a link is the way round a form that
	// cannot send, offered again where the form says so.
	const routes = $derived((Array.isArray(details) ? details : []).filter((item) => item && (has(item.label) || has(item.value))));
	const direct = $derived(routes.length > 0);
	const picture = $derived(variant_layout === 'brief' && has(image));
	// The opening stands across the page over the form, rather than at the head of the rail.
	const over = $derived(variant_layout === 'marks' || variant_layout === 'invitation');
	const rail = $derived(intro || direct || picture);
	/** The layouts whose introduction and form stand side by side on the share the owner sets between them. */
	const besideForm = $derived(variant_layout === 'default' || variant_layout === 'panel');
	const linked = (item) => typeof item?.link?.href === 'string' && item.link.href.trim() !== '';
	const fallback = $derived(routes.find((item) => linked(item) && has(item.value)));
	// The direct route's heading: one level under the form's own, or the same level while the form cannot send (when
	// the field comes before the form's heading) or has no heading of its own, so the page's outline skips none.
	const directLevel = $derived(['h1', 'h2', 'h3', 'h4', 'h5', 'h6'][Math.min(5, Math.max(1, (Number(String(headingLevel).slice(1)) || 2) - ((setup && intro) || !has(heading) ? 1 : 0)))]);

	// Short answers (a name, an email address, a phone number) pair up side by side on a wide form. In a run of an odd
	// number of them the first takes the whole row, so no field is left alone in half of one.
	// A hidden field takes no place, so the fields either side of it pair as though it were not there.
	const isHidden = (field) => field?.type === 'hidden';
	const isShort = (field) => !['textarea', 'choice', 'checkboxes', 'checkbox', 'file', 'hidden'].includes(field?.type);
	const opening = $derived(variant_layout === 'brief' && rail ? (fields ?? []).findIndex((field) => !isHidden(field)) : -1);
	const longOpening = $derived(opening >= 0 && fields[opening].type === 'textarea');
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

	// The lines under the button: why the form cannot send yet, and how sending went.
	const setup = $derived(!connected ? text().formNotConnected : ambiguous ? text().formDuplicateNames : unchoosable ? text().formNoChoices : unstated ? text().formConsentUnstated : '');
	const notice = $derived(!ready ? '' : status === 'sending' ? text().formSendingStatus : status === 'sent' ? (has(successMessage) ? successMessage : text().formSent) : '');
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

	// Keep the visible name and the name read on focus together, even if an author clears a label.
	// The service still receives the same field name. A consent box needs actual words to agree to.
	function labelFor(field, i) {
		if (has(field.label)) return field.label;
		if (field.type === 'checkbox' && has(field.hint)) return field.hint;
		const words = text();
		const byType = {
			email: words.formTypeEmail,
			tel: words.formTypePhone,
			url: words.formTypeUrl,
			number: words.formTypeNumber,
			date: words.formTypeDate,
			time: words.formTypeTime,
			file: words.formTypeFile
		};
		const question = ['choice', 'checkboxes', 'select'].includes(field.type);
		return byType[field.type] || fill(question ? words.formQuestion : words.formField, { number: i + 1 });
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
	// The line above a visible field's control that says what it takes ("Weekdays only"), or '' for none.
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
	// A required group of checkboxes says before its options that one answer is enough, as the browser cannot.
	const needsSome = (field) => field?.type === 'checkboxes' && !!field.required;
	// A checkbox with its hint as its only wording already reads it as the label.
	const hasHint = (field) => !(field?.type === 'checkbox' && !has(field.label)) && !!hintOf(field);
	const describedBy = (field, i) => [needsSome(field) && uid + '-' + i + '-need', hasHint(field) && uid + '-' + i + '-hint', problems[i] && uid + '-' + i + '-error'].filter(Boolean).join(' ') || undefined;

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

<!-- The reason below the disabled button, with the direct route offered alongside the button. -->
{#snippet setupNotice()}<p class="so-form__setup">{@render mark('setup')}<span>{setup}</span></p>{/snippet}

<!-- While the form cannot send, the first way that can, as the form's own main button, in front of the one that is off. -->
{#snippet instead()}{#if setup && fallback && !over}<SoLink link={fallback.link} appearance="primary" class="so-form__instead">{fallback.value}</SoLink>{/if}{/snippet}

<!-- The way round a form that did not send: the rail's first linked method, as its label and its link. -->
{#snippet way()}<span class="so-form__way">{#if has(fallback.label)}<span>{fallback.label}</span>{/if}<SoLink link={fallback.link} appearance="plain" class="so-form__setup-route">{fallback.value}</SoLink></span>{/snippet}

<!-- The required mark at the size of a drawing, for the Marks layout. The control itself says it is required. -->
{#snippet star(field)}{#if variant_layout === 'marks' && field.required}<svg class="so-form__star" viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" d="M39 0h22v31l26.8-15.5 11 19L72 50l26.8 15.5-11 19L61 69v31H39V69L12.200 84.500l-11-19L28 50 1.200 34.500l11-19L39 31z" /></svg>{/if}{/snippet}

{#snippet required(field)}{#if field.required}<span class="so-form__required" aria-hidden="true">&thinsp;*</span>{/if}{/snippet}

<!-- Under the control, and read with it: the visitor hears it when the form moves them back to the field. The browser's
     words claim no language; a group of checkboxes says what is missing in the page's own. -->
{#snippet fieldError(i)}{#if problems[i]}<p class="so-form__error" id={uid + '-' + i + '-error'}>{@render mark('error')}<span>{#if fields?.[i]?.type === 'checkboxes'}{problems[i]}{:else}<bdi lang="" dir="auto">{problems[i]}</bdi>{/if}</span></p>{/if}{/snippet}

<!-- What the field takes, under its control and read with it (describedBy). -->
{#snippet hint(field, i)}{#if hasHint(field)}<p class="so-form__hint" id={uid + '-' + i + '-hint'}>{hintOf(field)}</p>{/if}{/snippet}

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
			disabled={!ready}
			aria-invalid={problems[i] ? 'true' : undefined}
			aria-describedby={describedBy(field, i)}
			rows="5"
			placeholder={field.placeholder || undefined}
			oninput={(event) => edited(i, event)}
		></textarea>
	{:else if field.type === 'select'}
		<!-- A dropdown cannot be read-only, so it is disabled while a message sends: its answer was already taken. While
		     the form cannot send at all, it reads as off, as the other fields do. -->
		<span class={['so-form__select', !ready && 'so-form__select--off']}>
			<select
				class={['so-form__control', so_o?.field]}
				id={uid + '-' + i}
				name={names[i]}
				data-field={i}
				data-draft-field={field.id ?? i}
				required={field.required}
				disabled={status === 'sending' || !ready}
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
	{:else if field.type === 'file'}
		<!-- A file chooser cannot be read-only, so it is disabled while a message sends: its file was already taken. A
		     chosen file cannot be given back to a page, so it is no part of a kept draft. -->
		<div class="so-form__upload">
			{@render hint(field, i)}
			<input
				class={['so-form__control', so_o?.field]}
				id={uid + '-' + i}
				type="file"
				name={names[i]}
				data-field={i}
				accept={String(field.accept ?? '').trim() || undefined}
				required={field.required}
				disabled={status === 'sending' || !ready}
				aria-invalid={problems[i] ? 'true' : undefined}
				aria-describedby={describedBy(field, i)}
				oninput={(event) => edited(i, event)}
			/>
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
			disabled={!ready}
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
	<button class={['so-btn', 'so-btn--primary', 'so-form__send', so_o?.submit]} type="submit" aria-describedby={has(privacyNotice) ? uid + '-privacy' : undefined} disabled={!ready || unchecked} aria-disabled={status === 'sending' ? 'true' : undefined}>
		<span class={['so-form__send-label', status === 'sending' && 'so-form__send-label--off']} aria-hidden={status === 'sending' ? 'true' : undefined}>{has(submitLabel) ? submitLabel : text().formSubmit}</span>
		<span class={['so-form__send-label', status !== 'sending' && 'so-form__send-label--off']} aria-hidden={status !== 'sending' ? 'true' : undefined}>{text().formSending}</span>
	</button>
{/snippet}

<!-- The opening: at the head of the rail, or, with the required answers marked, across the page over it. -->
{#snippet introduction()}
	{#if intro}
	<div class={['so-form__intro', so_o?.intro]}>
		{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['so-form__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
		<!-- The heading's level is the placement's choice; a literal tag for each, as the assistant's code check requires. -->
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

{#snippet answers()}
	{#each fields as field, i (field.id)}
		{#if field.type === 'choice' || field.type === 'checkboxes'}
			<!-- Disabled while a message sends, as the text fields are read-only: its answers were already taken. -->
			<!-- Radio buttons are a radio group, so it can say its answer is missing; each button is read with the group's
			     problem. A group of checkboxes is a group by its legend. -->
			<fieldset class={['so-form__field so-form__choices', variant_layout === 'marks' && field.required && 'so-form__field--marked']} role={field.type === 'choice' ? 'radiogroup' : undefined} aria-required={field.type === 'choice' && field.required ? 'true' : undefined} aria-invalid={problems[i] ? 'true' : undefined} disabled={status === 'sending' || !ready}>
				<legend class={['so-form__label', so_o?.label]}>{labelFor(field, i)}{@render required(field)}</legend>
				{@render star(field)}
				<div class="so-form__options">
					{#if needsSome(field)}<p class="so-form__hint" id={uid + '-' + i + '-need'}>{text().formChooseSome}</p>{/if}
					{@render hint(field, i)}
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
				</div>
				{@render fieldError(i)}
			</fieldset>
		{:else if isHidden(field)}
			<!-- Never shown, so it has no row: its value, else the page it is sent from, as the router has it now. -->
			<input type="hidden" name={names[i]} value={String(field.value ?? '').trim() || page.url.pathname} />
		{:else if field.type === 'checkbox'}
			<div class="so-form__field">
				{@render hint(field, i)}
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
						disabled={status === 'sending' || !ready}
						aria-invalid={problems[i] ? 'true' : undefined}
						aria-describedby={describedBy(field, i)}
						oninput={(event) => edited(i, event)}
					/>
					<span class="so-form__box" aria-hidden="true"
						><svg class="so-form__tick" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.75 8.25 6.75 11.25 12.25 5" /></svg></span
					>
					<span class={['so-form__option-text', so_o?.label]}>{labelFor(field, i)}{@render required(field)}</span>
				</label>
				{@render fieldError(i)}
			</div>
		{:else}
			<div class={['so-form__field', paired[i] && 'so-form__field--paired', variant_layout === 'marks' && field.required && 'so-form__field--marked', variant_layout === 'marks' && field.type === 'textarea' && 'so-form__field--long', longOpening && i === opening && 'so-form__field--opening']}>
				{@render star(field)}
				<label class={['so-form__label', so_o?.label]} for={uid + '-' + i}>{labelFor(field, i)}{@render required(field)}</label>
				<!-- A hint shares the control's row of the field, above the control, so it guides the answer before it is typed. -->
				{#if field.type !== 'file' && hintOf(field)}<div class="so-form__hinted">{@render hint(field, i)}{@render control(field, i)}</div>{:else}{@render control(field, i)}{/if}
				<!-- An answer the closed dropdown cuts short, in full: the field's own line under its control, so a hint above the
				     control keeps its place. When fields pair, it takes the error's row, so it gives way to an error. -->
				{#if chosen[i] && !problems[i]}<span class="so-form__chosen" aria-hidden="true">{chosen[i]}</span>{/if}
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
	{#if has(privacyNotice)}<SoRichText data-so-text={so_text?.('privacyNotice')} value={privacyNotice} class={['so-form__privacy', so_o?.privacy]} id={uid + '-privacy'} />{/if}
	{#if siteKey}<SoTurnstile bind:this={check} {siteKey} />{/if}
{/snippet}

<!-- The form itself, after the rail; or before it when the form is written out as an invitation, the other ways in following. -->
{#snippet formBody()}
	<div class={['so-form__body', so_o?.body, besideForm && so_o?.formSide, variant_layout === 'form-first' && so_o?.formStart, variant_layout === 'marks' && so_o?.formBeside]}>
		{#if variant_layout === 'invitation'}{@render introduction()}{/if}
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
			{#if variant_layout === 'ticket'}
				<div class="so-form__answers">{@render answers()}</div>
			{:else}
				{@render answers()}
			{/if}
			<div class={['so-form__stub', variant_layout === 'ticket' && so_o?.stub]}>
				<div class={['so-form__actions', so_o?.actions]}>{@render instead()}{@render send()}{#if has(actionNote) && !(setup && direct)}<p data-so-text={so_text?.('actionNote')} class={['so-form__note', so_o?.note]}>{actionNote}</p>{/if}</div>
				{#if setup}{@render setupNotice()}{/if}
			</div>
		</form>
		<!-- Live regions stay in the page, outside the busy form, so their changes are announced. Empty, they take no room. -->
		<div class="so-form__messages" bind:this={messages}>
			<p class={['so-form__status', 'so-form__status--' + noticeKind]} role="status">{#if notice}{#if noticeKind === 'sent'}<span class="so-form__tile">{@render mark('sent')}</span>{/if}<span>{notice}</span>{/if}</p>
			<p class="so-form__status so-form__status--error" role="alert">{#if status === 'error'}{@render mark('error')}<span class="so-form__setup-text"><span>{has(errorMessage) ? errorMessage : text().formFailed}</span>{#if fallback}{@render way()}{/if}</span>{/if}</p>
		</div>
	</div>
{/snippet}

<section class={['so-form', 'so-section', `so-form--tone-${variant_tone}`, `so-form--layout-${rail ? variant_layout : 'default'}`, !ready && 'so-form--off', so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
	<div class={['so-form__inner', rail && 'so-form__inner--split', picture && longOpening && 'so-form__inner--overlap', so_o?.container]}>
		{#if over && variant_layout !== 'invitation'}{@render introduction()}{/if}
		{#if variant_layout === 'invitation'}{@render formBody()}{/if}
		{#if rail && (direct || !over)}
			<div class={['so-form__rail', setup && direct && 'so-form__rail--setup', so_o?.rail, besideForm && so_o?.introSide, variant_layout === 'form-first' && so_o?.introEnd, variant_layout === 'marks' && so_o?.asideEnd]}>
			{#if picture}
				<figure class={['so-form__figure', so_o?.picture]}>
					<SoImage {image} eager={so_eager} sizes="(min-width: 768px) 50vw, 100vw" class={['so-form__media', so_o?.media]} />
				</figure>
			{/if}
			{#if !over}{@render introduction()}{/if}
			{#if direct}
				<!-- The solid field: how to reach the business without the form, and what happens after either. -->
				<div class={['so-form__direct', so_o?.direct]}>
					{#if has(directHeading)}
						{#if directLevel === 'h2'}<h2 data-so-text={so_text?.('directHeading')} class="so-form__direct-heading">{directHeading}</h2>
						{:else if directLevel === 'h4'}<h4 data-so-text={so_text?.('directHeading')} class="so-form__direct-heading">{directHeading}</h4>
						{:else if directLevel === 'h5'}<h5 data-so-text={so_text?.('directHeading')} class="so-form__direct-heading">{directHeading}</h5>
						{:else if directLevel === 'h6'}<h6 data-so-text={so_text?.('directHeading')} class="so-form__direct-heading">{directHeading}</h6>
						{:else}<h3 data-so-text={so_text?.('directHeading')} class="so-form__direct-heading">{directHeading}</h3>
						{/if}
					{/if}
					{#if routes.length}
						<ul class="so-form__routes">
							{#each details ?? [] as item (item.id)}
								{#if routes.includes(item)}
									<li class={['so-form__route', so_o?.route, so_oi?.[item.id]?.route]}>
										{#if has(item.label)}<span data-so-text={so_text?.('details.label', item.id)} class="so-form__route-label">{item.label}</span>{/if}
										{#if has(item.value)}
											{#if linked(item)}<SoLink data-so-text={so_text?.('details.value', item.id)} link={item.link} appearance="plain" class="so-form__route-value so-form__route-value--link">{item.value}</SoLink>
											{:else}<span data-so-text={so_text?.('details.value', item.id)} class="so-form__route-value">{item.value}</span>{/if}
										{/if}
									</li>
								{/if}
							{/each}
						</ul>
					{/if}
					<!-- While the form cannot send, the reply promise goes with the way that can. -->
					{#if setup && has(actionNote)}<p data-so-text={so_text?.('actionNote')} class={['so-form__direct-note', so_o?.note]}>{actionNote}</p>{/if}
				</div>
			{/if}
			</div>
		{/if}
		{#if variant_layout !== 'invitation'}{@render formBody()}{/if}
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
		--so-form-edge: var(--so-color-text);
		--so-form-edge-hover: var(--so-color-brand);
		/* One step raised: a field that is read-only while its message sends. */
		--so-form-raised: color-mix(in srgb, var(--so-color-surface) 55%, var(--so-color-background));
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
	/* On a dark section the fields are a step above the ground rather than white holes in it. The browser is
	   never told the page is dark: in a look whose inverse is light, its own parts would come out white on white. */
	.so-form:where(.so-form--tone-inverse) {
		--so-form-ink: var(--so-color-on-inverse);
		--so-form-muted: color-mix(in srgb, var(--so-color-on-inverse) 78%, var(--so-color-inverse));
		--so-form-field: color-mix(in srgb, var(--so-color-on-inverse) 7%, var(--so-color-inverse));
		--so-form-edge: var(--so-color-on-inverse);
		--so-form-edge-hover: var(--so-color-accent);
		--so-form-raised: color-mix(in srgb, var(--so-color-on-inverse) 13%, var(--so-color-inverse));
		--so-form-tick: var(--so-color-accent);
		--so-form-on-tick: var(--so-color-inverse);
		--so-form-error: var(--so-color-error-on-inverse);
		background: var(--so-color-inverse);
	}

	.so-form__inner {
		--brief-overlap: 100;
		--brief-split: 6;
		--form-direct-split: 4;
		--form-first-split: 5;
		--form-split: 6;
		--marks-split: 4;
		display: grid;
		gap: var(--so-space-2xl);
		max-width: var(--so-container-reading);
		margin-inline: auto;
	}
	/* The heading in a rail at the start and the form beside it, as a contact page reads: from desktop the form starts
	   on the half-way column, the line Rondo's section openings and rails share, and the heading keeps clear of it. */
	.so-form__inner:where(.so-form__inner--split) {
		max-width: var(--so-container-content);
	}
	/* Until the rail and the form sit side by side, each keeps about the reading measure, so a stacked form's fields
	   and the direct route are never stretched across a wide tablet (a little over it, so on a narrow one they still
	   reach the rule above them). */
	@media (max-width: 1023.98px) {
		:where(.so-form__inner--split) > * {
			max-width: max(var(--so-container-reading), 45rem);
		}
	}
	/* From desktop the rail starts on the site's first five columns of twelve, the sixth is clear and the form starts
	   on the half-way column one step lower, so the page descends from the rail into the form. The rail stays beside
	   a long form as it scrolls. */
	@media (min-width: 1024px) {
		.so-form__inner:where(.so-form__inner--split) {
			--form-columns: max(2, var(--so-grid-columns));
			--form-span: round(max(1, min(var(--form-columns) - 1, var(--form-columns) * var(--form-split) / 12)), 1);
			grid-template-columns: repeat(var(--form-columns), minmax(0, 1fr));
			column-gap: min(var(--so-grid-gutter), 85% / var(--form-columns));
			align-items: start;
		}
		.so-form__rail:where(.so-form__inner--split > *) {
			grid-column: 1 / span var(--form-span);
			/* Keep the last track clear inside the rail while it has at least four. The divider stays on the gutter. */
			--form-inset: clamp(0, var(--form-span) - 3, 1);
			padding-inline-end: calc((100% + var(--so-grid-gutter)) * var(--form-inset) / var(--form-span));
		}
	}
	/* The rail stays beside a long form only on a screen tall enough to show all of it under the header; on a shorter
	   one it scrolls with the page, so its last line is never out of reach. */
	@media (min-width: 1024px) and (min-height: 56rem) {
		.so-form__rail:where(.so-form__inner--split > *) {
			position: sticky;
			inset-block-start: calc(var(--so-header-offset, 0px) + var(--so-space-lg));
		}
	}
	@media (min-width: 1024px) {
		.so-form__body:where(.so-form__inner--split > *) {
			grid-column: calc(var(--form-span) + 1) / -1;
			margin-block-start: var(--so-space-lg);
		}
	}

	/* The rail: the opening, then the solid field a step below it. */
	.so-form__rail {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-lg);
		min-width: 0;
	}
	/* The direct route on the page's one solid field: dark, with the email set large and underlined and each other
	   fact on a ruled row of its own. On a dark section it is an outlined panel instead, so it never disappears. */
	.so-form__direct {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-md);
		padding: var(--so-space-lg);
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	/* A focus ring in the field's own text colour, so it shows on the dark ground in every theme. */
	:where(.so-form__direct) :global(:focus-visible) {
		outline-color: currentColor;
	}
	:where(.so-form--tone-inverse) .so-form__direct {
		border: 2px solid currentColor;
		color: inherit;
	}
	.so-form__direct-heading {
		display: inline-flex;
		align-items: start;
		gap: var(--so-space-xs);
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
	}
	.so-form__routes {
		container-type: inline-size;
		display: flex;
		flex-direction: column;
		margin: 0;
		padding: 0;
		list-style: none;
		border-block-start: var(--so-space-rule, 2px) solid currentColor;
	}
	.so-form__route {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		padding-block: var(--so-space-sm);
		border-block-end: 1px solid color-mix(in srgb, currentColor 30%, transparent);
	}
	.so-form__route:where(:last-child) {
		border-block-end: 0;
		padding-block-end: 0;
	}
	.so-form__route-label {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
		opacity: 0.78;
	}
	/* Each fact in the body face; the first, the email, in display type and large enough to be the field's subject. */
	:where(.so-form__route) :global(.so-form__route-value) {
		min-width: 0;
		color: inherit;
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		overflow-wrap: anywhere;
	}
	.so-form__route:where(.so-form--layout-panel *, .so-form--layout-form-first *) > :global(*) {
		max-width: 26em;
	}
	:where(.so-form--layout-panel .so-form__route, .so-form--layout-form-first .so-form__route) :global(.so-form__route-value) {
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
	}
	:where(.so-form__route:first-child, .so-form--layout-panel .so-form__route:last-child, .so-form--layout-form-first .so-form__route:last-child) :global(a.so-form__route-value) {
		font-family: var(--so-text-h3-family);
		/* A narrow rail shrinks an address before it would break one. */
		font-size: min(var(--so-text-h3-size), 10cqi);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
	}
	/* A linked fact is plainly a link, a fingertip tall. */
	:where(.so-form__route) :global(a.so-form__route-value--link) {
		--so-btn-fg: currentColor;
		justify-self: start;
		align-self: start;
		min-height: 44px;
		align-content: center;
		text-decoration: underline;
		text-decoration-thickness: 2px;
		text-underline-offset: 0.16em;
	}

	.so-form__direct-note {
		margin: 0;
		padding-block-start: var(--so-space-md);
		border-block-start: 1px solid color-mix(in srgb, currentColor 30%, transparent);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
	}
	/* The form cannot send yet: a small line under the buttons, where the way that can send stands first. */
	.so-form__setup {
		display: flex;
		align-items: flex-start;
		gap: var(--so-space-xs);
		margin: 0;
		grid-column: 1 / -1;
		margin-block: var(--so-space-sm);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		opacity: 0.78;
	}
	:where(.so-form__actions) :global(.so-form__instead) {
		max-width: 100%;
		overflow-wrap: anywhere;
	}
	.so-form__setup-text {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		min-width: 0;
	}
	.so-form__setup-text > :global(p) {
		margin: 0;
	}
	.so-form__way {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		column-gap: var(--so-space-xs);
	}
	.so-form__way > span {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
	}
	:where(.so-form__setup, .so-form__status) :global(.so-form__setup-route) {
		--so-btn-fg: currentColor;
		color: inherit;
		min-height: 44px;
		align-content: center;
		font-weight: var(--so-text-button-weight);
		text-decoration: underline;
		text-underline-offset: 0.16em;
		overflow-wrap: anywhere;
	}
	/* A line beside the button: when the reply comes, or who reads it. */
	.so-form__note {
		flex: 1 1 14rem;
		margin: 0;
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-form-muted);
	}

	/* The eyebrow sits on the heading; the lead takes a step of its own, larger from desktop. */
	.so-form__intro {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
	}
	.so-form__eyebrow {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
		color: inherit;
		display: inline-flex;
		align-items: start;
		gap: var(--so-space-xs);
	}
	.so-form__heading {
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-transform: var(--so-text-h2-transform, none);
		text-wrap: balance;
		overflow-wrap: break-word;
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

	.so-form__body {
		min-width: 0;
	}
	/* One column: every field takes the whole width, whatever its neighbour. */
	.so-form__form {
		--sheet-label-split: 4;
		--ticket-stub-split: 4;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		border-block-start: var(--so-space-rule, 2px) solid currentColor;
		padding-block-start: var(--so-space-lg);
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
	/* Panel and Form first: short answers pair up once the form is wide enough, so it stands about as tall as its rail. */
	@media (min-width: 1024px) {
		.so-form__form:where(.so-form--layout-panel *, .so-form--layout-form-first *) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			column-gap: var(--so-space-lg);
		}
		.so-form__field:where(.so-form__field--paired):where(.so-form--layout-panel *, .so-form--layout-form-first *) {
			grid-row: span 4;
			grid-column: auto;
		}
		/* Four lines each (label, hint, control, error), so two controls stay level when one has a hint. */
		:where(.so-form--layout-panel, .so-form--layout-form-first) :where(.so-form__field--paired) > * {
			grid-row: 3;
		}
		.so-form__hinted:where(.so-form--layout-panel .so-form__field--paired > *, .so-form--layout-form-first .so-form__field--paired > *) {
			display: grid;
			grid-template-rows: subgrid;
			grid-row: 2 / 4;
		}
		.so-form__label:where(.so-form--layout-panel .so-form__field--paired > *, .so-form--layout-form-first .so-form__field--paired > *) {
			grid-row: 1;
		}
		:is(.so-form__chosen, .so-form__error):where(.so-form--layout-panel .so-form__field--paired > *, .so-form--layout-form-first .so-form__field--paired > *) {
			grid-row: 4;
		}
	}
	/* A checkbox's row carries its own padding too, so its field keeps the same 24px to what follows as a text field. */
	.so-form__field:where(:has(> .so-form__check)) {
		margin-block-end: var(--so-space-xs);
	}
	/* Labels above the controls in the label face. */
	.so-form__label {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
		color: var(--so-form-ink);
	}
	:where(.so-form__field) > .so-form__label {
		align-self: end;
	}
	.so-form__required {
		color: var(--so-color-brand);
	}
	:where(.so-form--tone-inverse) .so-form__required {
		color: var(--so-color-accent);
	}

	.so-form__control {
		display: block;
		/* Jumped to when it is wrong, the field stops far enough below a sticky header to keep its label in view. */
		scroll-margin-block-start: calc(var(--so-header-offset, 4.5rem) + 3.5rem);
		width: 100%;
		min-width: 0;
		min-height: 3.25rem;
		margin: 0;
		padding-block: var(--so-space-sm);
		padding-inline: var(--so-space-md);
		border: 1px solid var(--so-form-edge);
		border-radius: 0;
		background: var(--so-form-field);
		color: var(--so-form-ink);
		font: inherit;
	}
	/* The muted tone at full strength, the pair the theme's contrast checks hold to (the browser would fade it). */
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
	/* While the form cannot send (nothing connected to deliver it), the dropdown is off with every other field: its words
	   and chevron muted, so it never looks like the one control that works. */
	.so-form__control:where(.so-form__select--off > select) {
		color: var(--so-form-muted);
	}
	.so-form__select:where(.so-form__select--off)::after {
		opacity: 0.5;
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
	/* Focus: the edge doubles to two pixels (the second inset, so nothing moves) and the theme's ring stands off it. */
	.so-form__control:where(:focus, :focus-visible) {
		border-color: var(--so-form-edge);
		box-shadow: inset 0 0 0 1px var(--so-form-edge);
	}
	.so-form__control:where(:focus-visible) {
		outline: 3px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: 3px;
	}
	/* Read-only (a dropdown disabled) while its message sends: a raised fill, the words still at full strength. */
	:where(.so-form__field, .so-form__upload, .so-form__hinted, .so-form__select) > .so-form__control:where([readonly], :disabled) {
		background-color: var(--so-form-raised);
		opacity: 1;
	}
	/* Not connected: every control is off, so its edge drops to a hairline and the form reads as a preview of what it
	   will ask, while the direct route beside it (the one that works now) keeps the strong edges and the ink. Labels
	   and hints stay at full strength, so a visitor still learns what to put in an email. */
	:where(.so-form--off) :where(.so-form__field, .so-form__upload, .so-form__hinted, .so-form__select) > .so-form__control {
		border-color: color-mix(in srgb, var(--so-form-ink) 24%, transparent);
		cursor: not-allowed;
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
	/* The browser's calendar and clock buttons, drawn in the field's own ink, so they read on any ground: the browser's
	   follow the page's colour scheme, not the field. */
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
	:where(:global([dir='rtl']) .so-form__field) .so-form__control:where([type='email'], [type='tel'], [type='url']) {
		/* The control's own direction is left to right, so its end is the right, where the page's text starts. */
		text-align: end;
	}
	/* A file chooser: the browser's button in the form's raised tone, then the name of the file chosen. */
	.so-form__control:where([type='file']) {
		cursor: pointer;
	}
	.so-form__control:where([type='file'])::file-selector-button {
		margin-block: 0;
		margin-inline: 0 var(--so-space-sm);
		padding-block: var(--so-space-xs);
		padding-inline: var(--so-space-sm);
		border: 1px solid var(--so-form-edge);
		border-radius: 0;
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
		margin-block-end: var(--so-space-xs);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-form-muted);
	}
	/* The whole of an answer its closed dropdown cuts short, on the lines under it: the answer itself, so in the
	   field's own ink, where the hint is quiet. */
	.so-form__chosen {
		display: block;
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		overflow-wrap: anywhere;
	}
	/* The privacy notice, across the form above its button: small and quiet, its links the theme's own. */
	:where(.so-form__form, .so-form__answers) > :global(.so-form__privacy) {
		grid-column: 1 / -1;
		margin-block: 0 var(--so-space-sm);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-form-muted);
	}
	:where(.so-form__form, .so-form__answers) > :global(.so-form__privacy) :global(p) {
		margin: 0;
	}
	:where(.so-form__form, .so-form__answers) > :global(.so-form__privacy) :global(* + *) {
		margin-block-start: var(--so-space-xs);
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
		gap: var(--so-space-sm);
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
		scroll-margin-block-start: calc(var(--so-header-offset, 4.5rem) + 3.5rem);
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
		flex: none;
		width: 1.125rem;
		height: 1.125rem;
		margin-block-start: calc((1lh - 1.125rem) / 2);
		border: 1px solid var(--so-form-edge);
		border-radius: 0;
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
		outline: 3px solid var(--so-surface-ink, var(--so-color-focus));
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
		grid-template-columns: minmax(0, 1fr);
		min-width: 0;
		max-width: 100%;
		align-items: center;
		justify-items: center;
	}
	/* A phone's buttons span the form, under the thumb. */
	@media (max-width: 767.98px) {
		:where(.so-form__actions) .so-form__send,
		:where(.so-form__actions) :global(.so-form__instead) {
			width: 100%;
		}
	}
	/* Not connected yet: a quiet neutral button rather than a faded brand one, so it never competes with the heading,
	   and it neither moves nor changes under the pointer. These two states keep their weight (outside :where()) to
	   outweigh the theme's own hover and press of a button (an element and a class). */
	/* design-lint-allow selector-weight: outweighs the theme's hover and press of a button, as the comment above says */
	.so-form__send:disabled {
		--so-btn-bg: color-mix(in srgb, var(--so-form-ink) 7%, transparent);
		--so-btn-fg: var(--so-form-ink);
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
		background: var(--so-btn-bg, var(--so-color-brand));
		transform: none;
		translate: none;
	}
	/* Both labels share one cell, so the button keeps its width while it sends. */
	.so-form__send-label {
		grid-area: 1 / 1;
		overflow-wrap: anywhere;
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
	/* Sent: a lime panel with ink words. Not sent: a panel with a heavy edge in the error colour. */
	.so-form__status:where(.so-form__status--sent, .so-form__status--error) {
		padding: var(--so-space-md);
		font-weight: var(--so-text-button-weight);
	}
	/* Sent: a ruled line with a small accent tile holding the tick, the words in ink. */
	.so-form__status:where(.so-form__status--sent) {
		align-items: center;
		padding-inline: 0;
		border-block-start: var(--so-space-rule, 2px) solid currentColor;
		color: var(--so-form-ink);
	}
	.so-form__tile {
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: 2rem;
		height: 2rem;
		background: var(--so-color-accent);
		color: var(--so-color-inverse);
	}
	.so-form__status:where(.so-form__status--error) {
		border: 2px solid var(--so-form-error);
		color: var(--so-form-error);
	}
	.so-form__status:where(:empty) {
		padding: 0;
		border: 0;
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

	/* ---- Layouts. Each is the same rail and form, so one never loses what another shows. ---- */

	/* Form first, and Panel: the rail is written on the theme's solid field, so the direct route needs no block. */
	.so-form:where(.so-form--layout-panel),
	.so-form__rail:where(.so-form--layout-form-first *) {
		--form-field: var(--so-color-field, var(--so-color-brand));
		--form-field-ink: var(--so-color-on-field, var(--so-color-on-brand));
	}
	.so-form__rail:where(.so-form--layout-form-first *, .so-form--layout-panel *) {
		--so-surface-ink: var(--form-field-ink);
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 56%, transparent);
		color: var(--form-field-ink);
	}
	.so-form__lead:where(.so-form--layout-form-first *, .so-form--layout-panel *) {
		color: inherit;
	}
	.so-form__direct:where(.so-form--layout-form-first *, .so-form--layout-panel *, .so-form--layout-direct-first *, .so-form--layout-sheet *) {
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
	}

	/* Form first: the rail runs off both edges of a phone, and off the page's end from desktop. */
	.so-form:where(.so-form--layout-form-first) {
		padding-block-start: 0;
	}
	.so-form__rail:where(.so-form--layout-form-first *) {
		max-width: none;
		padding-block: var(--so-space-2xl);
		background: var(--form-field);
		border-image: linear-gradient(var(--form-field) 0 0) fill 0 / 0 / 0 100vmax;
	}

	/* Panel: the field stops short of the foot, so the paper the form stands on steps out of it. */
	.so-form:where(.so-form--layout-panel) {
		--form-hang: var(--so-space-2xl);
		padding-block-end: 0;
		background: linear-gradient(var(--form-field) 0 0) 0 0 / 100% calc(100% - var(--form-hang)) no-repeat var(--so-color-background);
	}
	.so-form__body:where(.so-form--layout-panel *) {
		max-width: none;
		margin-inline: calc(var(--so-space-sm) - var(--so-container-gutter));
		padding: var(--so-space-lg) calc(var(--so-container-gutter) - var(--so-space-sm)) var(--so-space-lg);
		background: var(--so-color-background);
		color: var(--so-form-ink);
	}
	.so-form__form:where(.so-form--layout-panel *) {
		padding-block-start: 0;
		border-block-start: 0;
	}

	/* Email first: the first route at title size, the rest in a row beneath it. */
	:where(.so-form--layout-direct-first .so-form__route:first-child) :global(.so-form__route-value) {
		font-family: var(--so-text-h1-family);
		font-size: min(var(--so-text-h1-size), 10.5cqi);
		line-height: 1.1;
		font-weight: var(--so-text-h1-weight);
		letter-spacing: var(--so-text-h1-tracking);
		text-decoration-thickness: max(2px, 0.04em);
		text-underline-offset: 0.12em;
	}
	.so-form__direct:where(.so-form--layout-direct-first *) {
		container-type: inline-size;
	}
	.so-form__rail:where(.so-form--layout-direct-first *, .so-form--layout-sheet *) {
		position: static;
	}

	/* On a tablet the sheet's email takes a line of its own, whole, with the other ways in beneath it. */
	@media (min-width: 768px) and (max-width: 1023.98px) {
		.so-form__route:where(.so-form--layout-sheet *):where(:first-child) {
			grid-column: 1 / -1;
		}
	}

	@media (min-width: 768px) {
		.so-form__rail:where(.so-form--layout-direct-first *, .so-form--layout-sheet *),
		.so-form__body:where(.so-form--layout-direct-first *, .so-form--layout-sheet *) {
			max-width: none;
		}
		.so-form__routes:where(.so-form--layout-direct-first *, .so-form--layout-sheet *) {
			display: grid;
			grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
			column-gap: var(--so-grid-gutter);
		}
		.so-form__route:where(.so-form--layout-direct-first *, .so-form--layout-sheet *) {
			border-block-end: 0;
		}
		.so-form__route:where(.so-form--layout-direct-first *):where(:first-child) {
			grid-column: 1 / -1;
			padding-block: var(--so-space-md) var(--so-space-lg);
			border-block-end: 1px solid color-mix(in srgb, currentColor 30%, transparent);
		}

		/* Sheet: a question to a row, its label in the first third, under a hairline. */
		.so-form__form:where(.so-form--layout-sheet *) {
			grid-template-columns: minmax(0, 1fr);
			padding-block-start: 0;
		}
		.so-form__field:where(.so-form--layout-sheet *) {
			grid-row: auto;
			grid-column: 1 / -1;
			grid-template-columns: calc((100% - var(--so-grid-gutter)) * var(--sheet-label-split) / 12) minmax(0, 1fr);
			grid-template-rows: auto;
			column-gap: var(--so-grid-gutter);
			row-gap: 0;
			margin-block-end: 0;
			padding-block: var(--so-space-md);
			border-block-end: 1px solid color-mix(in srgb, currentColor 25%, transparent);
		}
		.so-form__field:where(.so-form--layout-sheet *) > * {
			grid-column: 2;
		}
		.so-form__label:where(.so-form--layout-sheet .so-form__field > *) {
			grid-column: 1;
			grid-row: 1;
			align-self: start;
			padding-block-start: var(--so-space-sm);
		}
		.so-form__actions:where(.so-form--layout-sheet *) {
			margin-block-start: var(--so-space-lg);
		}
	}

	@media (min-width: 1024px) {
		.so-form__rail:where(.so-form--layout-form-first *) {
			position: relative;
			inset: auto;
			grid-row: 1;
			grid-column: calc(var(--form-columns) - round(max(1, min(var(--form-columns) - 1, var(--form-columns) * var(--form-first-split) / 12)), 1) + 1) / -1;
			align-self: stretch;
			padding-block: var(--so-space-2xl);
			padding-inline: var(--so-space-2xl) 0;
			border-image: linear-gradient(var(--form-field) 0 0) fill 0 / 0 / 0 100vmax 0 0;
		}
		.so-form__rail:where(.so-form--layout-form-first *):where(:global([dir='rtl'] *)) {
			border-image-outset: 0 0 0 100vmax;
		}
		.so-form__body:where(.so-form--layout-form-first *) {
			grid-row: 1;
			grid-column: 1 / calc(var(--form-columns) - round(max(1, min(var(--form-columns) - 1, var(--form-columns) * var(--form-first-split) / 12)), 1) + 1);
			margin-block-start: var(--so-space-2xl);
			padding-inline-end: var(--so-space-2xl);
		}

		.so-form:where(.so-form--layout-panel) {
			--form-hang: var(--so-space-section);
		}
		/* The heading at title size at the head of the field, the direct route a clear step beneath it, in the first screen. A
		   rail longer than the form keeps its last line on the field. */
		.so-form__heading:where(.so-form--layout-panel *) {
			font-family: var(--so-text-h1-family);
			/* Short of the title size, so a few words hold a line of the narrow column. */
			font-size: calc(var(--so-text-h1-size) * 0.84);
			line-height: var(--so-text-h1-line-height);
			font-weight: var(--so-text-h1-weight);
			letter-spacing: var(--so-text-h1-tracking);
		}
		.so-form__direct:where(.so-form--layout-panel *) {
			margin-block-start: var(--so-space-lg);
		}
		.so-form__rail:where(.so-form--layout-panel *) {
			position: static;
			align-self: stretch;
			padding-block-end: calc(var(--form-hang) + var(--so-space-lg));
		}
		.so-form__body:where(.so-form--layout-panel *) {
			align-self: stretch;
			margin: 0;
			padding: var(--so-space-2xl);
			/* Off the page's end edge. */
			border-image: linear-gradient(var(--so-color-background) 0 0) fill 0 / 0 / 0 100vmax 0 0;
		}
		.so-form__body:where(.so-form--layout-panel *):where(:global([dir='rtl'] *)) {
			border-image-outset: 0 0 0 100vmax;
		}

		.so-form__rail:where(.so-form--layout-direct-first *, .so-form--layout-sheet *) {
			grid-column: 1 / -1;
			padding-inline-end: 0;
		}
		/* Email first, from desktop: the heading, then the email across the page, then the form beside the other routes
		   and the note. The rail gives its parts to the page's grid; the last row takes the form's extra height, so what
		   stands beside it keeps together at the top. */
		.so-form__inner:where(.so-form--layout-direct-first *) {
			grid-template-rows: repeat(14, auto) 1fr;
			row-gap: 0;
		}
		.so-form__rail:where(.so-form--layout-direct-first *),
		.so-form__direct:where(.so-form--layout-direct-first *),
		.so-form__routes:where(.so-form--layout-direct-first *) {
			display: contents;
		}
		.so-form__intro:where(.so-form--layout-direct-first *) {
			grid-row: 1;
			grid-column: 1 / -1;
			margin-block-end: var(--so-space-lg);
		}
		.so-form__direct-heading:where(.so-form--layout-direct-first *) {
			grid-row: 2;
			grid-column: 1 / -1;
			padding-block-end: var(--so-space-sm);
			border-block-end: var(--so-space-rule, 2px) solid currentColor;
		}
		.so-form__route:where(.so-form--layout-direct-first *),
		.so-form__direct-note:where(.so-form--layout-direct-first *) {
			grid-column: 1 / calc(max(1, round(down, var(--form-columns) * var(--form-direct-split) / 12, 1)) + 1);
			align-self: start;
		}
		.so-form__route:where(.so-form--layout-direct-first *):where(:first-child) {
			grid-row: 3;
			grid-column: 1 / -1;
			container-type: inline-size;
			margin-block-end: var(--so-space-lg);
		}
		.so-form__direct-note:where(.so-form--layout-direct-first *) {
			margin-block-start: var(--so-space-md);
		}
		.so-form__heading:where(.so-form--layout-direct-first *) {
			max-width: 14em;
		}
		.so-form__intro:where(.so-form--layout-sheet *) {
			display: grid;
			grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
			column-gap: var(--so-grid-gutter);
			align-items: end;
		}
		.so-form__eyebrow:where(.so-form--layout-sheet *) {
			grid-column: 1 / -1;
			justify-self: start;
		}
		.so-form__body:where(.so-form--layout-direct-first *) {
			grid-row: 4 / -1;
			grid-column: calc(max(1, round(down, var(--form-columns) * var(--form-direct-split) / 12, 1)) + 1) / -1;
			margin-block-start: 0;
			z-index: 1;
		}
		.so-form__body:where(.so-form--layout-sheet *) {
			grid-column: 1 / -1;
			margin-block-start: 0;
		}
	}

	.so-form__stub {
		display: contents;
	}

	/* Ticket. Ruled boxes on the soft surface, each drawing the rule over it; between two in a row the ink behind shows. The stub is the dark ground,
	   joined to the boxes by a row of holes, with a bite out of the card at either end of the row. */
	.so-form:where(.so-form--layout-ticket) {
		--ticket-page: var(--so-color-background);
		--ticket-paper: var(--so-color-surface-alt);
		--ticket-bite: 1rem;
	}
	.so-form:where(.so-form--layout-ticket.so-form--tone-muted) {
		--ticket-page: var(--so-color-surface-alt);
		--ticket-paper: var(--so-color-background);
	}
	.so-form:where(.so-form--layout-ticket.so-form--tone-inverse) {
		--ticket-page: var(--so-color-inverse);
		--ticket-paper: color-mix(in srgb, var(--so-color-on-inverse) 9%, var(--so-color-inverse));
	}
	.so-form__inner:where(.so-form--layout-ticket *) {
		gap: var(--so-space-lg);
	}
	.so-form__rail:where(.so-form--layout-ticket *) {
		position: static;
	}
	.so-form__rail:where(.so-form--layout-ticket *),
	.so-form__body:where(.so-form--layout-ticket *) {
		grid-column: 1 / -1;
		max-width: none;
		margin-block-start: 0;
	}
	.so-form__form:where(.so-form--layout-ticket *) {
		gap: 0 1px;
		padding: 0;
		border: var(--so-space-rule, 2px) solid var(--so-form-ink);
		border-block-start-width: 1px;
		background: var(--so-form-ink);
	}
	/* A single grid beside the stub, whatever the number of questions. The paper stretches to
	   the tear line when a long button, reply note or setup message makes the stub taller. */
	.so-form__answers {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0 1px;
		min-width: 0;
		background: var(--so-form-ink);
	}
	.so-form__field:where(.so-form--layout-ticket *) {
		grid-template-rows: auto;
		grid-auto-rows: max-content;
		grid-row: auto;
		align-content: start;
		margin: 0;
		padding: var(--so-space-sm) var(--so-space-md);
		background: var(--ticket-paper);
		/* Each box draws the rule over it; the card's own top edge leaves room for the first. */
		border-block-start: 1px solid var(--so-form-ink);
	}
	.so-form__option:where(.so-form--layout-ticket *) {
		width: auto;
	}
	/* The box is the field: its control takes the room, and the box shows the focus. */
	:where(.so-form--layout-ticket) :where(.so-form__field, .so-form__hinted, .so-form__select, .so-form__upload) > .so-form__control {
		min-height: 2.75rem;
		padding-inline: 0;
		border-color: transparent;
		border-block-end-color: color-mix(in srgb, currentColor 35%, transparent);
		background-color: transparent;
		box-shadow: none;
	}
	.so-form__control:where(.so-form--layout-ticket textarea) {
		min-height: calc(4lh + 2 * var(--so-space-sm) + 2px);
	}
	:where(.so-form--layout-ticket) .so-form__control:where(:focus-visible) {
		outline: none;
	}
	.so-form__field:where(.so-form--layout-ticket *):where(:has(.so-form__control:focus-visible)) {
		z-index: 1;
		outline: 3px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: -1px;
	}
	.so-form__field:where(.so-form--layout-ticket *):where(:has([aria-invalid='true']):not(:focus-within)) {
		z-index: 1;
		outline: 2px solid var(--so-form-error);
		outline-offset: -1px;
	}
	.so-form__select:where(.so-form--layout-ticket *)::after {
		inset-inline-end: 0;
	}
	/* Tick boxes run along the box, as they are printed. */
	.so-form__options:where(.so-form--layout-ticket *) {
		display: flex;
		flex-direction: row;
		flex-wrap: wrap;
		column-gap: var(--so-space-lg);
	}
	.so-form__hint:where(.so-form--layout-ticket .so-form__options > *) {
		flex-basis: 100%;
	}
	:where(.so-form__answers) > :global(:is(.so-form__privacy, .so-turnstile)) {
		margin: 0;
		padding: var(--so-space-sm) var(--so-space-md);
		background: var(--ticket-paper);
	}
	.so-form__stub:where(.so-form--layout-ticket *) {
		--so-form-ink: var(--so-color-on-inverse);
		--so-form-muted: var(--so-color-on-inverse);
		--so-form-field: var(--so-color-inverse);
		--so-form-raised: color-mix(in srgb, var(--so-color-on-inverse) 13%, var(--so-color-inverse));
		--so-surface-ink: var(--so-color-on-inverse);
		--so-surface-ink-text: var(--so-color-inverse);
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 52%, transparent);
		position: relative;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: var(--so-space-md);
		grid-column: 1 / -1;
		padding: var(--so-space-lg) var(--so-space-md) var(--so-space-md);
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	.so-form__stub:where(.so-form--layout-ticket.so-form--tone-inverse *) {
		background: var(--ticket-paper);
	}
	.so-form__actions:where(.so-form--layout-ticket *) {
		flex-direction: column;
		align-items: stretch;
		gap: var(--so-space-lg);
		margin: 0;
	}
	.so-form__note:where(.so-form--layout-ticket *) {
		order: -1;
		flex: none;
		max-width: 16em;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
		text-wrap: balance;
	}
	.so-form__setup:where(.so-form--layout-ticket *) {
		margin: 0;
	}
	/* The holes, down the line between card and stub, and the two bites in the card's own edge. */
	.so-form__stub:where(.so-form--layout-ticket *)::before {
		content: '';
		position: absolute;
		inset-block-start: -4px;
		inset-inline: calc(var(--ticket-bite) + 6px);
		height: 8px;
		background: radial-gradient(circle at center, var(--ticket-page) 3px, transparent 3.5px) center / 14px 8px round;
	}
	.so-form__stub:where(.so-form--layout-ticket *)::after {
		content: '';
		position: absolute;
		inset-block-start: calc(-1 * var(--ticket-bite));
		inset-inline: -2px;
		height: calc(2 * var(--ticket-bite));
		background:
			radial-gradient(circle at 0 50%, var(--ticket-page) calc(var(--ticket-bite) - 0.5px), transparent var(--ticket-bite)),
			radial-gradient(circle at 100% 50%, var(--ticket-page) calc(var(--ticket-bite) - 0.5px), transparent var(--ticket-bite));
		pointer-events: none;
	}
	@media (min-width: 640px) {
		.so-form__answers {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.so-form__field:where(.so-form--layout-ticket .so-form__field--paired) {
			grid-column: auto;
		}
	}
	@media (min-width: 1024px) {
		.so-form__form:where(.so-form--layout-ticket *) {
			grid-template-columns: minmax(0, 1fr) calc((100% - 1px) * var(--ticket-stub-split) / 12);
		}
		.so-form__field:where(.so-form--layout-ticket *) {
			padding: var(--so-space-md) var(--so-space-lg);
		}
		:where(.so-form__answers) > :global(:is(.so-form__privacy, .so-turnstile)) {
			padding-inline: var(--so-space-lg);
		}
		.so-form__stub:where(.so-form--layout-ticket *) {
			grid-column: 2;
			padding-block: var(--so-space-lg);
			padding-inline: var(--so-space-lg);
		}
		.so-form__actions:where(.so-form--layout-ticket *) {
			flex: 1;
			justify-content: space-between;
		}
		.so-form__stub:where(.so-form--layout-ticket *)::before {
			inset-block: calc(var(--ticket-bite) + 6px);
			inset-inline: -4px auto;
			width: 8px;
			height: auto;
			background-size: 8px 14px;
		}
		.so-form__stub:where(.so-form--layout-ticket *)::after {
			inset-block: -2px;
			inset-inline: calc(-1 * var(--ticket-bite)) auto;
			width: calc(2 * var(--ticket-bite));
			height: auto;
			background:
				radial-gradient(circle at 50% 0, var(--ticket-page) calc(var(--ticket-bite) - 0.5px), transparent var(--ticket-bite)),
				radial-gradient(circle at 50% 100%, var(--ticket-page) calc(var(--ticket-bite) - 0.5px), transparent var(--ticket-bite));
		}
	}

	/* Brief. The first answer is the solid field itself, stepping over the foot of the picture. */
	.so-form:where(.so-form--layout-brief) {
		--brief-edge: max(var(--so-container-gutter), (100% - var(--so-container-content)) / 2);
		--brief-ground: var(--so-color-background);
		padding-block-start: 0;
		padding-inline: 0;
	}
	.so-form:where(.so-form--layout-brief.so-form--tone-muted) { --brief-ground: var(--so-color-surface-alt); }
	.so-form:where(.so-form--layout-brief.so-form--tone-inverse) { --brief-ground: var(--so-color-inverse); }
	.so-form__inner:where(.so-form--layout-brief *) {
		max-width: none;
		grid-template-columns: var(--brief-edge) minmax(0, 1fr) var(--brief-edge);
		gap: 0;
	}
	.so-form__rail:where(.so-form--layout-brief *) {
		display: contents;
	}
	.so-form__figure {
		position: relative;
		grid-column: 1 / -1;
		width: 100%;
		aspect-ratio: 3 / 2;
		margin: 0;
	}
	:where(.so-form__figure) :global(.so-form__media) {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 60% center;
	}
	.so-form__intro:where(.so-form--layout-brief *) {
		z-index: 1;
		grid-column: 1 / -1;
		padding-block: var(--so-space-lg);
		padding-inline: var(--so-container-gutter);
	}
	/* On a phone just the eyebrow cuts into the still. The question keeps the full measure. */
	@media (max-width: 767.98px) {
		/* The picture, question and first answer come before the direct route. Let the controls
		   share the section grid so the email can follow that answer without copying any fields. */
		.so-form__body:where(.so-form--layout-brief *),
		.so-form__form:where(.so-form--layout-brief *) {
			display: contents;
		}
		.so-form__form:where(.so-form--layout-brief *) > :global(*),
		.so-form__stub:where(.so-form--layout-brief *) > :global(*),
		.so-form__messages:where(.so-form--layout-brief *) {
			grid-column: 2;
		}
		/* The keyboard follows the order shown. */
		.so-form__inner:where(.so-form--layout-brief *) {
			reading-flow: grid-order;
		}
		.so-form__figure,
		.so-form__intro:where(.so-form--layout-brief *),
		.so-form__field--opening {
			order: -1;
		}
		:where(.so-form__figure + .so-form__intro) .so-form__eyebrow {
			align-self: start;
			max-width: 100%;
			margin-block-start: calc(-1 * (var(--so-space-lg) + var(--so-space-2xl)));
			margin-inline-start: calc(-1 * var(--so-container-gutter));
			padding-inline: var(--so-container-gutter) var(--so-space-lg);
			padding-block-start: var(--so-space-md);
			min-height: calc(var(--so-space-2xl) + var(--so-space-sm));
			background: var(--brief-ground);
		}
	}
	.so-form__direct:where(.so-form--layout-brief *) {
		grid-column: 2;
		align-self: start;
		gap: var(--so-space-xs);
		margin-block-end: var(--so-space-lg);
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
	}
	.so-form__routes:where(.so-form--layout-brief *),
	.so-form__route:where(.so-form--layout-brief *) {
		border: 0;
		padding-block: 0;
	}
	.so-form__form:where(.so-form--layout-brief *) {
		padding-block-start: 0;
		border: 0;
	}
	/* Leave the full five lines for the opening answer. Shorter notes can still grow. */
	:where(.so-form--layout-brief .so-form__field:not(.so-form__field--opening)) .so-form__control:where(textarea) {
		height: calc(3lh + 2 * var(--so-space-sm) + 2px);
		min-height: calc(3lh + 2 * var(--so-space-sm) + 2px);
	}
	.so-form__field--opening {
		--so-form-ink: var(--so-color-on-field, var(--so-color-on-brand));
		--so-form-muted: var(--so-form-ink);
		--so-form-field: var(--so-color-field, var(--so-color-brand));
		--so-form-raised: var(--so-form-field);
		--so-form-edge: var(--so-form-ink);
		--so-form-edge-hover: var(--so-form-ink);
		--so-form-error: var(--so-form-ink);
		--so-surface-ink: var(--so-form-ink);
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 52%, transparent);
		padding-block: var(--so-space-lg);
		padding-inline-end: var(--so-container-gutter);
		margin-inline-end: var(--so-container-gutter);
		margin-block-end: var(--so-space-lg);
		background: var(--so-form-field);
		color: var(--so-form-ink);
		border-image: linear-gradient(var(--so-form-field) 0 0) fill 0 / 0 / 0 0 0 100vmax;
	}
	.so-form__field--opening:where(:global([dir='rtl'] *)) {
		border-image-outset: 0 100vmax 0 0;
	}
	:where(.so-form__field--opening) .so-form__required {
		color: inherit;
	}
	:where(.so-form__field--opening) .so-form__control:where(textarea) {
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		letter-spacing: var(--so-text-lead-tracking);
		border: 0;
		border-block-start: 1px solid currentColor;
		padding-inline: 0;
		background-image: repeating-linear-gradient(to bottom, transparent 0 calc(1lh - 1px), color-mix(in srgb, currentColor 28%, transparent) calc(1lh - 1px) 1lh);
		background-origin: content-box;
		background-clip: content-box;
		background-attachment: local;
	}
	@media (min-width: 768px) {
		.so-form__inner:where(.so-form--layout-brief *) {
			grid-template-columns: var(--brief-edge) repeat(12, minmax(0, 1fr)) var(--brief-edge);
			--brief-drop: 0px;
		}
		.so-form__inner--overlap {
			--brief-drop: calc(min(11vw, 9rem) * var(--brief-overlap) / 100);
		}
		.so-form__figure {
			grid-column: calc(var(--brief-split) + 2) / -1;
			grid-row: 1;
			align-self: stretch;
			height: auto;
			min-height: 9rem;
			aspect-ratio: auto;
			margin-block-end: calc(-1 * var(--brief-drop));
		}
		.so-form__intro:where(.so-form--layout-brief *) {
			grid-column: 2 / calc(var(--brief-split) + 2);
			grid-row: 1;
			padding-block: var(--so-space-2xl);
			padding-inline: 0 var(--so-space-lg);
		}
		.so-form__intro:where(.so-form--layout-brief *):where(:first-child) {
			grid-column: 2 / -2;
		}
		.so-form__body:where(.so-form--layout-brief *) {
			grid-column: 2 / 10;
			grid-row: 2;
			max-width: none;
			margin-block-start: 0;
			padding-inline-end: var(--so-space-md);
			z-index: 1;
		}
		.so-form__form:where(.so-form--layout-brief *) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			column-gap: var(--so-space-lg);
		}
		.so-form__field:where(.so-form--layout-brief .so-form__field--paired) {
			grid-column: auto;
		}
		.so-form__field--opening {
			padding-block: var(--so-space-lg);
			padding-inline-end: var(--so-space-lg);
			margin-inline-end: 0;
			margin-block-end: var(--so-space-2xl);
		}
		.so-form__direct:where(.so-form--layout-brief *) {
			grid-column: 10 / -2;
			grid-row: 2;
			padding-inline-start: var(--so-space-md);
			margin-block-start: calc(var(--brief-drop) + var(--so-space-lg));
		}
	}

	/* Marks. The required mark is drawn large beside each answer that is needed, and every control stands clear of it on
	   one line. What helps with the answers is on the solid field beside the form. */
	.so-form__inner:where(.so-form--layout-marks *) {
		--marks-size: 1.75rem;
		max-width: var(--so-container-content);
		gap: var(--so-space-lg);
	}
	.so-form__inner:where(.so-form--layout-marks *) > * {
		max-width: none;
	}
	.so-form__heading:where(.so-form--layout-marks *) {
		max-width: 11em;
		font-family: var(--so-text-display-family);
		font-size: var(--so-text-display-size);
		line-height: var(--so-text-display-line-height);
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
	}
	.so-form__direct:where(.so-form--layout-marks *) {
		--so-surface-ink: var(--so-color-on-field, var(--so-color-on-brand));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 56%, transparent);
		flex: 1;
		gap: var(--so-space-lg);
		padding: var(--so-space-lg) 0;
		border: 0;
		background: var(--so-color-field, var(--so-color-brand));
		border-image: linear-gradient(var(--so-color-field, var(--so-color-brand)) 0 0) fill 0 / 0 / 0 100vmax;
		color: var(--so-color-on-field, var(--so-color-on-brand));
	}
	.so-form__routes:where(.so-form--layout-marks *) {
		gap: var(--so-space-md);
		border: 0;
	}
	.so-form__route:where(.so-form--layout-marks *) {
		padding-block: 0;
		border: 0;
	}
	:where(.so-form--layout-marks .so-form__route) :global(.so-form__route-value) {
		font-family: var(--so-text-h3-family);
		font-size: min(var(--so-text-h3-size), 9.4cqi);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
	}
	.so-form__direct-note:where(.so-form--layout-marks *) {
		padding-block-start: 0;
		border: 0;
	}
	.so-form__form:where(.so-form--layout-marks *) {
		padding-block-start: 0;
		border: 0;
	}
	/* Every field keeps the mark's column, so the controls line up whether an answer is needed or not. */
	.so-form__field:where(.so-form--layout-marks *) {
		grid-template-columns: var(--marks-size) minmax(0, 1fr);
		column-gap: var(--so-space-sm);
	}
	.so-form__field:where(.so-form--layout-marks *) > * {
		grid-column: 2;
	}
	.so-form__star {
		grid-row: 1 / span 2;
		align-self: start;
		width: 100%;
		height: auto;
		color: var(--so-color-brand);
	}
	.so-form__star:where(.so-form__field > *) {
		grid-column: 1;
	}
	.so-form__choices:where(.so-form--layout-marks *) {
		position: relative;
	}
	.so-form__star:where(.so-form__choices > *) {
		position: absolute;
		inset-block-start: 0;
		inset-inline-start: 0;
		width: var(--marks-size);
	}
	:where(.so-form--tone-inverse) .so-form__star {
		color: var(--so-color-accent);
	}
	.so-form__star:where(:has(~ * [aria-invalid='true'], ~ [aria-invalid='true'])) {
		color: var(--so-form-error);
	}
	.so-form__required:where(.so-form__field--marked *) {
		display: none;
	}
	.so-form__control:where(.so-form__field--long *, .so-form__field--long > *):where(textarea) {
		min-height: 15rem;
	}
	.so-form__stub:where(.so-form--layout-marks *) > :global(*),
	:where(.so-form--layout-marks) :global(.so-form__privacy),
	.so-form__messages:where(.so-form--layout-marks *) {
		margin-inline-start: calc(var(--marks-size) + var(--so-space-sm));
	}
	/* On a phone the questions come where they help: after the short answers, right above the long one. The controls share
	   the section's grid so nothing is copied, and the keyboard follows the order shown. */
	@media (max-width: 767.98px) {
		.so-form__body:where(.so-form--layout-marks *),
		.so-form__form:where(.so-form--layout-marks *) {
			display: contents;
		}
		.so-form__inner:where(.so-form--layout-marks *) {
			grid-template-columns: minmax(0, 1fr);
			row-gap: 0;
			reading-flow: grid-order;
		}
		.so-form__intro:where(.so-form--layout-marks *) {
			order: -1;
			margin-block-end: var(--so-space-lg);
		}
		.so-form__rail:where(.so-form--layout-marks *) {
			order: 1;
			margin-block: var(--so-space-sm) var(--so-space-lg);
		}
		.so-form__field--long {
			order: 2;
		}
		:where(.so-form--layout-marks .so-form__field--long) ~ :global(*),
		.so-form__stub:where(.so-form--layout-marks *) > :global(*),
		.so-form__messages:where(.so-form--layout-marks *) {
			order: 3;
		}
	}
	/* The mark turns one arm on while its answer is being given. */
	@media (prefers-reduced-motion: no-preference) {
		.so-form__star {
			transition: rotate 320ms cubic-bezier(0.2, 0, 0, 1);
		}
		.so-form__star:where(.so-form__field:focus-within > *) {
			rotate: 60deg;
		}
	}
	@media (min-width: 768px) {
		.so-form__inner:where(.so-form--layout-marks *) {
			--marks-size: 3rem;
		}
		.so-form__form:where(.so-form--layout-marks *) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			column-gap: var(--so-space-lg);
		}
		/* Four lines each (label, hint, control, error), as in the panel, so two controls stay level. */
		.so-form__field:where(.so-form__field--paired):where(.so-form--layout-marks *) {
			grid-row: span 4;
			grid-column: auto;
		}
		.so-form__hinted:where(.so-form--layout-marks .so-form__field--paired > *) {
			display: grid;
			grid-template-rows: subgrid;
			grid-row: 2 / 4;
		}
		.so-form__label:where(.so-form--layout-marks .so-form__field--paired > *) {
			grid-row: 1;
		}
		.so-form__control:where(.so-form--layout-marks .so-form__field--paired > *),
		.so-form__select:where(.so-form--layout-marks .so-form__field--paired > *) {
			grid-row: 3;
		}
		.so-form__star:where(.so-form__field--paired > *) {
			grid-row: 1 / span 3;
			align-self: end;
		}
		:is(.so-form__chosen, .so-form__error):where(.so-form--layout-marks .so-form__field--paired > *) {
			grid-row: 4;
		}
	}
	@media (min-width: 1024px) {
		.so-form__inner:where(.so-form--layout-marks *) {
			--marks-from: calc(var(--form-columns) - round(max(1, min(var(--form-columns) - 1, var(--form-columns) * var(--marks-split) / 12)), 1) + 1);
			row-gap: var(--so-space-2xl);
		}
		.so-form__intro:where(.so-form--layout-marks *) {
			grid-row: 1;
			grid-column: 1 / -1;
		}
		.so-form__body:where(.so-form--layout-marks *) {
			grid-row: 2;
			grid-column: 1 / var(--marks-from);
			margin-block-start: 0;
			padding-inline-end: var(--so-space-lg);
		}
		.so-form__rail:where(.so-form--layout-marks *) {
			position: static;
			grid-row: 2;
			grid-column: var(--marks-from) / -1;
			align-self: stretch;
			padding-inline-end: 0;
		}
		.so-form__direct:where(.so-form--layout-marks *) {
			padding-block: var(--so-space-lg);
			padding-inline: var(--so-space-lg) 0;
			border-image-outset: 0 100vmax 0 0;
		}
		/* The questions at the head of the field and the direct route at its foot, beside the button. */
		.so-form__routes:where(.so-form--layout-marks *) {
			flex: 1;
		}
		.so-form__route:where(.so-form--layout-marks *):where(:last-child:not(:first-child)) {
			margin-block-start: auto;
		}
		.so-form__direct:where(.so-form--layout-marks *):where(:global([dir='rtl'] *)) {
			border-image-outset: 0 0 0 100vmax;
		}
	}

	/* Invitation. The form is the card itself, still to be filled in: a tall arch with a fine border inside its edge, the
	   opening words under its curve and each answer written large on its own line. The card is paper on any ground. The
	   other ways in stand under it, after the form. */
	.so-form:where(.so-form--layout-invitation) {
		padding-block-start: var(--so-space-lg);
	}
	.so-form__inner:where(.so-form--layout-invitation *) {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--so-space-lg);
		max-width: var(--so-container-content);
		text-align: center;
	}
	.so-form__inner:where(.so-form--layout-invitation *) > * {
		width: 100%;
		max-width: none;
	}
	.so-form__body:where(.so-form--layout-invitation *) {
		--so-surface-ink: initial;
		--so-surface-ink-text: initial;
		--so-surface-ink-hover: initial;
		--so-surface-ink-secondary: initial;
		--so-surface-ink-secondary-edge: initial;
		--so-form-ink: var(--so-color-text);
		--so-form-muted: var(--so-color-muted);
		--so-form-field: var(--so-color-surface);
		--so-form-edge: var(--so-color-text);
		--so-form-edge-hover: var(--so-color-brand);
		--so-form-tick: var(--so-color-brand);
		--so-form-on-tick: var(--so-color-on-brand);
		--so-form-error: var(--so-color-error);
		--invitation-arch: 100vmax 100vmax 0 0;
		position: relative;
		max-width: 46rem;
		margin: 0;
		/* Leave the crown clear as the arch widens, stopping when the paper reaches its measure. */
		padding-block: clamp(5.5rem, 22vw, 9rem) var(--so-space-lg);
		padding-inline: calc(var(--so-space-sm) + var(--so-space-md));
		border-radius: var(--invitation-arch);
		background: var(--so-form-field);
		color: var(--so-form-ink);
	}
	.so-form__body:where(.so-form--layout-invitation *)::before {
		content: '';
		position: absolute;
		inset: var(--so-space-sm);
		border: 1px solid var(--so-color-brand);
		border-radius: var(--invitation-arch);
		pointer-events: none;
	}
	.so-form__intro:where(.so-form--layout-invitation *) {
		position: relative;
		align-items: center;
		margin-block-end: var(--so-space-lg);
	}
	.so-form__heading:where(.so-form--layout-invitation *) {
		/* Short lines, which fit the curve. */
		max-width: 7.5em;
		text-wrap: balance;
	}
	.so-form__lead:where(.so-form--layout-invitation *) {
		max-width: 26em;
		text-wrap: balance;
	}
	.so-form__required:where(.so-form--layout-invitation *) {
		color: var(--so-color-brand);
	}
	.so-form__form:where(.so-form--layout-invitation *) {
		--so-form-raised: transparent;
		position: relative;
	}
	.so-form__label:where(.so-form--layout-invitation *) {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-lead-size);
		line-height: 1.3;
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
		text-transform: none;
	}
	.so-form__field:where(.so-form--layout-invitation *) {
		justify-items: center;
		row-gap: var(--so-space-xs);
		margin-block-end: var(--so-space-lg);
	}
	.so-form__hinted:where(.so-form--layout-invitation *),
	.so-form__select:where(.so-form--layout-invitation *) {
		width: 100%;
	}
	.so-form__control:where(.so-form--layout-invitation *) {
		min-height: 3.5rem;
		padding-inline: var(--so-space-xs);
		border-width: 0 0 1px;
		background-color: transparent;
		font-family: var(--so-text-h3-family);
		font-size: calc(var(--so-text-lead-size) * 1.1);
		line-height: 1.3;
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
		text-align: center;
		text-align-last: center;
	}
	.so-form__control:where(.so-form--layout-invitation select) {
		padding-inline: calc(var(--so-space-md) + 18px);
	}
	/* Written on the lines of the card, as the answers above are. */
	.so-form__control:where(.so-form--layout-invitation textarea) {
		min-height: calc(3lh + 2 * var(--so-space-sm) + 1px);
		line-height: 1.6;
		border-block-end: 0;
		background-image: repeating-linear-gradient(to bottom, transparent 0 calc(1lh - 1px), color-mix(in srgb, currentColor 22%, transparent) calc(1lh - 1px) 1lh);
		background-origin: content-box;
		background-clip: content-box;
		background-attachment: local;
	}
	/* A choice's words start beside its box, so the boxes keep one line. */
	.so-form__option:where(.so-form--layout-invitation *),
	.so-form__setup:where(.so-form--layout-invitation *) {
		text-align: start;
	}
	.so-form__error:where(.so-form--layout-invitation *),
	.so-form__setup:where(.so-form--layout-invitation *),
	.so-form__status:where(.so-form--layout-invitation *) {
		justify-content: center;
	}
	.so-form__actions:where(.so-form--layout-invitation *) {
		flex-direction: column;
		align-items: center;
	}
	.so-form__note:where(.so-form--layout-invitation *) {
		flex: none;
	}
	.so-form__rail:where(.so-form--layout-invitation *) {
		position: static;
		padding: 0;
	}
	.so-form__direct:where(.so-form--layout-invitation *) {
		align-items: center;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
	}
	.so-form__routes:where(.so-form--layout-invitation *) {
		width: 100%;
		border: 0;
		align-items: center;
		gap: var(--so-space-sm);
	}
	.so-form__route:where(.so-form--layout-invitation *) {
		align-items: center;
		padding-block: 0;
		border: 0;
	}
	.so-form__direct-note:where(.so-form--layout-invitation *) {
		padding: 0;
		border: 0;
	}
	@media (min-width: 768px) {
		.so-form__body:where(.so-form--layout-invitation *) {
			padding-block-end: var(--so-space-2xl);
			padding-inline: calc(var(--so-space-sm) + var(--so-space-2xl));
		}
		.so-form__control:where(.so-form--layout-invitation *) {
			font-size: var(--so-text-h3-size);
		}
		.so-form__routes:where(.so-form--layout-invitation *) {
			flex-direction: row;
			flex-wrap: wrap;
			justify-content: center;
			gap: var(--so-space-md) var(--so-space-2xl);
		}
	}
</style>
