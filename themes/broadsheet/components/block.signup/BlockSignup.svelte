<script>
	/**
	 * An invitation at reading width (REVIEW.md D25). One field joins its button along a square ink edge.
	 * A wider spread can pair a signed letter with a two-ink print. The form measures its own column.
	 *
	 * Standard form submission works before hydration unless the service needs a visitor check. The browser takes spaces
	 * alone as an answer to a required question there, so the form service has to refuse those.
	 * After hydration the service response, focus, redirect and announcements belong to this page visit.
	 * Draft events coordinate Back navigation with an in-flight submission. The analytics event carries
	 * the form name only. Never put answers in the event or the redirect.
	 */
	import SoImage from '../runtime/Image.svelte';
	import { tick } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { has } from '../runtime/util.js';
	import { visitorLanguage, visitorText } from '../runtime/visitor-text.js';
	import { siteAddress } from '../runtime/site-address.js';
	import SoLink from '../runtime/Link.svelte';
	import SoRichText from '../runtime/RichText.svelte';
	import SoTurnstile from '../runtime/Turnstile.svelte';

	let {
		heading = 'Four emails a year, and no others',
		headingLevel = 'h3',
		lead = 'One on the day each issue is published, with the lead essay in full and the contents of the rest.',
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
		align = 'start',
		signature = '',
		image = { src: null, alt: '' },
		imageCaption = '',
		printed = true,
		promise = '',
		promiseNote = '',
		alternativeLabel = '',
		alternativeLink = null,
		variant_tone = 'default',
		so_text,
		so_editing,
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
	const noChoices = (field) => ['choice', 'select', 'checkboxes'].includes(field?.type) && !choicesOf(field).length;
	const pictured = $derived(has(image));
	// A short credit fits the corner of a two-ink print. A longer one gets the full column under the image.
	const signedPrint = $derived(pictured && printed && String(imageCaption ?? '').length <= 52 && String(signature ?? '').length <= 32);
	const intro = $derived(has(heading) || has(lead) || has(signature) || pictured);

	// Short answers (a name, an email address, a phone number) pair up side by side on a wide form. In a run of an odd
	// number of them the first takes the whole row, so no field is left alone in half of one.
	// A hidden field takes no place, so the fields either side of it pair as though it were not there.
	const isHidden = (field) => field?.type === 'hidden';
	// How many characters the button's label has: with the field's least width, how wide a row the two need to join.
	const sendLength = $derived((String(submitLabel ?? '').trim() || text().formSubmit).length);
	const sendSize = $derived(sendLength <= 8 ? 's' : sendLength <= 14 ? 'm' : sendLength <= 22 ? 'l' : sendLength <= 32 ? 'xl' : 'long');
	// What a field is called: its label, else what it asks for by its type ("Email"), else its placeholder or the name
	// it is sent under in words, so no control is ever left with only the required mark for a name. In Edit a field
	// without a label of its own says so.
	const TYPE_WORDS = { email: 'Email', tel: 'Phone', url: 'Web address', number: 'Number', date: 'Date', time: 'Time', file: 'File', textarea: 'Message' };
	// A name with no words in it ("__") leaves the field's place in the form, in the page's language ("Field 2").
	const labelOf = (field, i) =>
		String(field?.label ?? '').trim() || TYPE_WORDS[field?.type] || String(field?.placeholder ?? '').trim() || wordsOf(names[i]) || `${fieldWord()} ${i + 1}`;
	const language = visitorLanguage();
	const FIELD = { en: 'Field', es: 'Campo', fr: 'Champ', de: 'Feld', pt: 'Campo', it: 'Campo', nl: 'Veld', ja: '項目', zh: '字段', 'zh-hant': '欄位', ko: '항목' };
	function fieldWord() {
		const code = String(language?.() ?? 'en').toLowerCase();
		if (Object.hasOwn(FIELD, code)) return FIELD[code];
		if (/^zh-(hant|tw|hk|mo)/.test(code)) return FIELD['zh-hant'];
		const base = code.split('-')[0];
		return Object.hasOwn(FIELD, base) ? FIELD[base] : FIELD.en;
	}
	function wordsOf(name) {
		const words = String(name ?? '')
			.replace(/\[\]$/, '')
			.replace(/[-_]+/g, ' ')
			.trim();
		return words.charAt(0).toUpperCase() + words.slice(1);
	}
	const unlabelled = (field) => !String(field?.label ?? '').trim();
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
	// Put the notice before a joined field and button. A separate Turnstile control needs a row of its own.
	const oneShort = $derived(shown.length === 1 && isShort(shown[0]));
	const oneRow = $derived(oneShort && !siteKey);

	// Why the form cannot send yet sits right above its fields, and describes the form; a question with nothing to
	// choose says so under its own name. The line under the form says how sending went.
	const setup = $derived(!connected ? text().formNotConnected : ambiguous ? text().formDuplicateNames : '');
	const notice = $derived(status === 'sending' ? text().formSendingStatus : status === 'sent' ? String(successMessage ?? '').trim() || text().formSent : '');
	const noticeKind = $derived(status);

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
	// The ids of what describes a field's control: its hint, then what is wrong with it.
	// An email example too long to show whole in the field is shown under it instead, as a hint the field is read with.
	const longExample = (field) => field?.type === 'email' && String(field?.placeholder ?? '').trim().length > 34;
	const describedBy = (field, i) =>
		[((field?.type === 'file' && String(field.hint ?? '').trim()) || longExample(field)) && uid + '-' + i + '-hint', problems[i] && uid + '-' + i + '-error'].filter(Boolean).join(' ') || undefined;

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

{#snippet mark(kind)}<svg class="so-form__mark" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{#if kind === 'sent'}<path d="M13.25 4.75 6.5 11.5 2.75 7.75" />{:else if kind === 'setup'}<circle cx="8" cy="8" r="6.25" /><path d="M8 7.5v3.75" /><circle cx="8" cy="4.9" r="0.9" fill="currentColor" stroke="none" />{:else}<circle cx="8" cy="8" r="6.25" /><path d="M8 4.75v3.75" /><circle cx="8" cy="11.1" r="0.9" fill="currentColor" stroke="none" />{/if}</svg>{/snippet}

{#snippet setupFlag(field)}{#if so_editing && unlabelled(field)}<p class="so-form__flag">{field.type === 'checkbox' ? 'Give this checkbox a label: it is what the visitor agrees to.' : field.type === 'choice' || field.type === 'checkboxes' ? 'Give this question a label: it is what the visitor answers.' : ''}</p>{/if}{/snippet}

{#snippet exampleHint(field, i)}{#if longExample(field)}<p class="so-form__hint" id={uid + '-' + i + '-hint'}>{String(field.placeholder).trim()}</p>{/if}{/snippet}

{#snippet required(field)}{#if field.required}<span class="so-form__required" aria-hidden="true">*</span>{/if}{/snippet}

<!-- Under the control, and read with it: the visitor hears it when the form moves them back to the field. The browser's
     words claim no language; a group of checkboxes says what is missing in the page's own. -->
{#snippet setupNote(id, words)}<p class="so-form__setup" {id}>{@render mark('setup')}<span>{words}</span></p>{/snippet}

{#snippet fieldError(i)}{#if problems[i]}<p class="so-form__error" id={uid + '-' + i + '-error'}>{@render mark('error')}<span>{#if fields?.[i]?.type === 'checkboxes'}{problems[i]}{:else}<bdi lang="" dir="auto">{problems[i]}</bdi>{/if}</span></p>{/if}{/snippet}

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
			rows="5"
			placeholder={field.placeholder || undefined}
			oninput={(event) => edited(i, event)}
		></textarea>
	{:else if field.type === 'select'}
		<!-- A dropdown cannot be read-only, so it is disabled while a message sends: its answer was already taken. -->
		<select
			class={['so-form__control', so_o?.field]}
			id={uid + '-' + i}
			name={names[i]}
			data-field={i}
			data-draft-field={field.id ?? i}
			required={field.required}
			disabled={status === 'sending'}
			aria-invalid={problems[i] ? 'true' : undefined}
			aria-describedby={[noChoices(field) && uid + '-' + i + '-setup', problems[i] && uid + '-' + i + '-error'].filter(Boolean).join(' ') || undefined}
			oninput={(event) => edited(i, event)}
		>
			<!-- Empty, so a required question is not answered until a choice is picked; picked again, an optional one is cleared. -->
			<option class="so-form__choice" value="">{field.placeholder || text().formChoose}</option>
			{#each choicesOf(field) as choice (choice.key)}
				<option class="so-form__choice" value={choice.value} data-draft-choice={choice.id || undefined}>{choice.label}</option>
			{/each}
		</select>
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
			{#if String(field.hint ?? '').trim()}<p class="so-form__hint" id={uid + '-' + i + '-hint'}>{field.hint}</p>{/if}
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
			inputmode={field.type === 'number' ? 'decimal' : undefined}
			step={field.type === 'number' ? 'any' : undefined}
			spellcheck={VERBATIM.includes(field.type) ? 'false' : undefined}
			autocapitalize={VERBATIM.includes(field.type) ? 'none' : undefined}
			placeholder={(!longExample(field) && String(field.placeholder ?? '').trim()) || undefined}
			oninput={(event) => edited(i, event)}
			onblur={VERBATIM.includes(field.type) ? (event) => trimmed(i, event) : undefined}
		/>
	{/if}
{/snippet}

{#snippet privacy()}
	{#if has(privacyNotice)}<SoRichText id={uid + '-privacy'} data-so-text={so_text?.('privacyNotice')} value={privacyNotice} class="so-form__privacy" />{/if}
{/snippet}

<!-- While a message sends the button keeps its place and its focus; both labels share one cell, so it keeps its width. -->
{#snippet send()}
	<button class={['so-btn', 'so-btn--primary', 'so-form__send', so_o?.submit]} type="submit" disabled={!ready || unchecked} aria-disabled={status === 'sending' ? 'true' : undefined}>
		<span class={['so-form__send-label', status === 'sending' && 'so-form__send-label--off']} aria-hidden={status === 'sending' ? 'true' : undefined}>{String(submitLabel ?? '').trim() || text().formSubmit}</span>
		<span class={['so-form__send-label', status !== 'sending' && 'so-form__send-label--off']} aria-hidden={status !== 'sending' ? 'true' : undefined}>{text().formSending}</span>
	</button>
{/snippet}

<div
	class={[
		'so-form',
		`so-form--tone-${variant_tone}`,
		align === 'center' && 'so-form--align-center',
		align === 'spread' && (has(heading) || has(signature) || pictured) && 'so-form--align-spread',
		pictured && 'so-form--pictured',
		signedPrint && 'so-form--signed-print',
		so_o?.root,
		className
	]}
	id={so_id}
	data-appear={so_appear}
	data-appear-stagger={so_stagger}
>
	<div class={['so-form__inner', so_o?.inner]}>
		{#if intro}
			<div class={['so-form__intro', so_o?.intro]}>
				{#if has(heading)}
					{#if headingLevel === 'h1'}<h1 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h1>
					{:else if headingLevel === 'h2'}<h2 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h2>
					{:else if headingLevel === 'h4'}<h4 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h4>
					{:else if headingLevel === 'h5'}<h5 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h5>
					{:else if headingLevel === 'h6'}<h6 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h6>
					{:else}<h3 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h3>
					{/if}
				{/if}
				{#if pictured}
					<figure class="so-form__figure">
						<div class="so-form__plate">
							<div class={['so-form__print', printed && 'so-form__print--inked', so_o?.print]}><SoImage {image} eager={so_eager} sizes="(min-width: 1024px) 50vw, 100vw" class={['so-form__image', so_o?.image]} /></div>
						</div>
						{#if has(imageCaption)}<figcaption data-so-text={so_text?.('imageCaption')} class={['so-form__caption', so_o?.imageCaption]}>{imageCaption}</figcaption>{/if}
					</figure>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['so-form__lead', so_o?.lead]}>{lead}</p>{/if}
				{#if has(signature)}<p data-so-text={so_text?.('signature')} class={['so-form__signature', so_o?.signature]} style:--so-form-letters={Math.max(6, String(signature).length)}>{signature}</p>{/if}
			</div>
		{/if}
		<div class={['so-form__body', so_o?.body]}>
			{#if has(promise)}<p data-so-text={so_text?.('promise')} class={['so-form__promise', so_o?.promise]}>{promise}</p>{/if}
			{#if has(promiseNote)}<p data-so-text={so_text?.('promiseNote')} class={['so-form__promise-note', so_o?.promiseNote]}>{promiseNote}</p>{/if}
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
				aria-describedby={[setup && uid + '-setup', has(privacyNotice) && uid + '-privacy'].filter(Boolean).join(' ') || undefined}
				aria-busy={status === 'sending'}
				novalidate={live || undefined}
				data-keep-draft
				ondraftsendstate={(event) => (status = event.detail === 'sending' ? 'sending' : 'idle')}
				onsubmit={submit}
			>
				{#if provider === 'netlify'}<input type="hidden" name="form-name" value={netlifyName} />{/if}
				{#if provider === 'web3forms'}<input type="hidden" name="access_key" value={key} />{/if}
				{#if nativeRedirect}<input type="hidden" name="redirect" value={nativeRedirect} />{/if}
				{#if setup && !oneRow}{@render setupNote(uid + '-setup', setup)}{/if}
				{#if oneRow}{@render privacy()}{/if}
				{#each fields as field, i (field.id)}
					{#if field.type === 'choice' || field.type === 'checkboxes'}
						<!-- Disabled while a message sends, as the text fields are read-only: its answers were already taken. -->
						<!-- Radio buttons are a radio group, so it can say its answer is missing; each button is read with the group's
						     problem. A group of checkboxes is a group by its legend. -->
						<fieldset class="so-form__field so-form__choices" role={field.type === 'choice' ? 'radiogroup' : undefined} aria-required={field.type === 'choice' && field.required ? 'true' : undefined} aria-invalid={problems[i] ? 'true' : undefined} aria-describedby={noChoices(field) ? uid + '-' + i + '-setup' : undefined} disabled={status === 'sending'}>
							<legend class={['so-form__label', so_o?.label]}>{labelOf(field, i)}{@render required(field)}</legend>
							{@render setupFlag(field)}
							<div class="so-form__options">
								{#if noChoices(field)}{@render setupNote(uid + '-' + i + '-setup', text().formNoChoices)}{/if}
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
											aria-describedby={problems[i] ? uid + '-' + i + '-error' : undefined}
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
									aria-describedby={problems[i] ? uid + '-' + i + '-error' : undefined}
									oninput={(event) => edited(i, event)}
								/>
								<span class="so-form__box" aria-hidden="true"
									><svg class="so-form__tick" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.75 8.25 6.75 11.25 12.25 5" /></svg></span
								>
								<span class={['so-form__option-text', so_o?.label]}>{labelOf(field, i)}{@render required(field)}</span>
							</label>
							{@render setupFlag(field)}
							{@render fieldError(i)}
						</div>
					{:else}
						<div class={['so-form__field', paired[i] && 'so-form__field--paired']}>
							<label class={['so-form__label', so_o?.label]} for={uid + '-' + i}>{labelOf(field, i)}{@render required(field)}{#if so_editing && unlabelled(field)}<span class="so-form__flag">Give this field a label: it is what the visitor is asked for.</span>{/if}</label>
							{#if oneRow}
								<!-- The problem sits right under the field, before the button when they stack and under both when they join. -->
								<div class={['so-form__row', `so-form__row--send-${sendSize}`, field.type === 'email' && String(field.placeholder ?? '').trim() && !longExample(field) && 'so-form__row--example', so_o?.fieldRow]}>
									{@render exampleHint(field, i)}
									{@render control(field, i)}
									{@render fieldError(i)}
									{@render send()}
								</div>
							{:else if longExample(field)}
								<div class="so-form__upload">
									{@render control(field, i)}
									{@render exampleHint(field, i)}
								</div>
							{:else}
								{@render control(field, i)}
							{/if}
							{#if noChoices(field)}{@render setupNote(uid + '-' + i + '-setup', text().formNoChoices)}{:else if !oneRow}{@render fieldError(i)}{/if}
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
				{#if !oneRow}{@render privacy()}{/if}
				{#if siteKey}<SoTurnstile bind:this={check} {siteKey} />{/if}
				{#if !oneRow}
					<div class="so-form__actions">{@render send()}</div>
				{/if}
				<!-- One field and its button read as one object; why it cannot send yet stands under it. -->
				{#if setup && oneRow}<div class="so-form__after">{@render setupNote(uid + '-setup', setup)}</div>{/if}
			</form>
			<!-- Until a service takes the form, the way to reach the writer that does work. -->
			{#if !connected && has(alternativeLabel) && has(alternativeLink)}
				<p class="so-form__alternative"><SoLink data-so-text={so_text?.('alternativeLabel')} link={alternativeLink} class={['so-link', so_o?.alternative]}>{alternativeLabel}</SoLink></p>
			{/if}
			<!-- Live regions stay in the page, outside the busy form, so their changes are announced. Empty, they take no room. -->
			<div class="so-form__messages">
				<p class={['so-form__status', 'so-form__status--' + noticeKind]} role="status">{#if notice}{#if noticeKind === 'sent'}{@render mark('sent')}{/if}<span>{notice}</span>{/if}</p>
				<p class="so-form__status so-form__status--error" role="alert">{#if status === 'error'}{@render mark('error')}<span>{String(errorMessage ?? '').trim() || text().formFailed}</span>{/if}</p>
			</div>
		</div>
	</div>
</div>


<style>
	/* The fields share a local palette so a change of ground also changes their focus and error states. */
	.so-form {
		--so-form-ink: var(--so-color-text);
		--so-form-muted: var(--so-color-muted);
		--so-form-field: var(--so-color-background);
		--so-form-edge: color-mix(in srgb, var(--so-form-ink) 64%, transparent);
		--so-form-edge-hover: var(--so-form-ink);
		--so-form-raised: color-mix(in srgb, var(--so-color-text) 6%, var(--so-color-background));
		--so-form-tick: var(--so-color-text);
		--so-form-on-tick: var(--so-color-background);
		--so-form-error: var(--so-color-error);
		/* Measure the block, which may only have part of a column. */
		container: so-form / inline-size;
		width: 100%;
		min-width: 0;
		color: var(--so-form-ink);
	}
	/* Plain inherits its ink. Keep edges legible on dark and brand sections. */
	.so-form:where(.so-form--tone-default) {
		--so-surface-ink: inherit;
		--so-surface-ink-text: inherit;
		--so-surface-ink-hover: inherit;
		--so-surface-link-hover: inherit;
		--so-table-pin-fill: inherit;
		--so-form-ink: var(--so-surface-ink, var(--so-color-text));
		--so-form-muted: var(--so-surface-ink, var(--so-color-muted));
		--so-form-field: transparent;
		--so-form-raised: color-mix(in srgb, var(--so-form-ink) 6%, transparent);
		--so-form-tick: var(--so-form-ink);
		--so-form-on-tick: var(--so-surface-ink-text, var(--so-color-background));
		--so-form-error: var(--so-surface-ink, var(--so-color-error));
	}
	/* Dark raises the fields one step from the ground. */
	.so-form:where(.so-form--tone-inverse) {
		--so-form-ink: var(--so-color-on-inverse);
		--so-form-muted: color-mix(in srgb, var(--so-color-on-inverse) 80%, var(--so-color-inverse));
		--so-form-field: color-mix(in srgb, var(--so-color-on-inverse) 6%, var(--so-color-inverse));
		--so-form-raised: color-mix(in srgb, var(--so-color-on-inverse) 14%, var(--so-color-inverse));
		--so-form-tick: var(--so-color-on-inverse);
		--so-form-on-tick: var(--so-color-inverse);
		--so-form-error: var(--so-color-error-on-inverse);
		color-scheme: dark;
	}

	/* Keep the invitation and the form on one reading measure. */
	.so-form__inner {
		--signup-copy-balance: 0;
		display: grid;
		align-content: center;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-xl);
		max-inline-size: var(--so-container-reading);
		box-sizing: content-box;
	}
	.so-form__inner:where(.so-form--tone-muted *, .so-form--tone-inverse *) {
		padding: var(--so-space-lg);
	}
	.so-form__inner:where(.so-form--tone-muted *) {
		background-color: var(--so-color-surface-alt);
	}
	.so-form__inner:where(.so-form--tone-inverse *) {
		background-color: var(--so-color-inverse);
	}
	.so-form__intro {
		display: flex;
		flex-direction: column;
	}
	.so-form__heading {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
		line-height: var(--so-text-h3-line-height);
		text-transform: var(--so-text-h3-transform, none);
		text-wrap: balance;
	}
	/* When the invitation is the page title it takes Heading 1 (REVIEW.md D11). */
	.so-form__heading:where(h1) {
		font-family: var(--so-text-h1-family);
		font-size: var(--so-text-h1-size);
		font-weight: var(--so-text-h1-weight);
		letter-spacing: var(--so-text-h1-tracking);
		line-height: var(--so-text-h1-line-height);
		text-transform: var(--so-text-h1-transform, none);
	}
	.so-form__heading:where(h2) {
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		line-height: var(--so-text-h2-line-height);
		text-transform: var(--so-text-h2-transform, none);
	}
	/* An italic standfirst, as in the page opening. */
	.so-form__lead {
		margin-block-start: var(--so-space-md);
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-lead-weight);
		letter-spacing: var(--so-text-lead-tracking);
		text-transform: var(--so-text-lead-transform, none);
		font-style: italic;
		color: var(--so-form-ink);
		text-wrap: pretty;
	}
	.so-form__heading:where(h1):where(.so-form--align-center *) {
		font-family: var(--so-text-display-family);
		font-size: var(--so-text-display-size);
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
		line-height: var(--so-text-display-line-height);
		text-transform: var(--so-text-display-transform, none);
	}
	@container so-form (min-width: 52rem) {
		.so-form__heading:where(h1):where(.so-form--align-center *) {
			inline-size: min(100cqi, var(--so-container-reading) * 1.2);
			margin-inline: min(0px, max((100% - 100cqi) / 2, var(--so-container-reading) * -0.1));
		}
	}
	/* Centre the opening from tablet width. Keep field labels on the start edge. */
	@media (min-width: 768px) {
		.so-form__inner:where(.so-form--align-center *) {
			margin-inline: auto;
		}
		.so-form__intro:where(.so-form--align-center *) {
			align-items: center;
			text-align: center;
		}
		.so-form__lead:where(.so-form--align-center *) {
			text-wrap: balance;
		}
	}
	/* Put the opening beside the letter once both can keep a comfortable measure. */
	.so-form__heading:where(h1):where(.so-form--align-spread *) {
		font-family: var(--so-text-display-family);
		font-size: var(--so-text-display-size);
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
		line-height: var(--so-text-display-line-height);
		text-transform: var(--so-text-display-transform, none);
	}
	.so-form__signature {
		margin-block-start: var(--so-space-lg);
		font-family: var(--so-text-lead-family);
		font-size: min(calc(var(--so-text-display-size) * 1.15), max(calc(100cqi / (var(--so-form-letters, 12) * 0.46)), var(--so-text-h1-size)));
		line-height: 1;
		font-weight: var(--so-text-lead-weight);
		font-style: italic;
		letter-spacing: var(--so-text-display-tracking);
		color: var(--so-color-brand);
		text-wrap: balance;
	}
	.so-form__signature:where(.so-form--tone-default *) {
		color: var(--so-surface-ink, var(--so-color-brand));
	}
	.so-form__signature:where(.so-form--tone-inverse *) {
		color: var(--so-color-accent);
	}
	.so-form__lead:where(.so-form--align-spread *) {
		white-space: pre-line;
		text-wrap: pretty;
	}
	@container so-form (min-width: 58rem) {
		.so-form__inner:where(.so-form--align-spread *) {
			grid-template-columns: minmax(0, calc((100% - var(--so-grid-gutter)) * (6 + var(--signup-copy-balance)) / 12)) minmax(0, 1fr);
			grid-template-rows: auto 1fr;
			column-gap: var(--so-grid-gutter);
			max-inline-size: none;
		}
		.so-form__intro:where(.so-form--align-spread *) {
			display: contents;
		}
		.so-form__heading:where(.so-form--align-spread *) {
			grid-area: 1 / 1 / span 2;
		}
		.so-form__inner:where(.so-form--align-spread *):where(:not(:has(.so-form__lead))) {
			row-gap: 0;
		}
		.so-form__lead:where(.so-form--align-spread *) {
			grid-area: 1 / 2;
			margin-block-start: var(--so-space-2xs);
		}
		.so-form__body:where(.so-form--align-spread *) {
			grid-area: 2 / 2;
		}
		/* A signed letter stays together from the greeting to the name. */
		.so-form__inner:where(.so-form--align-spread *):where(:has(.so-form__signature)) {
			grid-template-rows: auto;
			align-items: center;
		}
		.so-form__intro:where(.so-form--align-spread *):where(:has(> .so-form__signature)) {
			display: flex;
			grid-area: 1 / 1;
		}
		.so-form__body:where(.so-form--align-spread .so-form__intro:has(> .so-form__signature) + *) {
			grid-area: 1 / 2;
		}
		.so-form__lead:where(.so-form--align-spread .so-form__intro:has(> .so-form__signature) *) {
			margin-block-start: var(--so-space-lg);
			text-wrap: balance;
		}
		.so-form__signature:where(.so-form--align-spread *) {
			margin-block-start: var(--so-space-xl);
			/* Let longer names wrap. */
			font-size: min(calc(var(--so-text-display-size) * 1.65), max(calc(45cqi / (var(--so-form-letters, 12) * 0.46)), var(--so-text-h1-size)));
		}
	}
	@container so-form (min-width: 68rem) {
		.so-form__inner:where(.so-form--align-spread *) {
			grid-template-columns: minmax(0, calc((100% - var(--so-grid-gutter)) * (5 + var(--signup-copy-balance)) / 12)) minmax(0, 1fr);
		}
		.so-form__inner:where(.so-form--align-spread *):where(:has(.so-form__signature)) {
			grid-template-columns: minmax(0, calc((100% - var(--so-grid-gutter)) * (6 + var(--signup-copy-balance)) / 12)) minmax(0, 1fr);
		}
		.so-form__lead:where(.so-form--align-spread *),
		.so-form__body:where(.so-form--align-spread *) {
			max-inline-size: var(--so-container-reading);
		}
	}
	/* The print uses the site’s two inks, with the dark tones merging into the inverse ground. */
	.so-form__figure {
		min-inline-size: 0;
		max-inline-size: 26rem;
		margin: 0;
		margin-block: var(--so-space-lg);
	}
	.so-form__print {
		--signup-print-bleed: 0;
		position: relative;
		max-inline-size: 100%;
		overflow: hidden;
	}
	:where(.so-form__print) :global(.so-form__image) {
		display: block;
		inline-size: 100%;
		block-size: auto;
		aspect-ratio: 1;
		object-fit: cover;
	}
	.so-form__print--inked {
		isolation: isolate;
		background-color: var(--so-color-on-inverse);
	}
	:where(.so-form__print--inked) :global(.so-form__image) {
		filter: grayscale(1) contrast(1.5);
		mix-blend-mode: multiply;
	}
	.so-form__print--inked::after {
		content: '';
		position: absolute;
		inset: 0;
		background-color: var(--so-color-inverse);
		mix-blend-mode: screen;
		pointer-events: none;
	}
	.so-form__caption {
		margin-block-start: var(--so-space-sm);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		text-wrap: balance;
	}
	/* Put ink behind a caption even on a pale print. */
	.so-form__figure:where(.so-form--align-spread *) {
		max-inline-size: none;
		margin-block: 0;
	}
	.so-form__caption:where(.so-form--align-spread *) {
		text-align: end;
	}
	.so-form__caption:where(.so-form--align-spread.so-form--signed-print *) {
		padding-inline: var(--so-space-2xs);
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	@container so-form (max-width: 57.99rem) {
		.so-form__inner:where(.so-form--align-spread.so-form--pictured *) {
			display: flex;
			flex-direction: column;
			gap: 0;
		}
		.so-form__intro:where(.so-form--align-spread.so-form--pictured *) {
			display: contents;
		}
		.so-form__heading:where(.so-form--align-spread.so-form--pictured *) {
			order: -3;
		}
		.so-form__figure:where(.so-form--align-spread *) {
			order: 0;
			margin-block: var(--so-space-lg) 0;
			--edge: min(var(--signup-gutter, 0px), max(0px, (100vi - 100cqi) / 2));
			margin-inline: calc(-1 * var(--edge));
		}
		.so-form__figure:where(.so-form--align-spread.so-form--signed-print *) {
			display: grid;
			grid-template-columns: minmax(0, 1fr);
		}
		.so-form__plate:where(.so-form--align-spread.so-form--signed-print *) {
			grid-area: 1 / 1;
		}
		.so-form__caption:where(.so-form--align-spread *) {
			margin-inline: var(--edge);
		}
		.so-form__caption:where(.so-form--align-spread.so-form--signed-print *) {
			grid-area: 1 / 1;
			place-self: end;
			z-index: 1;
			max-inline-size: min(11rem, 100cqi);
			margin-block-start: 0;
		}
		.so-form__body:where(.so-form--align-spread.so-form--pictured *) {
			order: -1;
			margin-block-start: var(--so-space-md);
		}
		.so-form__lead:where(.so-form--align-spread.so-form--pictured *) {
			margin-block-start: var(--so-space-xl);
		}
	}
	/* Match the print to the height of the invitation, with a short extension to the edge of the section. */
	@container so-form (min-width: 58rem) {
		.so-form__inner:where(.so-form--align-spread.so-form--pictured *) {
			grid-template-columns: minmax(0, calc((100% - var(--so-grid-gutter)) * (6 + var(--signup-copy-balance)) / 11)) minmax(0, 1fr);
			grid-template-rows: auto auto 1fr auto auto;
			align-items: start;
			row-gap: 0;
		}
		.so-form__intro:where(.so-form--align-spread.so-form--pictured *) {
			display: contents;
		}
		.so-form__heading:where(.so-form--align-spread.so-form--pictured *) {
			grid-area: 1 / 1;
		}
		.so-form__lead:where(.so-form--align-spread.so-form--pictured *) {
			grid-area: 2 / 1;
			margin-block-start: var(--so-space-md);
			text-wrap: pretty;
		}
		.so-form__body:where(.so-form--align-spread.so-form--pictured *) {
			grid-area: 3 / 1 / span 3;
			margin-block-start: var(--so-space-lg);
		}
		/* The credit and the signature can both wrap. Give each its own row. */
		.so-form__figure:where(.so-form--align-spread *) {
			display: contents;
		}
		.so-form__plate:where(.so-form--align-spread *) {
			grid-area: 1 / 2 / span 3;
			align-self: stretch;
			position: relative;
			container-type: size;
			min-block-size: 12rem;
		}
		.so-form__plate:where(.so-form--align-spread.so-form--signed-print *) {
			grid-row: 1 / span 5;
			margin-block-end: calc(-1 * var(--signup-foot, 0px));
		}
		.so-form__print:where(.so-form--align-spread *) {
			--margin: var(--signup-gutter, 0px);
			--edge: min(var(--margin), min(var(--margin), var(--so-space-lg)) + var(--signup-print-bleed) * 1rem);
			position: absolute;
			inset-block-end: 0;
			inset-inline-end: calc(-1 * var(--edge));
			max-inline-size: none;
			inline-size: min(100cqi + var(--so-grid-gutter) + var(--edge), 100cqb + var(--so-space-md));
		}
		:where(.so-form--align-spread .so-form__print) :global(.so-form__image) {
			max-block-size: calc(100cqb + var(--so-space-md));
		}
		.so-form__caption:where(.so-form--align-spread *) {
			grid-area: 5 / 2;
			place-self: end;
			z-index: 1;
			margin-block-start: var(--so-space-2xs);
		}
		.so-form__signature:where(.so-form--align-spread.so-form--pictured *) {
			grid-area: 4 / 2;
			place-self: end;
			z-index: 1;
			margin-block: var(--so-space-sm) 0;
			text-align: end;
			font-size: clamp(var(--so-text-lead-size), 21cqi / (var(--so-form-letters, 12) * 0.4), var(--so-text-h2-size));
		}
		.so-form__signature:where(.so-form--align-spread.so-form--signed-print *) {
			background-color: var(--so-color-inverse);
			color: var(--so-color-on-inverse);
			padding-inline: var(--so-space-2xs);
		}
	}
	@container so-form (min-width: 68rem) {
		.so-form__inner:where(.so-form--align-spread.so-form--pictured *) {
			grid-template-columns: minmax(0, calc((100% - var(--so-grid-gutter)) * (5 + var(--signup-copy-balance)) / 11)) minmax(0, 1fr);
		}
	}
	.so-form__promise:where(.so-form--pictured *) {
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
	}
	.so-form__promise-note:where(.so-form--pictured *) {
		margin-block: var(--so-space-2xs) var(--so-space-md);
	}
	.so-form__body {
		min-width: 0;
		/* Pair short fields by the space available to the form. */
		container: signup-body / inline-size;
	}
	.so-form__promise {
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-transform: var(--so-text-h2-transform, none);
		color: var(--so-form-ink);
		text-wrap: balance;
	}
	.so-form__promise:where(.so-form--tone-inverse *) {
		color: var(--so-color-accent);
	}
	.so-form__promise-note {
		margin-block: var(--so-space-sm) var(--so-space-lg);
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
	}
	@container so-form (max-width: 57.99rem) {
		.so-form__promise:where(.so-form--align-spread.so-form--pictured *) {
			font-size: var(--so-text-h3-size);
			line-height: var(--so-text-h3-line-height);
		}
	}
	.so-form__promise:where(:has(+ form)) {
		margin-block-end: var(--so-space-lg);
	}
	.so-form__form {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		column-gap: var(--so-space-lg);
	}

	/* Each field spans three tracks for the label, control and feedback. The tighter gap belongs to the feedback. */
	.so-form__field {
		display: grid;
		grid-template-rows: subgrid;
		grid-row: span 3;
		grid-column: 1 / -1;
		row-gap: var(--so-space-xs);
		min-width: 0;
		margin-block-end: var(--so-space-md);
	}
	/* Only pair consecutive short answers. */
	@container signup-body (min-width: 36rem) {
		.so-form__field:where(.so-form__field--paired) {
			grid-column: auto;
		}
	}
	.so-form__field:where(:has(> .so-form__check)) {
		margin-block-end: var(--so-space-xs);
	}
	.so-form__field:where(:has(> .so-form__row)) {
		margin-block-end: 0;
	}
	/* Use the label face in sentence case, aligned with the input. */
	.so-form__label {
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-label-size, var(--so-text-small-size));
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-small-tracking);
		text-transform: none;
		color: var(--so-form-ink);
	}
	.so-form__label:where(.so-form__field > *) {
		align-self: end;
	}
	.so-form__required {
		margin-inline-start: 0.2em;
		color: var(--so-form-muted);
	}
	.so-form__flag {
		display: block;
		max-width: 40em;
		margin: 0;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
		letter-spacing: var(--so-text-small-tracking);
		text-transform: var(--so-text-small-transform, none);
		color: var(--so-form-error);
	}

	.so-form__control {
		display: block;
		width: 100%;
		min-width: 0;
		min-height: 46px;
		margin: 0;
		padding: var(--so-space-xs) var(--so-space-md);
		border: 1px solid var(--so-form-edge);
		border-radius: var(--so-radius-sm);
		background: var(--so-form-field);
		color: var(--so-form-ink);
		/* Keep typed text at least 16px to avoid zoom on focus. */
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		font-weight: var(--so-text-body-weight);
		letter-spacing: var(--so-text-body-tracking);
		text-transform: var(--so-text-body-transform, none);
		transition:
			border-color 150ms cubic-bezier(0.2, 0, 0, 1),
			background-color 150ms cubic-bezier(0.2, 0, 0, 1);
		/* Keep the label in view when the form focuses the first error. */
		scroll-margin-block-start: calc(var(--so-header-offset, 4.5rem) + 3.5rem);
	}
	.so-form__control::placeholder {
		color: var(--so-form-muted);
		opacity: 1;
	}
	/* Reserve five lines even when the visitor resizes the field. */
	.so-form__control:where(textarea) {
		min-height: calc(5lh + 2 * var(--so-space-xs) + 2px);
		resize: vertical;
		scrollbar-color: color-mix(in srgb, var(--so-form-muted) 70%, transparent) transparent;
	}
	/* Browsers may give the options their own light ground. */
	.so-form__choice:where(.so-form--tone-default *) {
		color: var(--so-color-text);
		background-color: var(--so-color-background);
	}
	.so-form__control:where(select) {
		appearance: none;
		padding-inline-end: calc(var(--so-space-md) + 18px);
		background-image: linear-gradient(45deg, transparent 50%, var(--so-form-muted) 50%), linear-gradient(135deg, var(--so-form-muted) 50%, transparent 50%);
		background-position:
			right calc(var(--so-space-md) + 5px) center,
			right var(--so-space-md) center;
		background-size: 5px 5px;
		background-repeat: no-repeat;
		opacity: 1;
	}
	.so-form__control:where(select:dir(rtl)) {
		background-position:
			left var(--so-space-md) center,
			left calc(var(--so-space-md) + 5px) center;
	}
	/* Restore the native arrow in forced colours. */
	@media (forced-colors: active) {
		.so-form__control:where(select) {
			appearance: auto;
			background-image: none;
		}
	}
	@media (hover: hover) {
		.so-form__control:where(:is(.so-form__field, .so-form__upload, .so-form__row) > :hover:not([readonly], :disabled, [aria-invalid='true'])) {
			border-color: var(--so-form-edge-hover);
		}
	}
	.so-form__control:where(:focus-visible) {
		outline: 2px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: 2px;
	}
	/* Retain the ink on read-only and disabled fields during a send. */
	.so-form__control:where(:is(.so-form__field, .so-form__upload, .so-form__row) > :is([readonly], :disabled)) {
		background-color: var(--so-form-raised);
		opacity: 1;
	}
	/* An inset second line keeps the error edge from changing the field size. */
	.so-form__control:where([aria-invalid='true']) {
		border-color: var(--so-form-error);
		box-shadow: inset 0 0 0 1px var(--so-form-error);
	}
	.so-form__control:where(:autofill) {
		-webkit-text-fill-color: var(--so-form-ink);
		box-shadow: inset 0 0 0 100vmax color-mix(in srgb, var(--so-form-tick) 6%, var(--so-form-on-tick));
	}
	/* Addresses and numbers read from the left in either page direction. */
	.so-form__control:where([type='email'], [type='tel'], [type='url']) {
		direction: ltr;
	}
	:where(.so-form__field:dir(rtl)) .so-form__control:where([type='email'], [type='tel'], [type='url']) {
		text-align: end;
	}
	.so-form__control:where([type='file']) {
		cursor: pointer;
	}
	.so-form__control:where([type='file'])::file-selector-button {
		margin-block: 0;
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
	.so-form__control:where([type='file']:disabled) {
		cursor: default;
	}
	.so-form__upload {
		min-width: 0;
	}
	.so-form__hint {
		margin: 0;
		margin-block-start: var(--so-space-2xs);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-form-muted);
		overflow-wrap: anywhere;
	}
	/* Give long examples the width of the row. */
	.so-form__hint:where(.so-form__row > *) {
		flex-basis: 100%;
		margin-block-start: calc(var(--so-space-2xs) - var(--so-space-xs));
	}
	/* The privacy line belongs above the action and spans both columns. */
	:where(.so-form__form) > :global(.so-form__privacy) {
		grid-column: 1 / -1;
		max-inline-size: min(100%, 50ch);
		margin-block: 0 var(--so-space-sm);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
		letter-spacing: var(--so-text-small-tracking);
		text-transform: var(--so-text-small-transform, none);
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
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
		letter-spacing: var(--so-text-small-tracking);
		color: var(--so-form-error);
	}
	.so-form__mark {
		flex: none;
		width: 1.05em;
		height: 1.05em;
		margin-block-start: calc((1lh - 1.05em) / 2);
	}

	/* Account for the padding each choice contributes. */
	.so-form__choices {
		min-inline-size: 0;
		row-gap: 0;
		margin: 0 0 var(--so-space-xs);
		padding: 0;
		border: 0;
	}
	/* A floated legend sits in the first track. */
	.so-form__label:where(legend) {
		float: inline-start;
		width: 100%;
		padding: 0;
	}
	.so-form__options {
		display: flex;
		flex-direction: column;
	}
	/* The entire row is a target, including the space beside a short label. */
	.so-form__option {
		position: relative;
		display: flex;
		align-items: flex-start;
		gap: var(--so-space-sm);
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

	/* Order the states from weakest to strongest at the same specificity. */
	.so-form__box {
		position: relative;
		display: grid;
		place-items: center;
		flex: none;
		width: 1.125rem;
		height: 1.125rem;
		margin-block-start: calc((1lh - 1.125rem) / 2);
		border: 1px solid var(--so-form-edge);
		border-radius: var(--so-radius-sm);
		background: var(--so-form-field);
		color: var(--so-form-on-tick);
		transition:
			border-color 150ms cubic-bezier(0.2, 0, 0, 1),
			background-color 150ms cubic-bezier(0.2, 0, 0, 1);
	}
	.so-form__box:where(.so-form__box--radio) {
		border-radius: var(--so-radius-pill);
	}
	.so-form__box:where(.so-form__toggle:checked + *) {
		border-color: var(--so-form-tick);
		background: var(--so-form-tick);
	}
	.so-form__box:where(.so-form__toggle:checked + .so-form__box--radio) {
		box-shadow: inset 0 0 0 0.3rem var(--so-form-on-tick);
	}
	.so-form__box:where(.so-form__toggle:disabled:not(:checked) + *) {
		background: var(--so-form-raised);
	}
	/* Make hover respond anywhere in the row. */
	@media (hover: hover) and (forced-colors: none) {
		.so-form__box:where(.so-form__option:hover .so-form__toggle:not(:checked, :disabled, [aria-invalid='true'], .so-form__choices[aria-invalid='true'] *) + *) {
			border-color: var(--so-form-edge-hover);
			background: var(--so-form-raised);
		}
		.so-form__box:where(.so-form__option:hover .so-form__toggle:checked:not(:disabled) + *) {
			background: color-mix(in srgb, var(--so-form-tick) 88%, var(--so-form-on-tick));
			border-color: color-mix(in srgb, var(--so-form-tick) 88%, var(--so-form-on-tick));
		}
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
	.so-form__box:where(.so-form__toggle:focus-visible + *) {
		outline: 2px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: 2px;
	}
	.so-form__tick {
		width: 0.8rem;
		height: 0.8rem;
		opacity: 0;
		transition: opacity 150ms cubic-bezier(0.2, 0, 0, 1);
	}
	.so-form__tick:where(.so-form__toggle:checked + .so-form__box *) {
		opacity: 1;
	}

	/* Use system colours where forced colours remove fills and shadows. */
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
		/* Keep the trap off the start edge to avoid horizontal scrolling on RTL pages. */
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
		width: 100%;
	}
	.so-form__send-label {
		grid-area: 1 / 1;
		min-inline-size: 0;
		overflow-wrap: anywhere;
	}
	.so-form__send-label:where(.so-form__send-label--off) {
		visibility: hidden;
	}
	/* Until connected, use the field edge as the button fill (REVIEW.md D10). The notice explains the inactive state. */
	.so-form__send:where(:disabled) {
		--so-btn-bg: color-mix(in srgb, var(--so-form-ink) 78%, transparent);
		--so-btn-bg-hover: var(--so-btn-bg);
		border-color: transparent;
		cursor: not-allowed;
		box-shadow: none;
		transform: none;
		translate: none;
	}
	/* Sending keeps the button in place and focused. */
	.so-form__send:where([aria-disabled='true']) {
		cursor: progress;
		transform: none !important;
		translate: none;
	}

	/* Place setup instructions next to the affected field. */
	.so-form__setup {
		display: flex;
		align-items: flex-start;
		gap: var(--so-space-xs);
		grid-column: 1 / -1;
		max-width: 38em;
		margin: 0 0 var(--so-space-xs);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
		letter-spacing: var(--so-text-small-tracking);
		text-transform: var(--so-text-small-transform, none);
		color: var(--so-form-muted);
	}
	.so-form__setup:where(.so-form__options > *) {
		margin-block: var(--so-space-xs) 0;
	}
	.so-form__setup:where(.so-form__field > *) {
		margin-block: calc(var(--so-space-2xs) - var(--so-space-xs)) 0;
	}
	.so-form__after {
		grid-column: 1 / -1;
		margin-block-start: var(--so-space-sm);
	}
	/* Give the fallback link a full touch target. */
	:where(.so-form__alternative) :global(a) {
		display: inline-flex;
		align-items: center;
		min-block-size: 44px;
		max-inline-size: 100%;
	}
	.so-form__alternative {
		overflow-wrap: anywhere;
		margin-block-start: var(--so-space-2xs);
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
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
	.so-form__status:where(.so-form__status--sending) {
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
		letter-spacing: var(--so-text-small-tracking);
		text-transform: var(--so-text-small-transform, none);
		color: var(--so-form-muted);
	}
	.so-form__status:where(.so-form__status--sent, .so-form__status--error) {
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		font-weight: var(--so-text-body-weight);
		letter-spacing: var(--so-text-body-tracking);
		text-transform: var(--so-text-body-transform, none);
	}
	.so-form__status:where(.so-form__status--error) {
		color: var(--so-form-error);
	}

	/* Join short button labels from 18rem. Longer labels need space for the address and its example. Over 32 characters the action keeps its own line. */
	.so-form__field:where(:has(> .so-form__row)) {
		container: signup-row / inline-size;
	}
	.so-form__row {
		display: grid;
		grid-template-columns: var(--signup-columns, minmax(0, 1fr));
		grid-template-areas: var(--signup-areas, 'hint' 'field' 'error' 'send');
	}
	:where(.so-form__row) .so-form__hint {
		grid-area: hint;
		margin-block: calc(var(--so-space-2xs) - var(--so-space-xs)) var(--so-space-xs);
	}
	/* The joined controls share a square inner edge. */
	:where(.so-form__row) .so-form__control {
		grid-area: field;
		min-width: 0;
		border-start-end-radius: var(--signup-field-end, var(--so-radius-sm));
		border-end-end-radius: var(--signup-field-end, var(--so-radius-sm));
	}
	/* The input may be LTR on an RTL page. Base its join on the direction of the row. */
	:where(.so-form__row:dir(rtl)) .so-form__control:where([type='email'], [type='tel'], [type='url']) {
		border-start-start-radius: var(--signup-field-end, var(--so-radius-sm));
		border-end-start-radius: var(--signup-field-end, var(--so-radius-sm));
		border-start-end-radius: var(--so-radius-sm);
		border-end-end-radius: var(--so-radius-sm);
	}
	:where(.so-form__row) .so-form__control:where(:focus-visible) {
		outline-offset: var(--signup-ring, 2px);
	}
	:where(.so-form__row) .so-form__error {
		grid-area: error;
		margin-block-start: var(--signup-error-gap, var(--so-space-2xs));
	}
	:where(.so-form__row) .so-form__send {
		grid-area: send;
		width: auto;
		min-width: 0;
		margin-block-start: var(--signup-send-gap, var(--so-space-xs));
		border-radius: var(--signup-send-start, var(--so-radius-button)) var(--signup-send-end, var(--so-radius-button)) var(--signup-send-end, var(--so-radius-button)) var(--signup-send-start, var(--so-radius-button));
		translate: none;
		box-shadow: none;
	}
	:where(.so-form__row) .so-form__send:where(:dir(rtl)) {
		border-radius: var(--signup-send-end, var(--so-radius-button)) var(--signup-send-start, var(--so-radius-button)) var(--signup-send-start, var(--so-radius-button)) var(--signup-send-end, var(--so-radius-button));
	}
	@container so-form (min-width: 26rem) {
		.so-form__inner:where(.so-form--tone-muted *, .so-form--tone-inverse *) {
			padding: var(--so-space-xl);
		}
		:where(.so-form__actions) .so-form__send {
			width: fit-content;
		}
	}
	@container signup-row (min-width: 18rem) {
		.so-form__row:where(.so-form__row--send-s, .so-form__row--send-m) {
			--signup-columns: minmax(0, 1fr) fit-content(55%);
			--signup-areas: 'hint hint' 'field send' 'error error';
			--signup-field-end: 0px;
			--signup-send-start: 0px;
			--signup-send-end: var(--so-radius-sm);
			--signup-send-gap: 0px;
			--signup-error-gap: var(--so-space-xs);
			--signup-ring: -4px;
		}
	}
	@container signup-row (min-width: 34.4rem) {
		.so-form__row:where(.so-form__row--send-l:not(.so-form__row--example)) {
			--signup-columns: minmax(0, 1fr) fit-content(55%);
			--signup-areas: 'hint hint' 'field send' 'error error';
			--signup-field-end: 0px;
			--signup-send-start: 0px;
			--signup-send-end: var(--so-radius-sm);
			--signup-send-gap: 0px;
			--signup-error-gap: var(--so-space-xs);
			--signup-ring: -4px;
		}
	}
	@container signup-row (min-width: 41.4rem) {
		.so-form__row:where(.so-form__row--send-l.so-form__row--example) {
			--signup-columns: minmax(0, 1fr) fit-content(55%);
			--signup-areas: 'hint hint' 'field send' 'error error';
			--signup-field-end: 0px;
			--signup-send-start: 0px;
			--signup-send-end: var(--so-radius-sm);
			--signup-send-gap: 0px;
			--signup-error-gap: var(--so-space-xs);
			--signup-ring: -4px;
		}
	}
	@container signup-row (min-width: 41.4rem) {
		.so-form__row:where(.so-form__row--send-xl:not(.so-form__row--example)) {
			--signup-columns: minmax(0, 1fr) fit-content(55%);
			--signup-areas: 'hint hint' 'field send' 'error error';
			--signup-field-end: 0px;
			--signup-send-start: 0px;
			--signup-send-end: var(--so-radius-sm);
			--signup-send-gap: 0px;
			--signup-error-gap: var(--so-space-xs);
			--signup-ring: -4px;
		}
	}
	@container signup-row (min-width: 48.4rem) {
		.so-form__row:where(.so-form__row--send-xl.so-form__row--example) {
			--signup-columns: minmax(0, 1fr) fit-content(55%);
			--signup-areas: 'hint hint' 'field send' 'error error';
			--signup-field-end: 0px;
			--signup-send-start: 0px;
			--signup-send-end: var(--so-radius-sm);
			--signup-send-gap: 0px;
			--signup-error-gap: var(--so-space-xs);
			--signup-ring: -4px;
		}
	}
	/* Wide sections pair the opening with the form. */
	@container so-form (min-width: 56rem) {
		.so-form__inner:where(.so-form--tone-muted *, .so-form--tone-inverse *) {
			padding: var(--so-space-2xl);
		}
	}

	/* On a dark opening the larger field reverses the palette. Leave space before a button with the same fill. */
	.so-form__row:where(.so-form--align-spread.so-form--pictured *) {
		column-gap: var(--so-space-xs);
	}
	.so-form__control:where(.so-form--align-spread.so-form--pictured .so-form__row > *) {
		--so-form-field: var(--so-surface-ink, var(--so-color-background));
		--so-form-ink: var(--so-surface-ink-text, var(--so-color-text));
		--so-form-muted: color-mix(in srgb, var(--so-form-ink) 76%, var(--so-form-field));
		--so-form-error: var(--so-surface-ink-text, var(--so-color-error));
		min-height: 64px;
		font-size: var(--so-text-lead-size);
	}
	.so-form__control:where(.so-form--align-spread.so-form--pictured .so-form__row > :focus-visible) {
		outline-color: var(--so-surface-ink-text, var(--so-color-focus));
	}
	.so-form__control:where(.so-form--align-spread.so-form--pictured .so-form__row > [aria-invalid='true']) {
		border-color: var(--so-form-field);
		box-shadow: inset 0 0 0 3px var(--so-form-field), inset 0 0 0 5px var(--so-form-error);
	}
</style>
