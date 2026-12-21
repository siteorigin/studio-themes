<script>
	/**
	 * Contact form, plain: an eyebrow, a heading and supporting copy, then the form's fields, an optional privacy notice
	 * and the send button, with the form's own messages under it. It keeps the contract and carries no design: redesign
	 * it in the theme's own language.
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
	import { visitorLanguage, visitorText } from '../runtime/visitor-text.js';
	import { siteAddress } from '../runtime/site-address.js';
	import SoRichText from '../runtime/RichText.svelte';
	import SoImage from '../runtime/Image.svelte';
	import SoTurnstile from '../runtime/Turnstile.svelte';

	let {
		eyebrow = '',
		heading = 'Send a letter to the editors',
		headingLevel = 'h2',
		lead = 'We print a few letters in every issue, edited for length, with the writer’s name and town. Tips and corrections get a reply within a week.',
		stamp = { assetId: null, alt: '' },
		provider = 'endpoint',
		endpoint = '',
		accessKey = '',
		turnstileSiteKey = '',
		formName = 'contact',
		fields,
		allRequiredNote = 'Every blank is needed.',
		submitLabel = '',
		successMessage = '',
		errorMessage = '',
		privacyNotice = [],
		redirect = null,
		variant_tone = 'default',
		variant_layout = 'beside',
		so_text,
		so_editing,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const uid = $props.id();
	// As a postcard: the first long answer is the message, on the card's start half; the other fields are the sender's
	// lines under the stamp.
	const postcard = $derived(variant_layout === 'postcard');
	// As a sentence: each label runs on into its blank, and the blank into the next label.
	const sentence = $derived(variant_layout === 'sentence');
	const message = $derived((fields ?? []).findIndex((field) => field?.type === 'textarea'));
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
	const language = visitorLanguage();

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
	// A required group of checkboxes is one the browser cannot check on its own (it knows no "at least one"): until the
	// page is live the form cannot send, or it would post the group unanswered. Where scripts never run it says so.
	const asksGroup = $derived((fields ?? []).some((field) => field?.type === 'checkboxes' && !!field?.required));
	const waiting = $derived(asksGroup && !live);
	// The key each answer is sent under. Two answers under one key reach the service as one field twice.
	// Netlify Forms keeps every answer to a group of checkboxes only under a list's name, which ends in [].
	const names = $derived((fields ?? []).map((field, i) => fieldName(field, i) + (provider === 'netlify' && field?.type === 'checkboxes' ? '[]' : '')));
	const ambiguous = $derived(new Set(names.map((name) => name.replace(/\[\]$/, ''))).size < names.length);
	// A required question with no choices could not be answered, and an optional one asks nothing.
	const unchoosable = $derived((fields ?? []).some((field) => ['choice', 'select', 'checkboxes'].includes(field?.type) && !choicesOf(field).length));
	// A required consent box with no words of its own asks the visitor to agree to nothing they can read: the form
	// refuses to send, says why, and leaves the box out of the page (in Edit it stays, flagged).
	const blindConsent = (field) => field?.type === 'checkbox' && !!field?.required && !String(field?.label ?? '').trim();
	const unstated = $derived((fields ?? []).some(blindConsent));
	const ready = $derived(connected && !ambiguous && !unchoosable && !unstated);
	// A hidden field is sent with the answers and never shown.
	const isHidden = (field) => field?.type === 'hidden';
	// Where every field is required the sentence says so once, rather than starring the words before each blank.
	const asked = $derived((fields ?? []).filter((field) => !isHidden(field)));
	const saidOnce = $derived(sentence && has(allRequiredNote) && asked.length > 0 && asked.every((field) => field.required));
	// What a field is called: its label, else its placeholder, else the name it is sent under in words ("phone-number"
	// reads "Phone number"), else, for a name that has no words ("__"), its place in the form in the page's language
	// ("Question 3"), so no control is ever left without a name. The name it is sent under stays as it is.
	const labelOf = (field, i) => String(field?.label ?? '').trim() || String(field?.placeholder ?? '').trim() || wordsOf(names[i]) || `${questionWord()} ${i + 1}`;
	const QUESTION = { en: 'Question', es: 'Pregunta', fr: 'Question', de: 'Frage', pt: 'Pergunta', it: 'Domanda', nl: 'Vraag', ja: '質問', zh: '问题', 'zh-hant': '問題', ko: '질문', ar: 'سؤال', he: 'שאלה' };
	const UNSTATED = {
		en: 'A consent box in this form has no words to agree to yet, so it cannot be sent.',
		es: 'Una casilla de consentimiento de este formulario aún no tiene texto que aceptar, así que no se puede enviar.',
		fr: 'Une case de consentement de ce formulaire n’a pas encore de texte à accepter, il ne peut donc pas être envoyé.',
		de: 'Ein Zustimmungsfeld in diesem Formular hat noch keinen Text, dem man zustimmen kann, daher kann es nicht gesendet werden.',
		pt: 'Uma caixa de consentimento deste formulário ainda não tem texto para aceitar, por isso não pode ser enviado.',
		it: 'Una casella di consenso di questo modulo non ha ancora un testo da accettare, quindi non può essere inviato.',
		nl: 'Een toestemmingsvakje in dit formulier heeft nog geen tekst om mee in te stemmen, dus het kan niet worden verzonden.',
		ja: 'このフォームの同意チェックボックスには同意する内容がまだないため、送信できません。',
		zh: '此表单中的同意复选框尚无可同意的内容，因此无法发送。',
		'zh-hant': '此表單中的同意核取方塊尚無可同意的內容，因此無法傳送。',
		ko: '이 양식의 동의 확인란에 아직 동의할 내용이 없어 보낼 수 없습니다.',
		ar: 'في هذا النموذج مربع موافقة ليس له نص للموافقة عليه بعد، لذا لا يمكن إرساله.',
		he: 'בטופס זה יש תיבת הסכמה שעדיין אין בה טקסט להסכים לו, ולכן אי אפשר לשלוח אותו.'
	};
	const NEEDS_SCRIPT = {
		en: 'This form needs JavaScript to check its answers before it can be sent.',
		es: 'Este formulario necesita JavaScript para comprobar las respuestas antes de enviarse.',
		fr: 'Ce formulaire a besoin de JavaScript pour vérifier les réponses avant d’être envoyé.',
		de: 'Dieses Formular braucht JavaScript, um die Antworten vor dem Senden zu prüfen.',
		pt: 'Este formulário precisa de JavaScript para verificar as respostas antes de ser enviado.',
		it: 'Questo modulo ha bisogno di JavaScript per controllare le risposte prima dell’invio.',
		nl: 'Dit formulier heeft JavaScript nodig om de antwoorden te controleren voordat het wordt verzonden.',
		ja: 'このフォームは送信前に回答を確認するため、JavaScript が必要です。',
		zh: '此表单需要 JavaScript 才能在发送前检查回答。',
		'zh-hant': '此表單需要 JavaScript 才能在傳送前檢查回答。',
		ko: '이 양식은 보내기 전에 답변을 확인하려면 JavaScript가 필요합니다.',
		ar: 'يحتاج هذا النموذج إلى JavaScript للتحقق من الإجابات قبل إرساله.',
		he: 'הטופס הזה צריך JavaScript כדי לבדוק את התשובות לפני השליחה.'
	};
	// The page's language as these tables have it: its own code, its base language, or English when it has neither.
	function tableLanguage(table) {
		const code = String(language?.() ?? 'en').toLowerCase();
		if (Object.hasOwn(table, code)) return code;
		if (/^zh-(hant|tw|hk|mo)/.test(code)) return 'zh-hant';
		const base = code.split('-')[0];
		return Object.hasOwn(table, base) ? base : 'en';
	}
	const questionWord = () => QUESTION[tableLanguage(QUESTION)];
	function wordsOf(name) {
		const words = String(name ?? '')
			.replace(/\[\]$/, '')
			.replace(/[-_]+/g, ' ')
			.trim();
		return words.charAt(0).toUpperCase() + words.slice(1);
	}
	// A question or a consent box with no label of its own: in Edit it says so, since its words are what the visitor
	// agrees to or answers.
	const unlabelled = (field) => ['choice', 'checkboxes', 'checkbox'].includes(field?.type) && !String(field?.label ?? '').trim();

	// Why the form cannot send yet, said above its first field and read with the form; and, once it can, the line under
	// it that says how sending went.
	const setup = $derived(!connected ? text().formNotConnected : ambiguous ? text().formDuplicateNames : unchoosable ? text().formNoChoices : unstated ? UNSTATED[tableLanguage(UNSTATED)] : '');
	// The consent notice in English on a page in a language it has no words for says so.
	// The note in English on a page in a language it has no words for says so.
	const scriptLang = $derived(tableLanguage(NEEDS_SCRIPT) === 'en' && !/^en\b/.test(String(language?.() ?? 'en').toLowerCase()) ? 'en' : undefined);
	const setupLang = $derived(connected && !ambiguous && !unchoosable && unstated && tableLanguage(UNSTATED) === 'en' && !/^en\b/.test(String(language?.() ?? 'en').toLowerCase()) ? 'en' : undefined);
	// The author's own words for how sending went, trimmed: words that are only spaces give way to the page's own.
	const sentWords = $derived(String(successMessage ?? '').trim() || text().formSent);
	const failedWords = $derived(String(errorMessage ?? '').trim() || text().formFailed);
	const notice = $derived(!ready ? '' : status === 'sending' ? text().formSendingStatus : status === 'sent' ? sentWords : '');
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
	// A required group of checkboxes says up front, under its legend, that at least one is wanted; when it is left empty
	// the same line turns to the error's colour, so nothing moves and the controls keep the one description.
	const asksSome = (field) => field?.type === 'checkboxes' && !!field?.required;
	const describedBy = (field, i) => [asksSome(field) && uid + '-' + i + '-some', hintOf(field) && uid + '-' + i + '-hint', problems[i] && !asksSome(field) && uid + '-' + i + '-error'].filter(Boolean).join(' ') || undefined;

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

<!-- In Edit only: a question or consent box that needs words of its own before it can be published. -->
{#snippet setupFlag(field)}{#if so_editing && unlabelled(field)}<p class="so-form__flag">{field.type === 'checkbox' ? 'Give this checkbox a label: it is what the visitor agrees to.' : 'Give this question a label: it is what the visitor answers.'}</p>{/if}{/snippet}

{#snippet required(field)}{#if field.required && !saidOnce}<span class="so-form__required" aria-hidden="true">*</span>{/if}{/snippet}

<!-- Read with its control. The browser's words claim no language; a group of checkboxes says what is missing in the
     page's own. -->
{#snippet fieldError(i)}{#if problems[i] && !asksSome(fields?.[i])}<p class="so-form__error" id={uid + '-' + i + '-error'}>{#if fields?.[i]?.type === 'checkboxes'}{problems[i]}{:else}<bdi lang="" dir="auto">{problems[i]}</bdi>{/if}</p>{/if}{/snippet}

<!-- The box drawn for a checkbox or radio button beside its words; the button itself covers the whole row, so the row is
     the target. -->
{#snippet box(radio)}<span class={['so-form__box', radio && 'so-form__box--radio']} aria-hidden="true">{#if !radio}<svg class="so-form__tick" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.75 8.25 6.75 11.25 12.25 5" /></svg>{/if}</span>{/snippet}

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

<!-- A question answered in one control: its name, the control, then what it takes and what is wrong with it. -->
{#snippet answer(field, i)}
	<label class={['so-form__label', so_o?.label]} for={uid + '-' + i}>{labelOf(field, i)}{@render required(field)}</label>
	{@render control(field, i)}
	{@render hint(field, i)}
	{@render fieldError(i)}
{/snippet}

{#snippet entry(field, i)}
	{#if field.type === 'choice' || field.type === 'checkboxes'}
		<!-- Radio buttons are a radio group, so it can say its answer is missing; a group of checkboxes is a group by
		     its legend. Disabled while a message sends: its answers were already taken. Only a radio button says the
		     group is required: a required checkbox would have to be ticked itself. -->
		<fieldset class="so-form__field so-form__choices" role={field.type === 'choice' ? 'radiogroup' : undefined} aria-required={field.type === 'choice' && field.required ? 'true' : undefined} aria-invalid={problems[i] ? 'true' : undefined} disabled={status === 'sending'}>
			<legend class={['so-form__label', so_o?.label]}>{labelOf(field, i)}{@render required(field)}</legend>
			{#if asksSome(field)}<p class={['so-form__hint', problems[i] && 'so-form__hint--error']} id={uid + '-' + i + '-some'}>{problems[i] || text().formChooseSome}</p>{/if}
			{@render setupFlag(field)}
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
					{@render box(field.type === 'choice')}<span class={['so-form__option-text', so_o?.label]}>{choice.label}</span>
				</label>
			{/each}
			{@render hint(field, i)}
			{@render fieldError(i)}
		</fieldset>
	{:else if isHidden(field)}
		<!-- Never shown: its value, else the page it is sent from, as the router has it now. -->
		<input type="hidden" name={names[i]} value={String(field.value ?? '').trim() || page.url.pathname} />
	{:else if field.type === 'checkbox'}
		{#if so_editing || !blindConsent(field)}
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
				{@render box(false)}<span class={['so-form__option-text', so_o?.label]}>{labelOf(field, i)}{@render required(field)}</span>
			</label>
			{@render setupFlag(field)}
			{@render hint(field, i)}
			{@render fieldError(i)}
		</div>
		{/if}
	{:else}
		<div class={['so-form__field', postcard && (i === message ? 'so-form__field--message' : 'so-form__field--line'), sentence && (field.type === 'textarea' ? 'so-form__field--long' : 'so-form__field--blank')]}>
			{@render answer(field, i)}
		</div>
	{/if}
{/snippet}

<!-- Why the form cannot send yet, over its fields. -->
{#snippet whyNot()}
	{#if setup}<p class="so-form__setup" id={uid + '-setup'} lang={setupLang}><svg class="so-form__mark" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="6.25" /><path d="M8 7.5v3.75" /><circle cx="8" cy="4.9" r="0.9" fill="currentColor" stroke="none" /></svg><span>{setup}</span></p>
	{:else if ready && waiting}<p class={['so-form__setup', 'so-state-off']} id={uid + '-script'} lang={scriptLang}><svg class="so-form__mark" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="6.25" /><path d="M8 7.5v3.75" /><circle cx="8" cy="4.9" r="0.9" fill="currentColor" stroke="none" /></svg><span>{NEEDS_SCRIPT[tableLanguage(NEEDS_SCRIPT)]}</span></p>{/if}
{/snippet}

<!-- Said once for the whole sentence, before its first blank. -->
{#snippet allRequired()}{#if saidOnce}<p data-so-text={so_text?.('allRequiredNote')} class="so-form__all">{allRequiredNote}</p>{/if}{/snippet}

<!-- What closes the form: the spam trap, the privacy notice and the button. -->
{#snippet closing()}
	<!-- The spam trap: hidden from people and their screen readers, filled in by bots. Web3Forms' is a checkbox, which
	     is only sent when ticked. -->
	<div class="so-form__trap so-visually-hidden" aria-hidden="true">
		{#if provider === 'web3forms'}
			<input class="so-form__bait" type="checkbox" name={honeypot} tabindex="-1" autocomplete="off" />
		{:else}
			<label>{text().formHoneypot} <input class="so-form__bait" type="text" name={honeypot} tabindex="-1" autocomplete="off" /></label>
		{/if}
	</div>
	{#if has(privacyNotice)}<SoRichText id={uid + '-privacy'} data-so-text={so_text?.('privacyNotice')} value={privacyNotice} class="so-form__privacy" />{/if}
	{#if siteKey}<SoTurnstile bind:this={check} {siteKey} />{/if}
	<!-- While a message sends the button keeps its focus and says so; it cannot send again until the reply. -->
	<div class="so-form__actions">
		<!-- Both words share one cell, so the button keeps the wider one's size while it sends; only the one in force
		     is read out. -->
		<button class={['so-btn', 'so-btn--primary', 'so-form__send', so_o?.submit]} type="submit" disabled={!ready || unchecked || waiting} aria-disabled={status === 'sending' ? 'true' : undefined}>
			<span class={['so-form__send-label', status === 'sending' && 'so-form__send-label--off']} aria-hidden={status === 'sending' ? 'true' : undefined}>{String(submitLabel ?? '').trim() || text().formSubmit}</span>
			<span class={['so-form__send-label', status !== 'sending' && 'so-form__send-label--off']} aria-hidden={status !== 'sending' ? 'true' : undefined}>{text().formSending}</span>
		</button>
	</div>
{/snippet}

<section class={['so-form', 'so-section', `so-form--tone-${variant_tone}`, postcard && 'so-form--postcard', sentence && 'so-form--sentence', postcard && message !== 0 && 'so-form--postcard-below', postcard && message < 0 && 'so-form--postcard-plain', so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
	<div class={['so-form__inner', so_o?.container]}>
		{#if has(eyebrow) || has(heading) || has(lead)}
			<div class={['so-form__intro', so_o?.intro]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['so-form__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
				{#if has(heading)}
					<div class={['so-form__title', postcard && so_o?.postcardTitle]}>
						{#if headingLevel === 'h1'}<h1 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h1>
						{:else if headingLevel === 'h3'}<h3 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h3>
						{:else if headingLevel === 'h4'}<h4 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h4>
						{:else if headingLevel === 'h5'}<h5 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h5>
						{:else if headingLevel === 'h6'}<h6 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h6>
						{:else}<h2 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h2>
						{/if}
					</div>
				{/if}
				{#if has(lead)}<div class={['so-form__standfirst', postcard && so_o?.postcardLead]}><p data-so-text={so_text?.('lead')} class={['so-form__lead', so_o?.lead]}>{lead}</p></div>{/if}
			</div>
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
			aria-describedby={[setup && uid + '-setup', ready && waiting && uid + '-script', has(privacyNotice) && uid + '-privacy'].filter(Boolean).join(' ') || undefined}
			aria-busy={status === 'sending'}
			novalidate={live || undefined}
			data-keep-draft
			ondraftsendstate={(event) => (status = event.detail === 'sending' ? 'sending' : 'idle')}
			onsubmit={submit}
		>
			{#if provider === 'netlify'}<input type="hidden" name="form-name" value={netlifyName} />{/if}
			{#if provider === 'web3forms'}<input type="hidden" name="access_key" value={key} />{/if}
			{#if nativeRedirect}<input type="hidden" name="redirect" value={nativeRedirect} />{/if}
			{#if postcard}
				<!-- The stamp and its postmark: the card's picture, said nowhere else because it says nothing. -->
				<div class="so-form__stamp" aria-hidden="true">
					<div class="so-form__stamp-face">{#if has(stamp)}<SoImage image={{ ...stamp, alt: '', decorative: true }} sizes="8rem" class="so-form__stamp-image" />{/if}</div>
					<svg class="so-form__postmark" viewBox="0 0 150 84" fill="none" stroke="currentColor" stroke-width="2" focusable="false"><circle cx="42" cy="42" r="40" /><circle cx="42" cy="42" r="27" /><path d="M84 18q8-7 16 0t16 0 16 0 16 0M86 34q8-7 16 0t16 0 16 0 14 0M86 50q8-7 16 0t16 0 16 0 14 0M84 66q8-7 16 0t16 0 16 0 16 0" /></svg>
				</div>
			{/if}
			<!-- Why it cannot send yet, before the first field, so it is read before anything is typed: the form is described by
			     it, and its button stays disabled. Without scripts, a form that must check its answers first says so here too, in
			     the visitor's language; it goes once the page's script runs. -->
			{#if postcard && message === 0}
				<!-- The card's two sides: the message, and the sender's lines under the stamp. -->
				<div class={['so-form__field', 'so-form__field--message', so_o?.messageSide]}>
					{@render answer(fields[0], 0)}
				</div>
				<div class={['so-form__sender', so_o?.senderSide]}>
					{@render whyNot()}
					{#each fields as field, i (field.id)}{#if i > 0}{@render entry(field, i)}{/if}{/each}
					{@render closing()}
				</div>
			{:else}
				{@render whyNot()}
				{@render allRequired()}
				{#each fields as field, i (field.id)}{@render entry(field, i)}{/each}
				{@render closing()}
			{/if}
		</form>
		<!-- Live regions stay in the page, outside the busy form, so their changes are announced: why the form cannot send
		     yet or how sending goes, and an error. Empty, they show nothing. -->
		<div class="so-form__messages">
			<p class={['so-form__status', `so-form__status--${noticeKind}`]} role="status">{notice}</p>
			<p class="so-form__status so-form__status--error" role="alert">{#if status === 'error'}{failedWords}{/if}</p>
		</div>
	</div>
</section>

<style>
	/*
	 * Broadsheet's letter form: a conventional form in one column, each label above its field, square fields edged in
	 * the ink and the theme's own button. The kicker, heading and an italic standfirst stand over it on a phone and in a
	 * start rail beside it from desktop, as the colophon of ways to write in does. Each tone paints its ground; the
	 * colours a field is drawn in are set here once for every ground.
	 */
	.so-form {
		container: contact / inline-size;
		align-content: center;
		--so-form-ink: var(--so-color-text);
		--so-form-quiet: var(--so-color-muted);
		--so-form-field: var(--so-color-background);
		/* A control's edge, not a hairline: 3:1 against the field and the ground on every tone. */
		--so-form-edge: color-mix(in srgb, currentColor 64%, transparent);
		--so-form-raised: color-mix(in srgb, var(--so-color-text) 6%, var(--so-color-background));
		--so-form-error: var(--so-color-error);
		padding-block: var(--so-space-section);
		padding-inline: max(var(--so-container-gutter), calc((100% - var(--so-container-content)) / 2));
		background-color: var(--so-color-background);
		color: var(--so-form-ink);
	}
	.so-form:where(.so-form--tone-muted) {
		background-color: var(--so-color-surface-alt);
	}
	/* On the dark ground a field is one step above it rather than a white hole, and the browser draws its own parts of
	   the controls (the caret, the ticks, a dropdown's list) for a dark page. */
	.so-form:where(.so-form--tone-inverse) {
		--so-form-ink: var(--so-color-on-inverse);
		--so-form-quiet: color-mix(in srgb, var(--so-color-on-inverse) 80%, var(--so-color-inverse));
		--so-form-field: color-mix(in srgb, var(--so-color-on-inverse) 6%, var(--so-color-inverse));
		--so-form-raised: color-mix(in srgb, var(--so-color-on-inverse) 14%, var(--so-color-inverse));
		--so-form-error: var(--so-color-error-on-inverse);
		background-color: var(--so-color-inverse);
		color-scheme: dark;
	}

	/* Phone first: the kicker, heading and standfirst, then the form on a measure of its own. */
	.so-form__inner {
		--form-split: 5;
		display: grid;
		width: 100%;
		margin-inline: auto;
		grid-template-columns: minmax(0, 1fr);
		align-items: start;
	}
	.so-form__intro {
		--postcard-title-split: 7;
		display: grid;
		min-width: 0;
	}
	/* The opening's parts open up going down (REVIEW.md D19): the kicker `space.lg` over the heading, the heading
	   `space.md` over the standfirst, the form `space.xl` under the standfirst while it stands below it. */
	.so-form__eyebrow {
		margin-block-end: var(--so-space-lg);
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
	/* The heading and the standfirst take the reading measure, or the rail beside the form, and no narrower cap of
	   their own (REVIEW.md D4, D5). */
	.so-form__heading {
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-transform: var(--so-text-h2-transform, none);
		text-wrap: balance;
	}
	/* As the page's title (Heading 1) it opens the page, at the size of one. */
	.so-form__heading:where(h1) {
		font-family: var(--so-text-h1-family);
		font-size: var(--so-text-h1-size);
		line-height: var(--so-text-h1-line-height);
		font-weight: var(--so-text-h1-weight);
		letter-spacing: var(--so-text-h1-tracking);
		text-transform: var(--so-text-h1-transform, none);
	}
	/* The standfirst in the ground's own ink, not the small print's grey (REVIEW.md D8). */
	.so-form__lead {
		max-width: var(--so-container-reading);
		margin-block-start: var(--so-space-md);
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-lead-weight);
		letter-spacing: var(--so-text-lead-tracking);
		text-transform: var(--so-text-lead-transform, none);
		font-style: italic;
		text-wrap: pretty;
	}

	.so-form__title,
	.so-form__standfirst {
		min-width: 0;
	}

	/* The form: one field under another, each label 8px over its field and fields 24px apart. */
	.so-form__form {
		--form-sentence-scale: 100;
		--postcard-message-split: 7;
		--postcard-stamp-scale: 100;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		row-gap: var(--so-space-lg);
		max-width: var(--so-container-reading);
		min-width: 0;
	}
	.so-form__form:where(:not(:first-child)) {
		margin-block-start: var(--so-space-xl);
	}
	.so-form__field {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		row-gap: var(--so-space-xs);
		min-width: 0;
	}
	/* A field's name (a question's legend too): the label face at `text.label`, the input's x-height, at 600 and in
	   sentence case, so the reader reads the question at the size they type the answer, apart from the `text.small`
	   hints, notes and errors (REVIEW.md D20). */
	.so-form__label {
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-label-size, var(--so-text-small-size));
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-small-tracking);
		text-transform: none;
	}
	.so-form__required {
		margin-inline-start: 0.2em;
		color: var(--so-form-quiet);
	}

	/* A field: square, edged in the ink, typed into in the reading face (never under 16px, so phones keep their zoom). */
	.so-form__control {
		display: block;
		width: 100%;
		min-width: 0;
		min-height: 48px;
		margin: 0;
		padding-block: var(--so-space-xs);
		padding-inline: var(--so-space-sm);
		border: 1px solid var(--so-form-edge);
		border-radius: 0;
		background-color: var(--so-form-field);
		color: var(--so-form-ink);
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		font-weight: var(--so-text-body-weight);
		letter-spacing: var(--so-text-body-tracking);
		text-transform: var(--so-text-body-transform, none);
		/* Jumped to when it is the first one wrong, a field keeps its label in view under the masthead. */
		scroll-margin-block-start: calc(var(--so-header-offset, 4.5rem) + 3.5rem);
	}
	.so-form__control::placeholder {
		color: var(--so-form-quiet);
		opacity: 1;
	}
	/* A letter opens six lines tall and is never dragged shorter than that. */
	.so-form__control:where(textarea) {
		min-height: calc(6lh + 2 * var(--so-space-xs) + 2px);
		resize: vertical;
	}
	/* A dropdown draws its own chevron in the ink at the end its text runs to, with room kept for it. */
	.so-form__control:where(select) {
		appearance: none;
		padding-inline-end: calc(var(--so-space-sm) + 1.25rem);
		background-image: linear-gradient(45deg, transparent 50%, currentColor 50%), linear-gradient(135deg, currentColor 50%, transparent 50%);
		background-position:
			right calc(var(--so-space-sm) + 5px) center,
			right var(--so-space-sm) center;
		background-size: 5px 5px;
		background-repeat: no-repeat;
		opacity: 1;
	}
	.so-form__control:where(select:dir(rtl)) {
		background-position:
			left var(--so-space-sm) center,
			left calc(var(--so-space-sm) + 5px) center;
	}
	@media (forced-colors: active) {
		.so-form__control:where(select) {
			appearance: auto;
			background-image: none;
		}
	}
	@media (hover: hover) {
		.so-form__control:where(:hover:not([readonly], :disabled, [aria-invalid='true'])) {
			border-color: currentColor;
		}
	}
	/* Read-only (a dropdown or chooser disabled) while its message sends: a raised fill, the words still at full strength. */
	.so-form__control:where([readonly], :disabled) {
		background-color: var(--so-form-raised);
		opacity: 1;
	}
	/* Wrong: a second pixel of edge inside the first, in the error colour, with the words under it, so it never rests on
	   colour alone. Focused, the theme's ring takes its place. */
	.so-form__control:where([aria-invalid='true']) {
		border-color: var(--so-form-error);
	}
	.so-form__control:where([aria-invalid='true']:not(:focus-visible)) {
		outline: 1px solid var(--so-form-error);
		outline-offset: -2px;
	}
	/* The browser's autofill keeps the field's own fill and ink. */
	.so-form__control:where(:autofill) {
		-webkit-text-fill-color: var(--so-form-ink);
		caret-color: var(--so-form-ink);
		box-shadow: inset 0 0 0 100vmax var(--so-form-field);
	}
	/* The browser's calendar and clock buttons, drawn in the field's own ink: its own icons follow the page's colour
	   scheme, not the field's, so they all but vanish on a dark look's field. */
	.so-form__control::-webkit-calendar-picker-indicator {
		background: currentColor;
		mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='square'%3E%3Cpath d='M8 2v4M16 2v4M3 10h18'/%3E%3Cpath d='M3 4h18v18H3z'/%3E%3C/svg%3E") center / 1.125em no-repeat;
		forced-color-adjust: none;
		cursor: pointer;
	}
	.so-form__control:where([type='time'])::-webkit-calendar-picker-indicator {
		mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='square'%3E%3Ccircle cx='12' cy='12' r='10'/%3E%3Cpath d='M12 6v6l4 2'/%3E%3C/svg%3E");
	}
	/* Addresses and numbers are typed left to right, whichever way the page runs, and start where the page's text does. */
	.so-form__control:where([type='email'], [type='tel'], [type='url']) {
		direction: ltr;
	}
	.so-form__control:where(:dir(rtl) [type='email'], :dir(rtl) [type='tel'], :dir(rtl) [type='url']) {
		text-align: end;
	}
	/* A file chooser: the browser's button square and edged as a field is, then the name of the file. */
	.so-form__control:where([type='file']) {
		cursor: pointer;
	}
	.so-form__control:where([type='file'])::file-selector-button {
		margin-block: 0;
		margin-inline: 0 var(--so-space-sm);
		padding-block: 0;
		padding-inline: var(--so-space-sm);
		border: 1px solid var(--so-form-edge);
		border-radius: 0;
		background-color: var(--so-form-raised);
		color: var(--so-form-ink);
		font: inherit;
		cursor: inherit;
	}
	.so-form__control:where([type='file']:disabled) {
		cursor: default;
	}

	/* Why the form cannot send yet, the only word on its disabled button: the forms' shared notice, small and quiet
	   with its information mark, so it reads as a statement about the form rather than a field's help, a little closer
	   to the first field than the fields are to one another. */
	.so-form__setup {
		display: flex;
		align-items: flex-start;
		gap: var(--so-space-xs);
		max-width: 38em;
		margin: 0;
		margin-block-end: calc(var(--so-space-sm) - var(--so-space-lg));
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
		letter-spacing: var(--so-text-small-tracking);
		text-transform: var(--so-text-small-transform, none);
		color: var(--so-form-quiet);
	}
	/* A mark one line tall, level with the first line of a notice that wraps. */
	.so-form__mark {
		flex: none;
		width: 1.05em;
		height: 1.05em;
		margin-block-start: calc((1lh - 1.05em) / 2);
	}
	/* In Edit, a question or consent box with no words of its own says so, small and in the error colour. */
	.so-form__flag {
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

	/* What a field takes and what is wrong with it: small type under the field. */
	.so-form__hint,
	.so-form__error {
		max-width: 34em;
		margin: 0;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
		letter-spacing: var(--so-text-small-tracking);
		text-transform: var(--so-text-small-transform, none);
		color: var(--so-form-quiet);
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
	.so-form__error,
	.so-form__hint:where(.so-form__hint--error) {
		color: var(--so-form-error);
	}

	/* A question with choices: its legend as a label, then one choice a line. */
	.so-form__choices {
		min-inline-size: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}
	:where(.so-form__choices) > .so-form__label {
		margin-block-end: var(--so-space-xs);
		padding: 0;
	}
	/* Each choice is a row at least 44px tall, all of it the target: the button itself covers the row, unseen, and the
	   square drawn beside the words sits on their first line. */
	.so-form__option {
		position: relative;
		display: flex;
		align-items: start;
		gap: var(--so-space-sm);
		min-block-size: 44px;
		padding-block: calc((44px - 1lh) / 2);
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		font-weight: var(--so-text-body-weight);
		letter-spacing: var(--so-text-body-tracking);
		text-transform: var(--so-text-body-transform, none);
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
	/* The square (a circle for a radio button), edged as a field is; chosen, it fills with the ink. */
	.so-form__box {
		display: grid;
		place-items: center;
		flex: none;
		width: 1.125rem;
		height: 1.125rem;
		margin-block-start: calc((1lh - 1.125rem) / 2);
		border: 1px solid var(--so-form-edge);
		border-radius: 0;
		background-color: var(--so-form-field);
	}
	.so-form__box:where(.so-form__box--radio) {
		border-radius: var(--so-radius-pill);
	}
	:where(.so-form__toggle:checked) + .so-form__box {
		border-color: var(--so-form-ink);
		background-color: var(--so-form-ink);
	}
	/* The chosen radio button: a dot of ink inside a ring of the field's own fill. */
	:where(.so-form__toggle:checked) + .so-form__box:where(.so-form__box--radio) {
		background-image: radial-gradient(circle, var(--so-form-ink) 0 0.2rem, var(--so-form-field) calc(0.2rem + 0.5px) 0.4rem, var(--so-form-ink) calc(0.4rem + 0.5px));
	}
	:where(.so-form__toggle:focus-visible) + .so-form__box {
		outline: 2px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: 2px;
	}
	/* Wrong: the error edge, doubled inside while the box is not focused; focused, the theme's ring outside it shows
	   where the keyboard is. */
	:where(.so-form__toggle[aria-invalid='true']:not(:checked), .so-form__choices[aria-invalid='true'] .so-form__toggle:not(:checked)) + .so-form__box {
		border-color: var(--so-form-error);
	}
	:where(.so-form__toggle[aria-invalid='true']:not(:checked, :focus-visible), .so-form__choices[aria-invalid='true'] .so-form__toggle:not(:checked, :focus-visible)) + .so-form__box {
		outline: 1px solid var(--so-form-error);
		outline-offset: -2px;
	}
	:where(.so-form__toggle:disabled:not(:checked)) + .so-form__box {
		background-color: var(--so-form-raised);
	}
	@media (hover: hover) {
		:where(.so-form__option:hover .so-form__toggle:not(:checked, :disabled, [aria-invalid='true'], fieldset[aria-invalid='true'] *)) + .so-form__box {
			border-color: currentColor;
		}
	}
	/* The tick in the field's own fill, so the edge above keeps the ink it is mixed from. */
	.so-form__tick {
		width: 0.8rem;
		height: 0.8rem;
		color: var(--so-form-field);
		opacity: 0;
	}
	:where(.so-form__toggle:checked + .so-form__box) .so-form__tick {
		opacity: 1;
	}
	/* Forced colours drop fills: the drawn boxes take the system's colours, a chosen one its highlight. */
	@media (forced-colors: active) {
		.so-form__box {
			forced-color-adjust: none;
			border-color: CanvasText;
			background-color: Canvas;
		}
		.so-form__tick {
			color: Canvas;
		}
		:where(.so-form__toggle:checked) + .so-form__box {
			border-color: Highlight;
			background-color: Highlight;
		}
		:where(.so-form__toggle:checked + .so-form__box) .so-form__tick {
			color: HighlightText;
		}
		:where(.so-form__toggle:checked) + .so-form__box:where(.so-form__box--radio) {
			background-image: radial-gradient(circle, Highlight 0 0.2rem, Canvas calc(0.2rem + 0.5px) 0.4rem, Highlight calc(0.4rem + 0.5px));
		}
		:where(.so-form__toggle:focus-visible) + .so-form__box {
			outline-color: CanvasText;
		}
	}

	/* The spam trap's fields take no room, so nothing measures them as controls on the page. */
	.so-form__bait {
		width: 0;
		height: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}

	/* The privacy notice over the button: small and quiet, its links the theme's own. */
	:where(.so-form__form) :global(.so-form__privacy) {
		max-width: 34em;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
		letter-spacing: var(--so-text-small-tracking);
		text-transform: var(--so-text-small-transform, none);
		color: var(--so-form-quiet);
	}

	/* The theme's button a step further from the last field than the fields are from each other. */
	.so-form__actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		margin-block-start: var(--so-space-xs);
	}
	/* The resting and sending words in one cell; the button wraps its words inside the form rather than running past it. */
	.so-form__send {
		display: inline-grid;
		max-inline-size: 100%;
		white-space: normal;
		text-align: center;
	}
	.so-form__send-label {
		grid-area: 1 / 1;
		min-inline-size: 0;
		overflow-wrap: anywhere;
	}
	.so-form__send-label:where(.so-form__send-label--off) {
		visibility: hidden;
	}
	/* Not connected yet: a quiet neutral button rather than the ink one, unchanged under the pointer. */
	.so-form__send:where(:disabled) {
		--so-btn-bg: color-mix(in srgb, var(--so-form-ink) 8%, transparent);
		--so-btn-bg-hover: var(--so-btn-bg);
		--so-btn-fg: var(--so-form-quiet);
		border-color: color-mix(in srgb, var(--so-form-ink) 24%, transparent);
		cursor: not-allowed;
	}
	.so-form__send:where([aria-disabled='true']) {
		cursor: progress;
	}

	/* Why it cannot send yet, or that it is sending: small and quiet. That it sent, or did not: the next step, in full. */
	.so-form__status {
		max-width: 40em;
		margin: 0;
	}
	.so-form__status:where(:not(:empty)) {
		margin-block-start: var(--so-space-lg);
	}
	.so-form__status:where(.so-form__status--setup, .so-form__status--sending) {
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
		letter-spacing: var(--so-text-small-tracking);
		text-transform: var(--so-text-small-transform, none);
		color: var(--so-form-quiet);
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

	/* From desktop, with words to stand over it: the kicker, heading and standfirst in a start rail, the form beside it. */
	@container contact (min-width: 58rem) {
		.so-form__inner:where(:has(> .so-form__intro)) {
			grid-template-columns: calc((100% - var(--so-space-3xl)) * var(--form-split) / 12) minmax(0, 1fr);
			column-gap: var(--so-space-3xl);
		}
		.so-form__form:where(:not(:first-child)) {
			max-width: none;
			margin-block-start: 0;
		}
		.so-form__messages:where(.so-form__inner:has(> .so-form__intro) > *) {
			grid-column: 2;
		}
	}

	/* Postcard: the form is a card to fill in. The message runs on ruled lines down its start half, and across the column
	   rule the stamp stands over the sender's own lines and the button. On a phone the card is tall: the stamp in its end
	   corner beside the greeting, the message, then the lines. */
	.so-form__inner:where(.so-form--postcard *) {
		row-gap: var(--so-space-xl);
	}
	.so-form__form:where(.so-form--postcard *) {
		--so-form-field: var(--so-color-surface);
		--form-stamp: min(50cqi, 5.5rem * var(--postcard-stamp-scale) / 100);
		position: relative;
		max-width: none;
		margin-block-start: 0;
		padding: var(--so-space-lg);
		background-color: var(--so-form-field);
		border: 1px solid color-mix(in srgb, currentColor 20%, transparent);
	}
	.so-form__form:where(.so-form--postcard.so-form--tone-inverse *) {
		--so-form-field: color-mix(in srgb, var(--so-color-on-inverse) 6%, var(--so-color-inverse));
	}
	/* On a phone the card is held: it comes to the screen's edges, with a stamp that can be read on it and a button as wide. */
	@media (max-width: 599.98px) {
		.so-form__form:where(.so-form--postcard *) {
			--form-stamp: min(50cqi, 7rem * var(--postcard-stamp-scale) / 100);
			margin-inline: calc(-1 * var(--so-container-gutter) + var(--so-space-xs));
			padding: max(0px, var(--so-container-gutter) - var(--so-space-xs));
		}
	}
	.so-form__stamp {
		position: absolute;
		inset-block-start: var(--so-space-lg);
		inset-inline-end: var(--so-space-lg);
		inline-size: var(--form-stamp);
		pointer-events: none;
	}
	/* Perforated: half a hole bitten out of every edge at each step, round a solid middle. */
	.so-form__stamp-face {
		--form-hole: 2.5px;
		--form-step: calc(var(--form-hole) * 3.2);
		aspect-ratio: 4/5;
		background-color: var(--so-color-brand);
		mask:
			radial-gradient(circle var(--form-hole), transparent 94%, currentColor) round calc(var(--form-step) / -2) calc(var(--form-step) / -2) / var(--form-step) var(--form-step),
			linear-gradient(currentColor 0 0) 50% / calc(100% - 2 * var(--form-hole)) calc(100% - 2 * var(--form-hole)) no-repeat;
	}
	:where(.so-form__stamp-face) :global(.so-form__stamp-image) {
		display: block;
		inline-size: 100%;
		block-size: 100%;
		object-fit: cover;
	}
	.so-form__postmark {
		position: absolute;
		inset-block-end: -0.75rem;
		inset-inline-end: 38%;
		inline-size: min(7rem, var(--form-stamp) * 1.15);
		color: var(--so-form-ink);
		opacity: 0.72;
	}
	/* The greeting: the message's own label, as a letter opens, level with the stamp's foot. */
	.so-form__label:where(.so-form__field--message > *) {
		align-content: end;
		padding-inline-end: calc(var(--form-stamp) + var(--so-space-xl));
		min-block-size: calc(var(--form-stamp) * 1.25);
		font-family: var(--so-text-story-family, var(--so-text-h3-family));
		font-size: var(--so-text-story-size, var(--so-text-h3-size));
		line-height: var(--so-text-story-line-height, var(--so-text-h3-line-height));
		font-weight: var(--so-text-lead-weight);
		font-style: italic;
	}
	.so-form__control:where(.so-form__field--message > textarea) {
		--form-ruling: calc(var(--so-text-lead-size) * 1.9);
		min-height: calc(var(--form-ruling) * 7);
		padding: 0;
		border: 0;
		background-color: transparent;
		background-image: repeating-linear-gradient(to bottom, transparent 0 calc(var(--form-ruling) - 1px), color-mix(in srgb, currentColor 38%, transparent) calc(var(--form-ruling) - 1px) var(--form-ruling));
		background-attachment: local;
		font-size: var(--so-text-lead-size);
		line-height: var(--form-ruling);
	}
	/* A sender's line: its name at the start, then the rule to write on. */
	@container (min-width: 16rem) {
		.so-form__field:where(.so-form__field--line:not(:has([type='file']))) {
			grid-template-columns: minmax(0, 5.5rem) minmax(0, 1fr);
			column-gap: var(--so-space-sm);
			align-items: end;
		}
		.so-form__field:where(.so-form__field--line:not(:has([type='file']))) > :where(:nth-child(n + 3)) {
			grid-column: 2;
		}
	}
	.so-form__label:where(.so-form__field--line > *) {
		padding-block-end: var(--so-space-2xs);
	}
	.so-form__control:where(.so-form__field--line > :not([type='file'], textarea)) {
		padding-inline-start: var(--so-space-2xs);
		border-block-start-color: transparent;
		border-inline-color: transparent;
	}
	.so-form__setup:where(.so-form--postcard *) {
		order: 1;
		margin-block: 0;
	}
	.so-form__actions:where(.so-form--postcard *) {
		order: 2;
		margin-block-start: 0;
	}
	/* The sender's side: its lines, the reason it cannot send yet and the button, as far apart as the form's fields. */
	.so-form__sender {
		container-type: inline-size;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		row-gap: inherit;
		min-width: 0;
	}
	/* When text is enlarged or the message side has generous padding, put the greeting under
	   the stamp. In the narrowest columns there is only one side and one set of insets. */
	@container contact (min-width: 19rem) {
		.so-form__field:where(.so-form__field--message) {
			container-type: inline-size;
		}
	}
	@container contact (max-width: 18.99rem) {
		.so-form__stamp {
			inset-inline-end: min(8cqi, var(--so-space-lg));
			inset-block-start: min(8cqi, var(--so-space-lg));
		}
		.so-form__field:where(.so-form__field--message) {
			display: contents;
		}
	}
	@container (max-width: 18.99rem) {
		.so-form__label:where(.so-form__field--message > *) {
			padding-block-start: calc(var(--form-stamp) * 1.25 + var(--so-space-xl));
			padding-inline-end: 0;
		}
	}
	/* With other fields before the message, or no message, they start below the stamp. */
	.so-form__form:where(.so-form--postcard-below *) {
		padding-block-start: calc(var(--form-stamp) * 1.25 + var(--so-space-2xl));
	}
	.so-form__label:where(.so-form--postcard-below .so-form__field--message > *) {
		min-block-size: 0;
		padding-block-start: 0;
		padding-inline-end: 0;
	}
	@container contact (min-width: 58rem) {
		.so-form__inner:where(.so-form--postcard *):where(:has(> .so-form__intro)) {
			grid-template-columns: minmax(0, 1fr);
			row-gap: var(--so-space-xl);
		}
		.so-form__messages:where(.so-form--postcard .so-form__inner:has(> .so-form__intro) > *) {
			grid-column: 1;
		}
		/* The title over the message, the standfirst over the sender's half. */
		.so-form__intro:where(.so-form--postcard *) {
			grid-template-columns: minmax(0, calc((100% - var(--so-space-2xl)) * var(--postcard-title-split) / 12)) minmax(0, 1fr);
			column-gap: var(--so-space-2xl);
			align-items: end;
		}
		.so-form__eyebrow:where(.so-form--postcard *) {
			grid-column: 1 / -1;
		}
		.so-form__standfirst:where(.so-form--postcard *) {
			grid-column: 2;
		}
		.so-form__lead:where(.so-form--postcard *) {
			margin-block-start: 0;
		}
		.so-form__form:where(.so-form--postcard *) {
			--form-stamp: calc(7rem * var(--postcard-stamp-scale) / 100);
			--form-half: calc(100% * var(--postcard-message-split) / 12);
			min-block-size: 30rem;
			align-content: end;
			row-gap: var(--so-space-md);
			padding: var(--so-space-xl);
			padding-block-start: calc(var(--form-stamp) * 1.25 + var(--so-space-xl) + var(--so-space-lg));
			padding-inline-start: calc(var(--form-half) + var(--so-space-xl));
		}
		.so-form__stamp {
			inset-block-start: var(--so-space-xl);
			inset-inline-end: var(--so-space-xl);
		}
		.so-form__postmark {
			inset-inline-end: 62%;
			inline-size: 8.5rem;
		}
		/* The column rule, down the card's middle and clear of its edges. */
		.so-form__form:where(.so-form--postcard *)::before {
			content: '';
			position: absolute;
			inset-block: var(--so-space-xl);
			inset-inline-start: var(--form-half);
			border-inline-start: var(--so-border-column, 1px solid color-mix(in srgb, currentColor 20%, transparent));
		}
		/* No message, so no half for one: the sender's lines take the card, at a form's own width. */
		.so-form__form:where(.so-form--postcard-plain *) {
			max-width: var(--so-container-reading);
			min-block-size: 0;
			padding-inline-start: var(--so-space-xl);
		}
		.so-form__form:where(.so-form--postcard-plain *)::before {
			content: none;
		}
		.so-form__field:where(.so-form__field--message) {
			position: absolute;
			inset-block: var(--so-space-xl);
			inset-inline-start: var(--so-space-xl);
			inline-size: calc(var(--form-half) - var(--so-space-xl) * 2);
			display: flex;
			flex-direction: column;
		}
		/* The message first: the card is two lanes, the message's share of twelve and the sender's, with their insets inside
		   them, so the rule stands on the line between. The message fills its lane, however tall the card is. */
		.so-form__form:where(.so-form--postcard *):where(:has(> .so-form__sender)) {
			grid-template-columns: minmax(0, var(--form-half)) minmax(0, 1fr);
			align-content: stretch;
			padding: 0;
		}
		.so-form__field:where(.so-form__form:has(> .so-form__sender) > .so-form__field--message) {
			position: static;
			inline-size: auto;
			padding: var(--so-space-xl);
		}
		.so-form__sender {
			align-content: end;
			padding: var(--so-space-xl);
			padding-block-start: calc(var(--form-stamp) * 1.25 + var(--so-space-xl) + var(--so-space-lg));
		}
		.so-form__label:where(.so-form__field--message > *) {
			min-block-size: 0;
			padding-block-start: 0;
			padding-inline-end: 0;
		}
		.so-form__control:where(.so-form__field--message > textarea) {
			flex: 1;
			min-height: 0;
			resize: none;
		}
	}

	/*
	 * Sentence: the form is read as prose at headline size. A label runs on into its blank, a line the visitor writes on,
	 * and the blank into the next label; a long answer takes lines of its own. Choices keep their rows.
	 */
	.so-form__inner:where(.so-form--sentence > *) {
		display: block;
	}
	.so-form__form:where(.so-form--sentence *) {
		display: block;
		max-width: none;
		--form-sentence-size: calc(var(--so-text-story-size, var(--so-text-h3-size)) * var(--form-sentence-scale) / 100);
	}
	.so-form__form:where(.so-form--sentence *):where(:not(:first-child)) {
		margin-block-start: var(--so-space-2xl);
	}
	.so-form__field:where(.so-form__field--blank) {
		display: inline;
	}
	.so-form__label:where(.so-form__field--blank > *, .so-form__field--long > *) {
		font-family: var(--so-text-h2-family);
		font-size: var(--form-sentence-size);
		line-height: 1.7;
		font-weight: var(--so-text-body-weight);
		letter-spacing: var(--so-text-h2-tracking);
	}
	.so-form__control:where(.so-form__field--blank > *, .so-form__field--long > *) {
		padding-inline: 0.15em;
		border: 0;
		border-block-end: 2px solid currentColor;
		background-color: color-mix(in srgb, currentColor 11%, transparent);
		font-family: var(--so-text-h2-family);
		font-size: var(--form-sentence-size);
		line-height: 1.3;
		font-style: italic;
		font-weight: var(--so-text-body-weight);
		letter-spacing: var(--so-text-h2-tracking);
	}
	.so-form__control:where(.so-form__field--blank > *) {
		display: inline-block;
		width: 8em;
		max-width: calc(100% - 0.3em);
		min-height: 44px;
		margin-inline-end: 0.3em;
		padding-block: 0;
		vertical-align: baseline;
	}
	/* Where the browser can, a blank grows with what is written on it. */
	@supports (field-sizing: content) {
		.so-form__control:where(.so-form__field--blank > *) {
			field-sizing: content;
			width: auto;
			min-width: min(5em, 100% - 0.3em);
		}
	}
	.so-form__control:where(.so-form__field--blank > select) {
		padding-inline-end: calc(var(--so-space-sm) + 1.25rem);
	}
	.so-form__field:where(.so-form__field--long, .so-form--sentence .so-form__choices) {
		margin-block-start: var(--so-space-lg);
	}
	.so-form__control:where(.so-form__field--long > *) {
		height: calc(2lh + 2 * var(--so-space-xs) + 2px);
		min-height: calc(2lh + 2 * var(--so-space-xs) + 2px);
	}
	/* Two lines to start on; where the browser can, more come as they are written. */
	@supports (field-sizing: content) {
		.so-form__control:where(.so-form__field--long > *) {
			field-sizing: content;
			height: auto;
		}
	}
	.so-form__control:where(.so-form__field--blank > [aria-invalid='true'], .so-form__field--long > [aria-invalid='true']) {
		border-color: var(--so-form-error);
	}
	.so-form__all {
		margin-block-end: var(--so-space-sm);
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		font-style: italic;
		color: var(--so-form-quiet);
	}
	/* The words stop a word's space before their blank, and a star is small enough to read past. */
	.so-form__label:where(.so-form__field--blank > *) {
		margin-inline-end: 0.2em;
	}
	.so-form__required:where(.so-form--sentence *) {
		margin-inline-start: 0.1em;
		font-size: 0.6em;
		vertical-align: super;
		line-height: 1;
	}
	.so-form__field:where(.so-form--sentence *):where(:has(.so-form__option)) {
		margin-block: var(--so-space-lg);
	}
	@container contact (min-width: 44rem) {
		.so-form__form:where(.so-form--sentence *) {
			--form-sentence-size: calc(var(--so-text-h2-size) * var(--form-sentence-scale) / 100);
		}
		.so-form__control:where(.so-form__field--blank > *) {
			min-width: min(6em, 100% - 0.3em);
		}
	}
	:where(.so-form--sentence .so-form__form) :global(.so-form__privacy) {
		margin-block-start: var(--so-space-lg);
	}
	.so-form__setup:where(.so-form--sentence *) {
		margin-block-end: var(--so-space-md);
	}
	.so-form__actions:where(.so-form--sentence *) {
		margin-block-start: var(--so-space-xl);
	}
	.so-form__control:where(.so-form__field--blank > *, .so-form__field--long > *)::placeholder {
		font-style: italic;
	}
</style>
