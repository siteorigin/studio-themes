<script>
	/**
	 * Vantage's signup: a block for a column, a grid cell or a slot, with an eyebrow, a heading and supporting copy,
	 * then the form's fields (an email address to start with), an optional privacy notice and the send button, with the
	 * form's own messages under it. A form of one short field joins it and the button into one object, a 48 px field
	 * whose end is the button. Wide enough, the offer sits at the start and the form beside it. The card is the page's
	 * own ground under a 2 px rule; the soft tones make it a mist panel, and the dark one a charcoal panel. It is the
	 * contact form's code in a block.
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
	import { tick } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { has } from '../runtime/util.js';
	import { visitorText } from '../runtime/visitor-text.js';
	import { siteAddress } from '../runtime/site-address.js';
	import SoRichText from '../runtime/RichText.svelte';
	import SoTurnstile from '../runtime/Turnstile.svelte';

	let {
		eyebrow = '',
		heading = 'Workshop news',
		headingLevel = 'h3',
		lead = 'A short letter when there is a new guide or a new paper in the workshop, about once a month.',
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
		fieldStyle = 'boxed',
		pairFields = true,
		messageRows = 5,
		buttonAlign = 'auto',
		variant_layout = 'default',
		variant_tone = 'default',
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
		return control && !control.validity.valid ? control.validationMessage : '';
	}
	// The ids of what describes a field's control: its hint, then what is wrong with it.
	const describedBy = (field, i) => [field?.type === 'file' && String(field.hint ?? '').trim() && uid + '-' + i + '-hint', problems[i] && uid + '-' + i + '-error'].filter(Boolean).join(' ') || undefined;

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

{#snippet required(field)}{#if field.required}<span class="so-form__required" aria-hidden="true">*</span>{/if}{/snippet}

<!-- Read with its control. The browser's words claim no language; a group of checkboxes says what is missing in the
     page's own. -->
{#snippet fieldError(i)}{#if problems[i]}<p class="so-form__error" id={uid + '-' + i + '-error'}>{#if fields?.[i]?.type === 'checkboxes'}{problems[i]}{:else}<bdi lang="" dir="auto">{problems[i]}</bdi>{/if}</p>{/if}{/snippet}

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
			aria-describedby={problems[i] ? uid + '-' + i + '-error' : undefined}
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
			aria-describedby={problems[i] ? uid + '-' + i + '-error' : undefined}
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
		{#if String(field.hint ?? '').trim()}<p class="so-form__hint" id={uid + '-' + i + '-hint'}>{field.hint}</p>{/if}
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
			aria-describedby={problems[i] ? uid + '-' + i + '-error' : undefined}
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

<div
	class={[
		'so-form',
		`so-form--tone-${variant_tone}`,
		`so-form--layout-${variant_layout}`,
		`so-form--fields-${fieldStyle}`,
		`so-form--button-${buttonAlign}`,
		pairFields && 'so-form--pair',
		so_o?.root,
		className
	]}
	id={so_id}
	data-appear={so_appear}
	data-appear-stagger={so_stagger}
>
	<div class={['so-form__inner', so_o?.inner]}>
		{#if has(eyebrow) || has(heading) || has(lead)}
			<div class={['so-form__intro', so_o?.intro]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['so-form__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
				<!-- A literal tag for each heading level, as the assistant's code check requires of a copy of the form; it names the form. -->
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
		<div class={['so-form__body', so_o?.body]}>
			<form
				class="so-form__form"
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
						<fieldset class={['so-form__field', 'so-form__choices', so_o?.fieldRow]} role={field.type === 'choice' ? 'radiogroup' : undefined} aria-invalid={problems[i] ? 'true' : undefined} disabled={status === 'sending'}>
							<legend class={['so-form__label', so_o?.label]}>{field.label}{@render required(field)}</legend>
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
										aria-describedby={problems[i] ? uid + '-' + i + '-error' : undefined}
										oninput={(event) => edited(i, event)}
									/>
									<span class={['so-form__option-text', so_o?.label]}>{choice.label}</span>
								</label>
							{/each}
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
									aria-describedby={problems[i] ? uid + '-' + i + '-error' : undefined}
									oninput={(event) => edited(i, event)}
								/>
								<span class={['so-form__option-text', so_o?.label]}>{field.label}{@render required(field)}</span>
							</label>
							{@render fieldError(i)}
						</div>
					{:else}
						<div class={['so-form__field', so_o?.fieldRow]}>
							<label class={['so-form__label', so_o?.label]} for={uid + '-' + i}>{field.label}{@render required(field)}</label>
							{@render control(field, i)}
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
				<div class={['so-form__actions', so_o?.oneRow]}>
					<button class={['so-btn', 'so-btn--primary', 'so-form__send', so_o?.submit]} type="submit" disabled={!ready || unchecked} aria-disabled={status === 'sending' ? 'true' : undefined}>
						{status === 'sending' ? text().formSending : submitLabel || text().formSubmit}
					</button>
				</div>
			</form>
			<!-- Live regions stay in the page, outside the busy form, so their changes are announced: why the form cannot send
			     yet or how sending goes, and an error. Empty, they show nothing. -->
			<div class="so-form__messages">
				<p class={['so-form__status', `so-form__status--${noticeKind}`]} role="status">{notice}</p>
				<p class="so-form__status so-form__status--error" role="alert">{#if status === 'error'}{errorMessage || text().formFailed}{/if}</p>
			</div>
		</div>
	</div>
</div>

<style>
	/* The colours the form draws its controls in, from the theme's tokens, so a tone retones every field at once. */
	.so-form {
		--so-form-ink: var(--so-color-text);
		--so-form-muted: var(--so-color-muted);
		--so-form-field: var(--so-color-background);
		/* A control's edge, not a hairline: 3:1 against the field and the ground (WCAG 1.4.11). */
		--so-form-edge: color-mix(in srgb, var(--so-color-text) 55%, transparent);
		--so-form-edge-hover: color-mix(in srgb, var(--so-color-text) 85%, transparent);
		--so-form-raised: color-mix(in srgb, var(--so-color-text) 6%, var(--so-color-background));
		--so-form-tick: var(--so-color-brand);
		--so-form-error: var(--so-color-error);
		--so-form-eyebrow: var(--so-color-brand);
		container: so-form / inline-size;
		width: 100%;
		min-width: 0;
		padding-block-start: var(--so-space-lg);
		border-block-start: 2px solid currentColor;
		color: var(--so-form-ink);
	}
	/* The block paints the page's own ground under it, so it keeps the page's colours inside a darker section. */
	.so-form:where(.so-form--tone-default) {
		background-color: var(--so-color-background);
	}
	.so-form:where(.so-form--tone-muted, .so-form--tone-mat) {
		padding: var(--so-space-xl);
		border-block-start: 0;
		background-color: var(--so-color-surface-alt);
	}
	.so-form:where(.so-form--tone-mat) {
		--so-form-muted: color-mix(in srgb, var(--so-color-text) 82%, var(--so-color-surface-alt));
		background-color: var(--so-color-mat, var(--so-color-surface-alt));
	}
	.so-form:where(.so-form--tone-inverse) {
		--so-form-ink: var(--so-color-on-inverse);
		--so-form-muted: color-mix(in srgb, var(--so-color-on-inverse) 78%, var(--so-color-inverse));
		--so-form-field: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		--so-form-edge: color-mix(in srgb, var(--so-color-on-inverse) 50%, transparent);
		--so-form-edge-hover: color-mix(in srgb, var(--so-color-on-inverse) 80%, transparent);
		--so-form-raised: color-mix(in srgb, var(--so-color-on-inverse) 14%, var(--so-color-inverse));
		--so-form-tick: var(--so-color-accent);
		--so-form-error: var(--so-color-error-on-inverse);
		--so-form-eyebrow: var(--so-color-accent);
		padding: var(--so-space-xl);
		border-block-start: 0;
		background-color: var(--so-color-inverse);
		color-scheme: dark;
	}

	/* One column; wide, the offer at the start and the form beside it. */
	.so-form__inner {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-lg);
		align-items: start;
	}
	@container so-form (min-width: 44rem) {
		:where(.so-form--layout-default) .so-form__inner:where(:has(> .so-form__intro)) {
			grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
			column-gap: var(--so-space-2xl);
		}
	}
	.so-form__intro {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		min-width: 0;
	}
	:where(.so-form--layout-centered) .so-form__intro {
		align-items: center;
		text-align: center;
	}
	.so-form__eyebrow {
		margin: 0;
		color: var(--so-form-eyebrow);
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		font-weight: var(--so-text-eyebrow-weight);
		line-height: var(--so-text-eyebrow-line-height);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
	}
	.so-form__heading {
		max-width: 22em;
		margin: 0;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-h3-weight);
		line-height: var(--so-text-h3-line-height);
		letter-spacing: var(--so-text-h3-tracking);
		text-wrap: balance;
	}
	/* A signup that is a section of its own (its heading an h1 or h2) is titled as a section, light. */
	.so-form__heading:where(h1, h2) {
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		font-weight: var(--so-text-h2-weight);
		line-height: var(--so-text-h2-line-height);
		letter-spacing: var(--so-text-h2-tracking);
	}
	.so-form__lead {
		max-width: 34em;
		margin: 0;
		color: var(--so-form-muted);
		text-wrap: pretty;
	}
	.so-form__body {
		container: so-form-body / inline-size;
		width: 100%;
		max-width: 36rem;
		min-width: 0;
	}
	:where(.so-form--layout-centered) .so-form__body {
		margin-inline: auto;
	}

	/* The fields, each its label, control and error, 16 px apart; short fields paired when there is room. */
	.so-form__form {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-md) var(--so-space-md);
		margin: 0;
	}
	@container so-form-body (min-width: 30rem) {
		:where(.so-form--pair) .so-form__form {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.so-form__field {
		display: grid;
		grid-column: 1 / -1;
		align-content: start;
		gap: var(--so-space-xs);
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}
	:where(.so-form--pair) .so-form__field:where(:has(> input.so-form__control:not([type='file']))) {
		grid-column: auto;
	}
	.so-form__label {
		padding: 0;
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-button-weight);
		line-height: var(--so-text-small-line-height);
	}
	.so-form__required {
		margin-inline-start: var(--so-space-2xs);
		color: var(--so-form-muted);
		font-weight: var(--so-text-body-weight);
	}

	.so-form__control {
		display: block;
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
		min-height: 48px;
		margin: 0;
		padding-block: var(--so-space-xs);
		padding-inline: var(--so-space-md);
		border: 1px solid var(--so-form-edge);
		border-radius: var(--so-radius-md);
		background: var(--so-form-field);
		color: var(--so-form-ink);
		font: inherit;
		scroll-margin-block-start: calc(var(--so-header-offset, 4.5rem) + 3.5rem);
		transition: border-color 150ms cubic-bezier(0.2, 0, 0, 1);
	}
	:where(.so-form--fields-underline) .so-form__control {
		padding-inline: 0;
		border-width: 0 0 1px;
		border-radius: 0;
		background: transparent;
	}
	.so-form__control::placeholder {
		color: var(--so-form-muted);
		opacity: 1;
	}
	.so-form__control:where(textarea) {
		resize: vertical;
	}
	@media (hover: hover) {
		.so-form__control:where(:hover:not([readonly], :disabled, [aria-invalid='true'])) {
			border-color: var(--so-form-edge-hover);
		}
	}
	.so-form__control:where(:focus-visible) {
		outline: 2px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: 2px;
	}
	.so-form__control:where([readonly], :disabled) {
		background-color: var(--so-form-raised);
		opacity: 1;
	}
	.so-form__control:where([aria-invalid='true']) {
		border-color: var(--so-form-error);
		box-shadow: inset 0 0 0 1px var(--so-form-error);
	}
	/* Email addresses, phone numbers and web addresses are typed left to right, whichever way the page runs. */
	.so-form__control:where([type='email'], [type='tel'], [type='url']) {
		direction: ltr;
	}
	:where(.so-form__field:dir(rtl)) .so-form__control:where([type='email'], [type='tel'], [type='url']) {
		text-align: end;
	}
	.so-form__hint {
		margin: 0;
		color: var(--so-form-muted);
		font-size: var(--so-text-small-size);
	}

	/* Choices: a box or a dot in the action colour beside each answer, a fingertip's height apiece. */
	.so-form__option {
		display: flex;
		align-items: flex-start;
		gap: var(--so-space-sm);
		min-height: 44px;
		padding-block: var(--so-space-xs);
		cursor: pointer;
	}
	.so-form__toggle {
		flex: none;
		width: 1.25rem;
		height: 1.25rem;
		margin: 0.15em 0 0;
		accent-color: var(--so-form-tick);
		cursor: pointer;
		scroll-margin-block-start: calc(var(--so-header-offset, 4.5rem) + 3.5rem);
	}
	.so-form__error {
		margin: 0;
		color: var(--so-form-error);
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-button-weight);
	}
	:where(.so-form__form) > :global(.so-form__privacy) {
		grid-column: 1 / -1;
		color: var(--so-form-muted);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
	}

	/* The button, at the start unless placed otherwise. */
	.so-form__actions {
		display: flex;
		grid-column: 1 / -1;
		justify-content: flex-start;
		gap: var(--so-space-sm);
	}
	:where(.so-form--layout-centered, .so-form--button-center) .so-form__actions {
		justify-content: center;
	}
	:where(.so-form--button-end) .so-form__actions {
		justify-content: flex-end;
	}
	:where(.so-form--button-start) .so-form__actions {
		justify-content: flex-start;
	}
	:where(.so-form--button-fill) :global(.so-form__send) {
		width: 100%;
	}

	/*
	 * One short field: the field and the button are one object. The field takes the row, the button closes its end,
	 * the corners between them square, the label above and any error below the pair.
	 */
	.so-form__form:where(:not(:has(> .so-form__field ~ .so-form__field)):has(> .so-form__field > input.so-form__control:not([type='file'])):not(.so-form--button-fill *)) {
		/* The field keeps room to type in; a long button label wraps before it takes that room. */
		grid-template-columns: minmax(min(100%, 11rem), 1fr) minmax(0, auto);
		gap: 0;
	}
	:where(.so-form__form:not(:has(> .so-form__field ~ .so-form__field)):not(.so-form--button-fill *)) > .so-form__field:where(:has(> input.so-form__control:not([type='file']))) {
		grid-template-rows: subgrid;
		grid-row: 1 / span 3;
		grid-column: 1;
		row-gap: 0;
	}
	/* The pair's rows meet: the label's and the error's own margins part them from it. */
	:where(.so-form__form:not(:has(> .so-form__field ~ .so-form__field)):not(.so-form--button-fill *) > .so-form__field) > .so-form__label {
		margin-block-end: var(--so-space-xs);
	}
	:where(.so-form__form:not(:has(> .so-form__field ~ .so-form__field)):not(.so-form--button-fill *) > .so-form__field) > .so-form__error {
		margin-block-start: var(--so-space-xs);
	}
	:where(.so-form__form:not(:has(> .so-form__field ~ .so-form__field)):has(> .so-form__field > input.so-form__control:not([type='file'])):not(.so-form--button-fill *)) > .so-form__actions {
		grid-row: 2;
		grid-column: 2;
	}
	:where(.so-form__form:not(:has(> .so-form__field ~ .so-form__field)):not(.so-form--button-fill *)) > :where(.so-form__field) > .so-form__control:where(input:not([type='file'])) {
		border-start-end-radius: 0;
		border-end-end-radius: 0;
	}
	:where(.so-form__form:not(:has(> .so-form__field ~ .so-form__field)):has(> .so-form__field > input.so-form__control:not([type='file'])):not(.so-form--button-fill *)) :global(.so-form__send) {
		height: 100%;
		border-start-start-radius: 0;
		border-end-start-radius: 0;
	}
	:where(.so-form__form:not(:has(> .so-form__field ~ .so-form__field)):has(> .so-form__field > input.so-form__control:not([type='file'])):not(.so-form--button-fill *)) > :global(.so-form__privacy) {
		grid-row: 4;
		margin-block-start: var(--so-space-sm);
	}

	/* What the form says of itself: why it cannot send yet, how sending went, or what went wrong. */
	.so-form__messages {
		margin-block-start: var(--so-space-sm);
	}
	.so-form__status {
		margin: 0;
		color: var(--so-form-muted);
		font-size: var(--so-text-small-size);
	}
	.so-form__status:where(:empty) {
		display: none;
	}
	.so-form__status:where(.so-form__status--sent) {
		color: var(--so-form-ink);
		font-weight: var(--so-text-button-weight);
	}
	.so-form__status:where(.so-form__status--error) {
		color: var(--so-form-error);
		font-weight: var(--so-text-button-weight);
	}
</style>
