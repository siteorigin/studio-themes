<script>
	/**
	 * Contact form, in Pavilion's language: the heading and supporting copy as a rail (above the form on a phone), and
	 * the form as one ruled white panel: labels above one-column fields, an optional privacy notice, the send button and
	 * a plain line on what happens next. While it cannot send (not connected to a service, two fields sharing a name, a
	 * question with nothing to choose) it says so at the top of the panel, before anyone starts typing, its button stays
	 * off and the line on what happens next is held back (the editor still shows it): it never says a message goes
	 * anywhere it cannot. How sending goes is said under the button.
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
	import SoLink from '../runtime/Link.svelte';
	import SoRichText from '../runtime/RichText.svelte';
	import SoTurnstile from '../runtime/Turnstile.svelte';

	let {
		eyebrow = '',
		heading = 'Send us a message',
		headingLevel = 'h2',
		lead = 'Ask us about a session, tell us when you’d like to visit or offer a hand in the garden.',
		nextStep = 'Your message goes to the team, who reply by email.',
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
		contacts = [],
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
	// A visible name survives an accidentally cleared label, including in the visitor’s language.
	function labelOf(field, i) {
		if (has(field.label)) return field.label;
		if (has(field.placeholder)) return field.placeholder;
		if (field.type === 'email') return text().formTypeEmail;
		if (field.type === 'tel') return text().formTypePhone;
		const label = ['choice', 'checkboxes', 'select'].includes(field.type) ? text().formQuestion : text().formField;
		return label.replace('{number}', String(i + 1));
	}
	// The other ways to reach you, beside the form: only those that say something.
	const reachable = $derived((contacts ?? []).filter((way) => has(way?.value)));
	const contactName = (way, i) => {
		if (way.link?.href?.startsWith('tel:')) return text().formTypePhone;
		if (way.link?.href?.startsWith('mailto:')) return text().formTypeEmail;
		return text().formField.replace('{number}', String(i + 1));
	};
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
	// A number can identify a cleared question, but never stand in for an agreement.
	const missingWording = (field) => field.type === 'checkbox' && field.required && !has(field.label);
	const unstated = $derived((fields ?? []).some(missingWording));
	const ready = $derived(connected && !ambiguous && !unchoosable && !unstated);
	// The heading rail is there only with something in it; without it the form stands alone at the start.
	const intro = $derived(has(eyebrow) || has(heading) || has(lead) || reachable.length > 0);
	// A hidden field is sent with the answers and never shown.
	const isHidden = (field) => field?.type === 'hidden';

	// A setup notice before the first field or a status update after sending.
	const notice = $derived(!connected ? text().formNotConnected : ambiguous ? text().formDuplicateNames : unchoosable ? text().formNoChoices : unstated ? text().formConsentUnstated : status === 'sending' ? text().formSendingStatus : status === 'sent' ? successMessage || text().formSent : '');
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

{#if intro || has(fields) || so_editing}
<section class={['so-form', 'so-section', `so-form--tone-${variant_tone}`, `so-form--layout-${variant_layout}`, so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
	<div class={['so-form__inner', intro && has(fields) && 'so-form__inner--split', so_o?.container]}>
		{#if intro}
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
				{#if reachable.length}
					<dl class="so-form__contacts">
						{#each reachable as way, i (way.id)}
							<div class={['so-form__contact', so_o?.contactRow]}>
								{#if has(way.label)}
									<dt data-so-text={so_text?.('contacts.label', way.id)} class={['so-form__contact-label', so_o?.contactLabel]}>{way.label}</dt>
								{:else}
									<dt class="so-visually-hidden">{contactName(way, i)}</dt>
								{/if}
								<dd class={['so-form__contact-value', so_o?.contactValue]}>
									{#if has(way.link)}<SoLink data-so-text={so_text?.('contacts.value', way.id)} link={way.link} appearance="plain" dir={way.link?.href?.startsWith('tel:') ? 'ltr' : 'auto'} class="so-form__contact-link">{way.value}</SoLink>{:else}<span data-so-text={so_text?.('contacts.value', way.id)} dir="auto">{way.value}</span>{/if}
								</dd>
							</div>
						{/each}
					</dl>
				{/if}
			</div>
		{/if}
		{#if has(fields) || so_editing}
		<div class={['so-form__panel', 'so-surface', so_o?.panel]}>
			{#if variant_layout === 'pass'}
				<svg class="so-form__lanyard" viewBox="0 0 320 150" aria-hidden="true">
					<path class="so-form__strap so-form__strap--under" d="M503-420h44L178 118h-34Z" />
					<path class="so-form__strap" d="M-227-420h44L176 118h-34Z" />
					<path class="so-form__clip" d="M142 112h36v14h-9v24h-18v-24h-9Z" />
				</svg>
				<span class="so-form__slot" aria-hidden="true"></span>
			{:else if variant_layout === 'letterbox'}
				<!-- The inside of the front door, the note coming through its letterbox. -->
				<span class="so-form__door" aria-hidden="true"><span class="so-form__glass"></span><span class="so-form__moulding"></span><span class="so-form__hinge"></span><span class="so-form__hinge so-form__hinge--low"></span><span class="so-form__handle"></span></span>
				<span class="so-form__letterbox" aria-hidden="true"></span>
			{/if}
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
				aria-label={!has(heading) ? submitLabel || text().formSubmit : undefined}
				aria-describedby={!ready ? uid + '-setup' : undefined}
				aria-busy={status === 'sending'}
				novalidate={live || undefined}
				data-keep-draft
				ondraftsendstate={(event) => (status = event.detail === 'sending' ? 'sending' : 'idle')}
				onsubmit={submit}
			>
				<!-- Tell people before they start typing when this form cannot send. -->
				{#if !ready}<p id={uid + '-setup'} class="so-form__status so-form__status--setup so-form__setup" role="status">{notice}</p>{/if}
				{#if provider === 'netlify'}<input type="hidden" name="form-name" value={netlifyName} />{/if}
				{#if provider === 'web3forms'}<input type="hidden" name="access_key" value={key} />{/if}
				{#if nativeRedirect}<input type="hidden" name="redirect" value={nativeRedirect} />{/if}
				{#each fields as field, i (field.id)}
					{#if field.type === 'choice' || field.type === 'checkboxes'}
						<!-- Radio buttons are a radio group, so it can say its answer is missing; a group of checkboxes is a group by
						     its legend. Disabled while a message sends: its answers were already taken. Only a radio button says the
						     group is required: a required checkbox would have to be ticked itself. -->
						<fieldset class="so-form__field so-form__choices" role={field.type === 'choice' ? 'radiogroup' : undefined} aria-required={field.type === 'choice' && field.required ? 'true' : undefined} aria-invalid={problems[i] ? 'true' : undefined} disabled={status === 'sending'}>
							<legend class={['so-form__label', so_o?.label]}>{labelOf(field, i)}{@render required(field)}</legend>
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
									<span class={['so-form__box', field.type === 'choice' && 'so-form__box--radio']} aria-hidden="true"></span>
									<span class={['so-form__option-text', so_o?.label]}>{choice.label}</span>
								</label>
							{/each}
							{@render hint(field, i)}
							{@render fieldError(i)}
						</fieldset>
					{:else if isHidden(field)}
						<!-- Never shown: its value, else the page it is sent from, as the router has it now. -->
						<input type="hidden" name={names[i]} value={String(field.value ?? '').trim() || page.url.pathname} />
					{:else if missingWording(field) && !so_editing}
						<!-- The setup notice gives the reason. Never offer an empty agreement. -->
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
								<span class="so-form__box" aria-hidden="true"></span>
								<span class={['so-form__option-text', so_o?.label]}>{labelOf(field, i)}{@render required(field)}</span>
							</label>
							{@render hint(field, i)}
							{@render fieldError(i)}
						</div>
					{:else}
						<div class="so-form__field">
							<label class={['so-form__label', so_o?.label]} for={uid + '-' + i}>{labelOf(field, i)}{@render required(field)}</label>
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
				{#if has(privacyNotice)}<SoRichText data-so-text={so_text?.('privacyNotice')} value={privacyNotice} id={uid + '-privacy'} class={['so-form__privacy', so_o?.privacy]} />{/if}
				{#if siteKey}<SoTurnstile bind:this={check} {siteKey} />{/if}
				<!-- While a message sends the button keeps its focus and says so; it cannot send again until the reply. -->
				<div class="so-form__actions">
					<button class={['so-btn', 'so-btn--primary', 'so-form__send', so_o?.submit]} type="submit" aria-describedby={has(privacyNotice) ? uid + '-privacy' : undefined} disabled={!ready || unchecked} aria-disabled={status === 'sending' ? 'true' : undefined}>
						{status === 'sending' ? text().formSending : submitLabel || text().formSubmit}
					</button>
				</div>
				{#if has(nextStep) && (ready || so_editing)}<p data-so-text={so_text?.('nextStep')} class={['so-form__next', so_o?.nextStep]}>{nextStep}</p>{/if}
			</form>
			<!-- Live regions stay in the page, outside the busy form, so their changes are announced: why the form cannot send
			     yet or how sending goes, and an error. Empty, they show nothing. -->
			<div class="so-form__messages">
				<p dir="auto" class={['so-form__status', `so-form__status--${noticeKind}`]} role="status">{#if ready}{notice}{/if}</p>
				<p dir="auto" class="so-form__status so-form__status--error" role="alert">{#if status === 'error'}{errorMessage || text().formFailed}{/if}</p>
			</div>
		</div>
		{/if}
	</div>
</section>
{/if}

<style>
	/* design-lint-allow-component spacing-budget: the small field and option steps sit inside a panel, with a separate board inset or a wider column gap beside the form. */
	.so-form {
		padding-block: var(--so-space-section);
		padding-inline: var(--so-container-gutter);
		background: var(--so-color-background);
		color: var(--so-color-text);
		/* With a minimum height taller than the content, the content sits in the middle. */
		align-content: center;
	}
	.so-form:where(.so-form--tone-muted) {
		background: var(--so-color-surface-alt);
	}
	.so-form:where(.so-form--tone-inverse) {
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}

	/* The heading as a rail beside the form from desktops up, above it before then. With no heading, the form alone at
	   a reading width, at the start. */
	.so-form__inner {
		--form-split: 5;
		display: grid;
		grid-template-columns: minmax(0, var(--so-container-reading));
		gap: var(--so-space-xl);
		width: 100%;
		max-width: var(--so-container-content);
		margin-inline: auto;
	}
	.so-form__inner:where(.so-form__inner--split) {
		grid-template-columns: minmax(0, 1fr);
	}
	@media (min-width: 1024px) {
		.so-form__inner:where(.so-form__inner--split) {
			grid-template-columns: calc((100% - var(--so-space-2xl)) * var(--form-split) / 12) minmax(0, 1fr);
			column-gap: var(--so-space-2xl);
			align-items: start;
		}
	}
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
		overflow-wrap: anywhere;
	}
	/* The eyebrow tight to the heading, the lead a small step under it, as the section intros beside it. */
	.so-form__lead {
		max-width: 30em;
		margin-block-start: calc(var(--so-space-sm) - var(--so-space-xs));
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-lead-weight);
		letter-spacing: var(--so-text-lead-tracking);
		color: var(--so-color-muted);
	}
	:where(.so-form--tone-inverse) .so-form__lead {
		color: color-mix(in srgb, var(--so-color-on-inverse) 82%, transparent);
	}

	/*
	 * The form is one white panel on a hairline, so it reads as a surface of its own on any tone, and its colours are
	 * its own (the panel is a light surface: see so-surface). Each is a token, so a theme retones every field here.
	 */
	.so-form__panel {
		--so-form-ink: var(--so-color-text);
		--so-form-muted: var(--so-color-muted);
		--so-form-field: var(--so-color-surface);
		/* A control's edge, not a hairline: 3:1 against the field and the panel (WCAG 1.4.11). */
		--so-form-edge: color-mix(in srgb, var(--so-color-text) 55%, transparent);
		--so-form-edge-hover: color-mix(in srgb, var(--so-color-text) 80%, transparent);
		/* One step raised: a field that is read-only while its message sends. */
		--so-form-raised: color-mix(in srgb, var(--so-color-text) 5%, var(--so-color-surface));
		--so-form-error: var(--so-color-error);
		min-width: 0;
		padding: var(--so-space-md);
		background: var(--so-color-surface);
		color: var(--so-form-ink);
		border: var(--so-border-default);
		border-radius: var(--so-radius-board, var(--so-radius-lg));
	}
	@media (min-width: 768px) {
		.so-form__panel {
			padding: var(--so-space-xl);
		}
	}

	/* One column, label above its control, each field a step of space from the next. */
	.so-form__form {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: var(--so-space-lg);
	}
	.so-form__field {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		min-width: 0;
	}
	.so-form__label {
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
		font-weight: var(--so-text-eyebrow-weight);
		color: var(--so-form-ink);
	}
	.so-form__required {
		margin-inline-start: var(--so-space-2xs);
		font-weight: var(--so-text-small-weight);
		color: var(--so-form-muted);
	}

	.so-form__control {
		/* A field jumped to, as the first wrong one is, stops below the header with its label in view. */
		scroll-margin-block-start: calc(var(--so-header-offset, 4.5rem) + 3.5rem);
		display: block;
		width: 100%;
		min-width: 0;
		min-height: 48px;
		margin: 0;
		padding-block: var(--so-space-xs);
		padding-inline: var(--so-space-md);
		border: 1px solid var(--so-form-edge);
		border-radius: var(--so-radius-sm);
		background-color: var(--so-form-field);
		color: var(--so-form-ink);
		font: inherit;
	}
	/* Full-strength muted ink: a placeholder is read, so it keeps 4.5:1 on the field. */
	.so-form__control::placeholder {
		color: var(--so-form-muted);
		opacity: 1;
	}
	.so-form__control:where(textarea) {
		min-height: calc(5lh + 2 * var(--so-space-xs) + 2px);
		resize: vertical;
	}
	/* A dropdown: the browser's own chevron is replaced with one drawn in the muted ink, at the end the text runs to. */
	.so-form__control:where(select) {
		appearance: none;
		padding-inline-end: calc(var(--so-space-md) + 22px);
		background-image: linear-gradient(45deg, transparent 50%, var(--so-form-muted) 50%), linear-gradient(135deg, var(--so-form-muted) 50%, transparent 50%);
		background-position: calc(100% - 20px) 50%, calc(100% - 15px) 50%;
		background-size: 5px 5px;
		background-repeat: no-repeat;
		opacity: 1;
	}
	.so-form__control:where(select:dir(rtl)) {
		background-position: 15px 50%, 20px 50%;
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
	/* The theme's focus ring, following the field's corners. */
	.so-form__control:where(:focus-visible) {
		outline: 2px solid var(--so-color-focus);
		outline-offset: 2px;
	}
	/* Read-only (a dropdown disabled) while its message sends: a raised fill, the words still at full strength. */
	.so-form__control:where([readonly], :disabled) {
		background-color: var(--so-form-raised);
		opacity: 1;
	}
	/* Wrong: a two-pixel edge in the error colour, with the words and a mark below, so it never rests on colour alone. */
	.so-form__control:where([aria-invalid='true']) {
		border-color: var(--so-form-error);
		box-shadow: inset 0 0 0 1px var(--so-form-error);
	}
	/* Email addresses and phone numbers are typed left to right, whichever way the page runs, and start at the side the page's text does. */
	.so-form__control:where([type='email'], [type='tel'], [type='url']) {
		direction: ltr;
	}
	:where(.so-form__field:dir(rtl)) .so-form__control:where([type='email'], [type='tel'], [type='url']) {
		text-align: end;
	}
	.so-form__control:where([type='file']) {
		padding-block: var(--so-space-xs);
		cursor: pointer;
	}
	.so-form__control:where([type='file'])::file-selector-button {
		margin-inline: 0 var(--so-space-sm);
		padding-block: var(--so-space-2xs);
		padding-inline: var(--so-space-sm);
		border: 1px solid var(--so-form-edge);
		border-radius: var(--so-radius-sm);
		background: var(--so-form-raised);
		color: var(--so-form-ink);
		font: inherit;
		cursor: inherit;
	}

	.so-form__hint {
		margin: 0;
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
	.so-form__error {
		display: flex;
		align-items: flex-start;
		gap: var(--so-space-xs);
		margin: 0;
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		color: var(--so-form-error);
	}
	/* A mark one line tall, level with the first line of a message that wraps. */
	.so-form__error::before {
		content: '!';
		content: '!' / '';
		display: inline-grid;
		place-items: center;
		flex: none;
		width: 1.1em;
		height: 1.1em;
		margin-block-start: calc((1lh - 1.1em) / 2);
		border: 1.5px solid currentColor;
		border-radius: var(--so-radius-pill, 999px);
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-h2-weight);
	}

	/* Choices: the group's legend is the question, each answer a row at least 44 px tall, all of it the target. */
	.so-form__choices {
		min-inline-size: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}
	:where(.so-form__choices) > .so-form__label {
		float: inline-start;
		width: 100%;
		margin-block-end: var(--so-space-2xs);
		padding: 0;
	}
	:where(.so-form__choices) > .so-form__option:where(:first-of-type) {
		clear: both;
	}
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
	/* The real control covers its whole row, so all of it is the target; the box drawn beside it shows its state. */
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
	.so-form__box {
		direction: ltr;
		position: relative;
		display: grid;
		place-items: center;
		flex: none;
		width: 1.25rem;
		height: 1.25rem;
		margin-block-start: calc((1lh - 1.25rem) / 2);
		border: 1px solid var(--so-form-edge);
		border-radius: calc(var(--so-radius-sm) / 2);
		background: var(--so-form-field);
	}
	.so-form__box:where(.so-form__box--radio) {
		border-radius: var(--so-radius-pill, 999px);
	}
	/* A tick for a checkbox and a dot for a radio button, drawn when it is chosen. */
	.so-form__box::after {
		content: '';
		display: none;
	}
	:where(.so-form__toggle:checked) + .so-form__box {
		border-color: var(--so-color-brand);
		background: var(--so-color-brand);
	}
	:where(.so-form__toggle:checked) + .so-form__box::after {
		display: block;
		width: 0.3rem;
		height: 0.6rem;
		margin-block-start: -2px;
		border: solid var(--so-color-on-brand);
		border-width: 0;
		border-block-end-width: 2px;
		border-inline-end-width: 2px;
		transform: rotate(45deg);
	}
	:where(.so-form__toggle:checked) + .so-form__box:where(.so-form__box--radio)::after {
		width: 0.5rem;
		height: 0.5rem;
		margin: 0;
		border: 0;
		border-radius: var(--so-radius-pill, 999px);
		background: var(--so-color-on-brand);
		transform: none;
	}
	:where(.so-form__toggle:focus-visible) + .so-form__box {
		outline: 2px solid var(--so-color-focus);
		outline-offset: 2px;
	}
	:where(.so-form__toggle:disabled:not(:checked)) + .so-form__box {
		background: var(--so-form-raised);
	}
	:where(.so-form__toggle[aria-invalid='true']:not(:checked), .so-form__choices[aria-invalid='true'] .so-form__toggle:not(:checked)) + .so-form__box {
		border-color: var(--so-form-error);
		box-shadow: inset 0 0 0 1px var(--so-form-error);
	}
	@media (hover: hover) {
		:where(.so-form__option:hover .so-form__toggle:not(:checked, :disabled, [aria-invalid='true'], .so-form__choices[aria-invalid='true'] *)) + .so-form__box {
			border-color: var(--so-form-edge-hover);
			background: var(--so-form-raised);
		}
	}
	@media (forced-colors: active) {
		.so-form__box {
			forced-color-adjust: none;
			border-color: CanvasText;
			background: Canvas;
		}
		:where(.so-form__toggle:checked) + .so-form__box {
			background: CanvasText;
		}
		:where(.so-form__toggle:checked) + .so-form__box::after {
			border-color: Canvas;
		}
		:where(.so-form__toggle:checked) + .so-form__box:where(.so-form__box--radio)::after {
			background: Canvas;
		}
		:where(.so-form__toggle:focus-visible) + .so-form__box {
			outline-color: Highlight;
		}
	}

	/* The privacy notice, across the form above its button: small and quiet, its links the theme's own. */
	:where(.so-form__form) > :global(.so-form__privacy) {
		margin: 0;
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-form-muted);
	}
	:where(.so-form__form) > :global(.so-form__privacy) :global(p) {
		margin: 0;
	}

	/* The spam trap sits off the start edge with no size of its own, so nothing measures it as a control on the page. */
	.so-form__trap {
		position: absolute;
		inset-inline-start: -10000px;
		width: 1px;
		height: 1px;
		overflow: hidden;
	}
	:where(.so-form__trap) input {
		width: 0;
		height: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}

	.so-form__actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--so-space-md);
	}
	/* A phone's send button spans the panel, under the thumb. */
	@media (max-width: 767.98px) {
		:where(.so-form__actions) .so-form__send {
			width: 100%;
		}
	}
	/* Not connected yet: a quiet neutral button rather than a faded brand one, which neither moves nor changes under the pointer. */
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
		background: var(--so-btn-bg, var(--so-surface-ink, var(--so-color-brand)));
		transform: none;
		translate: none;
	}
	/* What happens next, in a plain line under the button. */
	.so-form__next {
		margin: 0;
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-form-muted);
	}

	/* The form's own words under the button: why it cannot send yet, that it is sending, that it sent, or did not. */
	.so-form__messages {
		display: contents;
	}
	.so-form__status {
		display: flex;
		align-items: flex-start;
		gap: var(--so-space-xs);
		margin: 0;
	}
	.so-form__status:where(:not(:empty)) {
		margin-block-start: var(--so-space-md);
		padding-block-start: var(--so-space-md);
		border-block-start: 1px solid var(--so-color-border);
	}
	.so-form__status:where(.so-form__status--setup, .so-form__status--sending) {
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-form-muted);
	}
	.so-form__status:where(.so-form__setup) {
		margin: 0;
		padding: 0;
		border: 0;
	}
	.so-form__status:where(.so-form__status--sent, .so-form__status--error) {
		font-weight: var(--so-text-eyebrow-weight);
	}
	.so-form__status:where(.so-form__status--error) {
		color: var(--so-form-error);
	}

	/* Opening: the section opens its page, on the ground of the look's openings and with the title at a page's size. */
	.so-form:where(.so-form--tone-opening) {
		padding-block-start: var(--so-space-xl);
		background: var(--so-color-opening, var(--so-color-background));
		color: var(--so-color-on-opening, var(--so-color-text));
	}
	.so-form__intro:where(.so-form--tone-opening *) {
		--so-surface-ink: var(--so-color-board-link, var(--so-color-brand));
		--so-surface-ink-text: var(--so-color-opening, var(--so-color-background));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 66%, transparent);
	}
	.so-form__eyebrow:where(.so-form--tone-opening *) {
		color: var(--so-color-board-link, var(--so-color-brand));
	}
	.so-form__heading:where(.so-form--tone-opening *) {
		font-family: var(--so-text-h1-family);
		font-size: var(--so-text-h1-size);
		line-height: var(--so-text-h1-line-height);
		font-weight: var(--so-text-h1-weight);
		letter-spacing: var(--so-text-h1-tracking);
		text-transform: var(--so-text-h1-transform, none);
	}
	.so-form__lead:where(.so-form--tone-opening *) {
		color: var(--so-color-on-opening-muted, var(--so-color-muted));
	}
	@media (min-width: 768px) {
		.so-form:where(.so-form--tone-opening) {
			padding-block-start: var(--so-space-section);
		}
	}

	/* A short enquiry can stay in a single reading column even on a wide page. */
	:where(.so-form--layout-stacked) .so-form__inner {
		grid-template-columns: minmax(0, 1fr);
		max-width: var(--so-container-reading);
	}

	/* The other ways to reach you, ruled under the words on the section's own ground. */
	.so-form__contacts {
		margin-block: var(--so-space-lg) 0;
		border-block-start: 1px solid color-mix(in srgb, currentColor 24%, transparent);
	}
	.so-form__contact {
		display: flex;
		flex-wrap: wrap;
		column-gap: var(--so-space-md);
		align-items: center;
		min-height: 3.5rem;
		padding-block: var(--so-space-xs);
		border-block-end: 1px solid color-mix(in srgb, currentColor 24%, transparent);
	}
	.so-form__contact-label {
		flex: 0 1 min-content;
		max-width: 100%;
		min-width: min(100%, 5rem);
		overflow-wrap: break-word;
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-eyebrow-weight);
	}
	.so-form__contact-value {
		/* An address first gets a line of its own. Only a word wider than that line needs to break. */
		flex: 1 1 min-content;
		margin: 0;
		min-width: 0;
		max-width: 100%;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-body-size);
		line-height: 1.35;
		font-weight: var(--so-text-h3-weight);
		white-space: pre-line;
		overflow-wrap: break-word;
	}
	:where(.so-form__contact-value) :global(a.so-form__contact-link) {
		display: inline-block;
		align-content: center;
		min-height: 44px;
		max-width: 100%;
		overflow-wrap: break-word;
		text-wrap: balance;
		color: inherit;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.22em;
	}

	/* Joined board: the words and the ways to reach you in the board's detail colour, the form the white cell beside. */
	.so-form__inner:where(.so-form--layout-board *) {
		gap: 0;
		overflow: hidden;
		border-radius: var(--so-radius-board, var(--so-radius-lg));
	}
	.so-form__intro:where(.so-form--layout-board *) {
		--so-surface-ink: var(--so-color-on-strip, var(--so-color-on-brand));
		--so-surface-ink-text: var(--so-color-strip, var(--so-color-brand));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 66%, transparent);
		padding: var(--so-space-board, var(--so-space-xl));
		background: var(--so-color-strip, var(--so-color-brand));
		color: var(--so-color-on-strip, var(--so-color-on-brand));
	}
	.so-form__eyebrow:where(.so-form--layout-board *),
	.so-form__lead:where(.so-form--layout-board *) {
		color: var(--so-color-on-strip-muted, var(--so-color-on-brand));
	}
	.so-form__panel:where(.so-form--layout-board *) {
		padding: var(--so-space-board, var(--so-space-xl));
		border: 0;
		border-radius: 0;
	}
	@media (min-width: 1024px) {
		.so-form__inner:where(.so-form--layout-board .so-form__inner--split) {
			grid-template-columns: calc(100% * var(--form-split) / 12) minmax(0, 1fr);
			column-gap: 0;
			align-items: stretch;
		}
	}

	/* Short answers stand side by side where the panel has room for two. */
	.so-form__choices {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
		column-gap: var(--so-space-md);
	}
	.so-form__choices > :where(:not(.so-form__option)) {
		grid-column: 1 / -1;
	}
	/* Beside a long form the introduction and the contacts stay in view. */
	@media (min-width: 1024px) {
		.so-form__intro:where(:not(.so-form--layout-board *, .so-form--layout-stacked *)) {
			position: sticky;
			inset-block-start: calc(var(--so-header-offset, 4.5rem) + var(--so-space-lg));
			align-self: start;
		}
	}

	/*
	 * Exercise book: the section is a squared page with its margin ruled, the questions numbered down it and each
	 * answered in a box drawn round it, as a sum leaves one empty for its answer.
	 */
	.so-form:where(.so-form--layout-exercise:not(.so-form--tone-inverse)),
	.so-form__panel:where(.so-form--layout-exercise.so-form--tone-inverse *) {
		--form-paper: var(--so-color-surface);
		--form-line: color-mix(in srgb, var(--so-color-border) 62%, var(--form-paper));
		position: relative;
		background-color: var(--form-paper);
		background-image: linear-gradient(var(--form-line) 1px, transparent 1px), linear-gradient(90deg, var(--form-line) 1px, transparent 1px);
		background-size: 2rem 2rem;
		background-position: 50% 0;
		color: var(--so-color-text);
	}
	.so-form:where(.so-form--layout-exercise.so-form--tone-muted) {
		--form-paper: var(--so-color-surface-alt);
		--form-line: var(--so-color-border);
	}
	.so-form:where(.so-form--layout-exercise:not(.so-form--tone-inverse))::before {
		content: '';
		position: absolute;
		inset-block: 0;
		inset-inline-start: calc(max(var(--so-container-gutter), (100% - var(--so-container-content)) / 2) - 0.625rem);
		width: 2px;
		background: var(--so-color-accent);
	}
	.so-form__intro:where(.so-form--layout-exercise:not(.so-form--tone-inverse) *) {
		--so-surface-ink: initial;
		--so-surface-ink-text: initial;
		--so-surface-ink-secondary: initial;
		--so-surface-ink-secondary-edge: initial;
	}
	.so-form__eyebrow:where(.so-form--layout-exercise:not(.so-form--tone-inverse) *) {
		color: var(--so-color-brand);
	}
	.so-form__lead:where(.so-form--layout-exercise:not(.so-form--tone-inverse) *) {
		color: var(--so-color-text);
	}
	.so-form__panel:where(.so-form--layout-exercise *) {
		--so-form-edge: var(--so-color-text);
		--so-form-edge-hover: var(--so-color-brand);
		border: 0;
		border-radius: 0;
	}
	.so-form__panel:where(.so-form--layout-exercise:not(.so-form--tone-inverse) *) {
		padding: 0;
		background: none;
	}
	.so-form__form:where(.so-form--layout-exercise *) {
		counter-reset: question;
		gap: 0;
	}
	.so-form__field:where(.so-form--layout-exercise *) {
		counter-increment: question;
		position: relative;
		padding-block: var(--so-space-md) var(--so-space-lg);
		padding-inline-start: calc(1.25 * var(--so-text-h3-size) + var(--so-space-md));
		border-block-start: 2px solid var(--so-color-text);
	}
	.so-form__field:where(.so-form--layout-exercise *)::before {
		content: counter(question);
		content: counter(question) / '';
		position: absolute;
		inset-block-start: var(--so-space-md);
		inset-inline-start: 0;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		color: var(--so-color-brand);
	}
	.so-form__label:where(.so-form--layout-exercise *) {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
	}
	.so-form__control:where(.so-form--layout-exercise *) {
		min-height: 3.5rem;
		border-width: 3px;
		border-radius: 0;
		font-size: var(--so-text-lead-size);
	}
	.so-form__box:where(.so-form--layout-exercise *) {
		width: 1.5rem;
		height: 1.5rem;
		margin-block-start: calc((1lh - 1.5rem) / 2);
		border-width: 3px;
	}
	/* A chosen answer is marked with the highlighter, in room kept for it, so nothing moves when it is chosen. */
	.so-form__option-text:where(.so-form--layout-exercise *) {
		padding-inline: var(--so-space-2xs);
		margin-inline: calc(-1 * var(--so-space-2xs));
		border-radius: 0.2em 0.12em 0.24em 0.14em / 0.14em 0.26em 0.12em 0.22em;
	}
	.so-form__option-text:where(.so-form--layout-exercise .so-form__toggle:checked ~ *) {
		background: var(--so-color-accent);
		color: var(--so-color-on-accent, oklch(from var(--so-color-text) min(l, 0.34) c h));
	}
	.so-form__required:where(.so-form--layout-exercise .so-form__toggle:checked ~ * *) {
		color: inherit;
	}
	/* A phone's list of answers shows as much of the one chosen as it can. */
	@media (max-width: 767.98px) {
		.so-form__control:where(.so-form--layout-exercise select) {
			padding-inline-start: var(--so-space-sm);
			font-size: var(--so-text-body-size);
		}
	}
	.so-form__setup:where(.so-form--layout-exercise *),
	:where(.so-form--layout-exercise .so-form__form) > :global(.so-form__privacy) {
		margin-block-end: var(--so-space-md);
	}
	.so-form__actions:where(.so-form--layout-exercise *) {
		padding-block-start: var(--so-space-lg);
		border-block-start: 2px solid var(--so-color-text);
	}

	.so-form__next:where(.so-form--layout-exercise *) {
		margin-block-start: var(--so-space-sm);
	}

	/* Pass: the form is a large pass on its lanyard, with the first answer, the name, written largest across it. */
	.so-form:where(.so-form--layout-pass) {
		--form-rail: var(--so-color-text);
		overflow: clip;
	}
	.so-form:where(.so-form--layout-pass.so-form--tone-inverse) {
		--form-rail: var(--so-color-on-inverse);
	}
	.so-form:where(.so-form--layout-pass.so-form--tone-opening) {
		--form-rail: var(--so-color-on-opening, var(--so-color-text));
	}
	.so-form__panel:where(.so-form--layout-pass *) {
		position: relative;
		--form-hang: 5rem;
		--form-band: 4.5rem;
		margin-block-start: var(--form-hang);
		padding-block-start: calc(var(--form-band) + var(--so-space-xl));
		border: 0;
		border-radius: var(--so-radius-board, var(--so-radius-lg));
		background: linear-gradient(var(--so-color-accent) var(--form-band), var(--so-color-surface) var(--form-band));
	}
	.so-form__lanyard {
		position: absolute;
		z-index: 1;
		inset-block-end: calc(100% - 2.875rem);
		inset-inline-start: calc(50% - 6rem);
		display: block;
		width: 12rem;
		height: auto;
		overflow: visible;
		pointer-events: none;
	}
	.so-form__strap {
		fill: color-mix(in srgb, var(--so-color-brand) 62%, var(--so-color-on-brand));
	}
	.so-form__strap:where(.so-form__strap--under) {
		fill: color-mix(in srgb, var(--so-color-brand) 84%, var(--so-color-on-brand));
	}
	.so-form__clip {
		fill: color-mix(in srgb, var(--so-color-on-inverse) 60%, var(--so-color-inverse));
	}
	.so-form__slot {
		--form-slot-height: 1rem;
		position: absolute;
		inset-block-start: calc((var(--form-band) - var(--form-slot-height)) / 2);
		inset-inline-start: calc(50% - 3rem);
		width: 6rem;
		height: var(--form-slot-height);
		border-radius: var(--so-radius-pill);
		background: var(--so-color-inverse);
	}
	.so-form__control:where(.so-form--layout-pass *, .so-form--layout-letterbox *) {
		padding-inline: var(--so-space-2xs);
		border-width: 0 0 2px;
		border-radius: 0;
	}
	.so-form__control:where(.so-form--layout-pass select, .so-form--layout-letterbox select) {
		padding-inline-end: calc(var(--so-space-md) + 22px);
	}
	.so-form__control:where(.so-form--layout-pass .so-form__field:not(.so-form__field ~ *) > [type='text']) {
		min-height: 4.5rem;
		font-family: var(--so-text-h1-family);
		font-size: var(--so-text-h1-size);
		font-weight: var(--so-text-h1-weight);
		letter-spacing: var(--so-text-h1-tracking);
	}
	/* Under the words, the lanyard hangs from a rail of its own rather than from the top of the page across them. */
	@media (max-width: 1023.98px) {
		.so-form__panel:where(.so-form--layout-pass .so-form__inner--split *)::before {
			content: '';
			position: absolute;
			inset-block-start: calc(-1 * var(--form-hang) - var(--so-space-sm));
			inset-inline-start: calc(50% - 7rem);
			width: 14rem;
			height: 0.5rem;
			border-radius: var(--so-radius-pill);
			background: var(--form-rail);
		}
		.so-form__lanyard:where(.so-form__inner--split *) {
			clip-path: inset(calc(100% - var(--form-hang) - 2.625rem - var(--so-space-sm)) -100vw 0);
		}
	}
	@media (min-width: 1024px) {
		.so-form__panel:where(.so-form--layout-pass *) {
			--form-hang: 3rem;
			padding-block-start: calc(var(--form-band) + var(--so-space-board, var(--so-space-xl)));
		}
	}

	/*
	 * Letterbox: the front door from inside, as tall as the section, and the form a note hanging out of its letterbox.
	 * Under the words (a phone, a tablet) the door is as wide as the page; beside them it stands round the note.
	 */
	.so-form:where(.so-form--layout-letterbox) {
		--form-door-aside: var(--so-container-gutter);
		/* From the door's top to the note: its glass, then the letterbox. */
		--form-door-top: 12rem;
		/* How far the door runs past the section, which cuts it off, so it fills one of any height. */
		--form-door-past: 200vh;
		--form-door-ink: var(--so-color-on-accent, oklch(from var(--so-color-text) min(l, 0.34) c h));
		isolation: isolate;
		overflow: clip;
	}
	.so-form__panel:where(.so-form--layout-letterbox *) {
		position: relative;
		margin-inline: var(--so-space-sm);
		padding-block-start: var(--so-space-xl);
		/* The room above the note is the panel's own, so it stands as tall as the words beside it. */
		border: solid transparent;
		border-width: var(--form-door-top) 0 0;
		border-radius: 0;
		background: padding-box linear-gradient(color-mix(in srgb, var(--so-color-text) 24%, var(--so-color-surface)), var(--so-color-surface) 1.25rem);
	}
	.so-form__door {
		position: absolute;
		z-index: -1;
		inset-block: calc(-1 * var(--form-door-top)) calc(-1 * var(--form-door-past));
		inset-inline: calc(-1 * var(--form-door-aside) - var(--so-space-sm));
		border-block-start: var(--so-space-sm) solid var(--so-color-brand);
		background: var(--so-color-accent);
	}
	/* The door's two raised panels, one above the letterbox's rail and one below. */
	.so-form__moulding {
		position: absolute;
		inset: calc(var(--form-door-top) + 2rem) var(--so-space-sm) calc(var(--form-door-past) - var(--so-space-section) + var(--so-space-md));
		border: 3px solid color-mix(in srgb, var(--form-door-ink) 34%, var(--so-color-accent));
	}
	.so-form__hinge,
	.so-form__handle {
		display: none;
	}
	/* Three panes of frosted glass, the light behind them. */
	.so-form__glass {
		position: absolute;
		inset-block-start: var(--so-space-md);
		inset-inline: calc(var(--form-door-aside) - var(--so-space-sm));
		height: 4.75rem;
		border: 3px solid var(--form-door-ink);
		background:
			linear-gradient(90deg, transparent calc(33.33% - 1.5px), var(--form-door-ink) 0 calc(33.33% + 1.5px), transparent 0 calc(66.67% - 1.5px), var(--form-door-ink) 0 calc(66.67% + 1.5px), transparent 0),
			linear-gradient(115deg, transparent 42%, var(--so-color-surface) 0 50%, transparent 0 54%, var(--so-color-surface) 0 57%, transparent 0),
			color-mix(in srgb, var(--so-color-brand) 22%, var(--so-color-surface));
	}
	/* The letterbox: its plate on the door, and the dark of the slot the note comes out of. */
	.so-form__letterbox {
		position: absolute;
		inset-block-end: calc(100% - 0.5rem);
		inset-inline: calc(-1 * var(--so-space-sm));
		height: 4rem;
		border: 3px solid var(--form-door-ink);
		border-radius: var(--so-radius-sm);
		background: linear-gradient(color-mix(in srgb, var(--so-color-surface) 88%, var(--form-door-ink)) 2.25rem, var(--form-door-ink) 2.25rem);
	}
	.so-form__panel:where(.so-form--layout-letterbox *)::after {
		content: '';
		position: absolute;
		inset-block-start: -0.5rem;
		inset-inline: 0;
		height: 0.75rem;
		background: color-mix(in srgb, var(--so-color-text) 24%, var(--so-color-surface));
	}
	@media (min-width: 1024px) {
		.so-form:where(.so-form--layout-letterbox) {
			--form-door-aside: calc(var(--so-space-2xl) + var(--so-space-sm));
			--form-door-top: 9.5rem;
		}
		.so-form__panel:where(.so-form--layout-letterbox *) {
			margin-inline: var(--form-door-aside);
		}
		.so-form__contact-label:where(.so-form--layout-letterbox *) {
			flex-basis: 8.5rem;
		}
		.so-form__door {
			inset-block-start: calc(-1 * var(--form-door-top) - var(--so-space-section) - var(--form-door-past));
			inset-inline: calc(-1 * var(--form-door-aside));
			border: var(--so-space-sm) solid var(--so-color-brand);
			border-block-end: 0;
		}
		.so-form__glass {
			inset-block-start: calc(var(--form-door-past) + var(--so-space-lg));
			height: calc(var(--so-space-section) + var(--form-door-top) - 4rem - 2 * var(--so-space-lg) - var(--so-space-sm));
		}
		.so-form__moulding {
			inset: calc(var(--form-door-past) + var(--so-space-section) + var(--form-door-top) + 1rem) var(--so-space-md) calc(var(--form-door-past) - var(--so-space-section) + var(--so-space-lg));
		}
		.so-form__handle {
			position: absolute;
			display: block;
			inset-block-start: 50%;
			inset-inline-start: var(--so-space-2xs);
			width: 1.75rem;
			height: 6rem;
			border-radius: var(--so-radius-pill);
			background: radial-gradient(circle at 50% 1.6rem, color-mix(in srgb, var(--so-color-surface) 88%, var(--form-door-ink)) 0.62rem, transparent 0.66rem), var(--form-door-ink);
		}
		.so-form__hinge {
			position: absolute;
			display: block;
			inset-block-start: calc(var(--form-door-past) + var(--so-space-section) + 3rem);
			inset-inline-end: calc(-1 * var(--so-space-2xs));
			width: 0.75rem;
			height: 4rem;
			background: var(--form-door-ink);
		}
		.so-form__hinge:where(.so-form__hinge--low) {
			inset-block: auto calc(var(--form-door-past) - var(--so-space-section) + 5rem);
		}
	}
	@media (forced-colors: active) {
		.so-form__door,
		.so-form__letterbox {
			display: none;
		}
		.so-form__panel:where(.so-form--layout-letterbox *) {
			border: 1px solid CanvasText;
		}
		.so-form__panel:where(.so-form--layout-letterbox *)::after {
			content: none;
		}
	}
</style>
