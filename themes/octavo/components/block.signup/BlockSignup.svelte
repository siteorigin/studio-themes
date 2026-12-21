<script>
	/**
	 * Signup form, Octavo's way. The move: one wide control row treated as a single object. The email field and the
	 * Subscribe button are one shape on one baseline (stacking on a phone), with the privacy notice set under it. On a
	 * wide section the kicker and heading hang in the page's start rail under its ink rule, and the promise, the notice and
	 * the row start on the seam every headed band shares. It is a panel of its own (the soft or dark tones filling it,
	 * never a card) or sits on its section's ground, the section carrying the tone. Two frames are paper things: an index
	 * card on its pile, the kicker on its tab, and a coupon with a dashed edge to cut along. Any further fields the contract allows
	 * stack above the button instead, and the row becomes an ordinary form.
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
	import { tick } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { has } from '../runtime/util.js';
	import { fill, visitorText } from '../runtime/visitor-text.js';
	import { siteAddress } from '../runtime/site-address.js';
	import SoRichText from '../runtime/RichText.svelte';
	import SoTurnstile from '../runtime/Turnstile.svelte';

	let {
		eyebrow = '',
		heading = 'Useful on Fridays',
		headingLevel = 'h3',
		lead = 'One short email each Friday: three things worth knowing about everyday design and places, and a link to the archive. Nothing else is sent.',
		provider = 'endpoint',
		endpoint = '',
		accessKey = '',
		turnstileSiteKey = '',
		formName = 'newsletter',
		fields,
		submitLabel = 'Subscribe',
		successMessage = '',
		errorMessage = '',
		privacyNotice = [{ type: 'p', spans: [{ text: 'Your address is used only to send this newsletter, and every email has a link to unsubscribe.' }] }],
		redirect = null,
		variant_tone = 'default',
		variant_frame = 'panel',
		so_editing,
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
	$effect(() => {
		live = true;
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
	// One short answer and the button make a single control row; any more, or a long answer, stacks as an ordinary form.
	const oneRow = $derived.by(() => {
		const shown = (fields ?? []).filter((field) => !isHidden(field));
		return buttonLabel.length <= 24 && shown.length === 1 && !['textarea', 'choice', 'checkboxes', 'select', 'file', 'checkbox'].includes(shown[0].type);
	});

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
		>
			<!-- Empty, so a required question is not answered until a choice is picked; picked again, an optional one is cleared. -->
			<option value="">{has(field.placeholder) ? field.placeholder : text().formChoose}</option>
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
			spellcheck={VERBATIM.includes(field.type) ? 'false' : undefined}
			autocapitalize={VERBATIM.includes(field.type) ? 'none' : undefined}
			placeholder={field.placeholder || undefined}
			oninput={(event) => edited(i, event)}
			onblur={VERBATIM.includes(field.type) ? (event) => trimmed(i, event) : undefined}
		/>
	{/if}
{/snippet}

{#if has(fields) || connected || has(heading) || has(eyebrow) || has(lead) || so_editing}
	<div class={['so-form', variant_frame === 'card' ? 'so-form--tone-default' : `so-form--tone-${variant_tone}`, `so-form--frame-${variant_frame}`, (variant_frame === 'poster' || variant_frame === 'coupon') && 'so-form--frame-band', so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
		{#if variant_frame === 'card' && has(eyebrow)}
			<p data-so-text={so_text?.('eyebrow')} class={['so-form__eyebrow', 'so-form__tab', so_o?.eyebrow]}>{eyebrow}</p>
		{/if}
		<div class={['so-form__inner', so_o?.inner]}>
			{#if has(heading) || (variant_frame !== 'card' && has(eyebrow))}
				<div class={['so-form__intro', variant_frame === 'coupon' ? so_o?.couponIntro : so_o?.intro]}>
					{#if variant_frame !== 'card' && has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['so-form__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
					<!-- The heading names the form at each supported outline level. -->
					{#if has(heading)}
						{#if headingLevel === 'h1'}<h1 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h1>
						{:else if headingLevel === 'h2'}<h2 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h2>
						{:else if headingLevel === 'h4'}<h4 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h4>
						{:else if headingLevel === 'h5'}<h5 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h5>
						{:else if headingLevel === 'h6'}<h6 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h6>
						{:else}<h3 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h3>
						{/if}
					{/if}
				</div>
			{/if}
			<!-- The well: the promise, the form and its notices, one column beside the rail. -->
			<div class={['so-form__well', so_o?.body]}>
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['so-form__lead', so_o?.lead]}>{lead}</p>{/if}
				<form
					class={['so-form__form', oneRow && 'so-form__form--row', so_o?.form]}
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
					{#if siteKey}<SoTurnstile bind:this={check} {siteKey} />{/if}
					<!-- While a message sends the button keeps its focus and says so; it cannot send again until the reply. -->
					<div class="so-form__actions">
						<button class={['so-btn', 'so-btn--primary', 'so-form__send', so_o?.submit]} type="submit" disabled={!ready || unchecked} aria-disabled={status === 'sending' ? 'true' : undefined}>
							{status === 'sending' ? text().formSending : buttonLabel}
						</button>
					</div>
					<!-- Why the form cannot send yet, directly under the button it explains; the form names it as its description. A form
					     in this state is never busy, so the line is announced from here. -->
					<p class={['so-form__status', 'so-form__status--setup']} id={uid + '-status'} role="status">{ready ? '' : notice}</p>
					<!-- Under the button, where it is read as the visitor decides to press it. -->
					{#if has(privacyNotice)}<SoRichText data-so-text={so_text?.('privacyNotice')} value={privacyNotice} class={['so-form__privacy', so_o?.privacy]} />{/if}
				</form>
				<!-- Live regions stay in the page, outside the busy form, so their changes are announced; empty, they take no room.
				     How sending went is said after the form, where the reader finishes. -->
				<div class="so-form__messages">
					<p class={['so-form__status', `so-form__status--${noticeKind}`]} role="status">{ready ? notice : ''}</p>
					<p class="so-form__status so-form__status--error" role="alert">{#if status === 'error'}{has(errorMessage) ? errorMessage : text().formFailed}{/if}</p>
				</div>
			</div>
		</div>
	</div>
{:else if so_id}
	<span id={so_id}></span>
{/if}

<style>
	/*
	 * A panel of its own: the page's ground, its heading under the rail's ink rule; the soft and dark tones fill it
	 * instead, so it never becomes a card. On the section's ground (the frame a kit's signup band uses) it paints
	 * nothing and adds no room: the section around it carries the tone across the page, so the signup sits on the same
	 * grid as every other band. --so-form-edge is the colour of a field's edge, at least 3:1 against the ground under it.
	 */
	.so-form {
		--so-form-edge: var(--so-color-muted);
		/* A field's fill and words, and a ticked box with its tick, for the parts the browser would draw its own way. */
		--so-form-field: var(--so-color-surface);
		--so-form-ink: var(--so-color-text);
		--so-form-tick: var(--so-color-brand);
		--so-form-on-tick: var(--so-color-on-brand);
		--so-form-error: var(--so-color-error);
		container: so-signup / inline-size;
		align-content: center;
		padding-block: var(--so-space-lg);
		padding-inline: 0;
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	.so-form:where(.so-form--tone-muted) {
		--so-form-edge: var(--so-color-muted);
		border-block-start: 0;
		padding-block: var(--so-space-xl);
		padding-inline: var(--so-space-xl);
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
		border-block-start: 0;
		padding-block: var(--so-space-xl);
		padding-inline: var(--so-space-xl);
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	/*
	 * On its section's ground the signup takes that ground's colours, whatever its own tone says, so a section changed to
	 * dark (or back) in the Inspector never leaves dark words on it: it inherits the section's ink and the colours dark
	 * and brand grounds set for what is drawn on them (which a form otherwise resets), and its fields' edges come from
	 * that ink. The rules that follow the tones' own (below) finish the job for each part.
	 */
	.so-form:where(.so-form--frame-band) {
		--so-surface-ink: inherit;
		--so-surface-ink-text: inherit;
		--so-surface-ink-hover: inherit;
		--so-surface-ink-secondary: inherit;
		--so-surface-ink-secondary-edge: inherit;
		--so-table-pin-fill: inherit;
		--so-form-edge: color-mix(in srgb, currentColor 64%, transparent);
		--so-form-field: var(--so-surface-ink-text, var(--so-color-surface));
		--so-form-ink: var(--so-surface-ink, var(--so-color-text));
		--so-form-tick: var(--so-surface-ink, var(--so-color-brand));
		--so-form-on-tick: var(--so-surface-ink-text, var(--so-color-on-brand));
		--so-form-error: var(--so-surface-ink, var(--so-color-error));
		padding: 0;
		background-color: transparent;
		color: inherit;
	}
	.so-form__inner {
		--signup-split: 3;
		--coupon-split: 6;
		display: flex;
		flex-direction: column;
		gap: var(--so-space-sm);
	}
	/* The kicker and heading under the rail's ink rule, as every headed band's are. */
	/* Stacked, the rule runs the band's full width, as every stacked band's does; the words keep their measure. */
	.so-form__intro {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		padding-block-start: var(--so-space-sm);
		border-block-start: 1px solid currentColor;
	}
	:where(.so-form__intro) > * {
		max-width: 34em;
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
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
		text-transform: var(--so-text-h3-transform);
	}
	/* On its section's ground the heading names a band of the page, so it takes the size every band's rail heading has. */
	:where(.so-form--frame-band) .so-form__heading {
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-transform: var(--so-text-h2-transform);
		text-wrap: balance;
	}
	.so-form__well {
		container: so-signup-body / inline-size;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--so-space-sm);
		min-inline-size: 0;
	}
	.so-form__well > * {
		inline-size: 100%;
	}
	.so-form__lead {
		max-width: 34em;
		margin: 0;
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-lead-weight);
		letter-spacing: var(--so-text-lead-tracking);
		color: var(--so-color-muted);
	}
	:where(.so-form--tone-inverse) .so-form__lead {
		color: var(--so-color-on-inverse);
	}

	/* The form: fields stacked, label above (8 px), the button after them. */
	.so-form__form {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--so-space-lg);
		max-width: 34em;
	}
	/* Stacked on a narrow signup, the one field and its button stay close, one control group, not two steps. */
	.so-form__form:where(.so-form__form--row) {
		gap: var(--so-space-sm);
	}
	.so-form__field {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		align-self: stretch;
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
		color: color-mix(in srgb, currentColor var(--so-surface-quiet, 66%), transparent);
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
	:where(.so-form--tone-inverse) .so-form__hint {
		color: var(--so-color-on-inverse);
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
		background: transparent;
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
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--so-space-sm);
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
		color: color-mix(in srgb, currentColor var(--so-surface-quiet, 78%), transparent);
		border-style: dashed;
		border-color: color-mix(in srgb, currentColor 64%, transparent);
	}
	/* The notice under the button: small, muted, its links underlined like prose. */
	:where(.so-form__form) :global(.so-form__privacy) {
		max-width: 32em;
		margin: 0;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-color-muted);
	}
	:where(.so-form--tone-inverse .so-form__form) :global(.so-form__privacy) {
		color: var(--so-color-on-inverse);
	}

	/* What the form says of its own progress: a plain line under it, marked by a rule as well as by its words. */
	.so-form__messages {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		max-width: 34em;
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
		color: color-mix(in srgb, currentColor var(--so-surface-quiet, 74%), transparent);
	}
	.so-form__status:where(.so-form__status--error) {
		color: var(--so-form-error);
		font-weight: var(--so-text-h3-weight);
	}
	.so-form__status:where(.so-form__status--sent) {
		font-weight: var(--so-text-h3-weight);
	}

	/*
	 * One field and the button: a single control row. The field's label, its control and its messages join the form's
	 * grid (display: contents), so the control and the button sit side by side on one baseline and share an edge.
	 */
	@container so-signup-body (min-width: 30rem) {
		.so-form__form:where(.so-form__form--row) {
			display: grid;
			grid-template-columns: minmax(14rem, 1fr) auto;
			align-items: stretch;
			gap: var(--so-space-xs) 0;
			max-width: 36em;
		}
		:where(.so-form__form--row) > .so-form__field {
			display: contents;
		}
		:where(.so-form__form--row) .so-form__label {
			grid-column: 1 / -1;
			grid-row: 1;
		}
		/* The field and the button share one edge: the button's. A field in use or to put right shows its own again. */
		:where(.so-form__form--row) .so-form__control {
			grid-column: 1;
			grid-row: 2;
			border-inline-end-width: 0;
			border-start-end-radius: 0;
			border-end-end-radius: 0;
		}
		:where(.so-form__form--row) .so-form__control:where(:focus-visible, [aria-invalid='true']) {
			border-inline-end-width: 1px;
		}
		:where(.so-form__form--row) .so-form__control:where(:focus-visible) {
			position: relative;
			z-index: 1;
		}
		:where(.so-form__form--row) .so-form__error,
		:where(.so-form__form--row) .so-form__hint {
			grid-column: 1 / -1;
			grid-row: 3;
		}
		:where(.so-form__form--row .so-form__hint) + .so-form__error {
			grid-row: 4;
		}
		:where(.so-form__form--row) > .so-form__actions {
			grid-column: 2;
			grid-row: 2;
			align-items: stretch;
		}
		:where(.so-form__form--row) .so-form__send {
			border-radius: var(--so-radius-sm);
			border-start-start-radius: 0;
			border-end-start-radius: 0;
		}
		:where(.so-form__form--row) > .so-form__status {
			grid-column: 1 / -1;
		}
		:where(.so-form__form--row) > :global(.so-form__privacy) {
			grid-column: 1 / -1;
			margin-block-start: var(--so-space-xs);
		}
	}

	/*
	 * A form that cannot send yet (no service connected) says so by its button, and its fields take a dashed edge, so
	 * nothing looks ready to type into before the reader gets there.
	 */
	:where(.so-form__inner:has(.so-form__status--setup:not(:empty))) .so-form__control {
		border-style: dashed;
		background-color: transparent;
	}
	:where(.so-form__inner:has(.so-form__status--setup:not(:empty))) .so-form__toggle {
		border-style: dashed;
	}

	/* On the section's ground: each part in the section's ink, the accents in what that ground draws with. */
	:where(.so-form--frame-band) .so-form__eyebrow {
		color: var(--so-surface-ink, var(--so-color-brand));
	}
	/*
	 * The lead, hints and privacy note a step quieter than the section's ink, as muted text is on every ground; a
	 * section on a red that leaves little room for that says how quiet they may go (--so-surface-quiet).
	 */
	:where(.so-form--frame-band) :is(.so-form__lead, .so-form__hint) {
		color: color-mix(in srgb, currentColor var(--so-surface-quiet, 74%), transparent);
	}
	:where(.so-form--frame-band .so-form__form) :global(.so-form__privacy) {
		color: color-mix(in srgb, currentColor var(--so-surface-quiet, 74%), transparent);
	}
	:where(.so-form--frame-band) .so-form__control {
		background-color: transparent;
		color: inherit;
	}

	/*
	 * The section grid every headed band shares, from a signup 56 rem wide: the site's columns and gutter, the kicker and
	 * heading in the rail (a quarter of the columns by default) and the promise and the form from the next column line,
	 * the seam the story lists, text, questions and schedules start on too. The first line of the column sits level with
	 * the kicker under the rail's rule.
	 */
	@container so-signup (min-width: 56rem) {
		.so-form__inner:where(:has(> .so-form__intro)) {
			--signup-columns: max(2, var(--so-grid-columns));
			--signup-rail: round(max(1, min(var(--signup-columns) - 1, var(--signup-columns) * var(--signup-split) / 12)), 1);
			display: grid;
			grid-template-columns: repeat(var(--signup-columns), minmax(0, 1fr));
			column-gap: var(--so-grid-gutter);
			row-gap: var(--so-space-sm);
			align-items: start;
		}
		:where(.so-form__inner) > .so-form__intro {
			grid-column: 1 / span var(--signup-rail);
		}
		:where(.so-form__inner:has(> .so-form__intro)) > .so-form__well {
			grid-column: calc(var(--signup-rail) + 1) / -1;
			padding-block-start: calc(var(--so-space-sm) + 1px);
		}
	}

	/* Large: the heading at the display size across the section, then the promise and one tall control row under it. */
	.so-form__intro:where(.so-form--frame-poster .so-form__intro) {
		padding-block-start: 0;
		border-block-start: 0;
	}
	:where(.so-form--frame-poster .so-form__intro) > * {
		max-width: none;
	}
	:where(.so-form--frame-poster) .so-form__heading {
		font-family: var(--so-text-display-family);
		font-size: clamp(var(--so-text-h3-size), 12cqi, calc(var(--so-text-display-size) * 1.5));
		line-height: var(--so-text-display-line-height);
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
		text-transform: var(--so-text-display-transform);
		text-wrap: balance;
	}
	:where(.so-form--frame-poster) .so-form__lead {
		color: inherit;
	}
	:where(.so-form--frame-poster) :is(.so-form__control, .so-form__send) {
		min-height: 60px;
	}
	:where(.so-form--frame-poster) .so-form__form {
		max-width: 42em;
	}
	@container so-signup (min-width: 56rem) {
		.so-form__inner:where(.so-form--frame-poster .so-form__inner) {
			row-gap: var(--so-space-lg);
		}
		:where(.so-form--frame-poster .so-form__inner) > .so-form__intro {
			grid-column: 1 / -1;
		}
		/* The promise and the form start on the seam the rest of the page keeps. */
		:where(.so-form--frame-poster .so-form__inner:has(> .so-form__intro)) > .so-form__well {
			padding-block-start: 0;
		}
	}
	/* An index card: the front one of a pile, straight, its kicker on the tab and a red line under its heading. */
	.so-form:where(.so-form--frame-card) {
		position: relative;
		isolation: isolate;
		box-sizing: border-box;
		width: 100%;
		max-width: 64rem;
		margin-inline: auto;
		--sheet-edge: var(--so-space-xs);
		--so-surface-quiet: 78%;
		padding: var(--so-space-lg) var(--sheet-edge);
		background-color: transparent;
		color: var(--so-color-text);
	}
	/* Keep the edges of the turned sheets within a fixed margin. A tall form must not send
	   their corners into a neighbouring column or widen the page. */
	.so-form__inner:where(.so-form--frame-card .so-form__inner)::before,
	.so-form__inner:where(.so-form--frame-card .so-form__inner)::after {
		--turn: calc(2 * var(--sheet-edge));
		content: '';
		position: absolute;
		z-index: -1;
		inset: calc(-1 * var(--sheet-edge));
		background-color: color-mix(in srgb, var(--so-color-surface) 84%, var(--so-color-text));
		clip-path: polygon(var(--turn) 0, 100% var(--turn), calc(100% - var(--turn)) 100%, 0 calc(100% - var(--turn)));
	}
	.so-form__inner:where(.so-form--frame-card .so-form__inner)::after {
		background-color: color-mix(in srgb, var(--so-color-surface) 92%, var(--so-color-text));
		scale: -1 1;
	}
	.so-form__inner:where(.so-form--frame-card .so-form__inner) {
		position: relative;
		gap: var(--so-space-lg);
		padding: var(--so-space-lg) clamp(var(--so-space-sm), 5cqi, var(--so-space-2xl)) var(--so-space-xl);
		background-color: var(--so-color-surface);
	}
	.so-form__intro:where(.so-form--frame-card .so-form__intro) {
		margin-inline: calc(-1 * clamp(var(--so-space-sm), 5cqi, var(--so-space-2xl)));
		padding: 0 clamp(var(--so-space-sm), 5cqi, var(--so-space-2xl)) var(--so-space-sm);
		border-block-start: 0;
		border-block-end: 2px solid var(--so-color-brand);
	}
	:where(.so-form--frame-card .so-form__intro) > * {
		max-width: none;
	}
	/* An in-flow tab allows the kicker to wrap and the card to move down with it. */
	.so-form__tab {
		position: relative;
		inline-size: fit-content;
		max-inline-size: 90%;
		margin: 0;
		margin-inline-start: 5%;
		padding: var(--so-space-xs) var(--so-space-sm);
		background-color: var(--so-color-surface);
		color: var(--so-color-text);
		overflow-wrap: anywhere;
	}
	:where(.so-form--frame-card, .so-form--frame-coupon) .so-form__heading {
		font-family: var(--so-text-display-family);
		font-size: clamp(var(--so-text-h3-size), 11cqi, calc(var(--so-text-display-size) * 1.1));
		line-height: var(--so-text-display-line-height);
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
		text-transform: var(--so-text-display-transform);
		text-wrap: balance;
	}
	/*
	 * What is written on it is written on a line: a tinted strip over a solid rule, so it reads as a place to type on a
	 * pale card and a dark one. In use the rule takes the card's red line, and the keyboard's ring stands clear of both.
	 */
	.so-form__control:where(.so-form--frame-card .so-form__control) {
		border-width: 0 0 2px;
		border-style: solid;
		border-color: currentColor;
		border-radius: 0;
		padding-inline: var(--so-space-sm);
		background-color: color-mix(in srgb, currentColor 10%, transparent);
		color: var(--so-color-text);
	}
	:where(.so-form--frame-card) .so-form__control:where(:disabled) {
		border-style: dashed;
	}
	.so-form__control:where(.so-form--frame-card .so-form__control:focus-visible) {
		border-color: var(--so-color-brand);
		background-color: color-mix(in srgb, currentColor 16%, transparent);
		outline: 2px solid var(--so-color-focus);
		outline-offset: 3px;
	}
	.so-form__control:where(.so-form--frame-card .so-form__control[aria-invalid='true']) {
		border-color: var(--so-form-error);
	}
	.so-form__form:where(.so-form--frame-card .so-form__form, .so-form--frame-coupon .so-form__form) {
		max-width: none;
	}
	/* A coupon: cut along the dashes, the offer on one side and what to fill in on the other. */
	.so-form:where(.so-form--frame-coupon) {
		padding-block-start: var(--so-space-lg);
	}
	.so-form__inner:where(.so-form--frame-coupon .so-form__inner) {
		position: relative;
		gap: 0;
		border: 2px dashed currentColor;
	}
	.so-form__inner:where(.so-form--frame-coupon .so-form__inner)::before {
		content: '';
		position: absolute;
		inset-block-start: -1px;
		inset-inline-start: var(--so-space-lg);
		inline-size: 3rem;
		block-size: 3rem;
		translate: 0 -50%;
		background-color: currentColor;
		mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48' fill='none' stroke='black' stroke-width='3.5' stroke-linejoin='round'%3E%3Ccircle cx='9' cy='13' r='6'/%3E%3Ccircle cx='9' cy='35' r='6'/%3E%3Cpath fill='black' stroke='none' d='M13 15 46 35c-4 3-8 3-12 1L12 20zM13 33 46 13c-4-3-8-3-12-1L12 28z'/%3E%3C/svg%3E") center / contain no-repeat;
	}
	.so-form__intro:where(.so-form--frame-coupon .so-form__intro) {
		justify-content: center;
		padding: var(--so-space-xl) clamp(var(--so-space-sm), 4cqi, var(--so-space-xl)) var(--so-space-lg);
		border-block-start: 0;
	}
	.so-form__well:where(.so-form--frame-coupon .so-form__well) {
		justify-content: center;
		padding: var(--so-space-lg) clamp(var(--so-space-sm), 4cqi, var(--so-space-xl)) var(--so-space-xl);
	}
	.so-form__well:where(.so-form--frame-coupon .so-form__intro + .so-form__well) {
		border-block-start: 2px dashed currentColor;
	}
	:where(.so-form--frame-coupon) .so-form__lead {
		color: inherit;
	}
	@container so-signup (min-width: 56rem) {
		.so-form__inner:where(.so-form--frame-card .so-form__inner) {
			display: flex;
			align-items: stretch;
		}
		.so-form__inner:where(.so-form--frame-coupon .so-form__inner:has(> .so-form__intro)) {
			grid-template-columns: calc(100% * var(--coupon-split) / 12) minmax(0, 1fr);
			column-gap: 0;
			align-items: stretch;
		}
		.so-form__intro:where(.so-form--frame-coupon .so-form__intro) {
			grid-column: 1;
			padding-block: var(--so-space-2xl);
		}
		.so-form__well:where(.so-form--frame-coupon .so-form__intro + .so-form__well) {
			grid-column: 2;
			padding-block: var(--so-space-2xl);
			border-block-start: 0;
			border-inline-start: 2px dashed currentColor;
		}
	}
</style>
