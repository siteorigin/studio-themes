<script>
	/**
	 * Contact form, Octavo's way. A conventional primitive, made clear: plain labelled fields (the label above, 8 px
	 * from a square field with a strong edge), a visible focus and error state on each, 44 px targets, and the send
	 * button after them. On a wide section the heading and its line sit in a rail beside the form, which stays one
	 * readable column; short answers pair up two to a row, long ones and choices take the whole width. Letter sets the
	 * form as a sheet of writing paper: the heading is the salutation and every field a ruled line to write on. Across the
	 * table sits the visitor opposite somebody: a cut-out picture stands on the far edge of a table of cover ink, and
	 * the form is laid on it. A question to answer puts the heading across the page as a question and gives the first
	 * field, set large on a single line, the place under it, with a long thin picture lying between the two.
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
	import { fill, visitorText } from '../runtime/visitor-text.js';
	import { siteAddress } from '../runtime/site-address.js';
	import SoImage from '../runtime/Image.svelte';
	import SoRichText from '../runtime/RichText.svelte';
	import SoTurnstile from '../runtime/Turnstile.svelte';

	let {
		eyebrow = '',
		heading = 'Send us a message',
		headingLevel = 'h2',
		lead = 'Pitches, corrections and questions are all welcome, and every message is read.',
		picture = { src: '', alt: '' },
		showWholePicture = false,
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
		variant_tone = 'default',
		variant_layout = 'rail',
		variant_ink = 'first',
		so_editing,
		so_text,
		so_o = undefined,
		so_id = undefined,
		so_eager = false,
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
	// Keep a visible name when someone clears a label. Use the site's words for input types, never a
	// delivery key or the value of a hidden field. A consent statement cannot be guessed.
	const typeNames = {
		email: 'formTypeEmail', tel: 'formTypePhone', url: 'formTypeUrl', number: 'formTypeNumber',
		date: 'formTypeDate', time: 'formTypeTime', file: 'formTypeFile'
	};
	const fieldLabel = (field, i) => {
		if (has(field.label)) return field.label;
		const words = text();
		if (Object.hasOwn(typeNames, field.type)) return words[typeNames[field.type]];
		if (['text', 'textarea'].includes(field.type) && has(field.placeholder)) return field.placeholder;
		const question = ['checkbox', 'checkboxes', 'choice', 'select'].includes(field.type);
		return fill(question ? words.formQuestion : words.formField, { number: String(i + 1) });
	};
	const withPicture = $derived((variant_layout === 'question' || variant_layout === 'table') && has(picture));
	const buttonLabel = $derived(has(submitLabel) ? submitLabel : text().formSubmit);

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
	// A required group needs the one-of-many check in problemOf. Native required would demand every box.
	const needsScript = $derived(!live && (fields ?? []).some((field) => field?.type === 'checkboxes' && field.required));
	const missingConsent = $derived((fields ?? []).some((field) => field?.type === 'checkbox' && !has(field.label)));
	const ready = $derived(connected && !ambiguous && !unchoosable && !missingConsent && !needsScript);
	// A hidden field is sent with the answers and never shown.
	const isHidden = (field) => field?.type === 'hidden';

	// The line under the form: why it cannot send yet, or how sending went.
	const notice = $derived.by(() => {
		if (!connected) return text().formNotConnected;
		if (ambiguous) return text().formDuplicateNames;
		if (unchoosable) return text().formNoChoices;
		if (missingConsent) return text().formConsentUnstated;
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

{#snippet required(field)}{#if field.required}<span class="so-form__required" aria-hidden="true">&nbsp;*</span>{/if}{/snippet}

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
			disabled={!connected}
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
			disabled={status === 'sending' || !connected}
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
			disabled={status === 'sending' || !connected}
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
			disabled={!connected}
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

<!-- A letter is a light sheet whatever lies under it, so its tone names the desk, not the colours the form is drawn in. -->
{#if has(fields) || connected || has(heading) || has(eyebrow) || has(lead) || withPicture || so_editing}
	<section class={['so-form', 'so-section', variant_layout === 'letter' ? `so-form--desk-${variant_tone}` : `so-form--tone-${variant_tone}`, `so-form--layout-${variant_layout}`, variant_layout === 'letter' && heading?.length > 40 && 'so-form--long-letter', (variant_layout === 'split' || variant_layout === 'table') && `so-form--ink-${variant_ink} so-form--spacing-none`, so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
		<div class={['so-form__inner', (has(eyebrow) || has(heading) || has(lead)) && 'so-form__inner--rail', variant_layout === 'table' && withPicture && 'so-form__inner--picture', so_o?.container]}>
			{#if has(eyebrow) || has(heading) || has(lead)}
				<div class={['so-form__intro', variant_layout === 'split' ? so_o?.panelIntro : so_o?.intro]}>
					{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['so-form__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
					<!-- The heading names the form at each supported outline level. -->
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
			<!-- Across the table the picture has a side of its own, so the line between it and the heading can be moved. -->
			{#if variant_layout === 'table' && withPicture}
				<div class={['so-form__picture-side', so_o?.pictureColumn]}><div class={['so-form__picture', so_o?.picture]}><SoImage image={picture} sizes="(min-width: 900px) 55vw, 100vw" eager={so_eager} class="so-form__cut-out" /></div></div>
			{:else if variant_layout === 'question' && withPicture}
				<div class={['so-form__picture', showWholePicture && 'so-form__picture--whole', so_o?.picture]}><SoImage image={picture} sizes="100vw" eager={so_eager} class="so-form__cut-out" /></div>
			{/if}
			<div class={['so-form__main', so_o?.body]}>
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
					aria-describedby={ready ? undefined : uid + '-status'}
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
							<fieldset class="so-form__field so-form__choices" role={field.type === 'choice' ? 'radiogroup' : undefined} aria-required={field.type === 'choice' && field.required ? 'true' : undefined} aria-invalid={problems[i] ? 'true' : undefined} disabled={status === 'sending' || !connected}>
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
										disabled={status === 'sending' || !connected || !has(field.label)}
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
								<label class={['so-form__label', so_o?.label]} for={uid + '-' + i}>{fieldLabel(field, i)}{@render required(field)}</label>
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
							{status === 'sending' ? text().formSending : buttonLabel}
						</button>
					</div>
				</form>
				<!-- Live regions stay in the page, outside the busy form, so their changes are announced; empty, they take no room.
				     Why the form cannot send yet is one quiet line beside the button it explains, and the form names it as its
				     description. How sending went is said in the same place, where the reader finishes. -->
				<div class="so-form__messages">
					<p class={['so-form__status', 'so-form__status--setup']} id={uid + '-status'} role="status">{ready ? '' : notice}</p>
					<p class={['so-form__status', `so-form__status--${noticeKind}`]} role="status">{ready ? notice : ''}</p>
					<p class="so-form__status so-form__status--error" role="alert">{#if status === 'error'}{has(errorMessage) ? errorMessage : text().formFailed}{/if}</p>
				</div>
			</div>
		</div>
	</section>
{:else if so_id}
	<span id={so_id}></span>
{/if}

<style>
	/* The section's ground: the page's, the soft one, or the dark one. --so-form-edge is a field's edge, at least 3:1 on it. */
	.so-form {
		align-content: center;
		--so-form-edge: var(--so-color-muted);
		/* A field's fill and words, and a ticked box with its tick, for the parts the browser would draw its own way. */
		--so-form-field: var(--so-color-surface);
		--so-form-ink: var(--so-color-text);
		--so-form-tick: var(--so-color-brand);
		--so-form-on-tick: var(--so-color-on-brand);
		--so-form-error: var(--so-color-error);
		container-type: inline-size;
		padding-block: var(--so-space-section);
		padding-inline: var(--so-container-gutter);
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	.so-form:where(.so-form--tone-muted) {
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-text);
	}
	.so-form:where(.so-form--tone-inverse) {
		--so-form-edge: color-mix(in srgb, var(--so-color-on-inverse) 64%, transparent);
		--so-form-field: var(--so-color-inverse);
		--so-form-ink: var(--so-color-on-inverse);
		--so-form-tick: var(--so-color-on-inverse);
		--so-form-on-tick: var(--so-color-inverse);
		--so-form-error: var(--so-color-error-on-inverse);
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	.so-form__inner {
		--form-split: 3;
		--form-panel-split: 5;
		--form-table-split: 6;
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xl);
		max-width: var(--so-container-content);
		margin-inline: auto;
	}
	.so-form__main {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-sm);
		min-width: 0;
	}
	/* The rail's words under the rail's ink rule, as every headed band's are. */
	.so-form__intro {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		max-width: 30em;
		padding-block-start: var(--so-space-sm);
		border-block-start: 1px solid currentColor;
	}
	.so-form__eyebrow {
		margin: 0;
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
		color: var(--so-surface-ink, var(--so-color-brand));
	}
	:where(.so-form--tone-inverse) .so-form__eyebrow {
		color: var(--so-color-accent);
	}
	.so-form__heading {
		overflow-wrap: anywhere;
		margin: 0;
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-transform: var(--so-text-h2-transform);
	}
	.so-form__lead {
		margin: 0;
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-lead-weight);
		letter-spacing: var(--so-text-lead-tracking);
		color: var(--so-color-muted);
	}
	:where(.so-form--tone-inverse) .so-form__lead {
		color: color-mix(in srgb, var(--so-color-on-inverse) 74%, transparent);
	}

	/* The form: fields stacked, label above (8 px), the button after them. */
	.so-form__form {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-items: start;
		gap: var(--so-space-lg);
		max-width: 44em;
	}
	.so-form__field {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		grid-column: 1 / -1;
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}
	.so-form__label {
		max-inline-size: 100%;
		overflow-wrap: anywhere;
		padding: 0;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-h3-weight);
	}
	.so-form__control {
		/* Moved to from below, a field stops far enough under the site header to keep its label in view. */
		scroll-margin-block-start: calc(var(--so-header-offset, 0px) + 3.5rem);
		box-sizing: border-box;
		width: 100%;
		--form-control-height: 48px;
		min-height: var(--form-control-height);
		margin: 0;
		padding: var(--so-space-xs) var(--so-space-sm);
		border: 1px solid var(--so-form-edge);
		border-radius: var(--so-radius-sm);
		background-color: var(--so-color-surface);
		color: var(--so-color-text);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-small-line-height);
	}
	:where(.so-form--tone-inverse) .so-form__control {
		background-color: transparent;
		color: var(--so-color-on-inverse);
	}
	.so-form__control::placeholder {
		color: color-mix(in srgb, currentColor 66%, transparent);
	}
	.so-form__control:where([readonly]) {
		cursor: progress;
	}
	/* Focus is the theme's outline; the edge darkens to the text colour so the field reads as the one in use. */
	.so-form__control:where(:focus-visible) {
		border-color: currentColor;
	}
	/* A field to put right: a heavier edge in the error colour, and the message under it names what is wrong. */
	.so-form__control:where([aria-invalid='true']) {
		border-color: var(--so-form-error);
		box-shadow: inset 0 0 0 1px var(--so-form-error);
	}
	/* Filled in by the browser, a field keeps its own fill and ink. */
	.so-form__control:where(:autofill) {
		-webkit-text-fill-color: var(--so-form-ink);
		box-shadow: inset 0 0 0 100vmax var(--so-form-field);
	}
	/* The calendar and clock buttons in the field's own ink: the browser's follow the page's colour scheme, not the
	   field's, so they all but vanish on a dark ground. */
	.so-form__control::-webkit-calendar-picker-indicator {
		background: currentColor;
		mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M8 2v4M16 2v4M3 10h18'/%3E%3Cpath d='M3 4h18v18H3z'/%3E%3C/svg%3E") center / 1.125em no-repeat;
		forced-color-adjust: none;
		cursor: pointer;
	}
	.so-form__control:where([type='time'])::-webkit-calendar-picker-indicator {
		mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='12' cy='12' r='10'/%3E%3Cpath d='M12 6v6l4 2'/%3E%3C/svg%3E");
	}
	.so-form__error {
		margin: 0;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-h3-weight);
		color: var(--so-form-error);
	}
	.so-form__hint {
		margin: 0;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-color-muted);
	}
	/* The whole of an answer its closed dropdown cuts short, on the lines under it: the answer itself, so in the
	   field's own ink, where the hint is quiet. */
	.so-form__chosen {
		display: block;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		overflow-wrap: anywhere;
	}
	:where(.so-form--tone-inverse) .so-form__hint {
		color: color-mix(in srgb, var(--so-color-on-inverse) 74%, transparent);
	}
	/* WebKit replaces the minimum height of a native select. Give it the height of its
	   neighbours, leaving room for large type and the browser's own menu indicator. */
	.so-form__control:where(select) {
		block-size: max(var(--form-control-height), 1lh + 2 * var(--so-space-xs) + 2px);
		min-inline-size: 0;
		text-overflow: ellipsis;
	}
	.so-form__control :where(option) {
		background-color: var(--so-color-surface);
		color: var(--so-color-text);
	}
	.so-form__control:where(input) {
		min-inline-size: 0;
		text-overflow: ellipsis;
	}
	.so-form__control:where(textarea) {
		min-height: 8em;
		resize: vertical;
	}

	/* A choice or a box: the whole row is the target, at least 44 px tall. */
	.so-form__choices {
		gap: 0;
	}
	:where(.so-form__choices) > .so-form__label {
		margin-block-end: var(--so-space-xs);
	}
	/* A choice whose words wrap keeps its box level with their first line; one line is still centred in 44px. */
	.so-form__option {
		display: flex;
		align-items: flex-start;
		gap: var(--so-space-sm);
		min-height: 44px;
		padding-block: calc((44px - var(--so-text-small-size) * var(--so-text-small-line-height)) / 2);
		box-sizing: border-box;
		cursor: pointer;
	}
	.so-form__option-text {
		min-inline-size: 0;
		overflow-wrap: anywhere;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
	}
	/* Drawn in the form's own colours, so an empty box is never a white hole in a dark section. */
	.so-form__toggle {
		flex: none;
		box-sizing: border-box;
		width: 20px;
		height: 20px;
		margin: 0;
		margin-block-start: max(0px, (var(--so-text-small-size) * var(--so-text-small-line-height) - 20px) / 2);
		appearance: none;
		color: inherit;
		border: 1px solid var(--so-form-edge);
		border-radius: var(--so-radius-sm);
		background: var(--so-form-field);
		cursor: inherit;
	}
	.so-form__toggle:where([type='radio']) {
		border-radius: var(--so-radius-pill);
	}
	.so-form__toggle:where([aria-invalid='true'], [aria-invalid='true'] *) {
		border-color: var(--so-form-error);
	}
	.so-form__toggle:where(:checked) {
		border-color: var(--so-form-tick);
		background: var(--so-form-tick);
	}
	.so-form__toggle:where([type='checkbox']:checked)::before {
		content: '';
		display: block;
		height: 100%;
		background: var(--so-form-on-tick);
		mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3.75 8.25 6.75 11.25 12.25 5'/%3E%3C/svg%3E") center / contain no-repeat;
	}
	/* The chosen radio button: a dot in the middle. */
	.so-form__toggle:where([type='radio']:checked) {
		background: radial-gradient(circle, var(--so-form-on-tick) 0 28%, var(--so-form-tick) 32%);
	}
	@media (forced-colors: active) {
		.so-form__toggle {
			appearance: auto;
		}
		.so-form__toggle:where([type='checkbox']:checked)::before {
			content: none;
		}
	}

	.so-form__actions {
		grid-column: 1 / -1;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--so-space-sm);
	}
	/* A file field's own button: an outlined sans button in the field's ink, not the browser's grey one. */
	.so-form__control::file-selector-button {
		margin-inline-end: var(--so-space-sm);
		padding: var(--so-space-xs) var(--so-space-sm);
		border: 1px solid var(--so-form-edge);
		border-radius: var(--so-radius-sm);
		background: transparent;
		color: inherit;
		font-family: var(--so-text-button-family);
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-button-weight);
		line-height: var(--so-text-button-line-height);
		cursor: pointer;
	}
	.so-form__send {
		max-inline-size: 100%;
		min-height: 48px;
		white-space: normal;
		text-wrap: balance;
		overflow-wrap: anywhere;
	}
	/*
	 * A button that cannot send yet says so on any theme's site, not only on Octavo's: no fill, the dashed edge the
	 * unready fields have, its label a step quieter, and no hover, since no click lands.
	 */
	.so-form__send:where(:disabled) {
		--so-btn-bg-hover: transparent;
		cursor: default;
		background: transparent;
		color: color-mix(in srgb, currentColor 78%, transparent);
		border-style: dashed;
		border-color: color-mix(in srgb, currentColor 64%, transparent);
	}
	/* The notice above the button: small and muted. */
	:where(.so-form__form) :global(.so-form__privacy) {
		grid-column: 1 / -1;
		max-width: 32em;
		margin: 0;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-color-muted);
	}
	:where(.so-form--tone-inverse .so-form__form) :global(.so-form__privacy) {
		color: color-mix(in srgb, var(--so-color-on-inverse) 74%, transparent);
	}

	/*
	 * What the form says of its own progress: a plain line under the form, marked by a rule as well as by its words. A
	 * form that cannot send yet gives its fields a dashed edge, so nothing looks ready to type into, as the signup does.
	 */
	:where(.so-form__main:has(.so-form__status--setup:not(:empty))) .so-form__control {
		border-style: dashed;
		background-color: transparent;
	}
	:where(.so-form__main:has(.so-form__status--setup:not(:empty))) .so-form__toggle {
		border-style: dashed;
	}
	.so-form__messages {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		max-width: 44em;
	}
	/* Empty, a region (or one of its lines) takes no room, but stays in the page to announce what it is given. */
	.so-form__status:where(:empty),
	.so-form__messages:where(:not(:has(> :not(:empty)))) {
		position: absolute;
		inline-size: 1px;
		block-size: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.so-form__status {
		margin: 0;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
	}
	.so-form__status:where(:not(:empty, .so-form__status--setup)) {
		padding-inline-start: var(--so-space-sm);
		border-inline-start: 2px solid currentColor;
	}
	/* Why the form cannot send yet: a small line by the button, as quiet as the form's other small print. */
	.so-form__status:where(.so-form__status--setup) {
		color: color-mix(in srgb, currentColor 74%, transparent);
	}
	.so-form__status:where(.so-form__status--error) {
		color: var(--so-form-error);
		font-weight: var(--so-text-h3-weight);
	}
	.so-form__status:where(.so-form__status--sent) {
		font-weight: var(--so-text-h3-weight);
	}

	/*
	 * The section grid every headed band shares, from a section 56 rem wide inside its gutters: the site's columns and
	 * gutter, the heading in the rail (a quarter of the columns) and the form from the next column line, the seam the
	 * story lists, text, questions and the ways to get in touch start on too. The form's first line sits level with the
	 * kicker under the rail's rule.
	 */
	@container (min-width: 56rem) {
		.so-form__inner:where(.so-form__inner--rail:not(:is(.so-form--layout-letter, .so-form--layout-table, .so-form--layout-question) *)) {
			--form-columns: max(2, var(--so-grid-columns));
			--form-rail: round(max(1, min(var(--form-columns) - 1, var(--form-columns) * var(--form-split) / 12)), 1);
			display: grid;
			grid-template-columns: repeat(var(--form-columns), minmax(0, 1fr));
			column-gap: var(--so-grid-gutter);
			align-items: start;
		}
		.so-form__intro {
			max-width: none;
			grid-column: 1 / span var(--form-rail);
		}
		.so-form__main {
			grid-column: calc(var(--form-rail) + 1) / -1;
		}
		:where(.so-form__inner--rail) > .so-form__main {
			padding-block-start: calc(var(--so-space-sm) + 1px);
		}
	}
	/*
	 * Short answers pair up two to a row; a long answer, a choice or a file takes the whole width. A pair's boxes sit on
	 * one line, so a label that wraps lifts itself rather than dropping its box below its neighbour's.
	 */
	@container (min-width: 34rem) {
		.so-form__form {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.so-form__field:where(:has(> input:not([type='file']))) {
			grid-column: auto;
			align-self: stretch;
			justify-content: flex-end;
		}
	}

	/*
	 * Cover ink: the heading and its line on a field that runs off the page's start edge and the section's whole height,
	 * the form on the section's own ground beside it. The field has a share of its own, five twelfths to begin with.
	 */
	.so-form:where(.so-form--ink-first) {
		--form-field: var(--so-color-cover, var(--so-color-brand));
		--form-on-field: var(--so-color-on-cover, var(--so-color-on-brand));
	}
	.so-form:where(.so-form--ink-second) {
		--form-field: var(--so-color-cover-2, var(--so-color-inverse));
		--form-on-field: var(--so-color-on-cover-2, var(--so-color-on-inverse));
	}
	.so-form:where(.so-form--ink-third) {
		--form-field: var(--so-color-cover-3, var(--so-color-accent));
		--form-on-field: var(--so-color-on-cover-3, var(--so-color-inverse));
	}
	.so-form:where(.so-form--layout-split) {
		padding-block: 0;
	}
	.so-form__inner:where(.so-form--layout-split .so-form__inner) {
		gap: 0;
	}
	:where(.so-form--layout-split) .so-form__intro {
		max-width: none;
		margin-inline: calc(-1 * var(--so-container-gutter));
		padding: var(--so-space-xl) var(--so-container-gutter);
		border-block-start: 0;
		background-color: var(--form-field);
		color: var(--form-on-field);
		--so-surface-ink: var(--form-on-field);
		--so-surface-ink-text: var(--form-field);
		--so-surface-ink-hover: color-mix(in srgb, var(--form-on-field) 86%, var(--form-field));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 64%, transparent);
	}
	:where(.so-form--layout-split) :is(.so-form__eyebrow, .so-form__lead) {
		color: inherit;
	}
	:where(.so-form--layout-split) .so-form__heading {
		font-family: var(--so-text-display-family);
		font-size: min(calc(var(--so-text-display-size) * 1.1), 12cqi);
		line-height: var(--so-text-display-line-height);
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
		text-transform: var(--so-text-display-transform);
		text-wrap: balance;
	}
	:where(.so-form--layout-split) .so-form__lead {
		max-width: 26em;
	}
	:where(.so-form--layout-split) .so-form__main {
		padding-block: var(--so-space-xl) var(--so-space-section);
	}
	/* The form has half the page to itself, so its fields are filled, with a firm edge and labels at the reading size. */
	.so-form:where(.so-form--layout-split) {
		--so-form-edge: color-mix(in srgb, currentColor 82%, transparent);
	}
	:where(.so-form--layout-split) .so-form__label {
		font-size: var(--so-text-body-size);
	}
	.so-form__control:where(.so-form--layout-split .so-form__control) {
		--form-control-height: 56px;
		border-style: solid;
		background-color: var(--so-form-field);
	}
	.so-form__control:where(.so-form--layout-split textarea) {
		min-height: 11em;
	}
	@container (min-width: 56rem) {
		.so-form__inner:where(.so-form--layout-split .so-form__inner--rail) {
			--form-columns: max(2, var(--so-grid-columns));
			--form-rail: round(max(1, min(var(--form-columns) - 1, var(--form-columns) * var(--form-panel-split) / 12)), 1);
			--form-bleed: calc(var(--so-container-gutter) + max(0px, (100cqi - var(--so-container-content)) / 2));
			align-items: stretch;
			min-block-size: min(46rem, 100svh - 5rem);
		}
		:where(.so-form--layout-split) .so-form__intro {
			justify-content: flex-end;
			margin-inline: calc(-1 * var(--form-bleed)) 0;
			padding-block: var(--so-space-2xl);
			padding-inline: var(--form-bleed) var(--so-space-xl);
		}
		:where(.so-form--layout-split .so-form__inner--rail) .so-form__main {
			justify-content: center;
			padding-block: var(--so-space-2xl);
			padding-inline-start: var(--so-space-xl);
		}
	}

	/*
	 * Letter: a sheet of writing paper on the section's ground, a second sheet askew under it. The heading is the
	 * salutation, and the fields have no boxes: each is a line to write on, and the long answer a ruled page.
	 */
	.so-form:where(.so-form--desk-muted) {
		background-color: var(--so-color-surface-alt);
	}
	.so-form:where(.so-form--desk-inverse) {
		background-color: var(--so-color-inverse);
	}
	.so-form__inner:where(.so-form--layout-letter .so-form__inner) {
		position: relative;
		isolation: isolate;
		display: flex;
		gap: var(--so-space-lg);
		max-width: 54rem;
		padding: clamp(var(--so-space-lg), 7cqi, 5rem) clamp(var(--so-space-sm), 8cqi, 6rem);
		background-color: var(--so-color-surface);
		color: var(--so-color-text);
	}
	.so-form__inner:where(.so-form--layout-letter .so-form__inner)::before {
		content: '';
		position: absolute;
		--letter-edge: min(var(--so-space-sm), var(--so-container-gutter));
		inset: calc(-1 * var(--letter-edge));
		z-index: -1;
		background-color: var(--so-color-cover, var(--so-color-accent));
		/* Limit the turn by the gutter, independent of the sheet's height. */
		--turn: calc(2 * var(--letter-edge));
		clip-path: polygon(0 var(--turn), calc(100% - var(--turn)) 0, 100% calc(100% - var(--turn)), var(--turn) 100%);
	}
	.so-form__inner:where(.so-form--layout-letter .so-form__inner)::after {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -1;
		background-color: inherit;
	}
	:where(.so-form--layout-letter) .so-form__intro {
		max-width: none;
		padding-block-start: 0;
		border-block-start: 0;
	}
	:where(.so-form--layout-letter) .so-form__heading {
		font-family: var(--so-text-display-family);
		font-size: min(calc(var(--so-text-display-size) * 1.35), 13cqi);
		line-height: var(--so-text-display-line-height);
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
		text-transform: var(--so-text-display-transform);
		text-wrap: balance;
	}
	:where(.so-form--long-letter) .so-form__heading {
		font-size: clamp(var(--so-text-h2-size), 9.5cqi, var(--so-text-display-size));
	}
	.so-form__main:where(.so-form--layout-letter .so-form__main) {
		gap: var(--so-space-sm);
		padding-block-start: 0;
	}
	:where(.so-form--layout-letter) :is(.so-form__form, .so-form__messages) {
		max-width: none;
	}
	.so-form__control:where(.so-form--layout-letter .so-form__control) {
		--form-line: round(calc(var(--so-text-lead-size) * 1.9), 1px);
		padding-inline: 0;
		border-width: 0 0 1px;
		border-radius: 0;
		background-color: transparent;
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-lead-size);
	}
	.so-form__control:where(.so-form--layout-letter textarea) {
		min-height: calc(var(--form-line) * 7);
		padding-block: 0;
		border: 0;
		background-image: repeating-linear-gradient(transparent 0 calc(var(--form-line) - 1px), var(--so-form-edge) calc(var(--form-line) - 1px) var(--form-line));
		background-attachment: local;
		line-height: var(--form-line);
	}

	/*
	 * Across the table: the heading and the picture above the table's far edge, the table itself the page's whole width
	 * in cover ink, and the form laid on it. The picture's foot is the edge, so it never floats.
	 */
	.so-form:where(.so-form--layout-table) {
		padding-block: 0;
	}
	.so-form__inner:where(.so-form--layout-table .so-form__inner) {
		--form-bleed: calc(var(--so-container-gutter) + max(0px, (100cqi - var(--so-container-content)) / 2));
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0;
	}
	:where(.so-form--layout-table) .so-form__intro {
		max-width: none;
		padding-block: var(--so-space-xl) var(--so-space-lg);
		border-block-start: 0;
	}
	:where(.so-form--layout-table) .so-form__heading {
		font-family: var(--so-text-display-family);
		font-size: min(calc(var(--so-text-display-size) * 1.25), 12cqi);
		line-height: 0.98;
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
		text-transform: var(--so-text-display-transform);
		text-wrap: balance;
	}
	:where(.so-form--layout-table) .so-form__lead {
		max-width: 24em;
	}
	.so-form__picture-side {
		display: grid;
		min-width: 0;
	}
	.so-form__picture {
		--form-picture: 100;
		--form-reach: 100;
		align-self: end;
		justify-self: center;
		width: calc(100% * var(--form-picture) / 100);
		max-width: 30rem;
	}
	:where(.so-form__picture) :global(.so-form__cut-out) {
		display: block;
		width: 100%;
		height: auto;
		max-block-size: min(55svh, 30rem);
		object-fit: contain;
		object-position: bottom;
	}
	.so-form__main:where(.so-form--layout-table .so-form__main) {
		--so-form-edge: color-mix(in srgb, var(--form-on-field) 82%, transparent);
		--so-form-error: var(--form-on-field);
		--so-surface-quiet: 100%;
		--so-form-field: var(--form-field);
		--so-form-tick: var(--form-on-field);
		--so-form-on-tick: var(--form-field);
		--so-form-ink: var(--form-on-field);
		--so-surface-ink: var(--form-on-field);
		--so-surface-ink-text: var(--form-field);
		--so-surface-ink-hover: color-mix(in srgb, var(--form-on-field) 86%, var(--form-field));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 64%, transparent);
		grid-column: 1 / -1;
		margin-inline: calc(-1 * var(--form-bleed));
		padding: var(--so-space-lg) var(--form-bleed) var(--so-space-2xl);
		background-color: var(--form-field);
		color: var(--form-on-field);
	}
	:where(.so-form--layout-table) .so-form__form {
		max-width: none;
	}
	/* The form is printed on the chosen cover ink. Its small print and checks need the same
	   contrast as the field labels, including on light inks. */
	:where(.so-form--layout-table) :is(.so-form__hint, .so-form__status--setup, .so-form__send:where(:disabled)),
	:where(.so-form--layout-table .so-form__form) :global(.so-form__privacy),
	:where(.so-form--layout-table) .so-form__control::placeholder {
		color: var(--form-on-field);
	}
	:where(.so-form--layout-table) .so-form__label {
		font-size: var(--so-text-body-size);
	}
	.so-form__control:where(.so-form--layout-table .so-form__control) {
		--form-control-height: 56px;
		background-color: transparent;
		color: inherit;
	}
	@container (min-width: 56rem) {
		.so-form__inner:where(.so-form--layout-table .so-form__inner--rail.so-form__inner--picture) {
			grid-template-columns: calc((100% - var(--so-space-xl)) * var(--form-table-split) / 12) minmax(0, 1fr);
			column-gap: var(--so-space-xl);
		}
		.so-form__intro:where(.so-form--layout-table .so-form__intro) {
			grid-column: 1;
			align-self: center;
			padding-block: var(--so-space-lg);
		}
		.so-form__picture {
			max-width: 38rem;
			margin-block-start: var(--so-space-lg);
		}
		.so-form__main:where(.so-form--layout-table .so-form__main) {
			grid-column: 1 / -1;
			padding-block-start: var(--so-space-lg);
		}
	}

	/*
	 * A question to answer: the question across the page, a long thin picture lying under it and off the page's end, and
	 * the first field, large, on the line the picture points at.
	 */
	.so-form__inner:where(.so-form--layout-question .so-form__inner) {
		display: flex;
		flex-direction: column;
		gap: 0;
	}
	.so-form__intro:where(.so-form--layout-question .so-form__intro) {
		max-width: none;
		padding-block-start: 0;
		border-block-start: 0;
	}
	.so-form__heading:where(.so-form--layout-question .so-form__heading) {
		font-family: var(--so-text-display-family);
		font-size: min(calc(var(--so-text-display-size) * 1.7), 14cqi);
		line-height: 0.94;
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
		text-transform: var(--so-text-display-transform);
		text-wrap: balance;
	}
	.so-form__lead:where(.so-form--layout-question .so-form__lead) {
		max-width: 30em;
	}
	.so-form:where(.so-form--layout-question) {
		overflow-x: clip;
	}
	/* To the page's end; on a phone it keeps its thickness and is cut by the edge. */
	.so-form__picture:where(.so-form--layout-question .so-form__picture) {
		--form-room: calc(100cqi + var(--so-container-gutter) - max(0px, (100cqi - var(--so-container-content)) / 2));
		align-self: start;
		width: max(calc(var(--form-room) * var(--form-reach) / 100), 44rem);
		max-width: none;
		margin-block: var(--so-space-lg) var(--so-space-sm);
		margin-inline-start: calc(var(--form-room) * (100 - var(--form-reach)) / 100);
	}
	/* A pencil still runs off the page. A taller drawing fits at the start of the line
	   so a phone cannot end up showing only a blank corner of the illustration. */
	:where(.so-form--layout-question .so-form__picture:not(.so-form__picture--whole)) :global(.so-form__cut-out) {
		max-block-size: min(42cqi, 42svh, 24rem);
		object-position: left bottom;
	}
	:where(.so-form--layout-question .so-form__picture:not(.so-form__picture--whole):dir(rtl)) :global(.so-form__cut-out) {
		object-position: right bottom;
	}
	:where(.so-form--layout-question) .so-form__picture:where(.so-form__picture--whole) {
		width: min(100%, var(--form-room));
		margin-inline-start: 0;
		align-self: center;
	}
	.so-form__main:where(.so-form--layout-question .so-form__main) {
		padding-block-start: 0;
	}
	:where(.so-form--layout-question .so-form__intro) + .so-form__main {
		margin-block-start: var(--so-space-lg);
	}
	:where(.so-form--layout-question) :is(.so-form__form, .so-form__messages) {
		max-width: none;
	}
	.so-form__control:where(.so-form--layout-question .so-form__control) {
		padding-inline: 0;
		border-width: 0 0 2px;
		border-radius: 0;
		background-color: transparent;
		color: inherit;
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-lead-size);
	}
	.so-form__control:where(.so-form--layout-question textarea) {
		min-height: 3.6em;
		font-size: max(var(--so-text-lead-size), var(--so-text-h2-size));
		line-height: 1.2;
	}
</style>
