<script>
	/**
	 * Contact form, set like an order form on paper: from desktop the eyebrow, heading and supporting copy hang in a rail at
	 * the start and the form sits beside it, one column, each label above its field. Fields may name a group
	 * ("Your event", "About you"): the first field of a group is headed by a small label over a dotted hairline. An error
	 * is words under its field and a doubled edge on it, never colour alone. The send button is the one primary action.
	 * The other layouts ask in the way of one kind of business, with the same fields and behaviour: a reservation slip
	 * whose questions are the cells of one ruled ticket, a long table with a chair for each guest and the questions laid
	 * on it as places, an order pad with each answer on a dotted line, an event brief
	 * with its groups as headings in the rail and answers written on rules, and a poster with big edges and answers to
	 * tick as tiles.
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
	import { fill, visitorText, visitorTextLang } from '../runtime/visitor-text.js';
	import { siteAddress } from '../runtime/site-address.js';
	import SoRichText from '../runtime/RichText.svelte';
	import SoTurnstile from '../runtime/Turnstile.svelte';

	// What the weekly times say when a message is left empty: a rule holds whatever its words.
	const CLOSED_DAY = 'That day is closed. Please choose another day.';
	const UNOFFERED_TIME = 'That time is not offered on the day you chose. That day, choose from: {times}.';

	let {
		eyebrow = 'Catering and private dining',
		heading = 'Tell us about your event',
		headingLevel = 'h2',
		lead = 'Tell us the date, the number of guests and what you have in mind. We reply within two working days with a written quote.',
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
		weeklyTimes = '',
		weeklyDate = 'date',
		weeklyChoice = 'time',
		closedDayMessage = CLOSED_DAY,
		unofferedTimeMessage = UNOFFERED_TIME,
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
	const textLang = visitorTextLang();
	const submitText = $derived(has(submitLabel) ? submitLabel : text().formSubmit);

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
	// A group's small heading sits over the first of its fields: a field whose group differs from the visible field before it.
	/**
	 * Short answers share a row where the form is wide enough: every run of them (between group headings and wide
	 * fields) goes two to a row, a last one left over taking the whole of it. A ticket and a poster set a run of three
	 * as three. A brief opens on one question alone, the first, as its title line. Each field's share of the row, and
	 * whether it opens the row.
	 */
	/** The long table: a chair for each guest the first question with a number allows, half of them along each side. */
	const seatField = $derived(variant_layout === 'table' ? (fields ?? []).findIndex((field) => field?.type === 'number' && Number(field.maxNumber) >= 2 && Number(field.maxNumber) <= 24) : -1);
	const seats = $derived(seatField < 0 ? 0 : Math.floor(Number(fields[seatField].maxNumber)));
	// How many the visitor has said are coming. Until they say, every chair is there.
	let guests = $state(0);
	const counted = (event) => {
		if (seats && event.target?.name === names[seatField]) guests = Math.floor(Number(event.target.value)) || 0;
	};
	const SHORT_TYPES = ['text', 'email', 'tel', 'number', 'date', 'time', 'select'];
	const firstShown = $derived((fields ?? []).findIndex((field) => !isHidden(field)));
	const shares = $derived.by(() => {
		const out = (fields ?? []).map(() => '');
		let run = [];
		const close = () => {
			const size = run.length % 3 === 0 && ['reservation', 'table', 'poster'].includes(variant_layout) ? 3 : 2;
			run.forEach((at, n) => {
				if (n < run.length - (run.length % size)) out[at] = (size === 3 ? 'third' : 'half') + (n % size === 0 ? ' opens' : '');
			});
			run = [];
		};
		(fields ?? []).forEach((field, i) => {
			if (isHidden(field)) return;
			if (startsGroup[i]) close();
			if (variant_layout === 'brief' && i === firstShown) close();
			else if (SHORT_TYPES.includes(field?.type)) run.push(i);
			else close();
		});
		close();
		return out;
	});
	const startsGroup = $derived.by(() => {
		let previous = '';
		return (fields ?? []).map((field) => {
			if (isHidden(field)) return false;
			const group = String(field?.group ?? '').trim();
			const starts = !!group && group !== previous;
			previous = group;
			return starts;
		});
	});
	const groupHeading = $derived.by(() => {
		const level = Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2);
		return `h${has(heading) ? Math.min(level + 1, 6) : level}`;
	});
	const bare = $derived(!has(eyebrow) && !has(heading) && !has(lead));

	// The line under the form: why it cannot send yet, or how sending went.
	const notice = $derived(!connected ? text().formNotConnected : ambiguous ? text().formDuplicateNames : unchoosable ? text().formNoChoices : status === 'sending' ? text().formSendingStatus : status === 'sent' ? (has(successMessage) ? successMessage : text().formSent) : '');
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
		return control && !control.validity.valid ? control.validationMessage : scheduleProblem(form, i);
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

	/**
	 * The weekly times: which of a question's choices are offered on which days of the week, one rule a line, the days
	 * then the choice, such as "Sat, Sun | 12 noon" or "Tuesday to Saturday | 9 pm". A rule names a choice by the value it
	 * is sent as, or else by its label. They hold the date field and the single choice (a dropdown or radio buttons) named
	 * by weeklyDate and weeklyChoice, by field name: a day with no choice offered is closed, and a choice is refused on a
	 * day no rule gives it. A choice no rule names, or a rule whose days cannot be read, is offered on no day, so a
	 * mistake shows as a refusal rather than letting a closed day through, and rules naming a field the form lacks say so
	 * under the form. The answers are checked as they change, again when a draft is given back, and when the form is sent.
	 * Without JavaScript the published hours are the guide.
	 */
	const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
	// A day of the week by its name or at least its first three letters (Mon, Tues, Thursday), or -1.
	function weekdayNamed(word) {
		const name = String(word).trim().toLowerCase().replace(/\.$/, '');
		return name.length < 3 ? -1 : WEEKDAYS.findIndex((day) => day.startsWith(name));
	}
	// The days a rule's list names: days, runs of days (Tue to Sat, Fri-Sun, which may wrap past Sunday), weekdays,
	// weekends and every day. None when any part names no day, or a run lacks an end.
	function daysNamed(text) {
		const days = new Set();
		for (const part of String(text).split(/,\s*(?:and\b|&)?|\band\b|&/i)) {
			const words = part.trim().toLowerCase();
			if (!words) return new Set();
			if (/^(?:every ?day|daily|all week)$/.test(words)) WEEKDAYS.forEach((_, n) => days.add(n));
			else if (/^weekdays?$/.test(words)) [1, 2, 3, 4, 5].forEach((n) => days.add(n));
			else if (/^weekends?$/.test(words)) [0, 6].forEach((n) => days.add(n));
			else {
				const run = words.split(/\s*(?:-|–|—|\bto\b|\bthrough\b|\buntil\b)\s*/);
				const [from, to] = [weekdayNamed(run[0]), weekdayNamed(run[run.length - 1])];
				if (run.length > 2 || from < 0 || to < 0) return new Set();
				for (let n = from; ; n = (n + 1) % 7) {
					days.add(n);
					if (n === to) break;
				}
			}
		}
		return days;
	}
	// Each named choice's days, by its name in lower case.
	const weekly = $derived.by(() => {
		const rules = new Map();
		for (const line of String(weeklyTimes ?? '').split('\n')) {
			const cut = line.indexOf('|');
			const choice = line.slice(cut + 1).trim().toLowerCase();
			if (cut < 0 || !choice) continue;
			rules.set(choice, new Set([...(rules.get(choice) ?? []), ...daysNamed(line.slice(0, cut))]));
		}
		return rules;
	});
	const daysOf = (choice) => weekly.get(choice.value.trim().toLowerCase()) ?? weekly.get(choice.label.trim().toLowerCase());
	// The date and the single choice the weekly times hold, by position; null while there are no rules, and broken while
	// they name a field the form lacks.
	const schedule = $derived.by(() => {
		if (!String(weeklyTimes ?? '').trim()) return null;
		const at = (wanted, types) => {
			const key = /[\p{L}\p{N}_]/u.test(String(wanted ?? '')) && fieldName({ name: wanted }, 0);
			return key ? (fields ?? []).findIndex((field, i) => types.includes(field?.type) && fieldName(field, i) === key) : -1;
		};
		const [day, time] = [at(weeklyDate, ['date']), at(weeklyChoice, ['select', 'choice'])];
		return day < 0 || time < 0 ? { broken: true } : { day, time };
	});
	// The day of the week of a date as a date field writes it (2027-01-24), on the calendar rather than at a moment, so
	// no time zone moves it; -1 for anything else.
	function weekdayOf(value) {
		const parts = /^(\d{4,6})-(\d{2})-(\d{2})$/.exec(String(value));
		if (!parts) return -1;
		const [year, month, date] = parts.slice(1).map(Number);
		const day = new Date(0);
		day.setUTCFullYear(year, month - 1, date);
		return day.getUTCMonth() === month - 1 && day.getUTCDate() === date ? day.getUTCDay() : -1;
	}
	// What the weekly times find wrong with the day or the choice they hold, or '' when nothing is. An empty answer is
	// the browser's to judge.
	function scheduleProblem(form, i) {
		if (!schedule || schedule.broken || (i !== schedule.day && i !== schedule.time)) return '';
		const weekday = weekdayOf(controlOf(form, schedule.day)?.value ?? '');
		if (weekday < 0) return '';
		const offered = choicesOf(fields[schedule.time]).filter((choice) => daysOf(choice)?.has(weekday));
		if (i === schedule.day) return offered.length ? '' : has(closedDayMessage) ? closedDayMessage : CLOSED_DAY;
		const control = controlOf(form, i);
		const value = control?.type === 'radio' ? (control.closest('fieldset')?.querySelector(':checked')?.value ?? '') : (control?.value ?? '');
		if (!value || !offered.length || offered.some((choice) => choice.value === value)) return '';
		return fill(has(unofferedTimeMessage) ? unofferedTimeMessage : UNOFFERED_TIME, { times: offered.map((choice) => choice.label).join(', ') });
	}
	// The day or the choice changed, or was given back: each of the two says at once what is wrong with it once the
	// weekly times find something (the browser's own word first, as when it is sent), and a problem it had goes once its
	// answer is right. A question still to answer is not called missing yet. What newly went wrong is read out, since
	// the visitor may be on the other of the two.
	let scheduleNote = $state('');
	function rescheduled(form) {
		if (!schedule || schedule.broken || !form) return;
		const said = [];
		for (const j of [schedule.day, schedule.time]) {
			const problem = scheduleProblem(form, j) && problemOf(form, j);
			if (problem) {
				if (problems[j] !== problem) said.push(problem);
				problems[j] = problem;
			} else if (problems[j]) {
				const now = problemOf(form, j);
				if (now) problems[j] = now;
				else delete problems[j];
			}
		}
		scheduleNote = said.join(' ');
	}
	// A draft given back on Back or Forward, or on arriving at the page again, sets the answers with no event; they are
	// read once it has, in the next frame.
	let rereading = 0;
	function reread() {
		cancelAnimationFrame(rereading);
		rereading = requestAnimationFrame(() => schedule && !schedule.broken && rescheduled(document.getElementById(uid + '-' + schedule.day)?.form));
	}
	afterNavigate(reread);
	$effect(() => () => cancelAnimationFrame(rereading));

	// The line under a visible field's control that says what it takes ("Weekdays only"), or '' for none.
	const hintOf = (field) => (isHidden(field) ? '' : String(field?.hint ?? '').trim());
	// The ids of what describes a field's control: its hint, then what is wrong with it.
	const describedBy = (field, i) => [hintOf(field) && uid + '-' + i + '-hint', problems[i] && uid + '-' + i + '-error'].filter(Boolean).join(' ') || undefined;

	// The sent or error message describes the last attempt; once the visitor edits again it no longer does. A field
	// that was wrong keeps saying what is wrong with it now, and loses its message as soon as its answer is right.
	function edited(i, event) {
		if (status === 'sent' || status === 'error') status = 'idle';
		if (schedule && !schedule.broken && (i === schedule.day || i === schedule.time)) rescheduled(event.currentTarget.form);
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

<!-- A cleared label still names its control. Never substitute the field's internal submission key. -->
{#snippet fieldLabel(field, i)}
	{#if has(field.label)}{field.label}
	{:else if field.type === 'choice' || field.type === 'checkboxes'}
		<span lang={textLang('formQuestion')}>{fill(text().formQuestion, { number: i + 1 })}</span>
	{:else if has(field.placeholder) && field.type !== 'checkbox'}{field.placeholder}
	{:else}<span lang={textLang('formField')}>{fill(text().formField, { number: i + 1 })}</span>{/if}
	{@render required(field)}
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

<!-- A draft given back on Back or Forward has its answers checked against the weekly times again. -->
<svelte:window onpageshow={reread} onpopstate={reread} />

<section class={['so-form', 'so-section', `so-form--tone-${variant_tone}`, `so-form--layout-${variant_layout}`, so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
	<div class={['so-form__inner', bare && 'so-form__inner--bare', so_o?.container]}>
		{#if !bare}
			<div class={['so-form__intro', so_o?.intro]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['so-form__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
				<!-- A literal tag for each heading level, as the assistant's code check requires of a copy of the form; it names the form. -->
				{#if has(heading)}
					<div class={['so-form__title-side', so_o?.titleColumn]}>
						{#if headingLevel === 'h1'}<h1 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h1>
						{:else if headingLevel === 'h3'}<h3 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h3>
						{:else if headingLevel === 'h4'}<h4 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h4>
						{:else if headingLevel === 'h5'}<h5 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h5>
						{:else if headingLevel === 'h6'}<h6 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h6>
						{:else}<h2 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h2>
						{/if}
					</div>
				{/if}
				{#if has(lead)}<div class={['so-form__lead-side', so_o?.leadColumn]}><p data-so-text={so_text?.('lead')} class={['so-form__lead', so_o?.lead]}>{lead}</p></div>{/if}
			</div>
		{/if}
		<!-- Live regions stay in the page, outside the busy form, so their changes are announced: why the form cannot send
		     yet or how sending goes, and an error. Empty, they show nothing. They come before the form, so why it cannot
		     send yet is read before its questions; the stylesheet shows how sending goes under the form, by the button. -->
		<div class="so-form__messages">
			<p class={['so-form__status', `so-form__status--${noticeKind}`]} role="status">{notice}</p>
			<!-- Weekly times that name a date or a question the form lacks hold nothing, and say so to the site's owner. -->
			{#if schedule?.broken}<p class="so-form__status so-form__status--setup">The weekly times name a date or a question this form doesn’t have, so they aren’t checked.</p>{/if}
			<!-- What the weekly times newly find wrong with the day or the choice, read out wherever the visitor is. -->
			<p class="so-visually-hidden" aria-live="polite">{scheduleNote}</p>
			<p class="so-form__status so-form__status--error" role="alert">{#if status === 'error'}{has(errorMessage) ? errorMessage : text().formFailed}{/if}</p>
		</div>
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
			aria-label={has(heading) ? undefined : submitText}
			aria-busy={status === 'sending'}
			novalidate={live || undefined}
			data-keep-draft
			ondraftsendstate={(event) => (status = event.detail === 'sending' ? 'sending' : 'idle')}
			onsubmit={submit}
			oninput={counted}
		>
			{#if seats}
				{#each [0, 1] as side (side)}
					<div class={['so-form__chairs', `so-form__chairs--${side ? 'far' : 'near'}`]} aria-hidden="true">
						{#each { length: side ? Math.floor(seats / 2) : Math.ceil(seats / 2) }, n}
							<span class={['so-form__chair', guests > 0 && n * 2 + side >= guests && 'so-form__chair--free']}></span>
						{/each}
					</div>
				{/each}
			{/if}
			{#if provider === 'netlify'}<input type="hidden" name="form-name" value={netlifyName} />{/if}
			{#if provider === 'web3forms'}<input type="hidden" name="access_key" value={key} />{/if}
			{#if nativeRedirect}<input type="hidden" name="redirect" value={nativeRedirect} />{/if}
			{#each fields as field, i (field.id)}
				{#if startsGroup[i]}<svelte:element this={groupHeading} class="so-form__group">{String(field.group).trim()}</svelte:element>{/if}
				{#if field.type === 'choice' || field.type === 'checkboxes'}
					<!-- Radio buttons are a radio group, so it can say its answer is missing; a group of checkboxes is a group by
					     its legend. Disabled while a message sends: its answers were already taken. Only a radio button says the
					     group is required: a required checkbox would have to be ticked itself. -->
					<fieldset class="so-form__field so-form__choices" role={field.type === 'choice' ? 'radiogroup' : undefined} aria-required={field.type === 'choice' && field.required ? 'true' : undefined} aria-invalid={problems[i] ? 'true' : undefined} disabled={status === 'sending'}>
						<legend class={['so-form__label', so_o?.label]}>{@render fieldLabel(field, i)}</legend>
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
								disabled={status === 'sending'}
								aria-invalid={problems[i] ? 'true' : undefined}
								aria-describedby={describedBy(field, i)}
								oninput={(event) => edited(i, event)}
							/>
							<span class={['so-form__option-text', so_o?.label]}>{@render fieldLabel(field, i)}</span>
						</label>
						{@render hint(field, i)}
						{@render fieldError(i)}
					</div>
				{:else}
					<div class={['so-form__field', shares[i].startsWith('half') && 'so-form__field--half', shares[i].startsWith('third') && 'so-form__field--third', shares[i].endsWith('opens') && 'so-form__field--opens']}>
						<label class={['so-form__label', so_o?.label]} for={uid + '-' + i}>{@render fieldLabel(field, i)}</label>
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
					{status === 'sending' ? text().formSending : submitText}
				</button>
			</div>
		</form>
	</div>
</section>

<style>
	.so-form {
		align-content: center;
		padding-block: var(--so-space-section);
	}
	/* The colours the parts read, set at no weight so each tone below can restate them. */
	:where(.so-form) {
		--form-rule: color-mix(in srgb, currentColor 38%, transparent);
		--form-edge: color-mix(in srgb, currentColor 62%, transparent);
		--form-quiet: var(--so-color-muted);
		--form-label: var(--so-color-brand);
		--form-mark: var(--so-color-olive, var(--so-color-muted));
		--form-field: var(--so-color-surface);
		--form-error: var(--so-color-error);
		--form-ground: var(--so-color-background);
		--form-ink: var(--so-color-text);
		/* What lies behind a field's words: its own fill, or the form's ground where a layout gives it none. */
		--form-fill: var(--form-field);
	}
	:where(.so-form--tone-default) {
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	:where(.so-form--tone-muted) {
		--form-ground: var(--so-color-surface-alt);
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-text);
	}
	:where(.so-form--tone-inverse) {
		--form-quiet: color-mix(in srgb, var(--so-color-on-inverse) 78%, var(--so-color-inverse));
		--form-label: var(--so-color-accent);
		--form-mark: var(--so-color-accent);
		--form-field: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		--form-error: var(--so-color-error-on-inverse);
		--form-ground: var(--so-color-inverse);
		--form-ink: var(--so-color-on-inverse);
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
		/* The browser's own parts (the date picker's popup, autofill, the caret) drawn for a dark ground. */
		color-scheme: dark;
	}

	/* One column on a phone; from desktop the words hang in a rail and the form sits beside them. */
	/* How many of twelve shares the brief's margin takes beside the answers, from desktop up. */
	.so-form__inner {
		container-type: inline-size;
		--form-split: 4;
		--form-brief-rail-share: 4;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		inline-size: 100%;
		max-inline-size: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	/* How many of eleven shares the heading takes beside the supporting text, where they stand side by side. */
	.so-form__intro {
		--form-heading-split: 7;
		display: grid;
		min-width: 0;
	}
	.so-form__eyebrow {
		margin: 0 0 var(--so-space-xs);
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
		color: var(--form-label);
	}
	.so-form__heading {
		margin: 0;
		max-inline-size: 16em;
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-wrap: balance;
	}
	.so-form__lead {
		margin: var(--so-space-sm) 0 0;
		max-inline-size: 30em;
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-lead-weight);
		color: var(--form-quiet);
		text-wrap: balance;
	}
	.so-form__form {
		--form-chair: 100;
		container-type: inline-size;
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		align-content: start;
		gap: var(--so-space-lg);
		margin-block-start: var(--so-space-2xl);
		padding-block-start: var(--so-space-sm);
		/* One ink hairline over the first field (the masthead rule is kept for a page's key heads). */
		border-block-start: 1px solid currentColor;
	}
	.so-form__form:where(.so-form__inner--bare > *) {
		margin-block-start: 0;
	}
	@media (min-width: 1024px) {
		.so-form__inner {
			--form-columns: max(2, var(--so-grid-columns));
			--form-line: calc(round(max(1, min(var(--form-columns) - 1, var(--form-columns) * var(--form-split) / 12)), 1) + 1);
			grid-template-columns: repeat(var(--form-columns), minmax(0, 1fr));
			grid-template-rows: auto 1fr;
			column-gap: var(--so-grid-gutter, var(--so-space-lg));
			align-items: start;
		}
		/* The rail every Cruet section shares beside a list: a third for the words to start, the rest for the form. */
		.so-form__intro {
			grid-column: 1 / var(--form-line);
		}
		.so-form__form {
			grid-column: var(--form-line) / -1;
			grid-row: 1 / span 2;
			margin-block-start: 0;
		}
		.so-form__messages {
			grid-column: var(--form-line) / -1;
		}
		.so-form__form:where(.so-form__inner--bare > *),
		.so-form__messages:where(.so-form__inner--bare > *) {
			--form-inset: round(var(--form-columns) / 6, 1);
			grid-column: calc(1 + var(--form-inset)) / calc(-1 - var(--form-inset));
		}
	}

	/* Every part of the form takes all its columns, and short answers share a row where the form itself has the
	   room, however wide the words beside it are set. */
	.so-form__form > :where(*) {
		grid-column: 1 / -1;
	}
	@container (min-width: 36rem) {
		.so-form__form > :where(.so-form__field--half) {
			grid-column: span 3;
			align-self: start;
		}
		.so-form__form > :where(.so-form__field--third) {
			grid-column: span 2;
			align-self: start;
		}
	}

	/* The six tracks serve the paired fields. Once the fields stack, spare column gaps must not
	   push a field beyond a narrow sheet, even with a wider gap set on the form. */
	@container (max-width: 35.99rem) {
		.so-form__form {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	/* A group's small heading, over a dotted hairline. */
	.so-form__group {
		margin: var(--so-space-sm) 0 calc(-1 * var(--so-space-xs));
		padding-block-start: var(--so-space-md);
		border-block-start: 1px dotted var(--form-rule);
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
		color: var(--form-label);
	}
	/* The first group, with no field before it (a connected form's hidden inputs may come first), needs no rule. */
	.so-form__form > :where(.so-form__group:not(.so-form__field ~ .so-form__group)) {
		margin-block-start: 0;
		padding-block-start: 0;
		border-block-start: 0;
	}

	/* A field: its label above, the control, then what it takes and what is wrong with it. */
	.so-form__field {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-xs);
		min-inline-size: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}
	.so-form__label {
		padding: 0;
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		font-weight: var(--so-text-button-weight);
	}
	.so-form__required {
		margin-inline-start: var(--so-space-2xs);
		color: var(--form-label);
	}
	.so-form__control {
		inline-size: 100%;
		min-inline-size: 0;
		min-block-size: 48px;
		padding: var(--so-space-sm) var(--so-space-md);
		border: 1px solid var(--form-edge);
		border-radius: var(--so-radius-md);
		background-color: var(--form-field);
		color: inherit;
		font: inherit;
		line-height: var(--so-text-body-line-height);
	}
	/* A form sent too soon jumps to its first wrong field: clear of a header that stays, with the field's label in view. */
	.so-form__control {
		scroll-margin-block-start: calc(var(--so-header-offset, 4.5rem) + 3.5rem);
	}
	.so-form__toggle {
		scroll-margin-block-start: calc(var(--so-header-offset, 4.5rem) + 5rem);
	}
	/* The browser's autofill keeps the field's own fill, ink and edge; its tint is clipped from under the edge. */
	.so-form__control:where(:autofill) {
		-webkit-text-fill-color: var(--form-ink);
		caret-color: var(--form-ink);
		border-color: color-mix(in srgb, var(--form-ink) 62%, transparent);
		background-clip: padding-box;
		box-shadow: inset 0 0 0 100vmax var(--form-fill);
	}
	textarea.so-form__control {
		min-block-size: 9rem;
		resize: vertical;
	}
	/* A choice list draws its own chevron in the field's ink, inset as far from the edge as the date fields' icons. */
	select.so-form__control {
		appearance: none;
		padding-inline-end: calc(var(--so-space-md) + 1.5rem);
		background-image: linear-gradient(45deg, transparent 50%, currentColor 50%), linear-gradient(135deg, currentColor 50%, transparent 50%);
		background-position: calc(100% - var(--so-space-md) - 0.6rem) 50%, calc(100% - var(--so-space-md) - 0.25rem) 50%;
		background-size: 0.35rem 0.35rem;
		background-repeat: no-repeat;
	}
	select.so-form__control:where(:dir(rtl)) {
		background-position: calc(var(--so-space-md) + 0.25rem) 50%, calc(var(--so-space-md) + 0.6rem) 50%;
	}
	@media (forced-colors: active) {
		select.so-form__control {
			appearance: auto;
			background-image: none;
		}
	}
	.so-form__control::file-selector-button {
		margin-inline-end: var(--so-space-sm);
		padding: var(--so-space-2xs) var(--so-space-sm);
		border: 1px solid var(--form-edge);
		border-radius: var(--so-radius-sm);
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	/* The browser's calendar and clock buttons, drawn in the field's own ink: the browser's icon stays black, which
	   all but vanishes on a dark field (the Evening Service variation, an inverse form). */
	.so-form__control::-webkit-calendar-picker-indicator {
		background: currentColor;
		mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M8 2v4M16 2v4M3 10h18'/%3E%3Crect x='3' y='4' width='18' height='18' rx='2'/%3E%3C/svg%3E") center / 1.125em no-repeat;
		forced-color-adjust: none;
		cursor: pointer;
	}
	.so-form__control:where([type='time'])::-webkit-calendar-picker-indicator {
		mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='12' cy='12' r='10'/%3E%3Cpath d='M12 6v6l4 2'/%3E%3C/svg%3E");
	}
	.so-form__control::placeholder {
		color: var(--form-quiet);
		opacity: 1;
	}
	.so-form__control:where(:read-only:not(select)) {
		color: var(--form-quiet);
	}
	.so-form__control:where([aria-invalid='true']) {
		border-color: var(--form-error);
		box-shadow: inset 0 0 0 1px var(--form-error);
	}
	/* Round the question and its answers together: a fieldset's border would be drawn through its question. */
	.so-form__choices:where([aria-invalid='true']) {
		border-radius: var(--so-radius-md);
		outline: 2px solid var(--form-error);
		outline-offset: var(--so-space-xs);
	}
	@media (prefers-reduced-motion: no-preference) {
		.so-form__control {
			transition: border-color 150ms cubic-bezier(0.2, 0, 0, 1), background-color 150ms cubic-bezier(0.2, 0, 0, 1);
		}
	}
	.so-form__hint {
		margin: 0;
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--form-quiet);
	}
	/* The whole of an answer its dropdown cuts short: the answer itself, in the field's ink, set as the line under it. */
	.so-form__chosen {
		display: block;
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--form-ink);
		overflow-wrap: anywhere;
	}
	.so-form__error {
		margin: 0;
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-button-weight);
		color: var(--form-error);
	}
	.so-form__error::before {
		content: '! ';
	}

	/* Choices: each a row at least 44 px tall, the box in the brand colour. */
	.so-form__choices {
		gap: 0;
	}
	.so-form__label:where(.so-form__choices > *) {
		margin-block-end: var(--so-space-xs);
	}
	/* Keep the ink mark small, with a full target around it. Both pieces share one grid cell, so a tick
	   stays centred when text runs right to left. The label remains part of the target when it wraps. */
	.so-form__option {
		display: flex;
		align-items: flex-start;
		gap: var(--so-space-sm);
		min-block-size: 44px;
		cursor: pointer;
	}
	.so-form__option-text {
		min-inline-size: 0;
		padding-block: max(0px, calc((max(44px, 2.75rem) - 1lh) / 2));
		overflow-wrap: anywhere;
	}
	.so-form__toggle {
		--toggle-set: var(--so-surface-ink, var(--so-color-brand));
		--toggle-mark: var(--so-surface-ink-text, var(--so-color-on-brand));
		--toggle-size: max(44px, 2.75rem);
		--toggle-inset: calc((var(--toggle-size) - 1.25rem) / 2);
		flex: none;
		display: grid;
		place-items: center;
		inline-size: var(--toggle-size);
		block-size: var(--toggle-size);
		margin-block: 0;
		margin-inline: calc(-1 * var(--toggle-inset));
		padding: 0;
		border: 0;
		appearance: none;
		background: none;
		color: inherit;
		cursor: pointer;
		outline-offset: calc(var(--so-space-2xs) - var(--toggle-inset));
	}
	.so-form__toggle::before {
		content: '';
		grid-area: 1 / 1;
		box-sizing: border-box;
		inline-size: 1.25rem;
		block-size: 1.25rem;
		border: 1px solid color-mix(in srgb, currentColor 62%, transparent);
		border-radius: var(--so-radius-sm);
		background-color: var(--form-field);
	}
	.so-form__toggle:where([type='radio'])::before {
		border-radius: var(--so-radius-pill);
	}
	.so-form__toggle:where(:checked)::before {
		border-color: var(--toggle-set);
		background-color: var(--toggle-set);
	}
	.so-form__toggle:where(:checked)::after {
		content: '';
		grid-area: 1 / 1;
		inline-size: 1rem;
		block-size: 1rem;
		background-color: var(--toggle-mark);
		mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='3.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 6 9 17l-5-5'/%3E%3C/svg%3E") center / contain no-repeat;
	}
	.so-form__toggle:where([type='radio']:checked)::after {
		inline-size: 0.5rem;
		block-size: 0.5rem;
		border-radius: var(--so-radius-pill);
		mask: none;
	}
	@media (forced-colors: active) {
		.so-form__toggle {
			appearance: auto;
			margin-inline: 0;
			outline-offset: 0;
		}
		.so-form__toggle::before,
		.so-form__toggle:where(:checked)::after {
			content: none;
		}
	}
	/* The spam trap stays in the form, with no target for a visitor to hit. */
	:where(.so-form__trap) input {
		inline-size: 0;
		block-size: 0;
		padding: 0;
		border: 0;
	}

	:where(.so-form__form) :global(.so-form__privacy) {
		grid-column: 1 / -1;
		margin: 0;
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--form-quiet);
	}
	.so-form__actions {
		display: grid;
		justify-items: stretch;
		margin-block-start: var(--so-space-xs);
	}
	/* A long label never makes the button narrower than the screen: it spans the form until tablet. */
	.so-form__send {
		inline-size: 100%;
	}
	/* A form that cannot send yet shows a button that plainly cannot be pressed: an outline on the paper, not a fill. */
	.so-form__send:where(:disabled) {
		background: transparent;
		color: var(--form-quiet);
		border-color: color-mix(in srgb, currentColor 45%, transparent);
		box-shadow: none;
		cursor: not-allowed;
	}
	@media (min-width: 768px) {
		.so-form__send {
			inline-size: auto;
		}
		.so-form__actions {
			justify-items: start;
		}
	}

	/* How sending is going, or why the form cannot send yet (it is not connected, or its questions clash): a quiet line
	   under the form, by the button it is about. It comes before the form in the page, so it is read out first. */
	.so-form__messages {
		order: 1;
		display: grid;
		gap: var(--so-space-xs);
		margin-block-start: var(--so-space-sm);
	}
	.so-form__status {
		margin: 0;
		color: var(--form-quiet);
	}
	.so-form__status--setup {
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
	}
	.so-form__status:where(:empty) {
		display: none;
	}
	.so-form__status--sent {
		color: inherit;
		font-weight: var(--so-text-button-weight);
	}
	.so-form__status--error {
		color: var(--form-error);
		font-weight: var(--so-text-button-weight);
	}

	/*
	 * The reservation slip: the words centred over one ruled ticket, each question a cell of it with its label inside,
	 * so the day, the time and the party read across in one line as they are said on the phone.
	 */
	:where(.so-form--layout-reservation, .so-form--layout-table) .so-form__inner {
		grid-template-columns: minmax(0, 1fr);
		grid-template-rows: none;
		max-inline-size: calc(62rem + 2 * var(--so-container-gutter));
	}
	:where(.so-form--layout-reservation, .so-form--layout-table) :is(.so-form__intro, .so-form__form, .so-form__messages) {
		grid-column: 1 / -1;
		grid-row: auto;
	}
	:where(.so-form--layout-reservation, .so-form--layout-table) .so-form__intro {
		justify-items: center;
		text-align: center;
	}
	:where(.so-form--layout-reservation, .so-form--layout-table) .so-form__form {
		gap: 1px;
		margin-block-start: var(--so-space-xl);
		padding-block-start: 0;
		border-block-start: 0;
	}
	:where(.so-form--layout-reservation, .so-form--layout-table) .so-form__group {
		margin: 0;
		padding-block: var(--so-space-lg) var(--so-space-sm);
		border-block-start: 0;
		text-align: center;
	}
	:where(.so-form--layout-reservation, .so-form--layout-table) .so-form__field {
		gap: 0;
		align-content: start;
		align-self: stretch;
		/* A cell's edge lies in the hairline between it and the next, so two neighbours share one line. */
		box-shadow: 0 0 0 1px var(--form-edge);
		background-color: var(--form-field);
	}
	:where(:is(.so-form--layout-reservation, .so-form--layout-table) .so-form__field) > .so-form__label {
		padding: var(--so-space-sm) var(--so-space-md) 0;
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--form-quiet);
	}
	:where(.so-form--layout-reservation, .so-form--layout-table) .so-form__control {
		min-block-size: 52px;
		padding-block: var(--so-space-2xs) var(--so-space-sm);
		border-color: transparent;
		background-color: transparent;
		font-family: var(--so-text-menu-item-family, var(--so-text-h3-family));
		font-size: var(--so-text-menu-item-size, var(--so-text-h3-size));
		font-weight: var(--so-text-menu-item-weight, var(--so-text-h3-weight));
		outline-offset: -4px;
	}
	:where(.so-form--layout-reservation, .so-form--layout-table) textarea.so-form__control {
		min-block-size: 5rem;
		font: inherit;
	}
	:where(:is(.so-form--layout-reservation, .so-form--layout-table) .so-form__field) > :is(.so-form__chosen, .so-form__hint, .so-form__error) {
		padding: 0 var(--so-space-md) var(--so-space-sm);
	}
	:where(.so-form--layout-reservation, .so-form--layout-table) .so-form__choices {
		padding-inline: var(--so-space-md);
	}
	:where(.so-form--layout-reservation, .so-form--layout-table) .so-form__actions {
		justify-items: center;
		margin-block-start: var(--so-space-lg);
	}
	:where(.so-form--layout-reservation, .so-form--layout-table) .so-form__messages {
		justify-items: center;
		text-align: center;
	}
	.so-form__control:where(:is(.so-form--layout-reservation, .so-form--layout-table) *):where([aria-invalid='true']) {
		border-color: var(--form-error);
	}

	/*
	 * The long table: the form is the tabletop, dark wood, its questions laid on it like places, and a chair for every
	 * guest it seats along its two sides: down the sides of a phone, above and below on a wide screen. As the number of
	 * guests is written the chairs nobody needs are drawn empty.
	 */
	:where(.so-form--layout-table) .so-form__form {
		--chair: calc(1.35rem * var(--form-chair) / 100);
		position: relative;
		gap: var(--so-space-xs);
		margin: var(--so-space-xl) calc(var(--chair) * 0.75) 0;
		padding: var(--so-space-sm) var(--so-space-sm) var(--so-space-lg);
		border-radius: var(--so-radius-md);
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
		--so-surface-ink: var(--so-color-accent);
		--so-surface-ink-text: var(--so-color-on-accent, var(--so-color-inverse));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 62%, transparent);
	}
	:where(.so-form--layout-table) .so-form__group {
		padding-block: var(--so-space-md) var(--so-space-2xs);
		color: var(--so-color-accent);
	}
	:where(.so-form--layout-table) .so-form__field {
		border-radius: var(--so-radius-sm);
		box-shadow: none;
		color: var(--form-ink);
	}
	:where(.so-form--layout-table) .so-form__actions {
		margin-block-start: var(--so-space-md);
	}
	.so-form__send:where(.so-form--layout-table *):where(:disabled) {
		border-color: color-mix(in srgb, currentColor 45%, transparent);
		color: color-mix(in srgb, var(--so-color-on-inverse) 78%, var(--so-color-inverse));
	}
	:where(.so-form--layout-table .so-form__form) > :global(.so-form__privacy) {
		color: color-mix(in srgb, var(--so-color-on-inverse) 85%, var(--so-color-inverse));
		text-align: center;
	}
	:where(.so-form--layout-table) textarea.so-form__control {
		block-size: 5rem;
	}
	.so-form__chairs {
		position: absolute;
		/* Measured from the tabletop itself, not from a column of its grid. */
		grid-column: auto;
		inset-block: var(--so-space-2xl);
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		inline-size: var(--chair);
		pointer-events: none;
	}
	.so-form__chairs--near {
		inset-inline-end: calc(100% + 3px);
	}
	.so-form__chairs--far {
		inset-inline-start: calc(100% + 3px);
	}
	/* A chair seen from above: the seat against the table, its back rounded away from it. */
	.so-form__chair {
		box-sizing: border-box;
		inline-size: var(--chair);
		block-size: calc(var(--chair) * 2.1);
		border: 2px solid var(--form-label);
		border-start-start-radius: 50% 35%;
		border-end-start-radius: 50% 35%;
		background-color: var(--form-label);
		transition: background-color 0.25s;
	}
	.so-form__chair:where(.so-form__chairs--far *) {
		border-radius: 0;
		border-start-end-radius: 50% 35%;
		border-end-end-radius: 50% 35%;
	}
	.so-form__chair--free {
		background-color: transparent;
	}
	@media (prefers-reduced-motion: reduce) {
		.so-form__chair {
			transition: none;
		}
	}
	@media (min-width: 768px) {
		:where(.so-form--layout-table) .so-form__form {
			--chair: calc(2.4rem * var(--form-chair) / 100);
			margin: calc(var(--so-space-xl) + var(--chair)) 0 calc(var(--chair) + var(--so-space-sm));
			padding: var(--so-space-md) var(--so-space-md) var(--so-space-lg);
		}
		.so-form__chairs {
			inset-block: auto;
			inset-inline: var(--so-space-2xl);
			flex-direction: row;
			justify-content: space-around;
			inline-size: auto;
		}
		.so-form__chairs--near {
			inset-block-end: calc(100% + 4px);
		}
		.so-form__chairs--far {
			inset-block-start: calc(100% + 4px);
		}
		.so-form__chair {
			inline-size: calc(var(--chair) * 2);
			block-size: var(--chair);
			border-radius: 35% 35% 0 0 / 60% 60% 0 0;
		}
		.so-form__chair:where(.so-form__chairs--far *) {
			border-radius: 0 0 35% 35% / 0 0 60% 60%;
		}
	}

	/*
	 * The order tag: a paper tag on a string, as it is tied to the bag. The string comes down through the section into the
	 * eyelet; the first answer, the day, is written largest; the name is the next size down; each answer has one rule under
	 * it, and a line of perforations parts what is made from whom it is for. The tag is paper on every ground.
	 */
	.so-form:where(.so-form--layout-order) {
		container-type: inline-size;
		padding-block-start: var(--so-space-xl);
	}
	:where(.so-form--layout-order) .so-form__inner {
		container-type: normal;
		--tag-head: 4.5rem;
		--tag-pad: clamp(var(--so-space-md), 6vw, var(--so-space-2xl));
		--form-rule: color-mix(in srgb, var(--so-color-text) 38%, transparent);
		--form-edge: color-mix(in srgb, var(--so-color-text) 62%, transparent);
		--form-quiet: var(--so-color-muted);
		--form-label: var(--so-color-brand);
		--form-mark: var(--so-color-brand);
		--form-field: var(--so-color-surface);
		--form-error: var(--so-color-error);
		--form-ink: var(--so-color-text);
		--so-surface-ink: var(--so-color-brand);
		--so-surface-ink-text: var(--so-color-on-brand);
		--so-surface-ink-hover: var(--so-color-brand-strong);
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 62%, transparent);
		display: flex;
		flex-direction: column;
		align-items: stretch;
		gap: 0;
		position: relative;
		box-sizing: border-box;
		inline-size: calc(100% - 2 * var(--so-container-gutter));
		max-inline-size: 45rem;
		padding-block: var(--tag-head) var(--so-space-xl);
		padding-inline: var(--tag-pad);
		color: var(--so-color-text);
		color-scheme: normal;
		background: linear-gradient(var(--so-color-surface) 0 0) 0 100% / 100% calc(100% - var(--tag-head) + 1px) no-repeat;
	}
	/* Keep a useful writing width on the tag when a large desktop inset is also set on a phone.
	   The tag remains centred and the fold and eyelet keep their own margins. */
	:where(.so-form--layout-order .so-form__inner) > :is(.so-form__intro, .so-form__form, .so-form__messages) {
		align-self: center;
		inline-size: max(100%, min(16rem, 100cqi - 2 * (var(--so-container-gutter) + var(--tag-pad))));
	}
	/* The head of the tag, its corners cut and its eyelet punched through. */
	:where(.so-form--layout-order) .so-form__inner::before {
		content: '';
		position: absolute;
		inset-block-start: 0;
		inset-inline: 0;
		block-size: var(--tag-head);
		clip-path: polygon(2.25rem 0, calc(100% - 2.25rem) 0, 100% 2.25rem, 100% 100%, 0 100%, 0 2.25rem);
		background: radial-gradient(circle at 50% 2rem, transparent 0.5rem, var(--so-color-accent) 0.55rem 0.95rem, var(--so-color-surface) 1rem);
		pointer-events: none;
	}
	/* The string, two strands twisted, from the section's edge to the eyelet. */
	:where(.so-form--layout-order) .so-form__inner::after {
		content: '';
		position: absolute;
		inset-block: calc(-1 * var(--so-space-xl)) auto;
		inset-inline-start: calc(50% - 2px);
		inline-size: 4px;
		block-size: calc(var(--so-space-xl) + 1.9rem);
		border-end-start-radius: var(--so-radius-sm);
		border-end-end-radius: var(--so-radius-sm);
		background: repeating-linear-gradient(155deg, var(--so-color-surface) 0 3px, color-mix(in srgb, var(--so-color-surface) 62%, var(--so-color-muted)) 3px 5px);
		pointer-events: none;
	}
	:where(.so-form--layout-order) .so-form__intro {
		justify-items: center;
		text-align: center;
	}
	:where(.so-form--layout-order) .so-form__heading {
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
	}
	:where(.so-form--layout-order) .so-form__form {
		position: relative;
		gap: var(--so-space-md);
		margin-block-start: var(--so-space-sm);
		padding-block-start: 0;
		border-block-start: 0;
	}
	/* Perforated across the whole tag. */
	:where(.so-form--layout-order) .so-form__group {
		margin: var(--so-space-sm) calc(-1 * var(--tag-pad)) 0;
		padding-block: var(--so-space-lg) 0;
		padding-inline: var(--tag-pad);
		border-block-start: 0;
		background: repeating-linear-gradient(90deg, var(--form-edge) 0 6px, transparent 6px 12px) 0 0 / 100% 2px no-repeat;
		font-family: var(--so-text-menu-category-family, var(--so-text-h3-family));
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
		text-transform: none;
	}
	.so-form__group:where(.so-form--layout-order *):where(:not(.so-form__field ~ .so-form__group)) {
		margin-block-start: 0;
		padding-block-start: 0;
		background: none;
	}
	:where(.so-form--layout-order) .so-form__control {
		border-width: 0 0 1px;
		border-radius: 0;
		background-color: transparent;
		padding-inline: 0;
		font-size: var(--so-text-lead-size);
	}
	:where(.so-form--layout-order) .so-form__field {
		gap: 0;
	}
	/* The answers read from across the shelf: the first, and the name on the bag. */
	:where(.so-form--layout-order .so-form__field:not(.so-form__field ~ .so-form__field)) > .so-form__control:where(:not(textarea)) {
		inline-size: 100%;
		min-inline-size: 0;
		min-block-size: 4rem;
		border-block-end: 3px solid var(--form-mark);
		font-family: var(--so-text-display-family);
		font-size: min(var(--so-text-h1-size), max(var(--so-text-body-size), 10cqi));
		line-height: 1.2;
		font-weight: var(--so-text-display-weight);
		color: var(--form-mark);
	}
	:where(.so-form--layout-order) .so-form__control::-webkit-calendar-picker-indicator {
		inline-size: 1.5rem;
		block-size: 1.5rem;
		mask-size: contain;
	}
	.so-form__field:where(.so-form--layout-order *):where(:not(.so-form__field ~ .so-form__field)) {
		grid-column: 1 / -1;
	}
	:where(.so-form--layout-order) .so-form__control:where([autocomplete='name']) {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-h3-weight);
	}
	:where(.so-form--layout-order) textarea.so-form__control {
		block-size: 6.5rem;
		min-block-size: 5.5rem;
	}
	:where(.so-form--layout-order .so-form__field) > .so-form__hint:where(:not(:first-child)) {
		margin-block-start: var(--so-space-xs);
	}
	:where(.so-form--layout-order .so-form__form) > :global(.so-form__privacy) {
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
	}
	:where(.so-form--layout-order) .so-form__send {
		inline-size: 100%;
		min-block-size: 3.5rem;
	}
	:where(.so-form--layout-order) .so-form__messages {
		justify-items: center;
		text-align: center;
	}

	/*
	 * The event brief: a sheet of paper with a tinted margin, as a brief is prepared before a meeting. Each part has its
	 * name in the margin, set as a heading, and its answers beside it, written on rules. The first question is the
	 * brief's title line, the rest of the first part is written large, and the parts after it are in plain type.
	 */
	:where(.so-form--layout-brief) .so-form__inner {
		grid-template-columns: minmax(0, 1fr);
		grid-template-rows: none;
	}
	:where(.so-form--layout-brief) :is(.so-form__intro, .so-form__form, .so-form__messages) {
		grid-column: 1 / -1;
		grid-row: auto;
	}
	:where(.so-form--layout-brief) .so-form__form {
		--brief-pad: var(--so-space-md);
		position: relative;
		margin-block-start: var(--so-space-lg);
		padding: 0 var(--brief-pad) var(--so-space-lg);
		border: 1px solid var(--form-rule);
		border-block-start: 6px solid var(--form-label);
		background-color: var(--form-field);
		gap: var(--so-space-lg) var(--so-space-xl);
		overflow: clip;
	}
	:where(.so-form--layout-brief) .so-form__group {
		position: relative;
		margin: var(--so-space-lg) 0 0;
		padding-block-start: var(--so-space-lg);
		border-block-start: 0;
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-transform: none;
		text-wrap: balance;
	}
	/* The rule over a part runs the width of the sheet, over the margin and the answers: the sheet cuts it at its edges. */
	:where(.so-form--layout-brief) .so-form__group::before {
		content: '';
		position: absolute;
		inset-block-start: 0;
		inset-inline: -100vw;
		pointer-events: none;
		border-block-start: 1px solid var(--form-rule);
	}
	/* The sheet's own edge is the first part's rule. */
	.so-form__group:where(.so-form--layout-brief *):where(:not(.so-form__field ~ .so-form__group))::before {
		content: none;
	}
	.so-form__group:where(.so-form--layout-brief *):where(:not(.so-form__field ~ .so-form__group)) {
		margin-block-start: 0;
		padding-block-start: var(--so-space-lg);
	}
	:where(.so-form--layout-brief) .so-form__control {
		padding-inline: 0;
		border-width: 0 0 1px;
		border-radius: 0;
		background-color: transparent;
		font-size: var(--so-text-lead-size);
	}
	/* The first part is what the brief is about, so its answers are written large, in the face of the headings. */
	.so-form__control:where(.so-form--layout-brief *):where(:not(.so-form__group ~ .so-form__group ~ * *, textarea)) {
		border-block-end-width: 2px;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
	}
	.so-form__control:where(.so-form--layout-brief .so-form__form > .so-form__field:not(.so-form__field ~ *) *):where(:not(textarea)) {
		min-block-size: 60px;
		border-block-end: 4px double var(--form-label);
		color: var(--form-label);
		font-size: min(var(--so-text-h2-size), max(var(--so-text-body-size), 9cqi));
		line-height: 1.2;
		background-size: 0.5rem 0.5rem;
	}
	/* An answer with a problem has its rule in the error colour, heavy: a frame would run through its first letter. */
	.so-form__control:where(.so-form--layout-brief *):where([aria-invalid='true']) {
		border-color: transparent;
		border-block-end: 3px solid var(--form-error);
		box-shadow: none;
	}
	:where(.so-form--layout-brief) select.so-form__control {
		padding-inline-end: 1.75rem;
		background-position: calc(100% - 0.6rem) 50%, calc(100% - 0.25rem) 50%;
	}
	:where(.so-form--layout-brief) select.so-form__control:where(:dir(rtl)) {
		background-position: 0.25rem 50%, 0.6rem 50%;
	}
	:where(.so-form--layout-brief) textarea.so-form__control {
		min-block-size: 6rem;
	}
	/* Wide: the part's name takes the first two of the six columns and its answers the other four, short ones in pairs. */
	@container (min-width: 44rem) {
		/* The margin: tinted, the depth of the sheet, under the parts' names. */
		:where(.so-form--layout-brief .so-form__form)::before {
			content: '';
			position: absolute;
			grid-column: 1 / span 2;
			inset-block: 0;
			inset-inline: -100vw calc(var(--so-space-xl) / -2);
			pointer-events: none;
			background-color: color-mix(in srgb, var(--form-label) 9%, transparent);
		}
		:where(.so-form--layout-brief .so-form__form) > .so-form__group {
			grid-column: 1 / span 2;
		}
		:where(.so-form--layout-brief .so-form__form) > .so-form__field {
			grid-column: 3 / -1;
		}
		:where(.so-form--layout-brief .so-form__form) > .so-form__field--half {
			grid-column: 5 / span 2;
		}
		.so-form__field--opens:where(.so-form--layout-brief .so-form__field--half) {
			grid-column: 3 / span 2;
		}
		/* The first answers of a part stand level with its name, under its rule. */
		.so-form__field:where(.so-form--layout-brief .so-form__group + .so-form__field, .so-form--layout-brief .so-form__group + .so-form__field--opens + .so-form__field--half) {
			margin-block-start: var(--so-space-lg);
			padding-block-start: var(--so-space-lg);
		}
		.so-form__field:where(.so-form--layout-brief .so-form__group:not(.so-form__field ~ *) + .so-form__field, .so-form--layout-brief .so-form__group:not(.so-form__field ~ *) + .so-form__field--opens + .so-form__field--half) {
			margin-block-start: 0;
		}
	}

	/* Privacy, the button and the line about sending stand under the answers. */
	@media (min-width: 768px) {
		:where(.so-form--layout-brief) .so-form__form {
			--brief-pad: var(--so-space-lg);
			padding-block-end: var(--so-space-xl);
		}
	}
	@media (min-width: 1024px) {
		/* The margin is the first two of the six columns, whatever its share; the answers divide the rest evenly. */
		:where(.so-form--layout-brief) .so-form__form {
			--brief-rail: calc((100% - 2 * var(--so-space-xl)) * var(--form-brief-rail-share) / 12);
			grid-template-columns: repeat(2, calc((var(--brief-rail) - var(--so-space-xl)) / 2)) repeat(4, minmax(0, 1fr));
		}
	}
	@container (min-width: 44rem) {
		:where(.so-form--layout-brief .so-form__form) > :global(.so-form__privacy),
		:where(.so-form--layout-brief) .so-form__actions {
			grid-column: 3 / -1;
			align-self: start;
		}
		:where(.so-form--layout-brief) .so-form__messages {
			margin-inline-start: calc((100% - 2 * var(--so-space-lg) - 2 * var(--so-space-xl)) * var(--form-brief-rail-share) / 12 + var(--so-space-xl) + var(--so-space-lg));
		}
	}

	/* The poster: heavy edges, the display face for every question and a button the width of the form. */
	:where(.so-form--layout-poster) .so-form__inner {
		grid-template-columns: minmax(0, 1fr);
		grid-template-rows: none;
	}
	:where(.so-form--layout-poster) :is(.so-form__intro, .so-form__form, .so-form__messages) {
		grid-column: 1 / -1;
		grid-row: auto;
	}
	:where(.so-form--layout-poster) .so-form__heading {
		max-inline-size: none;
		font-family: var(--so-text-display-family);
		font-size: var(--so-text-h1-size);
		line-height: var(--so-text-h1-line-height);
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
	}
	:where(.so-form--layout-poster) .so-form__form {
		margin-block-start: var(--so-space-lg);
		padding-block-start: var(--so-space-lg);
		border-block-start-width: 4px;
	}
	:where(.so-form--layout-poster) .so-form__group {
		padding-block-start: var(--so-space-lg);
		border-block-start: 4px solid currentColor;
		color: inherit;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
		text-transform: none;
	}
	/* The first group stands under the form's own rule, so it draws none. */
	.so-form__group:where(.so-form--layout-poster *):where(:not(.so-form__field ~ .so-form__group)) {
		padding-block-start: 0;
		border-block-start: 0;
	}
	:where(.so-form--layout-poster) .so-form__label {
		font-family: var(--so-text-menu-item-family, var(--so-text-h3-family));
		font-size: var(--so-text-menu-item-size, var(--so-text-h3-size));
		line-height: var(--so-text-menu-item-line-height, var(--so-text-h3-line-height));
		font-weight: var(--so-text-menu-item-weight, var(--so-text-h3-weight));
	}
	:where(.so-form--layout-poster) .so-form__control {
		min-block-size: 60px;
		border: 2px solid currentColor;
		font-size: var(--so-text-lead-size);
	}
	.so-form__control:where(.so-form--layout-poster *):where(:autofill) {
		border-color: var(--form-ink);
	}
	.so-form__control:where(.so-form--layout-poster *):where([aria-invalid='true']) {
		border-color: var(--form-error);
	}
	/* Answers to pick from are tiles, side by side where they fit; the one picked is filled. */
	:where(.so-form--layout-poster) .so-form__choices {
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr));
		gap: var(--so-space-sm);
	}
	:where(.so-form--layout-poster .so-form__choices) > :is(.so-form__label, .so-form__hint, .so-form__error) {
		grid-column: 1 / -1;
	}
	:where(.so-form--layout-poster .so-form__choices) > .so-form__option {
		align-items: center;
		min-block-size: 60px;
		padding: var(--so-space-xs) var(--so-space-md);
		border: 2px solid currentColor;
		border-radius: var(--so-radius-md);
		background-color: var(--form-field);
		font-weight: var(--so-text-button-weight);
		cursor: pointer;
	}
	:where(.so-form--layout-poster .so-form__choices) > .so-form__option:where(:has(:checked)) {
		background-color: var(--so-color-accent);
		color: var(--so-color-inverse);
	}
	:where(.so-form--layout-poster .so-form__choices) .so-form__option-text {
		padding-block: 0;
	}
	/* On its filled tile the mark takes the tile's ink: the brand colour is close to the accent in some looks. */
	:where(.so-form--layout-poster .so-form__choices) .so-form__toggle:where(:checked) {
		--toggle-set: currentColor;
		--toggle-mark: var(--so-color-accent);
	}
	:where(.so-form--layout-poster) .so-form__send {
		inline-size: 100%;
		min-block-size: 68px;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-h3-weight);
	}
	:where(.so-form--layout-poster) .so-form__actions {
		justify-items: stretch;
	}
	@media (min-width: 1024px) {
		/* The words across the head: the heading at the start and the supporting text level with its last line. */
		:where(.so-form--layout-brief, .so-form--layout-poster) .so-form__intro:where(:has(> .so-form__lead-side):has(> .so-form__title-side)) {
			grid-template-columns: calc((100% - var(--so-space-2xl)) * var(--form-heading-split) / 11) minmax(0, 1fr);
			column-gap: var(--so-space-2xl);
			align-items: end;
		}
		:where(.so-form--layout-brief, .so-form--layout-poster) .so-form__eyebrow {
			grid-column: 1 / -1;
		}
	}
</style>
