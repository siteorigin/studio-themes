<script>
	/**
	 * Signup form: a block for a column, a grid cell or a slot, with an eyebrow, a heading and supporting copy, then the
	 * form's fields (an email address to start with), an optional privacy notice and the send button, with the form's
	 * own messages under it. It is the contact form's code in a block, drawn as one ruled panel: one column, labels
	 * above their fields, a plain line on what happens next. While no form service is connected the button is disabled
	 * and the form says so in words (never a send that goes nowhere); where the block is wide the offer sits beside the
	 * form. Its tone options (Card, Soft background, Dark) are modifier classes.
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
	import { visitorText } from '../runtime/visitor-text.js';
	import { siteAddress } from '../runtime/site-address.js';
	import SoRichText from '../runtime/RichText.svelte';
	import SoTurnstile from '../runtime/Turnstile.svelte';

	let {
		eyebrow = '',
		heading = 'Get our newsletter',
		headingLevel = 'h3',
		lead = 'Once a month, get the dates for garden days, shared lunches and repair workshops.',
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
	// A number can identify a cleared question, but never stand in for an agreement.
	const missingWording = (field) => field.type === 'checkbox' && field.required && !has(field.label);
	const unstated = $derived((fields ?? []).some(missingWording));
	const ready = $derived(connected && !ambiguous && !unchoosable && !unstated);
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

{#snippet required(field)}{#if field.required}<span class="so-form__required" aria-hidden="true">*</span>{/if}{/snippet}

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
			spellcheck={VERBATIM.includes(field.type) ? 'false' : undefined}
			autocapitalize={VERBATIM.includes(field.type) ? 'none' : undefined}
			placeholder={field.placeholder || undefined}
			oninput={(event) => edited(i, event)}
			onblur={VERBATIM.includes(field.type) ? (event) => trimmed(i, event) : undefined}
		/>
	{/if}
{/snippet}

{#if has(fields) || so_editing}
<div class={['so-form', `so-form--tone-${variant_tone}`, so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
	<div class={['so-form__inner', so_o?.inner]}>
		<div class={['so-form__split', so_o?.split]}>
			{#if has(eyebrow) || has(heading) || has(lead)}
				<div class={['so-form__side', 'so-form__side--intro', so_o?.introColumn]}>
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
				</div>
			{/if}
			<div class={['so-form__side', 'so-form__side--form', so_o?.formColumn]}>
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
				</form>
				<!-- Live regions stay in the page, outside the busy form, so their changes are announced: why the form cannot send
				     yet or how sending goes, and an error. Empty, they show nothing. -->
				<div class="so-form__messages">
					<p dir="auto" class={['so-form__status', `so-form__status--${noticeKind}`]} role="status">{#if ready}{notice}{/if}</p>
					<p dir="auto" class="so-form__status so-form__status--error" role="alert">{#if status === 'error'}{errorMessage || text().formFailed}{/if}</p>
				</div>
			</div>
		</div>
	</div>
</div>
{/if}

<style>
	/* design-lint-allow-component spacing-budget: a form has its own rhythm of label to field, field to field, option rows, and the wide layout's panel inset and column gap; each is a step of the space scale, and the narrow layout uses five. */
	/* design-lint-allow-component selector-weight: the privacy notice is the runtime's rich text, a child component's element, so it is reached through :global() from the form's own element. */
	/*
	 * The colours a form draws its controls in, each from core tokens, so a tone retones every field by setting these
	 * on .so-form.
	 */
	.so-form {
		--so-form-ink: var(--so-color-text);
		--so-form-muted: var(--so-color-muted);
		--so-form-field: var(--so-color-surface);
		/* A control's edge, not a hairline: 3:1 against the field and the panel, the soft panel included, in every variation. */
		--so-form-edge: color-mix(in srgb, var(--so-color-text) 65%, transparent);
		--so-form-edge-hover: color-mix(in srgb, var(--so-color-text) 80%, transparent);
		--so-form-raised: color-mix(in srgb, var(--so-color-text) 5%, var(--so-color-surface));
		--so-form-rule: var(--so-color-border);
		--so-form-tick: var(--so-color-brand);
		--so-form-on-tick: var(--so-color-on-brand);
		--so-form-error: var(--so-color-error);
		/* Measured by the block, not the screen: it is as narrow as the column it sits in. */
		container: so-form / inline-size;
		width: 100%;
		min-width: 0;
		border: var(--so-border-default);
		border-radius: var(--so-radius-md);
		background: var(--so-color-surface);
		color: var(--so-form-ink);
	}
	.so-form:where(.so-form--tone-muted) {
		border-color: transparent;
		background: var(--so-color-surface-alt);
		--so-form-raised: color-mix(in srgb, var(--so-color-text) 8%, var(--so-color-surface-alt));
		--so-form-rule: color-mix(in srgb, var(--so-color-text) 18%, transparent);
	}
	.so-form:where(.so-form--tone-inverse) {
		--so-form-ink: var(--so-color-on-inverse);
		--so-form-muted: var(--so-color-on-inverse);
		--so-form-field: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		--so-form-edge: color-mix(in srgb, var(--so-color-on-inverse) 55%, transparent);
		--so-form-edge-hover: color-mix(in srgb, var(--so-color-on-inverse) 80%, transparent);
		--so-form-raised: color-mix(in srgb, var(--so-color-on-inverse) 14%, var(--so-color-inverse));
		--so-form-rule: color-mix(in srgb, var(--so-color-on-inverse) 20%, transparent);
		--so-form-tick: var(--so-color-accent);
		--so-form-on-tick: var(--so-color-on-accent, var(--so-color-inverse));
		--so-form-error: var(--so-color-error-on-inverse);
		border-color: transparent;
		background: var(--so-color-inverse);
		color-scheme: dark;
	}

	/* One column: the offer, the fields, then what happens next. Wide, the offer sits at the start beside the form. */
	.so-form__inner {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-lg);
		padding: var(--so-space-lg);
	}
	/* The split: how many twelfths of the width the offer takes beside the form, of what the gap between them leaves. */
	.so-form__split {
		--signup-split: 5;
		display: flex;
		flex-direction: column;
		gap: inherit;
		min-width: 0;
	}
	.so-form__side {
		display: flex;
		flex-direction: column;
		gap: inherit;
		min-width: 0;
	}
	.so-form__intro {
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
		color: var(--so-surface-ink, var(--so-color-brand));
	}
	.so-form__heading {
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
	@container so-form (min-width: 46rem) {
		.so-form__inner {
			column-gap: var(--so-space-2xl);
			padding: var(--so-space-xl);
		}
		.so-form__split {
			flex-direction: row;
			align-items: flex-start;
		}
		.so-form__side--intro {
			flex: 0 0 calc((100% - var(--so-space-2xl)) * var(--signup-split) / 12);
		}
		.so-form__side--form {
			flex: 1 1 0;
		}
	}

	/* The form is one column of fields, 24px apart; a label sits 8px over its field. */
	.so-form__form {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: var(--so-space-lg);
		max-width: 34rem;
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
		margin-inline-start: 0.2em;
		font-weight: var(--so-text-body-weight);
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
		padding: var(--so-space-xs) var(--so-space-md);
		border: 1px solid var(--so-form-edge);
		border-radius: var(--so-radius-sm);
		background: var(--so-form-field);
		color: var(--so-form-ink);
		font: inherit;
		transition: border-color 150ms cubic-bezier(0.2, 0, 0, 1), background-color 150ms cubic-bezier(0.2, 0, 0, 1);
	}
	.so-form__control::placeholder {
		color: var(--so-form-muted);
	}
	.so-form__control:where(textarea) {
		min-height: calc(5lh + 2 * var(--so-space-xs) + 2px);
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
	/* Read-only while a message sends: a raised fill, the words still at full strength. */
	.so-form__control:where([readonly], :disabled) {
		background: var(--so-form-raised);
		opacity: 1;
	}
	/* Wrong: a heavier edge in the error colour, with the words under it, so it never rests on colour alone. */
	.so-form__control:where([aria-invalid='true']) {
		border-color: var(--so-form-error);
		box-shadow: inset 0 0 0 1px var(--so-form-error);
	}
	/* Email addresses, phone numbers and web addresses are typed left to right whichever way the page runs. */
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
	.so-form__hint {
		margin: 0;
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-form-muted);
	}
	.so-form__error {
		margin: 0;
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		color: var(--so-form-error);
	}

	/* A group of choices: the question, then each option a row at least 44px tall with its whole line the target. */
	.so-form__choices {
		display: flex;
		flex-direction: column;
		gap: 0;
		min-inline-size: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}
	.so-form__label:where(legend) {
		padding: 0;
		margin-block-end: var(--so-space-2xs);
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
		border-color: var(--so-form-tick);
		background: var(--so-form-tick);
	}
	:where(.so-form__toggle:checked) + .so-form__box::after {
		display: block;
		width: 0.3rem;
		height: 0.6rem;
		margin-block-start: -0.1rem;
		border: solid var(--so-form-on-tick);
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
		background: var(--so-form-on-tick);
		transform: none;
	}
	:where(.so-form__toggle:focus-visible) + .so-form__box {
		outline: 2px solid var(--so-form-tick);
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

	/* The privacy notice sits above the button: small and quiet, its links the theme's own. */
	.so-form__form > :global(.so-form__privacy) {
		margin: 0;
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-form-muted);
	}
	.so-form__form > :global(.so-form__privacy) :global(p) {
		margin: 0;
	}

	.so-form__trap {
		position: absolute;
		inset-inline-start: -10000px;
		width: 1px;
		height: 1px;
		overflow: hidden;
	}

	/* As on the contact form, the hidden field has no target in the page layout. */
	:where(.so-form__trap) input {
		width: 0;
		height: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}

	/* The button: the theme's primary, one step from the last field. Without a connected service it is disabled and
	   looks it: a flat neutral fill with the muted ink, never the live brand colour. */
	.so-form__actions {
		display: flex;
		margin-block-start: var(--so-space-xs);
	}
	.so-form__send:where(:disabled) {
		--so-btn-bg: var(--so-form-raised);
		--so-btn-bg-hover: var(--so-form-raised);
		--so-btn-fg: var(--so-form-muted);
		border-color: var(--so-form-rule);
		background: var(--so-form-raised);
		color: var(--so-form-muted);
		box-shadow: none;
		cursor: not-allowed;
	}
	.so-form__send:where([aria-disabled='true']) {
		cursor: progress;
	}

	/*
	 * What happens next, always in words, in the live regions that stay in the page. "Not connected" is a quiet
	 * line, not an error: the owner has something to set up. Empty regions take no room.
	 */
	.so-form__messages {
		display: contents;
	}
	.so-form__status {
		max-width: 34rem;
		margin: 0;
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-form-ink);
	}
	.so-form__status:where(:empty) {
		display: none;
	}
	.so-form__status:where(.so-form__setup) {
		color: var(--so-form-muted);
	}
	.so-form__status:where(.so-form__status--sent) {
		font-weight: var(--so-text-eyebrow-weight);
	}
	.so-form__status:where(.so-form__status--error) {
		font-weight: var(--so-text-eyebrow-weight);
		color: var(--so-form-error);
	}

	@media (forced-colors: active) {
		.so-form__control:where([aria-invalid='true']:not(:focus-visible)) {
			outline: 1px solid CanvasText;
			outline-offset: -2px;
		}
	}
</style>
