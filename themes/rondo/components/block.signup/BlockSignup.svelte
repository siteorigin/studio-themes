<script>
	/**
	 * Compact signup form (a block) that sends messages to an external form service: an HTTPS form endpoint (Formspree, Basin,
	 * Getform and similar), Web3Forms or Netlify Forms. Rondo theme code component.
	 *
	 * Look: a heavy ink rule over a display-type heading and a one-column form of square, ink-edged fields with labels
	 * above them, on paper; the muted and dark tones are solid fields.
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

	let {
		eyebrow = '',
		heading = 'Studio letters',
		headingLevel = 'h3',
		lead = 'New work, print tests and the odd invitation to an open studio. One email each season.',
		provider = 'endpoint',
		endpoint = '',
		accessKey = '',
		turnstileSiteKey = '',
		formName = 'newsletter',
		fields,
		submitLabel = 'Sign up',
		successMessage = '',
		errorMessage = '',
		privacyNotice = [],
		redirect = null,
		variant_tone = 'default',
		variant_layout = 'default',
		joinButton = true,
		so_text,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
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
	// One short field: it and the button are one control, side by side once the block is wide enough.
	// A hidden field is no control of its own: one short field beside it still makes one row.
	const shown = $derived((fields ?? []).filter((field) => !isHidden(field)));
	// A privacy notice speaks of the button, and Turnstile's check comes before it, so either stacks them.
	const oneRow = $derived(joinButton && shown.length === 1 && isShort(shown[0]) && !has(privacyNotice) && !siteKey);

	// The line under the form: why it cannot send yet, or how sending went.
	const notice = $derived(!connected ? text().formNotConnected : ambiguous ? text().formDuplicateNames : unchoosable ? text().formNoChoices : unstated ? text().formConsentUnstated : status === 'sending' ? text().formSendingStatus : status === 'sent' ? (has(successMessage) ? successMessage : text().formSent) : '');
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
		const detail = { form: netlifyName || 'newsletter', waitUntil: (report) => void reports.push(report) };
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
		<span class="so-form__select">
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

<div class={['so-form', `so-form--tone-${variant_tone}`, `so-form--layout-${variant_layout}`, so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
	<div class={['so-form__inner', so_o?.inner]}>
		<div class={['so-form__spread', intro && variant_layout !== 'stacked' && 'so-form__spread--split', so_o?.spread]}>
			{#if intro}
				<div class={['so-form__intro', so_o?.intro, variant_layout !== 'stacked' && so_o?.introSide]}>
					{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['so-form__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
					<!-- The heading's level is the placement's choice; a literal tag for each, as the assistant's code check requires. -->
					{#if has(heading)}
						{#if headingLevel === 'h1'}<h1 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h1>
						{:else if headingLevel === 'h2'}<h2 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h2>
						{:else if headingLevel === 'h4'}<h4 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h4>
						{:else if headingLevel === 'h5'}<h5 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h5>
						{:else if headingLevel === 'h6'}<h6 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h6>
						{:else}<h3 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h3>
						{/if}
					{/if}
					{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['so-form__lead', so_o?.lead]}>{lead}</p>{/if}
				</div>
			{/if}
			<div class={['so-form__body', so_o?.body, intro && variant_layout !== 'stacked' && so_o?.formSide]}>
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
						{#if field.type === 'choice' || field.type === 'checkboxes'}
							<!-- Disabled while a message sends, as the text fields are read-only: its answers were already taken. -->
							<!-- Radio buttons are a radio group, so it can say its answer is missing; each button is read with the group's
							     problem. A group of checkboxes is a group by its legend. -->
							<fieldset class="so-form__field so-form__choices" role={field.type === 'choice' ? 'radiogroup' : undefined} aria-required={field.type === 'choice' && field.required ? 'true' : undefined} aria-invalid={problems[i] ? 'true' : undefined} disabled={status === 'sending' || !ready}>
								<legend class={['so-form__label', so_o?.label]}>{labelFor(field, i)}{@render required(field)}</legend>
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
							<div class={['so-form__field', paired[i] && 'so-form__field--paired']}>
								<label class={['so-form__label', so_o?.label]} for={uid + '-' + i}>{labelFor(field, i)}{@render required(field)}</label>
								{#if oneRow}
									{@render hint(field, i)}
									<div class="so-form__row">
										{@render control(field, i)}
										{@render send()}
									</div>
								{:else if field.type !== 'file' && hintOf(field)}
									<div class="so-form__hinted">{@render hint(field, i)}{@render control(field, i)}</div>
								{:else}
									{@render control(field, i)}
								{/if}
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
					{#if !oneRow}
						<div class="so-form__actions">{@render send()}</div>
					{/if}
				</form>
				<!-- Live regions stay in the page, outside the busy form, so their changes are announced. Empty, they take no room. -->
				<div class="so-form__messages" bind:this={messages}>
					<p class={['so-form__status', 'so-form__status--' + noticeKind]} role="status">{#if notice}{#if noticeKind === 'setup' || noticeKind === 'sent'}{@render mark(noticeKind)}{/if}<span>{notice}</span>{/if}</p>
					<p class="so-form__status so-form__status--error" role="alert">{#if status === 'error'}{@render mark('error')}<span>{has(errorMessage) ? errorMessage : text().formFailed}</span>{/if}</p>
				</div>
			</div>
		</div>
	</div>
</div>


<style>
	/*
	 * The colours a form draws its controls in, each from the theme's tokens, so another theme (or a dark card)
	 * retones every field by setting these on .so-form.
	 */
	.so-form {
		--so-form-ink: var(--so-color-text);
		--so-form-muted: var(--so-color-muted);
		--so-form-field: var(--so-color-surface);
		/* A control's edge, not a hairline: 3:1 against the field and the card (WCAG 1.4.11). */
		--so-form-edge: var(--so-color-text);
		--so-form-edge-hover: var(--so-color-text);
		/* One step raised: a field that is read-only while its message sends. */
		--so-form-raised: color-mix(in srgb, var(--so-color-surface) 55%, var(--so-color-background));
		--so-form-tick: var(--so-color-brand);
		--so-form-on-tick: var(--so-color-on-brand);
		/* What is wrong: the words, their mark and the edges of what to put right. */
		--so-form-error: var(--so-color-error);
		/* Measured by the card, not the screen: a block is as narrow as the column it sits in. */
		container: so-form / inline-size;
		width: 100%;
		min-width: 0;
		overflow-wrap: anywhere;
		border: 0;
		border-block-start: var(--so-space-rule, 2px) solid currentColor;
		border-radius: 0;
		background: var(--so-color-background);
		color: var(--so-form-ink);
	}
	.so-form:where(.so-form--tone-muted) {
		border-block-start: 0;
		background: var(--so-color-surface-alt);
	}
	/* A dark card: the fields are a step above the ground rather than white holes in it. The browser is never
	   told the page is dark: in a look whose inverse is light, its own parts would come out white on white. */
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
		border-block-start: 0;
		background: var(--so-color-inverse);
	}

	/* One column; wide, as in a full-width row of a page, the offer at the start and the form beside it. */
	.so-form__inner {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-lg);
		padding: var(--so-space-md) 0 var(--so-space-lg);
	}
	:where(.so-form--tone-muted, .so-form--tone-inverse) .so-form__inner {
		padding: var(--so-space-lg);
	}
	.so-form__spread {
		--signup-intro-share: 6;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: inherit;
	}
	/* The eyebrow sits on the heading, and the lead under it. */
	.so-form__intro {
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
	}
	.so-form__eyebrow {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		line-height: var(--so-text-eyebrow-line-height);
		text-transform: var(--so-text-eyebrow-transform, none);
		color: inherit;
		display: inline-flex;
		align-items: start;
		gap: var(--so-space-xs);
	}
	:where(.so-form--tone-inverse) .so-form__eyebrow {
		color: var(--so-color-accent);
	}
	.so-form__heading {
		text-wrap: balance;
		max-width: 22ch;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
		line-height: var(--so-text-h3-line-height);
		text-transform: var(--so-text-h3-transform, none);
	}
	.so-form__lead {
		max-width: 30em;
		color: var(--so-form-muted);
	}
	.so-form__body {
		/* An email field needs no more than this, however wide the card: past it the form keeps to the start edge. */
		max-width: 34rem;
		min-width: 0;
	}
	.so-form__form {
		container: so-signup-fields / inline-size;
		min-width: 0;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		column-gap: var(--so-space-lg);
	}

	/*
	 * Label to control 8px, the error 4px under the control, and fields 24px apart (the 8px gap before the error's
	 * line and 16px under it), so each control groups with its own label. Every field takes three rows of the form
	 * (label, control, error), and one column whatever the screen.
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
	/* The one-row field ends the form, so the line under it sits close: 16px from the row, not a field's 24px and more. */
	.so-form__field:where(:has(> .so-form__row)) {
		margin-block-end: 0;
	}
	.so-form__label {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
		font-weight: var(--so-text-eyebrow-weight);
		color: var(--so-form-ink);
	}
	.so-form__label:where(.so-form__field > *) {
		align-self: end;
	}
	.so-form__required {
		margin-inline-start: var(--so-space-2xs);
		font-weight: var(--so-text-body-weight);
		color: var(--so-form-muted);
	}

	.so-form__control {
		display: block;
		/* Jumped to when it is wrong, the field stops far enough below a sticky header to keep its label in view. */
		scroll-margin-block-start: calc(var(--so-header-offset, 4.5rem) + 3.5rem);
		width: 100%;
		min-width: 0;
		min-height: 46px;
		margin: 0;
		padding: var(--so-space-xs) var(--so-space-md);
		border: 1px solid var(--so-form-edge);
		border-radius: var(--so-radius-sm);
		background: var(--so-form-field);
		color: var(--so-form-ink);
		font: inherit;
		transition:
			border-color 180ms cubic-bezier(0.2, 0, 0, 1),
			box-shadow 180ms cubic-bezier(0.2, 0, 0, 1),
			background-color 180ms cubic-bezier(0.2, 0, 0, 1);
	}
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
		.so-form__control:where(:is(.so-form__field, .so-form__hinted, .so-form__upload, .so-form__field > .so-form__select, .so-form__hinted > .so-form__select) > :hover:not([readonly], :disabled, [aria-invalid='true'])) {
			border-color: var(--so-form-edge-hover);
		}
	}
	/* The theme's focus ring, following the field's corners. */
	.so-form__control:where(:focus-visible) {
		outline: 3px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: 3px;
	}
	/* Read-only (a dropdown disabled) while its message sends: a raised fill, the words still at full strength. (The
	   one-row field is clear inside its row, which takes these states itself.) */
	.so-form__control:where(:is(.so-form__field, .so-form__hinted, .so-form__upload, .so-form__field > .so-form__select, .so-form__hinted > .so-form__select) > :is([readonly], :disabled)) {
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
		margin-inline: 0 var(--so-space-xs);
		padding-block: var(--so-space-2xs);
		padding-inline: var(--so-space-md);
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
	/* A chooser and what it takes share the control's row of the field. */
	.so-form__upload,
	.so-form__hinted {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		row-gap: var(--so-space-xs);
		min-width: 0;
	}
	.so-form__field:where(:has(> .so-form__hint + .so-form__row)) {
		grid-row: span 4;
	}
	/* Pairs share their label, hint, control and error rows, so a hint never pushes one field out of line. */
	@container so-signup-fields (min-width: 30rem) {
		.so-form__field:where(.so-form__field--paired) {
			grid-row: span 4;
			grid-column: auto;
		}
		:where(.so-form__field--paired) > .so-form__hinted {
			grid-template-rows: subgrid;
			grid-row: 2 / 4;
		}
		:where(.so-form__field--paired) > .so-form__label {
			grid-row: 1;
		}
		:where(.so-form__field--paired) > .so-form__control,
		:where(.so-form__field--paired) > .so-form__select {
			grid-row: 3;
		}
		:where(.so-form__field--paired) > .so-form__error {
			grid-row: 4;
		}
	}
	.so-form__hint {
		margin: 0;
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-form-muted);
	}
	/* The privacy notice, across the form above its button: small and quiet, its links the theme's own. */
	:where(.so-form__form) > :global(.so-form__privacy) {
		grid-column: 1 / -1;
		margin-block: 0 var(--so-space-md);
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
		margin: calc(var(--so-space-2xs) - var(--so-space-xs)) 0 0;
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
		row-gap: 0;
		margin: 0 0 var(--so-space-xs);
		padding: 0;
		border: 0;
	}
	/* Floated, the legend lays out as an ordinary first line rather than breaking into the group's edge. */
	.so-form__label:where(legend) {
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
	.so-form__option:where(.so-form__choices:disabled *) {
		cursor: default;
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
	.so-form__toggle:where(:disabled) {
		cursor: default;
	}
	.so-form__toggle:where(:focus-visible) {
		outline: none;
	}
	.so-form__option-text {
		min-width: 0;
	}

	/*
	 * The drawn box. Its states are listed weakest first, each a single class, so a later one wins where two apply:
	 * a hovered ticked box over a ticked one, a pressed radio over a hovered one, a wrong box over both.
	 */
	.so-form__box {
		position: relative;
		display: grid;
		place-items: center;
		flex: none;
		width: 1.125rem;
		height: 1.125rem;
		margin-block-start: calc((1lh - 1.125rem) / 2);
		border: 1px solid var(--so-form-edge);
		border-radius: min(var(--so-radius-sm), 4px);
		background: var(--so-form-field);
		color: var(--so-form-on-tick);
		transition:
			border-color 180ms cubic-bezier(0.2, 0, 0, 1),
			background-color 180ms cubic-bezier(0.2, 0, 0, 1),
			box-shadow 180ms cubic-bezier(0.2, 0, 0, 1),
			scale 180ms cubic-bezier(0.2, 0, 0, 1);
	}
	.so-form__box:where(.so-form__box--radio) {
		border-radius: var(--so-radius-pill);
	}
	.so-form__box:where(.so-form__toggle:checked + *) {
		border-color: var(--so-form-tick);
		background: var(--so-form-tick);
	}
	/* The chosen radio button: a dot in the field's own fill ringing it. */
	.so-form__box:where(.so-form__toggle:checked + .so-form__box--radio) {
		box-shadow: inset 0 0 0 0.3rem var(--so-form-field);
	}
	.so-form__box:where(.so-form__toggle:disabled:not(:checked) + *) {
		background: var(--so-form-raised);
	}
	/* Hover anywhere on the row: an empty box's edge a step darker and its fill raised, a ticked one's fill a step
	   lighter, so the pointer always shows what a click would change. In forced colours the system's colours stay. */
	@media (hover: hover) and (forced-colors: none) {
		.so-form__box:where(.so-form__option:hover .so-form__toggle:not(:checked, :disabled, [aria-invalid='true'], .so-form__choices[aria-invalid='true'] *) + *) {
			border-color: var(--so-form-edge-hover);
			background: var(--so-form-raised);
		}
		.so-form__box:where(.so-form__option:hover .so-form__toggle:checked:not(:disabled) + *) {
			background: color-mix(in srgb, var(--so-form-tick) 88%, var(--so-form-field));
			border-color: color-mix(in srgb, var(--so-form-tick) 88%, var(--so-form-field));
		}
	}
	/* Pressed: the box gives a little (in 80ms; the release takes the 150ms tone change), and an empty radio's edge
	   takes the tick colour it is about to fill with. Under reduced motion only the colour changes. */
	.so-form__box:where(.so-form__option:active .so-form__toggle:not(:disabled) + *) {
		scale: 0.9;
		transition-duration: 80ms;
	}
	@media (forced-colors: none) {
		.so-form__box:where(.so-form__option:active .so-form__toggle:not(:checked, :disabled) + .so-form__box--radio) {
			border-color: var(--so-form-tick);
		}
	}
	.so-form__box:where(:is(.so-form__toggle[aria-invalid='true'], .so-form__choices[aria-invalid='true'] .so-form__toggle):not(:checked) + *) {
		border-color: var(--so-form-error);
		box-shadow: inset 0 0 0 1px var(--so-form-error);
	}
	@media (prefers-reduced-motion: reduce) {
		.so-form__box:where(.so-form__option:active .so-form__toggle:not(:disabled) + *) {
			scale: none;
		}
	}
	.so-form__box:where(.so-form__toggle:focus-visible + *) {
		outline: 3px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: 3px;
	}
	/* The tick grows in from half size as it appears (it only fades under reduced motion). */
	.so-form__tick {
		width: 0.8rem;
		height: 0.8rem;
		opacity: 0;
		scale: 0.5;
		transition:
			opacity 180ms cubic-bezier(0.2, 0, 0, 1),
			scale 180ms cubic-bezier(0.2, 0, 0, 1);
	}
	.so-form__tick:where(.so-form__toggle:checked + .so-form__box *) {
		opacity: 1;
		scale: 1;
	}
	@media (prefers-reduced-motion: reduce) {
		.so-form__tick {
			scale: none;
		}
	}

	/* Forced colours drop fills and shadows: the drawn boxes take the system's colours, and a wrong field keeps a
	   thicker edge as an outline. */
	@media (forced-colors: active) {
		.so-form__box {
			forced-color-adjust: none;
			border-color: CanvasText;
			background: Canvas;
			color: Canvas;
		}
		.so-form__box:where(.so-form__toggle:checked + *) {
			border-color: Highlight;
			background: Highlight;
			color: HighlightText;
		}
		.so-form__box:where(.so-form__toggle:checked + .so-form__box--radio) {
			box-shadow: inset 0 0 0 0.3rem Canvas;
		}
		.so-form__box:where(.so-form__toggle:disabled:not(:checked) + *) {
			background: var(--so-form-raised);
		}
		/* Adjustment is off on the box, so its focus ring needs a system colour of its own, and so does the wrong
		   box's thicker edge. */
		.so-form__box:where(.so-form__toggle:focus-visible + *) {
			outline-color: CanvasText;
		}
		.so-form__box:where(:is(.so-form__toggle[aria-invalid='true'], .so-form__choices[aria-invalid='true'] .so-form__toggle):not(:checked) + *) {
			border-color: CanvasText;
			box-shadow: inset 0 0 0 1px CanvasText;
		}
		.so-form__control:where([aria-invalid='true']:not(:focus-visible)) {
			outline: 1px solid CanvasText;
			outline-offset: -2px;
		}
	}

	.so-form__trap {
		/* Off the start edge: off the end, a right-to-left page would scroll to it. */
		position: absolute;
		inset-inline-start: -10000px;
		width: 1px;
		height: 1px;
		overflow: hidden;
	}
	/* No size of its own either, so nothing measures it as a control on the page. */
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
	/* Narrow, the button spans the form, under the thumb. */
	.so-form__send {
		display: inline-grid;
		grid-template-columns: minmax(0, 1fr);
		min-width: 0;
		max-width: 100%;
		align-items: center;
		justify-items: center;
		width: 100%;
	}
	.so-form__send-label {
		grid-area: 1 / 1;
		overflow-wrap: anywhere;
	}
	.so-form__send-label:where(.so-form__send-label--off) {
		visibility: hidden;
	}
	/* Not connected yet: a quiet neutral button rather than a faded brand one, so it never competes with the heading,
	   and it neither moves nor changes under the pointer (its hover fill is its own). */
	.so-form__send:where(:disabled) {
		--so-btn-bg: color-mix(in srgb, var(--so-form-ink) 7%, transparent);
		--so-btn-bg-hover: var(--so-btn-bg);
		--so-btn-fg: var(--so-form-ink);
		border-color: color-mix(in srgb, var(--so-form-ink) 14%, transparent);
		background: var(--so-btn-bg);
		color: var(--so-btn-fg);
		cursor: not-allowed;
		box-shadow: none;
		transform: none;
		translate: none;
	}
	/* Sending: the button keeps its colours and its focus, and does not answer the pointer. The theme's press is a
	   heavier rule than a component's, so holding still takes !important. */
	.so-form__send:where([aria-disabled='true']) {
		--so-btn-bg-hover: var(--so-btn-bg);
		cursor: progress;
		background: var(--so-btn-bg);
		transform: none !important;
		translate: none;
	}

	.so-form__status {
		display: flex;
		align-items: flex-start;
		gap: var(--so-space-xs);
		max-width: 38em;
		margin: 0;
	}
	.so-form__status:where(:not(:empty)) {
		margin-block-start: var(--so-space-xs);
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

	/* Narrow, the field and its button stack, each full width; the button sits close under the field it sends. */
	.so-form__row {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
	}

	@container so-signup-fields (min-width: 23rem) {
		:where(.so-form__actions) .so-form__send {
			width: fit-content;
		}
		/*
		 * Wide enough, the field and the button are one shape: the row carries the edge, the fill and the focus ring,
		 * the field inside it is clear, and the button is seated against the row's inner edge, its corners the row's
		 * less the inset so they share a centre.
		 */
		.so-form__row {
			flex-direction: row;
			align-items: center;
			gap: var(--so-space-2xs);
			padding: var(--so-space-2xs);
			border: 1px solid var(--so-form-edge);
			border-radius: var(--so-radius-button);
			background: var(--so-form-field);
			transition:
				border-color 180ms cubic-bezier(0.2, 0, 0, 1),
				box-shadow 180ms cubic-bezier(0.2, 0, 0, 1);
		}
		@media (hover: hover) {
			.so-form__row:where(:has(.so-form__control:hover:not([readonly], :disabled, [aria-invalid='true']))) {
				border-color: var(--so-form-edge-hover);
			}
		}
		.so-form__row:where(:has(.so-form__control:focus-visible)) {
			outline: 3px solid var(--so-surface-ink, var(--so-color-focus));
			outline-offset: 3px;
		}
		.so-form__row:where(:has(.so-form__control:is([readonly], :disabled))) {
			background: var(--so-form-raised);
		}
		.so-form__row:where(:has(.so-form__control[aria-invalid='true'])) {
			border-color: var(--so-form-error);
			box-shadow: inset 0 0 0 1px var(--so-form-error);
		}
		/* The field keeps room to type in; a long button label wraps before the field gives that up. */
		:where(.so-form__row) .so-form__control {
			flex: 1 1 9rem;
			min-width: 9rem;
			min-height: 46px;
			padding-inline: var(--so-space-md) var(--so-space-xs);
			border-color: transparent;
			background-color: transparent;
			opacity: 1;
		}
		:where(.so-form__row) .so-form__select {
			flex: 1 1 9rem;
			min-width: 9rem;
		}
		:where(.so-form__row) .so-form__control:where(select) {
			padding-inline-end: calc(var(--so-space-md) + 18px);
		}
		:where(.so-form__row) .so-form__control:where(:focus-visible) {
			outline: none;
		}
		:where(.so-form__row) .so-form__control:where([aria-invalid='true']) {
			border-color: transparent;
			box-shadow: none;
		}
		/* Seated in the row, the button changes tone under the pointer but does not lift out of it. */
		:where(.so-form__row) .so-form__send {
			flex: 0 1 auto;
			max-width: 55%;
			min-width: 0;
			width: auto;
			border-radius: calc(var(--so-radius-button) - var(--so-space-2xs) - 1px);
			translate: none;
			box-shadow: none;
		}
	}

	/* The two sides start together in the compact band and a step apart in the wide layout.
	   Error and status copy stays in normal flow, including a whole paragraph in translation. */
	@container so-form (min-width: 56rem) {
		.so-form__spread:where(.so-form__spread--split) {
			grid-template-columns: repeat(12, minmax(0, 1fr));
			column-gap: var(--so-grid-gutter);
			align-items: start;
		}
		:where(.so-form__spread--split) .so-form__intro {
			grid-column: span var(--signup-intro-share);
		}
		:where(.so-form__spread--split) .so-form__body {
			grid-column: span calc(12 - var(--signup-intro-share));
			max-width: none;
		}
		:where(.so-form--layout-default .so-form__spread--split) .so-form__body {
			margin-block-start: var(--so-space-step, var(--so-space-2xl));
		}
		:where(.so-form--layout-default) .so-form__inner {
			padding-block: var(--so-space-step, var(--so-space-2xl));
		}
		:where(.so-form--layout-default) .so-form__heading {
			font-family: var(--so-text-h2-family);
			font-size: var(--so-text-h2-size);
			font-weight: var(--so-text-h2-weight);
			letter-spacing: var(--so-text-h2-tracking);
			line-height: var(--so-text-h2-line-height);
			text-transform: var(--so-text-h2-transform, none);
		}
		:where(.so-form--layout-default) .so-form__lead {
			margin-block-start: var(--so-space-xs);
			max-width: 32em;
		}
	}
	.so-form__spread:where(:not(.so-form__spread--split)) {
		width: 100%;
		max-width: 38rem;
		margin-inline: auto;
	}
	:where(.so-form--layout-compact) .so-form__inner {
		padding-block: var(--so-space-md);
		row-gap: var(--so-space-md);
	}
	:where(.so-form--layout-compact) .so-form__lead {
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
	}

	/* The ruled sheet keeps its own paper and inset even on a dark or coloured section. */
	:where(.so-form--tone-default) .so-form__inner {
		padding-inline: min(5%, var(--so-space-lg));
	}
</style>
