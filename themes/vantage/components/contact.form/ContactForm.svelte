<script>
	/**
	 * Vantage's contact form: the introduction beside the form (or above it, centred, or after it), then the fields with
	 * their labels above them, each control a plain box with 4 px corners a fingertip tall (or an underline), short
	 * answers paired side by side on a wide form, an optional privacy notice and a 48 px primary send button. A form
	 * that cannot send offers direct contact beside its setup notice and keeps the submit button disabled.
	 *
	 * Its behaviour is the contract's, and Studio reads parts of this source as written (the service settings, how
	 * fields are named, the refusals, the WebMCP pieces): keep them as they are when restyling. The form sends to a form
	 * service's HTTPS endpoint (or one of the site's own /api/ endpoints), to Web3Forms or to Netlify Forms, and cannot
	 * send until it is connected, while two fields share a name, or while a question has nothing to choose. Without
	 * JavaScript it is an ordinary post the browser checks; with it, the form checks each field, says what is wrong under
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
	import SoRichText from '../runtime/RichText.svelte';
	import SoTurnstile from '../runtime/Turnstile.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = '',
		enquiryField = '',
		sessionLabel = '',
		sessionLinkLabel = '',
		sessionLink = null,
		heading = 'Send us a message',
		headingLevel = 'h2',
		lead = 'Tell us what the job is, how many copies and when you need it. We reply with a price within three working days.',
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
		directHeading = '',
		direct = [],
		underlineDirect = false,
		compactIntro = false,
		supportingIntro = false,
		brief = [],
		detail = null,
		fieldStyle = 'boxed',
		pairFields = true,
		messageRows = 5,
		buttonAlign = 'auto',
		variant_layout = 'default',
		variant_tone = 'default',
		so_editing = false,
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
	let enquiryForm;
	// The visitor moved on: a send's wait for the page after sending no longer holds this form back.
	afterNavigate(({ type, to }) => {
		visits++;
		leaving = null;
		// A suggestion belongs to a fresh arrival only. Leave history entries (even an intentionally
		// empty answer) to the browser and Studio's draft keeper. A jump within this form is no new visit.
		if (visits !== 1 || !enquiryField || type === 'popstate') return;
		if (type === 'enter' && ['back_forward', 'reload'].includes(performance.getEntriesByType('navigation')[0]?.type)) return;
		const suggestion = to?.url.searchParams.get('enquiry');
		if (!suggestion) return;
		const input = enquiryIndex >= 0 && controlOf(enquiryForm, enquiryIndex);
		if (input && !input.value) input.value = suggestion.slice(0, 180);
	});
	let status = $state('idle');
	// What is wrong with each field, by its position, from the last attempt to send.
	let problems = $state({});
	// The browser checks the fields until the page is live; from then on the form does, so it can say what is wrong.
	let live = $state(false);
	const reminder = $derived(live && has(sessionLabel) && enquiryField && page.url.searchParams.get('enquiry')
		? page.url.searchParams.get('session')?.slice(0, 100) : '');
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
	const enquiryIndex = $derived(enquiryField ? names.findIndex((name, i) => name === enquiryField && fields[i].type === 'text') : -1);
	const ambiguous = $derived(new Set(names.map((name) => name.replace(/\[\]$/, ''))).size < names.length);
	// A required question with no choices could not be answered, and an optional one asks nothing.
	const unchoosable = $derived((fields ?? []).some((field) => ['choice', 'select', 'checkboxes'].includes(field?.type) && !choicesOf(field).length));
	const ready = $derived(connected && !ambiguous && !unchoosable);
	// A hidden field is sent with the answers and never shown.
	const isHidden = (field) => field?.type === 'hidden';
	const groupLevel = $derived(`h${Math.min(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2) + (!supportingIntro && has(heading) ? 1 : 0), 6)}`);
	// Short answers (a name, an email address, a phone number) pair up side by side on a wide form. In a run of an odd
	// number of them the first takes the whole row, so no field is left alone in half of one. A hidden field takes no
	// place, so the fields either side of it pair as though it were not there.
	const isShort = (field) => !['textarea', 'choice', 'checkboxes', 'checkbox', 'file', 'hidden'].includes(field?.type);
	const paired = $derived.by(() => {
		if (!pairFields) return [];
		const out = [];
		let run = [];
		const close = () => {
			run.forEach((i, k) => (out[i] = !(run.length % 2 && k === 0)));
			run = [];
		};
		(fields ?? []).forEach((field, i) => {
			if (isHidden(field)) return;
			if (has(field.groupHeading) || !isShort(field)) close();
			if (isShort(field)) run.push(i);
		});
		close();
		return out;
	});

	// The ways to reach the business without the form, each with words to show and somewhere to go.
	const notes = $derived((Array.isArray(brief) ? brief : []).filter((item) => has(item?.detail)));
	const directLinks = $derived((Array.isArray(direct) ? direct : []).filter((item) => has(item?.label)));
	// Keep the keyboard path from the main contact links to the first question short.
	const notesAfterFields = $derived(compactIntro && notes.length > 0 && (has(heading) || has(lead) || has(eyebrow) || (!ready && directLinks.length)));
	// Prefer a break before @ when an address needs two lines.
	const breakAt = (label) => {
		const at = String(label).indexOf('@');
		return at > 0 ? [String(label).slice(0, at), String(label).slice(at)] : [String(label)];
	};

	// The line under the form: why it cannot send yet, or how sending went.
	const notice = $derived(!connected ? text().formNotConnected : ambiguous ? text().formDuplicateNames : unchoosable ? text().formNoChoices : status === 'sending' ? text().formSendingStatus : status === 'sent' ? successMessage || text().formSent : '');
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
			rows={messageRows}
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
		>
			<!-- Empty, so a required question is not answered until a choice is picked; picked again, an optional one is cleared. -->
			<option value="">{field.placeholder || text().formChoose}</option>
			{#each choicesOf(field) as choice (choice.key)}
				<option value={choice.value} data-draft-choice={choice.id || undefined}>{choice.label}</option>
			{/each}
		</select>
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

{#snippet preparation()}
	{#if notes.length}
		<dl class="so-form__notes">
			{#each notes as note (note.id)}
				<div class={['so-form__note', note.label?.length > 10 && 'so-form__note--long']}>
					<dt data-so-text={so_text?.('brief.label', note.id)}>{note.label}</dt>
					<dd>
						<span data-so-text={so_text?.('brief.detail', note.id)}>{note.detail}</span>
						{#if has(note.linkLabel) && (has(note.link) || so_editing)}
							<SoLink link={note.link} appearance="text" data-so-text={so_text?.('brief.linkLabel', note.id)} class="so-form__more">{note.linkLabel}</SoLink>
						{/if}
					</dd>
				</div>
			{/each}
		</dl>
	{/if}
	{#if ready}{@render channels()}{/if}
{/snippet}

{#snippet channels()}
	{#if directLinks.length}
		<div class={['so-form__direct', !ready && 'so-form__direct--answer', underlineDirect && 'so-form__direct--underline', so_o?.direct]}>
			{#if has(directHeading)}<p data-so-text={so_text?.('directHeading')} class="so-form__direct-heading">{directHeading}</p>{/if}
			<ul class="so-form__direct-list" class:paired={compactIntro && directLinks.length === 2}>
				{#each directLinks as item (item.id)}
					<li><SoLink link={item.link} appearance="plain" class="so-form__direct-link" data-so-text={so_text?.('direct.label', item.id)}>{#each breakAt(item.label) as piece, i (i)}{#if i}<wbr />{/if}{piece}{/each}</SoLink></li>
				{/each}
			</ul>
		</div>
	{/if}
{/snippet}

{#snippet introduction()}
	{#if has(eyebrow) || has(heading) || has(lead) || directLinks.length || notes.length}
		<div class={['so-form__intro', so_o?.intro]}>
			{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['so-form__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
			<!-- A literal tag for each heading level, as the assistant's code check requires of a copy of the form. -->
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
			{#if !ready && directLinks.length}
				{@render channels()}
				<p class="so-form__status so-form__status--alternative" id={uid + '-setup'}>{notice}</p>
			{/if}
			{#if !notesAfterFields}{@render preparation()}{/if}
		</div>
	{/if}
{/snippet}

<section
	class={[
		'so-form', 'so-section',
		`so-form--tone-${variant_tone}`,
		`so-form--layout-${variant_layout}`,
		`so-form--fields-${fieldStyle}`,
		`so-form--button-${buttonAlign}`,
		pairFields && 'so-form--pair',
		supportingIntro && 'so-form--supporting',
		so_o?.root,
		className
	]}
	id={so_id}
	data-appear={so_appear}
	data-appear-stagger={so_stagger}
>
	<div class={['so-form__inner', so_o?.container]}>
		{#if !supportingIntro}{@render introduction()}{/if}
		<div class={['so-form__body', so_o?.body]}>
			<!-- Without a direct alternative, keep the setup message above the fields. -->
			{#if !ready && !directLinks.length}<p class="so-form__status so-form__status--setup" id={uid + '-setup'}>{notice}</p>{/if}
			<form
				bind:this={enquiryForm}
				class={['so-form__form', so_o?.form]}
				method="POST"
				action={nativeAction}
				enctype={sendsFiles ? 'multipart/form-data' : undefined}
				data-project-endpoint={provider === 'endpoint' && action && !/^https:/i.test(action) ? '' : undefined}
				name={provider === 'netlify' ? netlifyName : undefined}
				data-netlify={provider === 'netlify' ? 'true' : undefined}
				netlify-honeypot={provider === 'netlify' ? honeypot : undefined}
				aria-label={supportingIntro ? submitLabel || text().formSubmit : undefined}
				aria-labelledby={!supportingIntro && has(heading) ? uid + '-heading' : undefined}
				aria-describedby={!ready ? uid + '-setup' : undefined}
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
					{#if !isHidden(field) && has(field.groupHeading)}
						<svelte:element this={groupLevel} class="so-form__group" data-so-text={so_text?.('fields.groupHeading', field.id)}>{field.groupHeading}</svelte:element>
					{/if}
					{#if reminder && i === enquiryIndex}
						<div class="so-form__session">
							<p><span data-so-text={so_text?.('sessionLabel')}>{sessionLabel}</span> {reminder}</p>
							{#if has(sessionLinkLabel) && has(sessionLink)}
								<SoLink link={sessionLink} appearance="text" data-so-text={so_text?.('sessionLinkLabel')}>{sessionLinkLabel}</SoLink>
							{/if}
						</div>
					{/if}
					{#if field.type === 'choice' || field.type === 'checkboxes'}
						{@const choices = choicesOf(field)}
						{@const pictured = field.choiceImage?.src && choices.length >= 2 && choices.length <= 4}
						<!-- Radio buttons are a radio group, so it can say its answer is missing; a group of checkboxes is a group by
						     its legend. Disabled while a message sends: its answers were already taken. Only a radio button says the
						     group is required: a required checkbox would have to be ticked itself. -->
						<fieldset class={['so-form__field', 'so-form__choices', so_o?.fieldRow, pictured && so_o?.pictureGroup]} role={field.type === 'choice' ? 'radiogroup' : undefined} aria-invalid={problems[i] ? 'true' : undefined} disabled={status === 'sending'}>
							<legend class={['so-form__label', so_o?.label]}>{field.label}{@render required(field)}</legend>
							{#if pictured}<SoImage image={field.choiceImage} sizes="100vw" class={so_o?.panorama} />{/if}
							{#each choices as choice, j (choice.key)}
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
						<div class={['so-form__field', so_o?.fieldRow]}>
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
								<span class={['so-form__option-text', so_o?.label]}>{field.label}{@render required(field)}</span>
							</label>
							{@render hint(field, i)}
							{@render fieldError(i)}
						</div>
					{:else}
						<div class={['so-form__field', paired[i] && 'so-form__field--paired', so_o?.fieldRow]}>
							<label class={['so-form__label', so_o?.label]} for={uid + '-' + i}>{field.label}{@render required(field)}</label>
							{@render control(field, i)}
							{@render hint(field, i)}
							{@render fieldError(i)}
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
					<button class={['so-btn', 'so-btn--primary', 'so-form__send', so_o?.submit]} type="submit" disabled={!ready || unchecked} aria-disabled={status === 'sending' ? 'true' : undefined}>
						{status === 'sending' ? text().formSending : submitLabel || text().formSubmit}
					</button>
				</div>
			</form>
			<!-- Live regions stay in the page, outside the busy form, so their changes are announced: how sending goes, and an
			     error. Empty, they show nothing. -->
			<div class="so-form__messages">
				<p class={['so-form__status', `so-form__status--${noticeKind}`]} role="status">{ready ? notice : ''}</p>
				<p class="so-form__status so-form__status--error" role="alert">{#if status === 'error'}{errorMessage || text().formFailed}{/if}</p>
			</div>
		</div>
		{#if supportingIntro}{@render introduction()}{/if}
		{#if notesAfterFields || detail?.src}
			<div class="so-form__picture">
				{#if notesAfterFields}
					<div class="so-form__preparation">{@render preparation()}</div>
				{/if}
				{#if detail?.src}
					<figure class="so-form__figure">
						<SoImage image={detail} sizes="(min-width: 768px) 38vw, 100vw" class="so-form__detail" />
					</figure>
				{/if}
			</div>
		{/if}
	</div>
</section>

<style>
	.so-form {
		--form-ground: var(--so-color-background);
		--form-quiet: var(--so-color-muted);
		--form-rule: var(--so-color-border);
		--form-panel: var(--so-color-surface-alt);
		--form-error: var(--so-color-error);
		--form-edge: color-mix(in srgb, var(--so-color-text) 55%, transparent);
		background-color: var(--form-ground);
		color: var(--so-color-text);
		padding-block: var(--so-space-section);
	}
	.so-form:where(.so-form--tone-muted) { --form-ground: var(--so-color-surface-alt); --form-panel: var(--so-color-background); }
	.so-form:where(.so-form--tone-inverse) {
		--form-ground: var(--so-color-inverse);
		--form-quiet: color-mix(in srgb, var(--so-color-on-inverse) 80%, transparent);
		--form-rule: color-mix(in srgb, var(--so-color-on-inverse) 22%, transparent);
		--form-panel: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		--form-error: var(--so-color-error-on-inverse);
		color: var(--so-color-on-inverse);
	}
	.so-form__inner {
		--form-split: 5;
		display: grid;
		gap: var(--so-space-lg) var(--so-grid-gutter);
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	:where(.so-form--layout-stacked, .so-form--layout-centered) .so-form__inner { max-width: calc(var(--so-container-reading) + 2 * var(--so-container-gutter)); }
	@media (min-width: 768px) {
		:where(.so-form--layout-default, .so-form--layout-form-first) .so-form__inner { grid-template-columns: repeat(12, minmax(0, 1fr)); align-items: start; }
		:where(.so-form--layout-default, .so-form--layout-form-first) .so-form__intro { position: sticky; inset-block-start: calc(var(--so-header-offset, 0px) + var(--so-space-xl)); grid-column: span var(--form-split); padding-inline-end: min(2cqw, var(--so-space-xl)); }
		:where(.so-form--layout-default, .so-form--layout-form-first) .so-form__body { grid-column: span calc(12 - var(--form-split)); }
		:where(.so-form--layout-form-first) .so-form__intro { order: 1; padding-inline: var(--so-space-xl) 0; }
		:where(.so-form--layout-default, .so-form--layout-form-first) :where(.so-form__inner) > .so-form__body:where(:only-child) { grid-column: 2 / span 10; }
	}

	/* The introduction. */
	.so-form__notes { margin: var(--so-space-sm) 0 0; max-width: 26em; }
	.so-form__note { display: grid; grid-template-columns: minmax(6em, 28%) minmax(0, 1fr); gap: var(--so-space-sm); padding-block: var(--so-space-sm); border-block-start: 1px solid var(--form-rule); }
	:where(.so-form__note) dt { font-weight: var(--so-text-button-weight); }
	:where(.so-form__note) dd { margin: 0; text-wrap: pretty; }
	.so-form__intro { container: brief / inline-size; display: flex; flex-direction: column; gap: var(--so-space-sm); min-width: 0; }
	:where(.so-form--layout-centered) .so-form__intro { align-items: center; text-align: center; }
	.so-form__eyebrow { margin: 0; color: var(--so-surface-ink, var(--so-color-brand)); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); line-height: var(--so-text-eyebrow-line-height); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	.so-form__heading { margin: 0; max-width: 18em; font-family: var(--so-text-h2-family); font-size: var(--so-text-trade-size, var(--so-text-h2-size)); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.so-form__lead { margin: 0; max-width: 30em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }

	/* Supporting details follow the questions in reading order, with the same left column on wide screens. */
	:where(.so-form--supporting) .so-form__heading { font-size: var(--so-text-h3-size); letter-spacing: var(--so-text-h3-tracking); }
	@media (min-width: 768px) {
		:where(.so-form--supporting.so-form--layout-default) .so-form__intro { order: -1; }
	}
	@media (max-width: 767px) {
		:where(.so-form--supporting) .so-form__intro { margin-block-start: var(--so-space-lg); }
	}

	/* The direct ways in: a quiet line under the introduction, or, while the form cannot send, the answer itself. */
	.so-form__direct { display: flex; flex-direction: column; gap: var(--so-space-2xs); margin-block-start: var(--so-space-sm); }
	:where(.so-form--supporting) .so-form__direct { gap: 0; }
	.so-form__direct:where(:not(:has(.so-form__direct-heading))) { margin-block-start: 0; }
	.so-form__direct-heading { margin: 0; color: var(--form-quiet); font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); }
	.so-form__direct-list { display: flex; flex-direction: column; gap: var(--so-space-2xs); margin: 0; padding: 0; list-style: none; }
	/* Bring the two labels together inside their separate 44px targets. */
	.so-form__direct:where(:has(.paired)):where(:has(.so-form__direct-heading)) { margin-block-start: var(--so-space-2xs); gap: 0; }
	:where(.so-form__direct:has(.paired)) .so-form__direct-heading { line-height: 1.2; }
	:where(.so-form__direct:has(.paired):has(.so-form__direct-heading)) + .so-form__status--alternative { margin-block-start: calc(-1 * var(--so-space-xs)); }
	.so-form__direct-list:where(.paired) { gap: 0; margin-block-start: calc(-0.5 * var(--so-space-sm)); }
	:where(.so-form__direct-list.paired > li:first-child) :global(.so-form__direct-link) { padding-block-start: var(--so-space-sm); }
	:where(.so-form__direct-list.paired > li:last-child) :global(.so-form__direct-link) { padding-block-end: var(--so-space-sm); }
	:global(.so-form__direct-link) {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--so-surface-ink, var(--so-color-brand));
		font-weight: var(--so-text-button-weight);
		--so-plain-link-line: none;
		text-decoration: none;
		transition: color 150ms cubic-bezier(0.2, 0, 0, 1);
		overflow-wrap: anywhere;
	}
	:where(.so-form__direct--underline) :global(.so-form__direct-link) {
		--so-plain-link-line: underline;
		text-decoration-thickness: 2px;
		text-underline-offset: 0.2em;
	}
	@media (hover: hover) {
		:where(.so-form__direct:not(.so-form__direct--underline)) :global(.so-form__direct-link:where(a:hover)) { color: var(--so-link-hover, var(--so-surface-ink-hover, var(--so-color-brand-strong))); }
	}
	:where(.so-form__direct--answer) .so-form__direct-heading { color: inherit; font-size: var(--so-text-body-size); }
	:where(.so-form__direct--answer) :global(.so-form__direct-link) {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-lead-size);
		font-weight: var(--so-text-button-weight);
		line-height: 1.2;
		letter-spacing: var(--so-text-h3-tracking);
		font-variant-numeric: tabular-nums;
	}
	.so-form__note:where(.so-form__note--long) { grid-template-columns: minmax(0, 1fr); gap: var(--so-space-2xs); }
	:global(.so-form__more) { display: flex; width: fit-content; align-items: center; min-height: 44px; }
	/* A phone has the full line. Where the form can split, measure the notes’ own column. */
	@media (min-width: 768px) {
		@container brief (width < 21rem) {
			.so-form__note { grid-template-columns: minmax(0, 1fr); gap: var(--so-space-2xs); }
			:where(.so-form__direct) :global(.so-form__direct-link) { font-size: var(--so-text-body-size); }
		}
	}
	/* Close on the work. With room for two columns, keep the photo under the notes. */
	.so-form__picture { margin: 0; min-width: 0; }
	.so-form__preparation { container: brief / inline-size; }
	:where(.so-form__preparation) .so-form__notes { margin-block-start: 0; }
	.so-form__figure { margin: 0; }
	:where(.so-form__preparation) + .so-form__figure { margin-block-start: var(--so-space-lg); }
	:global(.so-form__detail) { display: block; width: 100%; height: auto; }
	@media (min-width: 768px) {
		:where(.so-form--layout-default, .so-form--layout-form-first) .so-form__inner:where(:has(.so-form__picture)) {
			grid-template-rows: auto 1fr;
		}
		:where(.so-form__inner:has(.so-form__picture)) .so-form__intro { position: static; }
		:where(.so-form--layout-default, .so-form--layout-form-first) .so-form__body:where(:has(~ .so-form__picture)) { grid-row: 1 / span 2; }
		:where(.so-form--layout-default) .so-form__body:where(:has(~ .so-form__picture)) { grid-column: span calc(12 - var(--form-split)) / -1; }
		:where(.so-form--layout-default, .so-form--layout-form-first) .so-form__picture { grid-column: span var(--form-split); padding-inline-end: min(2cqw, var(--so-space-xl)); }
		:where(.so-form--layout-form-first) .so-form__picture { order: 2; padding-inline: var(--so-space-xl) 0; }
	}
	.so-form__session { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 0 var(--so-space-md); overflow-wrap: anywhere; }
	:where(.so-form__group) + .so-form__session { margin-block-start: calc(-1 * var(--so-space-sm)); }
	:where(.so-form__session) p { margin: 0; text-wrap: pretty; }
	.so-form__session :global(a) { font-size: var(--so-text-small-size); }
	.so-form__group {
		margin: 0;
		font: var(--so-text-h3-weight) var(--so-text-h3-size)/1.1 var(--so-font-display);
		letter-spacing: var(--so-text-h3-tracking);
		text-wrap: balance;
		padding-block-start: var(--so-space-sm);
		border-block-start: 2px solid currentColor;
	}
	:where(.so-form--fields-boxed) .so-form__group { border: 0; padding-block-start: 0; }
	.so-form__group:where(:not(:first-of-type)) { margin-block-start: var(--so-space-sm); }
	/* The form: two columns that short answers share, everything else across both. */
	.so-form__body { container: so-form-body / inline-size; display: flex; flex-direction: column; gap: var(--so-space-md); min-width: 0; }
	.so-form__form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--so-space-lg) var(--so-space-lg); min-width: 0; }
	.so-form__form > :global(*) { grid-column: 1 / -1; }
	.so-form__field { display: flex; flex-direction: column; gap: var(--so-space-xs); grid-column: 1 / -1; min-width: 0; margin: 0; padding: 0; border: 0; }
	@container so-form-body (min-width: 28rem) {
		.so-form__field:where(.so-form__field--paired) { grid-column: span 1; }
	}
	.so-form__label { font-size: var(--so-text-small-size); font-weight: var(--so-text-button-weight); line-height: var(--so-text-small-line-height); }
	.so-form__label:where(legend) { margin-block-end: var(--so-space-xs); padding: 0; }
	.so-form__required { margin-inline-start: var(--so-space-2xs); color: var(--form-error); }

	/* A control: a plain box with small corners, a fingertip tall, light on every ground. */
	.so-form__control {
		display: block;
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
		min-height: 3rem;
		padding-block: var(--so-space-xs);
		padding-inline: var(--so-space-md);
		border: 1px solid var(--form-edge);
		border-radius: var(--so-radius-md);
		background-color: var(--so-color-background);
		color: var(--so-color-text);
		font: inherit;
		line-height: 1.4;
		scroll-margin-block-start: calc(var(--so-header-offset, 4.5rem) + 3.5rem);
	}
	/* On charcoal the field's own fill may be as dark as the ground (a dark look): its edge is the light ink at 55%. */
	:where(.so-form--tone-inverse) .so-form__control { border-color: color-mix(in srgb, var(--so-color-on-inverse) 55%, transparent); }
	:where(.so-form--fields-underline) .so-form__control { padding-inline: 0; border-width: 0 0 1.5px; border-radius: 0; background-color: transparent; color: inherit; }
	:where(.so-form--fields-underline.so-form--tone-inverse) .so-form__control { border-color: color-mix(in srgb, currentColor 60%, transparent); }
	.so-form__control:where(textarea) { resize: vertical; }
	:where(.so-form--fields-underline) .so-form__control:where(textarea) { min-height: 9rem; }
	/* The browser draws its calendar and clock in black, which a dark field hides: the same signs in the field's own ink. */
	.so-form__control:where([type='date'], [type='time'])::-webkit-calendar-picker-indicator { background: currentColor; mask: var(--picker-sign) center / 1.25rem no-repeat; opacity: 1; }
	.so-form__control:where([type='date']) { --picker-sign: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2'%3E%3Cpath d='M4 5h16v16H4zM4 10h16M8 2v5M16 2v5'/%3E%3C/svg%3E"); }
	.so-form__control:where([type='time']) { --picker-sign: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2'%3E%3Ccircle cx='12' cy='12' r='9'/%3E%3Cpath d='M12 7v5l3 2'/%3E%3C/svg%3E"); }
	@media (forced-colors: active) { .so-form__control:where([type='date'], [type='time'])::-webkit-calendar-picker-indicator { background: CanvasText; } }
	.so-form__control:where([type='file']) { padding: var(--so-space-xs); }
	.so-form__control::file-selector-button { min-height: 2.5rem; margin-inline-end: var(--so-space-sm); padding-inline: var(--so-space-md); border: 0; border-radius: var(--so-radius-sm); background: var(--so-color-surface-alt); color: var(--so-color-text); font: inherit; cursor: pointer; }
	.so-form__control::placeholder { color: var(--so-color-muted); opacity: 1; }
	.so-form__control:where(:focus-visible) { outline: 2px solid var(--so-surface-ink, var(--so-color-focus)); outline-offset: 2px; }
	.so-form__control:where([aria-invalid='true']) { border-color: var(--so-color-error); box-shadow: inset 0 0 0 1px var(--so-color-error); }
	/* An underlined field on charcoal has no fill of its own: its hint and its error are drawn on the charcoal itself. */
	:where(.so-form--fields-underline.so-form--tone-inverse) .so-form__control::placeholder { color: var(--form-quiet); }
	:where(.so-form--fields-underline.so-form--tone-inverse) .so-form__control:where([aria-invalid='true']) { border-color: var(--form-error); box-shadow: none; }
	.so-form__hint { margin: 0; max-width: 34em; text-wrap: balance; color: var(--form-quiet); font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); }
	.so-form__error { margin: 0; color: var(--form-error); font-size: var(--so-text-small-size); font-weight: var(--so-text-button-weight); line-height: var(--so-text-small-line-height); }

	/* Choices: each answer a whole row to press; checks in small squares, radios round. */
	.so-form__choices { display: flex; flex-direction: column; gap: var(--so-space-2xs); }
	:where(.so-form--fields-underline) .so-form__choices:where(:not(:has(img))) { flex-direction: row; flex-wrap: wrap; column-gap: var(--so-space-xl); }
	.so-form__option { display: flex; align-items: center; min-height: 2.75rem; cursor: pointer; }
	/* The input is a 44 px target; the box it draws sits at the field's start edge. */
	.so-form__toggle {
		appearance: none;
		display: grid;
		place-items: center;
		flex: none;
		width: 2.75rem;
		height: 2.75rem;
		margin: 0;
		margin-inline-start: calc(0.6875rem - 1.375rem);
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--so-surface-ink, var(--so-color-brand));
		cursor: inherit;
		scroll-margin-block-start: calc(var(--so-header-offset, 4.5rem) + 3.5rem);
	}
	.so-form__toggle::before {
		content: '';
		box-sizing: border-box;
		width: 1.375rem;
		height: 1.375rem;
		border: 1px solid var(--form-edge);
		border-radius: var(--so-radius-sm);
		background: var(--so-color-background);
	}
	:where(.so-form--tone-inverse) .so-form__toggle::before { border-color: color-mix(in srgb, var(--so-color-on-inverse) 55%, transparent); }
	.so-form__toggle:where([type='radio'])::before { border-radius: 50%; }
	.so-form__toggle:where(:checked)::before {
		border-color: currentColor;
		background: currentColor;
		mask:
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='3.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12.5l4.5 4.5L19 7.5'/%3E%3C/svg%3E") center / 0.875rem no-repeat,
			linear-gradient(black, black);
		mask-composite: exclude;
	}
	.so-form__toggle:where([type='radio']:checked)::before { mask: radial-gradient(circle, transparent 0.22rem, black 0.27rem); }
	.so-form__toggle:where(:focus-visible) { outline: 2px solid var(--so-surface-ink, var(--so-color-focus)); outline-offset: -0.5rem; }
	.so-form__toggle:where([aria-invalid='true'], [aria-invalid='true'] *)::before { border-color: var(--so-color-error); }
	:where(.so-form--tone-inverse) .so-form__toggle:where([aria-invalid='true'], [aria-invalid='true'] *)::before { border-color: var(--form-error); }
	.so-form__option-text { min-width: 0; overflow-wrap: anywhere; }
	@media (forced-colors: active) {
		.so-form__toggle { appearance: auto; margin-inline: 0 var(--so-space-xs); }
		.so-form__toggle::before { content: none; }
	}
	.so-form__trap { display: none; }

	/* The privacy notice, the send button and what the form says of itself. */
	:where(.so-form__form) > :global(.so-form__privacy) { max-width: 40em; color: var(--form-quiet); font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); }
	/* Bring a single privacy link closer to the fields without shrinking its tap target. */
	:where(.so-form__form) > :global(.so-form__privacy:where(:has(> p:only-child > a:only-child))) {
		margin-block-start: calc(var(--so-space-2xs) - var(--so-space-lg));
		margin-block-end: calc(-1 * var(--so-space-2xs));
	}
	.so-form__actions { display: flex; justify-content: flex-start; }
	:where(.so-form--button-center, .so-form--layout-centered.so-form--button-auto) .so-form__actions { justify-content: center; }
	:where(.so-form--button-end) .so-form__actions { justify-content: flex-end; }
	.so-form__send { min-height: 3rem; }
	:where(.so-form--button-fill) .so-form__send { flex: 1 1 auto; }
	.so-form__send:where([aria-disabled='true']) { cursor: progress; }
	.so-form__send:where(:disabled) {
		--so-btn-bg: color-mix(in srgb, var(--form-quiet) 12%, var(--form-ground));
		--so-btn-fg: var(--form-quiet);
		cursor: not-allowed;
	}
	.so-form__messages:where(:not(:has(.so-form__status:not(:empty)))) { position: absolute; }
	.so-form__status { margin: 0; max-width: 40em; font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); }
	.so-form__status:where(:not(:empty)) { padding-block: var(--so-space-sm); padding-inline: var(--so-space-md); border-inline-start: 3px solid var(--so-surface-ink, var(--so-color-brand)); background: var(--form-panel); }
	.so-form__status:where(.so-form__status--alternative) { background: none; padding: 0; border: 0; color: var(--form-quiet); text-wrap: balance; }
	.so-form__status:where(.so-form__status--setup) { background: none; padding: 0 0 var(--so-space-sm); border: 0; border-block-end: 1px solid var(--form-rule); color: var(--form-quiet); }
	.so-form__status:where(.so-form__status--error) { border-inline-start-color: var(--form-error); color: var(--form-error); font-weight: var(--so-text-button-weight); }
	.so-form__status:where(.so-form__status--sent) { font-size: var(--so-text-body-size); line-height: var(--so-text-body-line-height); }
</style>
