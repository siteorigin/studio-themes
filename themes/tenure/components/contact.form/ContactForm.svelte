<script>
	/**
	 * Contact form: the eyebrow, a serif heading and a sentence in a start rail beside the form from desktop (above it on
	 * smaller screens); labels above square fields with a firm edge, one field to a row; the send button, the
	 * form's own messages straight under it, then what happens next and the privacy notice.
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
		heading = 'Send us a message',
		headingLevel = 'h2',
		lead = 'Tell us a little about what you would like help with. There is no charge for the first conversation.',
		provider = 'endpoint',
		endpoint = '',
		accessKey = '',
		turnstileSiteKey = '',
		formName = 'contact',
		fields,
		submitLabel = '',
		successMessage = '',
		errorMessage = '',
		privacyNotice = [{ type: 'p', spans: [{ text: 'We use your details to reply to your enquiry. Ask the office for a copy of our privacy notice.' }] }],
		nextSteps = 'A planner replies within one working day to arrange a first conversation, by telephone or at our office.',
		redirect = null,
		image = { src: null, alt: '' },
		contacts = [],
		variant_tone = 'default',
		variant_layout = 'default',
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
	// A hidden field is sent with the answers and never shown.
	const isHidden = (field) => field?.type === 'hidden';

	// The line under the form: why it cannot send yet, or how sending went.
	const notice = $derived(!connected ? text().formNotConnected : ambiguous ? text().formDuplicateNames : unchoosable ? text().formNoChoices : status === 'sending' ? text().formSendingStatus : status === 'sent' ? successMessage || text().formSent : '');
	/** The contacts a visitor can use at once: a telephone number or an email address. */
	const direct = $derived((Array.isArray(contacts) ? contacts : []).filter((way) => has(way?.value) && /^(tel|mailto):/i.test(way.link?.href ?? '')));
	/** What the introduction lists: every contact, except that a form not connected yet gives the direct ones in its notice. */
	const listed = $derived((Array.isArray(contacts) ? contacts : []).filter((way) => ready || !direct.includes(way)));
	const hasWords = $derived(has(eyebrow) || has(heading) || has(lead) || has(listed));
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

	// Keep the question visible and the control named even while its label is being edited.
	function question(field, i) {
		if (has(field.label)) return field.label;
		if (has(field.placeholder)) return field.placeholder;
		return has(field.name) ? field.name : fieldName(field, i);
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

{#snippet messages()}
	<div class={['so-form__messages', !ready && 'so-form__messages--setup']}>
		<p class={['so-form__status', `so-form__status--${noticeKind}`]} role="status">{notice}</p>
		<!-- Not connected, the form still leaves a way through: the telephone and the email it would have sent to. -->
		{#if !ready && direct.length}<p class="so-form__instead">
			{#each direct as way (way.id)}<SoLink link={way.link} appearance="plain" class="so-form__instead-link">{way.value}</SoLink>{/each}
		</p>{/if}
		<p class="so-form__status so-form__status--error" role="alert">{#if status === 'error'}{errorMessage || text().formFailed}{/if}</p>
	</div>
{/snippet}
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
			placeholder={has(field.label) && field.placeholder || undefined}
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
			<option value="">{has(field.label) && field.placeholder || text().formChoose}</option>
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
			placeholder={has(field.label) && field.placeholder || undefined}
			oninput={(event) => edited(i, event)}
			onblur={VERBATIM.includes(field.type) ? (event) => trimmed(i, event) : undefined}
		/>
	{/if}
{/snippet}

<section class={['so-form', 'so-section', `so-form--tone-${variant_tone}`, `so-form--layout-${variant_layout === 'doors' ? 'question' : variant_layout}`, variant_layout === 'doors' && 'so-form--doors', so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
	<div class={['so-form__inner', so_o?.container]}>
		<!-- The introduction is one block, so on a wide screen the notice and the form beside it start at its top however
		     long the heading runs. -->
		{#if hasWords || has(image)}<div class={['so-form__intro', variant_layout.startsWith('plaque') && 'so-form__intro--tone-inverse', so_o?.intro]}>
		{#if has(image)}<SoImage {image} sizes="(min-width: 1024px) 42vw, 100vw" class={['so-form__picture', so_o?.picture]} />{/if}
		{#if hasWords}<div class={['so-form__words', has(image) && 'so-form__words--pictured', so_o?.introText]}>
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
		<!-- The other ways to get in touch, beside the form: a number is one tap away from someone who would rather call. -->
		{#if has(listed)}<dl class="so-form__contacts">
			{#each listed as way (way.id)}
				<div class={['so-form__contact', so_o?.contactRow]}>
					<dt data-so-text={so_text?.('contacts.label', way.id)} class="so-form__contact-label">{way.label}</dt>
					<dd class="so-form__contact-value"><SoLink data-so-text={so_text?.('contacts.value', way.id)} link={way.link} appearance="plain" class="so-form__contact-link">{way.value}</SoLink></dd>
				</div>
			{/each}
		</dl>{/if}
		</div>{/if}</div>{/if}
		<!-- A form that cannot send yet says so before its fields, in the reading order too, not after they are filled in. -->
		{#if !ready}{@render messages()}{/if}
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
					<!-- Radio buttons are a radio group, so it can say its answer is missing; a group of checkboxes is a group by
					     its legend. Disabled while a message sends: its answers were already taken. Only a radio button says the
					     group is required: a required checkbox would have to be ticked itself. -->
					<fieldset class="so-form__field so-form__choices" role={field.type === 'choice' ? 'radiogroup' : undefined} aria-required={field.type === 'choice' && field.required ? 'true' : undefined} aria-invalid={problems[i] ? 'true' : undefined} disabled={status === 'sending'}>
						<legend class={['so-form__label', so_o?.label]}>{question(field, i)}{@render required(field)}</legend>
						{#each choicesOf(field) as choice, j (choice.key)}
							<label class={['so-form__option', i === 0 && variant_layout === 'doors' && so_o?.door]}>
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
							<span class={['so-form__option-text', so_o?.label]}>{question(field, i)}{@render required(field)}</span>
						</label>
						{@render hint(field, i)}
						{@render fieldError(i)}
					</div>
				{:else}
					<div class="so-form__field">
						<label class={['so-form__label', so_o?.label]} for={uid + '-' + i}>{question(field, i)}{@render required(field)}</label>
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
			{#if siteKey}<SoTurnstile bind:this={check} {siteKey} />{/if}
			<!-- While a message sends the button keeps its focus and says so; it cannot send again until the reply. -->
			<div class="so-form__actions">
				<button class={['so-btn', 'so-btn--primary', 'so-form__send', so_o?.submit]} type="submit" disabled={!ready || unchecked} aria-disabled={status === 'sending' ? 'true' : undefined}>
					{status === 'sending' ? text().formSending : submitLabel || text().formSubmit}
				</button>
			</div>
		</form>
		<!-- Live regions stay in the page, outside the busy form, so their changes are announced: why the form cannot send
		     yet or how sending goes, and an error. Empty, they show nothing. -->
		<!-- How sending went stands straight under the button that sent it, before what happens next. -->
		<div class="so-form__foot">
			{#if ready}{@render messages()}{/if}
			{#if (ready && has(nextSteps)) || has(privacyNotice)}
				<div class="so-form__after">
					{#if ready && has(nextSteps)}<p data-so-text={so_text?.('nextSteps')} class={['so-form__next', so_o?.nextSteps]}>{nextSteps}</p>{/if}
					{#if has(privacyNotice)}<SoRichText data-so-text={so_text?.('privacyNotice')} value={privacyNotice} class="so-form__privacy" />{/if}
				</div>
			{/if}
		</div>
	</div>
</section>

<style>
	:where(.so-form) {
		--form-quiet: var(--so-color-muted);
		/* 62% of the ink keeps a field's edge at 3:1 or more on paper and on linen, in every palette (WCAG 1.4.11). */
		--form-edge: color-mix(in srgb, var(--so-color-text) 62%, transparent);
		--form-field: var(--so-color-surface);
		--form-ink: var(--so-color-text);
		--form-mark: var(--so-color-brand);
		--form-on-mark: var(--so-color-on-brand);
		--form-error: var(--so-color-error);
	}
	.so-form {
		padding-block: var(--so-space-section);
		padding-inline: var(--so-container-gutter);
		align-content: center;
	}
	:where(.so-form--tone-default) {
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	/* The light sheet: the plaque's two colours exchanged, so a page in a dark look has a bright leaf to read from. The
	   section's own colours are set again here, and everything drawn in it follows. */
	:where(.so-form--tone-sheet) {
		--so-color-background: var(--so-color-on-inverse);
		--so-color-surface: var(--so-color-on-inverse);
		--so-color-surface-alt: color-mix(in srgb, var(--so-color-inverse) 8%, var(--so-color-on-inverse));
		--so-color-text: var(--so-color-inverse);
		--so-color-muted: color-mix(in srgb, var(--so-color-inverse) 80%, var(--so-color-on-inverse));
		--so-color-brand: var(--so-color-inverse);
		--so-color-brand-strong: color-mix(in srgb, var(--so-color-inverse) 86%, var(--so-color-on-inverse));
		--so-color-on-brand: var(--so-color-on-inverse);
		--so-color-border: color-mix(in srgb, var(--so-color-inverse) 26%, var(--so-color-on-inverse));
		--so-color-focus: var(--so-color-inverse);
		--so-color-error: var(--so-color-inverse);
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	:where(.so-form--tone-muted) {
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-text);
	}
	:where(.so-form--tone-inverse) {
		--form-quiet: color-mix(in srgb, currentColor 80%, transparent);
		--form-edge: color-mix(in srgb, var(--so-color-on-inverse) 60%, transparent);
		--form-field: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		--form-ink: var(--so-color-on-inverse);
		--form-on-mark: var(--so-color-inverse);
		--form-mark: var(--so-color-accent);
		--form-error: var(--so-color-error-on-inverse, var(--so-color-on-inverse));
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}

	.so-form__inner {
		--form-split: 5;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-items: start;
		max-width: var(--so-container-content);
		margin-inline: auto;
	}
	.so-form__eyebrow {
		margin-block-end: var(--so-space-xs);
		color: var(--form-mark);
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		font-weight: var(--so-text-eyebrow-weight);
		line-height: var(--so-text-eyebrow-line-height);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
	}
	.so-form__heading {
		max-width: 16em;
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		font-weight: var(--so-text-h2-weight);
		line-height: var(--so-text-h2-line-height);
		letter-spacing: var(--so-text-h2-tracking);
	}
	.so-form__lead {
		max-width: 30em;
		margin-block-start: var(--so-space-md);
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		font-weight: var(--so-text-lead-weight);
		line-height: var(--so-text-lead-line-height);
		letter-spacing: var(--so-text-lead-tracking);
	}

	/* The form: one field to a row, a field's label close above it and the next field well clear. */
	.so-form__form {
		display: grid;
		gap: var(--so-space-lg);
		min-width: 0;
		max-width: 40rem;
		margin-block-start: var(--so-space-2xl);
	}
	.so-form__field {
		display: grid;
		gap: var(--so-space-xs);
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}
	.so-form__label {
		padding: 0;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-eyebrow-weight);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
	}
	.so-form__required {
		color: var(--form-mark);
	}

	/* Square fields with a firm edge (stronger than a hairline), the ink's edge on focus. */
	.so-form__control {
		/* Moved to from below, a field stops far enough under the site header to keep its label in view. */
		scroll-margin-block-start: calc(var(--so-header-offset, 4.5rem) + 3.5rem);
		width: 100%;
		min-height: 3rem;
		padding: var(--so-space-sm) var(--so-space-md);
		border: 1px solid var(--form-edge);
		border-radius: var(--so-radius-sm);
		background-color: var(--form-field);
		color: inherit;
		/* design-lint-allow literal-font-size: a field stays at 16px or more, or phones zoom the page on focus */
		font-size: max(var(--so-text-body-size), 16px);
		font-family: var(--so-text-body-family);
		font-weight: var(--so-text-body-weight);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-body-tracking);
	}
	.so-form__control:where(textarea) {
		min-height: 9rem;
		resize: vertical;
	}
	/* A select keeps the square field and draws its own small chevron in the field's ink, at the end edge. */
	.so-form__control:where(select) {
		appearance: none;
		padding-inline-end: calc(var(--so-space-md) * 2 + 0.75rem);
		background-image:
			linear-gradient(45deg, transparent 50%, currentColor 50%),
			linear-gradient(135deg, currentColor 50%, transparent 50%);
		background-position:
			calc(100% - var(--so-space-md) - 0.375rem) 50%,
			calc(100% - var(--so-space-md)) 50%;
		background-size: 0.375rem 0.375rem;
		background-repeat: no-repeat;
	}
	/* Forced colours drop the drawn chevron, so the browser's own arrow comes back. */
	@media (forced-colors: active) {
		.so-form__control:where(select) {
			appearance: auto;
			padding-inline-end: var(--so-space-sm);
		}
	}
	.so-form__control:where(select:dir(rtl)) {
		padding-inline: calc(var(--so-space-md) * 2 + 0.75rem) var(--so-space-md);
		background-position:
			var(--so-space-md) 50%,
			calc(var(--so-space-md) + 0.375rem) 50%;
	}
	.so-form__control:where(:focus) {
		border-color: var(--form-ink);
	}
	.so-form__control:where([aria-invalid='true']) {
		border-color: var(--form-error);
	}
	.so-form__control:where([readonly], :disabled) {
		opacity: 0.7;
	}
	/* The browser's autofill keeps the field's own fill and words. */
	.so-form__control:where(:autofill) {
		-webkit-text-fill-color: var(--form-ink);
		box-shadow: inset 0 0 0 100vmax var(--form-field);
	}
	/* The browser's calendar and clock buttons, drawn in the field's own ink: its own icons are for a light page, and all
	   but vanish on a dark look's field. */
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
		color: var(--form-quiet);
	}
	@media (prefers-reduced-motion: no-preference) {
		.so-form__control {
			transition: border-color 150ms cubic-bezier(0.2, 0, 0, 1);
		}
	}

	/* Choices: each option a full-height row, its box or circle drawn in the form's own colours. */
	.so-form__choices {
		gap: 0;
	}
	.so-form__option {
		display: flex;
		align-items: flex-start;
		gap: var(--so-space-sm);
		min-height: 2.75rem;
		padding-block: var(--so-space-sm);
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		font-weight: var(--so-text-body-weight);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-body-tracking);
		cursor: pointer;
	}
	.so-form__toggle {
		scroll-margin-block-start: calc(var(--so-header-offset, 4.5rem) + 3.5rem);
		flex: none;
		width: 1.25rem;
		height: 1.25rem;
		margin: calc((1lh - 1.25rem) / 2) 0 0;
		/* The words' own line, so the box is level with the first of them. */
		font: inherit;
		appearance: none;
		border: 1px solid var(--form-edge);
		border-radius: var(--so-radius-sm);
		background: var(--form-field);
		cursor: inherit;
	}
	.so-form__toggle:where([type='radio']) {
		border-radius: 50%;
	}
	.so-form__toggle:where(:checked) {
		border-color: var(--form-mark);
		background: var(--form-mark);
	}
	.so-form__toggle:where([type='checkbox']:checked)::before {
		content: '';
		display: block;
		height: 100%;
		background: var(--form-on-mark);
		mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3.75 8.25 6.75 11.25 12.25 5'/%3E%3C/svg%3E") center / contain no-repeat;
	}
	/* The chosen radio button: a dot, ringed by the field's own fill. */
	.so-form__toggle:where([type='radio']:checked) {
		background: radial-gradient(circle, var(--form-mark) 0 40%, var(--form-field) 44%);
	}
	.so-form__toggle:where([aria-invalid='true']:not(:checked), .so-form__choices[aria-invalid='true'] *) {
		border-color: var(--form-error);
	}
	@media (forced-colors: active) {
		.so-form__toggle {
			appearance: auto;
		}
		.so-form__toggle:where([type='checkbox']:checked)::before {
			content: none;
		}
	}
	.so-form__hint {
		color: var(--form-quiet);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-small-weight);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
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
	.so-form__error {
		color: var(--form-error);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-eyebrow-weight);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
	}

	.so-form__actions {
		display: flex;
		margin-block-start: var(--so-space-xs);
	}
	/* Under the button: what happens next, then how the answers are used, both small and quiet. */
	.so-form__after {
		display: grid;
		margin-block-start: var(--so-space-md);
		gap: var(--so-space-xs);
		max-width: 34em;
		color: var(--form-quiet);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-small-weight);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
	}
	.so-form__next {
		color: var(--form-ink);
	}

	/* A notice may finish with a link on its own line. Leave inline links in the prose alone. */
	:where(.so-form__after) :global(.so-form__privacy :where(p + p:has(> a:only-child))) {
		margin-block-start: var(--so-space-2xs);
	}
	:where(.so-form__after) :global(.so-form__privacy :where(p + p > a:only-child)) {
		display: inline-flex;
		align-items: center;
		max-width: 100%;
		min-height: 2.75rem;
	}

	.so-form__messages {
		display: grid;
		max-width: 40rem;
	}
	.so-form__status {
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		font-weight: var(--so-text-body-weight);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-body-tracking);
	}
	.so-form__status:where(:not(:empty)) {
		margin-block-start: var(--so-space-md);
		padding-block-start: var(--so-space-sm);
		border-block-start: 1px solid var(--form-ink);
	}
	.so-form__status:where(.so-form__status--error) {
		color: var(--form-error);
	}
	/* A form that cannot send yet says so before its fields, in one quiet line with no panel round it, so
	   the form is still what the section is about. */
	.so-form__messages:where(.so-form__messages--setup) {
		margin-block-end: var(--so-space-lg);
	}
	/* Stacked, it stands where the form would start, and the fields follow it closely. */
	.so-form__status:where(.so-form__status--setup) {
		margin-block-start: var(--so-space-2xl);
		padding: 0;
		border: 0;
		color: var(--form-quiet);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-small-weight);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
	}

	:where(.so-form__inner:has(.so-form__messages--setup)) .so-form__form {
		margin-block-start: 0;
	}

	/* Unconnected, the button cannot send, and looks it: a faint fill of the text colour with quiet words and no shadow,
	   the same at a pointer's touch. The colours go through the button's own properties, so its hover keeps them. */
	.so-form__send:where(:disabled) {
		--so-btn-bg: color-mix(in srgb, currentColor 8%, transparent);
		--so-btn-bg-hover: var(--so-btn-bg);
		--so-btn-fg: var(--form-quiet);
		border-color: var(--form-edge);
		box-shadow: none;
		cursor: not-allowed;
	}

	@media (max-width: 767.98px) {
		.so-form__send {
			width: 100%;
		}
	}

	/* Desktop: the heading and its sentence in a start rail, the form beside them. */
	@media (min-width: 1024px) {
		.so-form__inner {
			grid-template-columns: calc((100% - var(--so-grid-gutter)) * var(--form-split) / 12) minmax(0, 1fr);
			grid-template-rows: auto auto 1fr;
			column-gap: var(--so-grid-gutter);
		}
		.so-form__intro {
			grid-column: 1;
			grid-row: 1 / -1;
		}
		.so-form__form {
			max-width: none;
			grid-column: 2;
			grid-row: 1 / 3;
			margin-block-start: 0;
		}
		.so-form__foot {
			grid-column: 2;
			grid-row: 3;
		}
		.so-form__messages {
			grid-column: 2;
			max-width: none;
		}
		.so-form__messages:where(.so-form__messages--setup) {
			grid-row: 1;
		}
		.so-form__status:where(.so-form__status--setup) {
			margin-block-start: 0;
		}
		:where(.so-form__inner:has(.so-form__messages--setup)) .so-form__form {
			grid-row: 2;
		}
	}

	/* The other ways to get in touch: a short ledger under the introduction. */
	.so-form__contacts {
		margin: var(--so-space-xl) 0 0;
		border-block-start: 1px solid currentColor;
	}
	.so-form__contact {
		padding-block: var(--so-space-sm);
		border-block-end: 1px solid color-mix(in srgb, currentColor 24%, transparent);
	}
	.so-form__contact-label {
		color: var(--form-quiet);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
	}
	.so-form__contact-value {
		margin: 0;
		white-space: pre-line;
		text-wrap: pretty;
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
	}
	:where(.so-form__contact-value) :global(a.so-form__contact-link) {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		margin-block: calc((1lh - 2.75rem) / 2);
		color: inherit;
		font-family: var(--so-text-h3-family);
		font-size: calc(var(--so-text-h3-size) * 0.9);
		font-weight: var(--so-text-h3-weight);
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
		text-decoration-color: color-mix(in srgb, currentColor 70%, transparent);
	}
	:where(.so-form__contact-value) :global(.so-form__contact-link:where([href^='tel:'], [href^='mailto:'])),
	:where(.so-form__instead) :global(.so-form__instead-link) {
		direction: ltr;
		unicode-bidi: isolate;
	}
	@media (hover: hover) {
		:where(.so-form__contact-value) :global(a.so-form__contact-link:where(:hover)) {
			text-decoration-color: currentColor;
		}
	}
	:where(.so-form__intro) :global(.so-form__picture) {
		width: 100%;
		height: auto;
		aspect-ratio: 3 / 2;
		margin-block-end: var(--so-space-lg);
		object-fit: cover;
	}

	/* Plaque: the introduction and the other ways to get in touch stand on the theme's deep panel beside the form. */
	.so-form__intro:where(.so-form--layout-plaque .so-form__intro, .so-form--layout-plaque-end .so-form__intro) {
		--form-mark: var(--so-color-accent);
		--form-quiet: color-mix(in srgb, currentColor 82%, transparent);
		margin-inline: calc(var(--so-space-sm) - var(--so-container-gutter));
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
		outline: var(--so-border-plaque, 0 solid transparent);
		outline-offset: calc(-1 * var(--so-space-xs));
	}
	/* The words hold the panel's padding, so a picture above them meets its edges whatever they are given. */
	.so-form__words:where(.so-form--layout-plaque .so-form__words, .so-form--layout-plaque-end .so-form__words) {
		padding: var(--so-space-plaque, var(--so-space-2xl));
	}
	.so-form__words:where(.so-form--layout-plaque .so-form__words--pictured, .so-form--layout-plaque-end .so-form__words--pictured) {
		padding-block-start: var(--so-space-xl);
	}
	:where(.so-form--layout-plaque .so-form__intro, .so-form--layout-plaque-end .so-form__intro) :global(.so-form__picture) {
		margin: 0;
	}
	@media (min-width: 768px) {
		.so-form__intro:where(.so-form--layout-plaque .so-form__intro, .so-form--layout-plaque-end .so-form__intro) {
			margin-inline: 0;
		}
		/* Wide: short answers stand two to a row. */
		.so-form__messages:where(.so-form--layout-wide .so-form__messages) {
			max-width: none;
		}
		.so-form__form:where(.so-form--layout-wide .so-form__form) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			column-gap: var(--so-grid-gutter);
			max-width: none;
		}
		.so-form__form:where(.so-form--layout-wide .so-form__form) > :where(:not(.so-form__field), :has(textarea), .so-form__choices) {
			grid-column: 1 / -1;
		}
		/* A short answer left without a partner above the message takes the row. */
		.so-form__field:where(.so-form--layout-wide .so-form__field:nth-child(odd of .so-form__field):has(+ .so-form__field textarea)) {
			grid-column: 1 / -1;
		}
	}
	@media (min-width: 1024px) {
		/* The wider space beside the panel belongs to the form's side, so the divider sits on one true gutter. */
		:is(.so-form__form, .so-form__messages--setup, .so-form__foot):where(.so-form--layout-plaque *) {
			padding-inline-start: var(--so-grid-gutter);
		}
		:is(.so-form__form, .so-form__messages--setup, .so-form__foot):where(.so-form--layout-plaque-end *) {
			padding-inline-end: var(--so-grid-gutter);
		}
		.so-form__inner:where(.so-form--layout-plaque-end .so-form__inner) {
			grid-template-columns: minmax(0, 1fr) calc((100% - var(--so-grid-gutter)) * var(--form-split) / 12);
		}
		.so-form__intro:where(.so-form--layout-plaque-end .so-form__intro) {
			grid-column: 2;
		}
		:is(.so-form__form, .so-form__messages--setup, .so-form__foot):where(.so-form--layout-plaque-end *) {
			grid-column: 1;
		}
		.so-form__inner:where(.so-form--layout-wide .so-form__inner) {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: none;
			row-gap: var(--so-space-xl);
		}
		:is(.so-form__intro, .so-form__form, .so-form__messages, .so-form__foot):where(.so-form--layout-wide *) {
			grid-column: 1;
			grid-row: auto;
		}
		/* The row gap parts the introduction from the form; what is under the button stays with it. */
		.so-form__foot:where(.so-form--layout-wide .so-form__foot) {
			margin-block-start: calc(-1 * var(--so-space-xl));
		}
		.so-form__intro:where(.so-form--layout-wide .so-form__intro) {
			max-width: 48rem;
		}
	}

	/* Not connected, with another way through: the number and the address stand beside the words. */
	.so-form__messages:where(.so-form__messages--setup:has(.so-form__instead)) {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		column-gap: var(--so-space-lg);
		color: var(--form-quiet);
	}
	.so-form__instead {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--so-space-lg);
	}
	:where(.so-form__instead) :global(.so-form__instead-link) {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		color: var(--form-ink);
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-button-weight);
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
	}
	@media (min-width: 1024px) {
		.so-form__intro:where(.so-form--layout-wide .so-form__intro:has(.so-form__contacts)) {
			max-width: none;
		}
		.so-form__words:where(.so-form--layout-wide .so-form__words:has(.so-form__contacts)) {
			display: grid;
			grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
			column-gap: calc(2 * var(--so-grid-gutter));
			align-content: start;
		}
		.so-form__contacts:where(.so-form--layout-wide .so-form__contacts) {
			grid-column: 2;
			grid-row: 1 / span 4;
			margin-block-start: 0;
		}
	}
	@media (max-width: 1023.98px) {
		.so-form__messages:where(.so-form__messages--setup:has(.so-form__instead)) {
			margin-block-start: var(--so-space-lg);
		}
		.so-form__status:where(.so-form__messages:has(.so-form__instead) .so-form__status) {
			margin-block-start: 0;
		}
	}

	/* The question first: a short line of introduction, with the note of a form not yet connected quiet at its end; then
	   the first field at display size across the page, and the rest of the answers small beneath it. */
	.so-form__heading:where(.so-form--layout-question .so-form__heading, .so-form--layout-letter .so-form__heading) {
		max-width: none;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-h3-weight);
		line-height: var(--so-text-h3-line-height);
	}
	.so-form__lead:where(.so-form--layout-question .so-form__lead, .so-form--layout-letter .so-form__lead, .so-form--layout-inventory .so-form__lead) {
		margin-block-start: var(--so-space-2xs);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
	}
	:is(.so-form__form, .so-form__messages):where(.so-form--layout-question *, .so-form--layout-letter *, .so-form--layout-inventory *) {
		max-width: none;
	}
	.so-form__form:where(.so-form--layout-question .so-form__form) {
		margin-block-start: var(--so-space-lg);
	}
	.so-form__label:where(.so-form--layout-question .so-form__field:nth-child(1 of .so-form__field) > .so-form__label) {
		margin-block-end: var(--so-space-sm);
		font-family: var(--so-text-display-family);
		font-size: calc(var(--so-text-display-size) * 1.12);
		font-weight: var(--so-text-display-weight);
		line-height: 1.04;
		letter-spacing: var(--so-text-display-tracking);
		text-wrap: balance;
	}
	.so-form__control:where(.so-form--layout-question .so-form__field:nth-child(1 of .so-form__field) > .so-form__control) {
		padding: var(--so-space-md);
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
	}
	/* On the deep ground the first answer is written on a bright sheet. */
	.so-form__control:where(.so-form--layout-question.so-form--tone-inverse .so-form__field:nth-child(1 of .so-form__field) > .so-form__control) {
		--form-field: var(--so-color-on-inverse);
		--form-ink: var(--so-color-inverse);
		color: var(--form-ink);
	}
	/* A choice asked first: its answers are the page, each a line in the serif beside its circle. */
	.so-form__option:where(.so-form--layout-question .so-form__field:nth-child(1 of .so-form__field) > .so-form__option) {
		align-items: baseline;
		padding-block: var(--so-space-sm);
		border-block-end: 1px solid color-mix(in srgb, currentColor 24%, transparent);
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		font-weight: var(--so-text-h2-weight);
		line-height: 1.15;
		letter-spacing: var(--so-text-h2-tracking);
	}
	.so-form__option-text:where(.so-form--layout-question .so-form__field:nth-child(1 of .so-form__field) > .so-form__option > .so-form__option-text) {
		font: inherit;
		letter-spacing: inherit;
	}
	.so-form__toggle:where(.so-form--layout-question .so-form__field:nth-child(1 of .so-form__field) > .so-form__option > .so-form__toggle) {
		margin: 0;
		transform: translateY(0.1em);
	}
	.so-form__option:where(.so-form--layout-question .so-form__field:nth-child(1 of .so-form__field) > .so-form__option:has(:checked)) {
		color: var(--form-mark);
	}
	.so-form__hint:where(.so-form--layout-question .so-form__choices > .so-form__hint) {
		margin-block-start: var(--so-space-sm);
	}

	/* A letter: no boxes. Each question runs into its answer on one line, in the serif, written on a rule; the long
	   answer is the letter's body on ruled paper. */
	.so-form__form:where(.so-form--layout-letter .so-form__form) {
		gap: var(--so-space-md);
		margin-block-start: var(--so-space-xl);
	}
	.so-form__field:where(.so-form--layout-letter .so-form__field:not(.so-form__choices)) {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: var(--so-space-2xs) var(--so-space-sm);
	}
	.so-form__label:where(.so-form--layout-letter .so-form__field > .so-form__label) {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-h3-weight);
		line-height: 1.3;
	}
	.so-form__control:where(.so-form--layout-letter .so-form__control) {
		flex: 1 1 12rem;
		width: auto;
		min-width: 0;
		padding-block: var(--so-space-2xs);
		padding-inline-start: 0;
		border-width: 0 0 1px;
		border-radius: 0;
		background-color: transparent;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-h3-weight);
		line-height: 1.3;
	}
	.so-form__control:where(.so-form--layout-letter textarea) {
		--form-line: calc(var(--so-text-h3-size) * 1.7);
		flex-basis: 100%;
		min-height: calc(5 * var(--form-line));
		padding-block: 0;
		border: 0;
		background-image: linear-gradient(to bottom, transparent calc(100% - 1px), var(--form-edge) calc(100% - 1px));
		background-attachment: local;
		background-size: 100% var(--form-line);
		line-height: var(--form-line);
	}
	.so-form__control:where(.so-form--layout-letter .so-form__control[aria-invalid='true']) {
		border-color: var(--form-error);
	}
	:is(.so-form__chosen, .so-form__hint, .so-form__error):where(.so-form--layout-letter *) {
		flex-basis: 100%;
	}
	/* The greeting opens the letter at display size. */
	:is(.so-form__label, .so-form__control):where(.so-form--layout-letter .so-form__field:nth-child(1 of .so-form__field) > *) {
		font-family: var(--so-text-display-family);
		font-size: calc(var(--so-text-display-size) * 1.12);
		font-weight: var(--so-text-display-weight);
		line-height: 1.15;
		letter-spacing: var(--so-text-display-tracking);
	}
	/* An inventory: each set of choices is a row of one table, its name in the serif and its answers beside it. */
	.so-form__form:where(.so-form--layout-inventory .so-form__form) {
		margin-block-start: var(--so-space-lg);
		row-gap: 0;
	}
	.so-form__choices:where(.so-form--layout-inventory .so-form__choices) {
		display: grid;
		grid-template-columns: minmax(0, 6fr) minmax(0, 5fr);
		align-items: center;
		gap: 0 var(--so-space-xs);
		padding-block: var(--so-space-md);
		border-block-end: 1px solid var(--form-edge);
	}
	/* Floated, a fieldset's legend is laid out with the rest of it. */
	.so-form__label:where(.so-form--layout-inventory .so-form__choices > .so-form__label) {
		float: inline-start;
		margin: 0;
		font-family: var(--so-text-h3-family);
		font-size: calc(var(--so-text-h3-size) * 1.16);
		font-weight: var(--so-text-h3-weight);
		line-height: 1.2;
	}
	:is(.so-form__label, .so-form__hint, .so-form__error):where(.so-form--layout-inventory .so-form__choices > *) {
		grid-column: 1 / -1;
	}
	.so-form__field:where(.so-form--layout-inventory .so-form__field:not(.so-form__choices)),
	.so-form__actions:where(.so-form--layout-inventory .so-form__actions) {
		margin-block-start: var(--so-space-lg);
	}
	@media (max-width: 767.98px) {
		.so-form:where(.so-form--layout-question, .so-form--layout-letter, .so-form--layout-inventory) {
			padding-block-start: var(--so-space-xl);
		}
	}
	@media (max-width: 1023.98px) {
		.so-form__messages:where(.so-form--layout-question .so-form__messages--setup, .so-form--layout-letter .so-form__messages--setup, .so-form--layout-inventory .so-form__messages--setup) {
			margin-block: var(--so-space-sm) 0;
		}
	}
	@media (min-width: 768px) {
		.so-form__form:where(.so-form--layout-inventory .so-form__form) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			column-gap: var(--so-grid-gutter);
		}
		.so-form__form:where(.so-form--layout-inventory .so-form__form) > :where(:not(.so-form__field), :has(textarea), .so-form__choices) {
			grid-column: 1 / -1;
		}
		/* The names keep one column, so the answers of every row stand under each other. */
		.so-form__choices:where(.so-form--layout-inventory .so-form__choices) {
			grid-template-columns: minmax(0, 3fr) repeat(3, minmax(0, 2fr));
			/* The name spans every row there may be: a gap between rows would add up beneath one line of answers. */
			row-gap: 0;
		}
		.so-form__label:where(.so-form--layout-inventory .so-form__choices > .so-form__label) {
			grid-column: 1;
			grid-row: 1 / span 12;
			align-self: center;
		}
		.so-form__option:where(.so-form--layout-inventory .so-form__option:nth-of-type(3n + 1)) {
			grid-column-start: 2;
		}
		:is(.so-form__hint, .so-form__error):where(.so-form--layout-inventory .so-form__choices > *) {
			grid-column: 2 / -1;
		}
	}
	@media (min-width: 768px) {
		.so-form__form:where(.so-form--layout-question .so-form__form) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			column-gap: var(--so-grid-gutter);
		}
		.so-form__form:where(.so-form--layout-question .so-form__form) > :where(:not(.so-form__field), :nth-child(1 of .so-form__field), :has(textarea)) {
			grid-column: 1 / -1;
		}
		.so-form__label:where(.so-form--layout-question .so-form__field:nth-child(1 of .so-form__field) > .so-form__label) {
			font-size: calc(var(--so-text-display-size) * 1.3);
		}
		.so-form__choices:where(.so-form--layout-question .so-form__field:nth-child(1 of .so-form__field)) {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			column-gap: var(--so-grid-gutter);
		}
		:is(.so-form__label, .so-form__hint, .so-form__error):where(.so-form--layout-question .so-form__choices > *) {
			grid-column: 1 / -1;
		}
	}
	@media (min-width: 1024px) {
		.so-form__inner:where(.so-form--layout-question .so-form__inner, .so-form--layout-letter .so-form__inner, .so-form--layout-inventory .so-form__inner) {
			grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
			grid-template-rows: none;
		}
		.so-form__intro:where(.so-form--layout-question .so-form__intro, .so-form--layout-letter .so-form__intro, .so-form--layout-inventory .so-form__intro) {
			grid-column: 1;
			grid-row: 1;
		}
		.so-form__messages:where(.so-form--layout-question .so-form__messages--setup, .so-form--layout-letter .so-form__messages--setup, .so-form--layout-inventory .so-form__messages--setup) {
			grid-column: 2;
			grid-row: 1;
			display: grid;
			justify-items: end;
			margin: 0;
			text-align: end;
		}
		:is(.so-form__form, .so-form__foot):where(.so-form--layout-question *, .so-form--layout-letter *, .so-form--layout-inventory *) {
			grid-column: 1 / -1;
			grid-row: auto;
		}
		.so-form__form:where(.so-form--layout-inventory .so-form__form) {
			grid-template-columns: repeat(4, minmax(0, 1fr));
			margin-block-start: var(--so-space-xl);
		}
		.so-form__form:where(.so-form--layout-question .so-form__form) {
			grid-template-columns: repeat(4, minmax(0, 1fr));
			margin-block-start: var(--so-space-xl);
		}
		/* The letter takes the sheet's width, and its closing lines stand two across, the button after the last of them. */
		.so-form__form:where(.so-form--layout-letter .so-form__form) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			column-gap: var(--so-space-2xl);
			width: 100%;
			margin-block-start: var(--so-space-xl);
		}
		.so-form__field:where(.so-form--layout-letter .so-form__form > :is(:nth-child(1 of .so-form__field), :has(textarea, select), .so-form__choices)) {
			grid-column: 1 / -1;
		}
	}

	/* With no introduction the fields stand on their own, without a blank rail beside them. */
	:where(.so-form__intro:not(:has(.so-form__words))) :global(.so-form__picture) {
		margin: 0;
	}
	:where(.so-form--layout-default, .so-form--layout-plaque, .so-form--layout-plaque-end) .so-form__inner:where(:not(:has(.so-form__intro))) {
		max-width: 40rem;
		grid-template-columns: minmax(0, 1fr);
	}
	:where(.so-form__inner:not(:has(.so-form__intro))) > :is(.so-form__form, .so-form__foot, .so-form__messages) {
		grid-column: 1 / -1;
		padding-inline: 0;
		margin-block-start: 0;
	}
	:where(.so-form__inner:not(:has(.so-form__intro))) .so-form__status:where(.so-form__status--setup) {
		margin-block-start: 0;
	}

	/* Doors: the answers to the first question stand side by side as round-headed doors, the circle to press their
	   doorknob. The chosen door is open, and light comes through it. */
	.so-form__choices:where(.so-form--doors .so-form__field:nth-child(1 of .so-form__field)) {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--so-space-sm);
	}
	:is(.so-form__label, .so-form__hint, .so-form__error):where(.so-form--doors .so-form__choices > *) {
		grid-column: 1 / -1;
	}
	.so-form__option:where(.so-form--doors .so-form__field:nth-child(1 of .so-form__field) > .so-form__option) {
		--door: var(--so-color-inverse);
		--door-ink: var(--so-color-on-inverse);
		position: relative;
		display: grid;
		align-items: end;
		min-height: 12.5rem;
		padding: var(--so-space-lg) var(--so-space-md) var(--so-space-md);
		border: 1px solid var(--door-ink);
		border-radius: 50vw 50vw 0 0;
		background-color: var(--door);
		box-shadow: inset 0 0 0 var(--so-space-2xs) var(--door);
		color: var(--door-ink);
		font-size: var(--so-text-h3-size);
		cursor: pointer;
	}
	.so-form__option:where(.so-form--tone-inverse.so-form--doors .so-form__field:nth-child(1 of .so-form__field) > .so-form__option) {
		--door: color-mix(in srgb, var(--so-color-on-inverse) 14%, var(--so-color-inverse));
	}
	.so-form__option:where(.so-form--doors .so-form__field:nth-child(1 of .so-form__field) > .so-form__option:has(:checked)) {
		--door: var(--so-color-surface);
		--door-ink: var(--so-color-text);
		outline: 2px solid var(--form-mark);
		outline-offset: 2px;
	}
	.so-form__option:where(.so-form--doors .so-form__field:nth-child(1 of .so-form__field) > .so-form__option:has(:focus-visible)) {
		outline: 3px solid var(--form-mark);
		outline-offset: 4px;
	}
	.so-form__toggle:where(.so-form--doors .so-form__field:nth-child(1 of .so-form__field) > .so-form__option > .so-form__toggle) {
		position: absolute;
		inset-block-start: 52%;
		inset-inline-end: var(--so-space-md);
		transform: none;
	}
	@media (hover: hover) {
		.so-form__option:where(.so-form--doors .so-form__field:nth-child(1 of .so-form__field) > .so-form__option:hover:not(:has(:checked))) {
			--door: color-mix(in srgb, var(--so-color-inverse) 84%, var(--so-color-on-inverse));
		}
	}
	@media (min-width: 768px) {
		.so-form__choices:where(.so-form--doors .so-form__field:nth-child(1 of .so-form__field)) {
			grid-template-columns: repeat(4, minmax(0, 1fr));
			column-gap: var(--so-grid-gutter);
		}
		.so-form__option:where(.so-form--doors .so-form__field:nth-child(1 of .so-form__field) > .so-form__option) {
			min-height: 15rem;
		}
	}
	@media (min-width: 1024px) {
		.so-form__option:where(.so-form--doors .so-form__field:nth-child(1 of .so-form__field) > .so-form__option) {
			min-height: 20rem;
			padding: var(--so-space-lg);
			font-size: var(--so-text-h2-size);
		}
		.so-form__toggle:where(.so-form--doors .so-form__field:nth-child(1 of .so-form__field) > .so-form__option > .so-form__toggle) {
			inset-inline-end: var(--so-space-lg);
		}
	}
</style>
