<script>
	import { getContext } from 'svelte';
	import { resolve } from '$app/paths';
	import { activeItem, has, itemKey, tabKey } from '../runtime/util.js';
	import { visitorText, visitorTextLang } from '../runtime/visitor-text.js';
	import SoAction from '../runtime/Action.svelte';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';
	import SoRichText from '../runtime/RichText.svelte';

	let {
		heading = 'Quay One',
		headingLevel = 'h1',
		showBreadcrumbs = true,
		kind = 'One-bedroom apartment',
		area = '54 m²',
		plans = [],
		details = [],
		planLabel = 'Plan',
		openPlans = true,
		showDownloads = true,
		planNote = 'Plans are illustrative, not to scale, and may change.',
		downloadLabel = 'Download plan',
		status = 'Under construction',
		statusKind = 'auto',
		price = 'Price on request',
		priceNote = '',
		actionLabel = '',
		actionLink = null,
		actionAbout = '',
		secondaryLabel = '',
		secondaryLink = null,
		note = '',
		images = [],
		body = [],
		facts = [],
		items = [],
		openPhotos = true,
		fitPhotos = false,
		variant_layout = 'detail',
		variant_tone = 'default',
		so_text,
		so_editing,
		so_eager = false,
		so_o,
		so_oi,
		so_id,
		class: className = ''
	} = $props();

	const uid = $props.id();
	const trail = getContext('siteorigin:breadcrumb');
	const steps = $derived(showBreadcrumbs && trail?.length > 1 ? trail : []);
	const text = visitorText();
	const lang = visitorTextLang();
	const level = $derived(has(heading) ? `h${Math.min(6, Number(headingLevel.slice(1)) + 1)}` : headingLevel);
	const title = $derived(has(heading) || has(kind) || has(area));
	const pictures = $derived((images ?? []).filter((item) => has(item.image)));
	const sheet = $derived(variant_layout === 'sheet');
	const drawings = $derived((plans ?? []).filter((plan) => has(plan.image)));
	// A plan offers its own file, else its picture. Words written for that file stand over the section's.
	const ownFile = (plan) => has(plan.downloadLink) && (has(plan.downloadLabel) || has(downloadLabel));
	const offered = (plan) => showDownloads && (ownFile(plan) || has(downloadLabel));
	// A plan whose drawing is taken away keeps its name, area and file.
	const papers = $derived((plans ?? []).filter((plan) => has(plan.image) || (showDownloads && ownFile(plan))));
	const sole = $derived(papers.length === 1 ? drawings[0] : undefined);
	const key = $derived(papers.length && (has(planNote) || (sole && offered(sole))));
	const factList = $derived((facts ?? []).filter((fact) => has(fact.label) && has(fact.value)));
	const groupOf = (item) => item.group?.trim() || '';
	const groups = $derived([...new Set((items ?? []).filter((item) => has(item.title)).map(groupOf))]);
	const copy = $derived(has(body) || papers.some((plan) => has(plan.caption)) || factList.length || groups.length);
	const primary = $derived(has(actionLabel) && (has(actionLink) || so_editing));
	const secondary = $derived(has(secondaryLabel) && (has(secondaryLink) || so_editing));
	const action = $derived(primary || secondary);
	const offer = $derived(has(status) || has(price) || action);
	const CLOSED = /^(?:(?:sold|withdrawn|fully booked|unavailable|not available|no availability)\b|let$)/i;
	const PENDING = /^(?:(?:under offer|sold subject to contract|sold stc|sstc|let agreed)\b|(?:reserved|pending)$)/i;
	const OPEN = /^(available|for sale|to let)$/i;
	const availability = $derived.by(() => {
		if (['open', 'pending', 'closed', 'stage'].includes(statusKind)) return statusKind;
		const words = String(status ?? '').trim();
		return PENDING.test(words) ? 'pending' : CLOSED.test(words) ? 'closed' : OPEN.test(words) ? 'open' : 'stage';
	});

	/**
	 * A detail belongs to the one plan that carries its reference, wherever that plan sits in the list: moving a plan,
	 * or removing another, never moves a detail onto a different drawing. A reference no plan carries, or more than one
	 * does, enlarges nothing. Spaces around a reference don't count; its letters and their case do.
	 */
	// Letter for letter, as the plan gives it: folding case would join references in some scripts that are different words.
	const reference = (value) => String(value ?? '').normalize('NFC').trim();
	const planOf = (d) => {
		const wanted = reference(d?.plan);
		const found = wanted ? (plans ?? []).filter((plan) => reference(plan?.reference) === wanted) : [];
		return found.length === 1 ? found[0] : null;
	};
	const fits = (d) => has(d.title) && d.x >= 0 && d.y >= 0 && d.width >= 1 && d.height >= 1 && d.x + d.width <= 100 && d.y + d.height <= 100;
	const windows = (plan) => (details ?? []).filter((d) => planOf(d) === plan && fits(d));
	/** In Edit only: the titled details that reach no drawing, so the owner can see which reference to correct. */
	const strays = $derived(so_editing ? (details ?? []).filter((d) => has(d.title) && !has(planOf(d)?.image)) : []);
	let chosen = $state({});
	const tabId = (detail) => `${uid}-tab-${itemKey(detail.id)}`;
	const panelId = (detail) => `${uid}-panel-${itemKey(detail.id)}`;
	const planName = (plan, index) => has(plan.label) ? plan.label : `${has(planLabel) ? planLabel : 'Plan'} ${index + 1}`;
	/**
	 * The name each plan's picture is saved under, by plan ID: its home and plan (quay-two-one-floor.webp), in the
	 * picture's own format. Letters of every script are kept, a plan name that already starts with the home's does not
	 * repeat it, and plans that would share a name are numbered.
	 */
	const slug = (words) => String(words ?? '').normalize('NFC').toLowerCase().replace(/['’]/g, '').match(/[\p{L}\p{M}\p{N}]+/gu)?.join('-') ?? '';
	const fileNames = (home, rows) => {
		const house = slug(home);
		const files = rows.map(({ id, name, number, src }) => {
			const plan = slug(name) || `plan-${number}`;
			const base = !house || plan === house || plan.startsWith(`${house}-`) ? plan : `${house}-${plan}`;
			return { id, base, ext: src.split(/[?#]/)[0].split('/').pop().match(/\.[a-z0-9]+$/i)?.[0] ?? '' };
		});
		const reserved = new Set(files.map(({ base, ext }) => base + ext));
		const given = new Set();
		return new Map(files.map(({ id, base, ext }) => {
			let file = base + ext;
			for (let n = 2; given.has(file); n++) if (!reserved.has(`${base}-${n}${ext}`)) file = `${base}-${n}${ext}`;
			given.add(file);
			return [id, file];
		}));
	};
	const saveAs = $derived(fileNames(heading, drawings.filter((plan) => !ownFile(plan)).map((plan) => {
		const index = plans.indexOf(plan);
		return { id: plan.id, name: planName(plan, index), number: index + 1, src: String(plan.image.src ?? '') };
	})));

	// The primary button's link, carrying what it asks about and its own words to the page it opens, whose contact form
	// can start with them (?waypost-about=…&waypost-ask=…). Only to a page of this site: never a file or another site.
	function carrying(link, about, words) {
		const href = typeof link?.href === 'string' ? link.href : '';
		if (typeof about !== 'string' || !about.trim() || !href.startsWith('/') || href.startsWith('//') || link.download) return link;
		const carried = new URLSearchParams({ 'waypost-about': about.trim() });
		if (typeof words === 'string' && words.trim()) carried.set('waypost-ask', words.trim());
		// After the link's own query as it is written, less any answers it already carried, and before its place on the page.
		const at = href.includes('#') ? href.indexOf('#') : href.length;
		const [path, query = ''] = href.slice(0, at).split(/\?(.*)/s);
		const kept = query.split('&').filter((pair) => pair && !/^waypost-(?:about|ask)(?:=|$)/.test(pair));
		return { ...link, href: path + '?' + [...kept, String(carried)].join('&') + href.slice(at) };
	}
	const carried = $derived(carrying(actionLink, actionAbout, actionLabel));
</script>

{#snippet planLink(plan, name)}
	{@const own = ownFile(plan) && has(plan.downloadLabel)}
	<SoLink link={ownFile(plan) ? plan.downloadLink : { href: plan.image.src, download: saveAs.get(plan.id) }} appearance="link" class={['unit__download', so_o?.download]}>
		<span data-so-text={own ? so_text?.('plans.downloadLabel', plan.id) : so_text?.('downloadLabel')}>{own ? plan.downloadLabel : downloadLabel}</span>
		<span class={papers.length === 1 ? 'so-visually-hidden' : undefined}> ({name})</span>
	</SoLink>
{/snippet}

{#if title || papers.length || offer || pictures.length || copy || so_editing}
	<section class={['unit', 'so-section', !steps.length && 'unit--no-trail', sheet && 'unit--sheet', `unit--tone-${variant_tone}`, fitPhotos && 'unit--fit', so_o?.root, className]} id={so_id}>
		<div class={['unit__inner', so_o?.container]}>
			{#if steps.length}
				<nav class="unit__trail" aria-labelledby={`${uid}-crumbs`}>
					<span id={`${uid}-crumbs`} hidden lang={lang('breadcrumb')}>{text().breadcrumb}</span>
					<ol class="unit__crumbs">
						{#each steps as step, i (i)}
							<li class="unit__crumb">
								{#if i}<span aria-hidden="true">/</span>{/if}
								{#if i < steps.length - 1}
									<a class="unit__parent" href={resolve(step.route)} lang={step.name ? undefined : lang('home')}>{step.name || text().home}</a>
								{:else}
									<span aria-current="page">{step.name}</span>
								{/if}
							</li>
						{/each}
					</ol>
				</nav>
			{/if}
			{#if title}
				<div class={['unit__title', so_o?.title]}>
					{#if has(heading)}
						<svelte:element this={headingLevel} class={['unit__heading', heading.length > 24 && 'unit__heading--long', so_o?.heading]} data-so-text={so_text?.('heading')}>{heading}</svelte:element>
					{/if}
					{#if has(kind) || has(area)}
						<p class={['unit__summary', so_o?.summary]}>
							{#if has(kind)}<span data-so-text={so_text?.('kind')}>{kind}</span>{/if}
							{#if has(area)}
								<span class="unit__area">{#if has(kind)}<span aria-hidden="true">·&nbsp;</span>{/if}<bdi data-so-text={so_text?.('area')}>{area}</bdi></span>
							{/if}
						</p>
					{/if}
				</div>
			{/if}

			{#each plans ?? [] as plan, i (plan.id)}
				{#if has(plan.image)}
					{@const ratio = plan.image.width / plan.image.height}
					{@const views = ratio > 0 && Number.isFinite(ratio) ? windows(plan) : []}
					{@const tabs = !sheet && views.length > 1}
					{@const open = activeItem(views, chosen[plan.id], 0)}
					{@const name = planName(plan, i)}
					{@const eager = so_eager && plan === drawings[0]}
					<!-- Both sizes use the same original. A thumbnail chosen for the window would lose the fine dimensions. -->
					{@const original = { ...plan.image, srcset: undefined, sources: [], fallbackAlt: name }}
					<!-- The viewer names the drawing for its plan, as the label above it does: a replaced picture's old description never travels with it. -->
					{@const viewed = { ...original, alt: has(plan.area) ? `${name}, ${plan.area}` : name, decorative: false }}
					<div class={['unit__paper', 'so-surface', views.length && !sheet && 'unit__paper--detail']} style:--unit-ratio={ratio > 0 && Number.isFinite(ratio) ? ratio : 1}>
						<div class="unit__whole">
							<SoAction mode={openPlans ? 'image' : 'none'} image={viewed} group={[uid, 'plans']}>
								<div class="unit__name">
									<span data-so-text={so_text?.('plans.label', plan.id)}>{name}</span>
									{#if has(plan.area)}<bdi class={['unit__plan-area', so_o?.planArea, so_oi?.[plan.id]?.planArea]} data-so-text={so_text?.('plans.area', plan.id)}>{plan.area}</bdi>{/if}
								</div>
								<div class="unit__drawing" dir="ltr">
									<SoImage image={original} {eager} fallbackAlt={name} class="unit__plan" />
									{#each views as d (d.id)}
										<span class={['unit__mark', tabs && d.id !== open && 'so-state-off']} aria-hidden="true"
											style:inset-inline-start={d.x + '%'} style:inset-block-start={d.y + '%'}
											style:inline-size={d.width + '%'} style:block-size={d.height + '%'}></span>
									{/each}
								</div>
							</SoAction>
							{#if papers.length > 1 && offered(plan)}
								<div class="unit__key">{@render planLink(plan, name)}</div>
							{/if}
						</div>
						{#if views.length}
							<div class="unit__details">
								{#if tabs}
									<div class="unit__tabs so-tablist" role="tablist" aria-label={name}>
										{#each views as d (d.id)}
											<SoLink appearance="plain" so_control class="unit__tab" role="tab"
												id={tabId(d)} aria-controls={panelId(d)} aria-selected={open === d.id}
												tabindex={open === d.id ? 0 : -1} onkeydown={tabKey}
												onclick={() => (chosen[plan.id] = d.id)}>{d.title}</SoLink>
										{/each}
									</div>
								{/if}
								{#each details as d (d.id)}
									{#if views.includes(d)}
										<!-- The active tab panel has no focusable content of its own. -->
										<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
										<div class={['unit__detail', tabs && open !== d.id && 'so-state-off']}
											style:--unit-x={d.x} style:--unit-y={d.y} style:--unit-w={d.width} style:--unit-h={d.height}
											id={panelId(d)} role={tabs ? 'tabpanel' : undefined}
											aria-labelledby={tabs ? tabId(d) : undefined} tabindex={tabs ? 0 : undefined}>
											<!-- Insets here are fractions of the window. The drawing's own axes stay fixed in every language. -->
											<div class="unit__window" dir="ltr" aria-hidden="true">
												<SoImage image={original} {eager} class="unit__enlargement" />
											</div>
											<div class="unit__words">
												<svelte:element this={level} class={['unit__subject', so_o?.subject]} data-so-text={so_text?.('details.title', d.id)}>{d.title}</svelte:element>
												{#if has(d.text)}
													<p class={['unit__explanation', so_o?.explanation]} data-so-text={so_text?.('details.text', d.id)}>{d.text}</p>
												{/if}
											</div>
										</div>
									{/if}
								{/each}
							</div>
						{/if}
					</div>
				{:else if papers.includes(plan)}
					{@const name = planName(plan, i)}
					<div class="unit__paper so-surface">
						<div class="unit__whole">
							<div class="unit__name">
								<span data-so-text={so_text?.('plans.label', plan.id)}>{name}</span>
								{#if has(plan.area)}<bdi class={['unit__plan-area', so_o?.planArea, so_oi?.[plan.id]?.planArea]} data-so-text={so_text?.('plans.area', plan.id)}>{plan.area}</bdi>{/if}
							</div>
							<div class="unit__key">{@render planLink(plan, name)}</div>
						</div>
					</div>
				{/if}
			{/each}

			{#if strays.length}
				<p class="unit__stray">
					Not shown on any drawing: {strays.map((d) => d.title).join(', ')}. Give each detail the reference of exactly one plan with a picture.
				</p>
			{/if}

			{#if offer || key}
				<div class={['unit__decision', so_o?.decision]}>
					{#if key}
						<div class="unit__key">
							{#if has(planNote)}<p class={['unit__note', so_o?.planNote]} data-so-text={so_text?.('planNote')}>{planNote}</p>{/if}
							{#if sole && offered(sole)}
								{@render planLink(sole, planName(sole, plans.indexOf(sole)))}
							{/if}
						</div>
					{/if}
					{#if has(status) || has(price)}
						<div class="unit__terms">
							{#if has(status)}<p class={['unit__status', `unit__status--${availability}`, so_o?.status]} data-so-text={so_text?.('status')}>{status}</p>{/if}
							{#if has(price)}
								<p class={['unit__price', so_o?.price]} data-so-text={so_text?.('price')}>{price}</p>
								{#if has(priceNote)}<p class={['unit__note', so_o?.priceNote]} data-so-text={so_text?.('priceNote')}>{priceNote}</p>{/if}
							{/if}
						</div>
					{/if}
					{#if action}
						<div class="unit__ask">
							<div class="unit__actions">
								{#if primary}
									<SoLink link={carried} appearance="primary" class={['unit__action', so_o?.action]} data-so-text={so_text?.('actionLabel')}>{actionLabel}</SoLink>
								{/if}
								{#if secondary}
									<SoLink link={secondaryLink} appearance={primary ? 'secondary' : 'primary'} class={['unit__action', so_o?.secondaryAction]} data-so-text={so_text?.('secondaryLabel')}>{secondaryLabel}</SoLink>
								{/if}
							</div>
							{#if has(note)}<p class={['unit__note', so_o?.note]} data-so-text={so_text?.('note')}>{note}</p>{/if}
						</div>
					{/if}
				</div>
			{/if}

			{#if pictures.length || copy}
				<div class={['unit__account', pictures.length > 2 && 'unit__account--gallery', so_o?.account]}>
					{#if pictures.length}
						<div class={['unit__gallery', so_o?.gallery]}>
							{#each images as item (item.id)}
								{#if has(item.image)}
									<SoAction mode={openPhotos ? 'image' : 'none'} image={item.image} group={[uid, 'renderings']}>
										<figure>
											<div class="unit__frame">
												<SoImage image={item.image} eager={!drawings.length && so_eager && item === pictures[0]}
													sizes="auto, (min-width: 1024px) 67vw, 100vw" class={['unit__picture', so_o?.picture, so_oi?.[item.id]?.picture]} />
											</div>
											{#if has(item.caption)}
												<figcaption class={['unit__caption', so_o?.caption, so_oi?.[item.id]?.caption]} data-so-text={so_text?.('images.caption', item.id)}>{item.caption}</figcaption>
											{/if}
										</figure>
									</SoAction>
								{/if}
							{/each}
						</div>
					{/if}
					{#if copy}
						<div class={['unit__copy', so_o?.copy]}>
							{#if has(body)}<SoRichText value={body} class={['unit__body', so_o?.body]} data-so-text={so_text?.('body')} />{/if}
							<!-- With several plans, each description names its plan, so it still reads as that plan's once they are moved. -->
							{#each plans ?? [] as plan, i (plan.id)}
								{#if papers.includes(plan) && has(plan.caption)}
									<p class={['unit__description', so_o?.description, so_oi?.[plan.id]?.description]}>
										{#if papers.length > 1}<span class="unit__described">{planName(plan, i)}</span>{/if}
										<span data-so-text={so_text?.('plans.caption', plan.id)}>{plan.caption}</span>
									</p>
								{/if}
							{/each}
							{#if factList.length}
								<dl class={['unit__facts', so_o?.facts]}>
									{#each facts as fact (fact.id)}
										{#if factList.includes(fact)}
											<div>
												<dt class={['unit__label', so_o?.label, so_oi?.[fact.id]?.label]} data-so-text={so_text?.('facts.label', fact.id)}>{fact.label}</dt>
												<dd class={['unit__value', so_o?.value, so_oi?.[fact.id]?.value]} data-so-text={so_text?.('facts.value', fact.id)}>{fact.value}</dd>
											</div>
										{/if}
									{/each}
								</dl>
							{/if}
							{#each groups as group (group)}
								<div>
									{#if group}<svelte:element this={level} class={['unit__subject', so_o?.group]}>{group}</svelte:element>{/if}
									<ul class="unit__list" role="list">
										{#each items as item (item.id)}
											{#if has(item.title) && groupOf(item) === group}
												<li>
													<p class={['unit__item', so_o?.itemTitle]} data-so-text={so_text?.('items.title', item.id)}>{item.title}</p>
													{#if has(item.description)}<p class={['unit__description', so_o?.itemText]} data-so-text={so_text?.('items.description', item.id)}>{item.description}</p>{/if}
												</li>
											{/if}
										{/each}
									</ul>
								</div>
							{/each}
						</div>
					{/if}
				</div>
			{/if}
		</div>
	</section>
{:else if so_id}
	<span id={so_id}></span>
{/if}

<style>
	.unit {
		align-content: center;
		padding-inline: var(--so-container-gutter);
		padding-block: var(--so-space-xs) var(--so-space-2xl);
		background: var(--so-color-background);
		color: var(--so-color-text);
		overflow-wrap: anywhere;
	}
	.unit:where(.unit--tone-muted) {
		background: var(--so-color-surface-alt);
	}
	.unit:where(.unit--tone-inverse) {
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
		--unit-muted: var(--so-color-on-inverse);
		--unit-strong: var(--so-color-accent);
	}
	.unit:where(.unit--no-trail) {
		padding-block-start: var(--so-space-2xl);
	}
	.unit__inner {
		--unit-detail-height: 21;
		max-inline-size: var(--so-container-content);
		margin-inline: auto;
	}
	.unit__crumbs, .unit__crumb {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		column-gap: var(--so-space-xs);
	}
	.unit__crumb, .unit__parent {
		display: inline-flex;
		align-items: center;
		min-block-size: 2.75rem;
	}
	.unit__parent {
		min-inline-size: 44px;
		color: var(--unit-muted, var(--so-color-muted));
		text-underline-offset: 0.2em;
		text-decoration-thickness: 1px;
	}
	@media (hover: hover) {
		.unit__parent:where(:hover) { color: var(--unit-strong, var(--so-color-brand)); }
	}
	.unit__title {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: var(--so-space-xs) var(--so-space-lg);
		padding-block-end: var(--so-space-md);
	}
	.unit__heading {
		flex: 1 1 auto;
		font-family: var(--so-text-h1-family);
		font-size: var(--so-text-h1-size);
		font-weight: var(--so-text-h1-weight);
		line-height: var(--so-text-h1-line-height);
		letter-spacing: var(--so-text-h1-tracking);
		text-transform: var(--so-text-h1-transform, none);
	}
	.unit__heading--long { flex-basis: 100%; }
	.unit__summary, :where(.unit__copy) :global(.unit__body) {
		max-inline-size: 29em;
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		font-weight: var(--so-text-lead-weight);
		line-height: var(--so-text-lead-line-height);
		letter-spacing: var(--so-text-lead-tracking);
	}
	.unit__area {
		display: inline-block;
		max-inline-size: 100%;
		color: var(--unit-strong, var(--so-color-brand));
		font-variant-numeric: tabular-nums;
	}

	/* The paper continues the white of the source drawing across the fold. Its ink
	   stays dark even when the page's own text and focus colours are light. */
	.unit__paper {
		--unit-ink: color-mix(in srgb, var(--so-color-inverse) 75%, black);
		--unit-rule: color-mix(in srgb, var(--so-color-accent) 58%, black);
		--unit-wash: color-mix(in srgb, var(--so-color-accent) 18%, transparent);
		--so-surface-ink: var(--unit-ink);
		--so-surface-ink-hover: var(--unit-rule);
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 64%, transparent);
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-items: center;
		background: white;
		color: var(--unit-ink);
		border: 1px solid color-mix(in srgb, var(--unit-ink) 15%, transparent);
	}
	:where(.unit__paper) + .unit__paper { margin-block-start: var(--so-space-lg); }
	.unit__whole {
		min-inline-size: 0;
		padding-block-end: var(--so-space-xs);
	}
	/* Reserve the end of the label for the viewer mark, clear of all dimension lines. */
	.unit__name {
		display: flex;
		align-items: center;
		min-block-size: 3.5rem;
		padding-inline: var(--so-space-md) var(--so-space-2xl);
		font-weight: var(--so-text-button-weight);
	}
	.unit__plan-area {
		margin-inline-start: var(--so-space-sm);
		font-weight: var(--so-text-small-weight);
		color: color-mix(in srgb, var(--unit-ink) 72%, white);
		font-variant-numeric: tabular-nums;
	}
	.unit__described {
		display: block;
		font-weight: var(--so-text-button-weight);
	}
	.unit__stray {
		margin-block: var(--so-space-md);
		padding: var(--so-space-sm) var(--so-space-md);
		border: 1px dashed var(--so-color-border);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
	}
	.unit__drawing {
		position: relative;
		max-inline-size: calc(58rem * var(--unit-ratio));
		margin-inline: auto;
	}
	:where(.unit__drawing) :global(.unit__plan) {
		display: block;
		inline-size: 100%;
		block-size: auto;
	}
	/* Matching ink and a wash distinguish both frames from the walls of the home. */
	.unit__mark {
		position: absolute;
		outline: 2px solid var(--unit-rule);
		outline-offset: -1px;
		background: var(--unit-wash);
		pointer-events: none;
	}
	.unit__details {
		display: flex;
		flex-direction: column;
		min-inline-size: 0;
	}
	.unit__detail {
		--unit-shape: calc(var(--unit-ratio) * var(--unit-w) / var(--unit-h));
	}
	.unit__window {
		position: relative;
		max-inline-size: calc(var(--unit-detail-height) * 1rem * var(--unit-shape));
		margin-inline: auto;
		overflow: hidden;
		aspect-ratio: var(--unit-shape);
	}
	.unit__window::after {
		content: '';
		position: absolute;
		inset: 0;
		background: var(--unit-wash);
		outline: 1px solid var(--unit-rule);
		outline-offset: -1px;
		pointer-events: none;
	}
	:where(.unit__window) :global(.unit__enlargement) {
		position: absolute;
		max-inline-size: none;
		inline-size: calc(10000% / var(--unit-w));
		block-size: auto;
		inset-inline-start: calc(-100% * var(--unit-x) / var(--unit-w));
		inset-block-start: calc(-100% * var(--unit-y) / var(--unit-h));
	}
	.unit__words {
		display: grid;
		gap: var(--so-space-xs);
		padding: var(--so-space-md);
	}
	.unit__subject, .unit__price, .unit__value {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-h3-weight);
		line-height: var(--so-text-h3-line-height);
		letter-spacing: var(--so-text-h3-tracking);
		text-transform: var(--so-text-h3-transform, none);
	}
	.unit__explanation, .unit__description {
		max-inline-size: 31em;
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		font-weight: var(--so-text-body-weight);
		line-height: var(--so-text-body-line-height);
		letter-spacing: var(--so-text-body-tracking);
	}
	.unit__tabs {
		display: flex;
		flex-wrap: wrap;
		margin-block-end: var(--so-space-xs);
		padding-inline: var(--so-space-xs);
	}
	:where(.unit__tabs) :global(.unit__tab) {
		max-inline-size: 100%;
		min-block-size: 3rem;
		font-weight: var(--so-text-button-weight);
	}
	.unit__decision {
		display: flex;
		flex-direction: column;
		align-items: start;
		gap: var(--so-space-md);
		padding-block-start: var(--so-space-md);
	}
	.unit__key {
		display: flex;
		min-inline-size: 0;
		max-inline-size: 100%;
		align-items: center;
		flex-wrap: wrap;
		column-gap: var(--so-space-md);
	}
	:where(.unit__whole) .unit__key {
		padding-inline: var(--so-space-md);
	}
	:where(.unit__key) .unit__note { flex: 1 1 10rem; }
	.unit__terms, .unit__ask {
		display: grid;
		grid-template-columns: minmax(0, auto);
		justify-items: start;
		gap: var(--so-space-xs);
		min-inline-size: 0;
		max-inline-size: 100%;
		font-variant-numeric: tabular-nums;
	}
	.unit__trail, .unit__name, .unit__tabs, .unit__key, .unit__status, .unit__note, .unit__caption, .unit__label {
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
	}
	.unit__note, .unit__caption, .unit__label { color: var(--unit-muted, var(--so-color-muted)); }
	.unit__note, .unit__caption { max-inline-size: 33em; }
	:where(.unit__key) :global(.unit__download) {
		display: inline-block;
		max-inline-size: 100%;
		align-content: center;
		min-block-size: 2.75rem;
		padding-block: var(--so-space-xs);
		font-weight: var(--so-text-button-weight);
	}
	.unit__status {
		color: var(--unit-strong, var(--so-color-brand));
		font-weight: var(--so-text-button-weight);
	}
	.unit__status:where(:not(.unit__status--stage))::before {
		content: '';
		display: inline-block;
		inline-size: 0.65em;
		block-size: 0.65em;
		margin-inline-end: var(--so-space-xs);
		border: 1px solid currentColor;
	}
	.unit__status:where(.unit__status--open)::before { background: currentColor; }
	.unit__status:where(.unit__status--pending)::before { background: linear-gradient(currentColor 50%, transparent 50%); }
	.unit__status:where(.unit__status--closed) { color: var(--unit-muted, var(--so-color-muted)); }
	:where(.unit__ask) :global(.unit__action) {
		max-inline-size: 100%;
		min-block-size: 3rem;
	}
	.unit__account {
		--unit-split: 8;
		display: flex;
		flex-direction: column;
		gap: var(--so-space-lg);
	}
	:where(.unit__decision, .unit__paper) + .unit__account { margin-block-start: var(--so-space-2xl); }
	.unit__gallery, .unit__copy, .unit__list {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-content: start;
		gap: var(--so-space-lg);
		min-inline-size: 0;
	}
	:where(.unit__gallery) :global(.unit__picture) {
		inline-size: 100%;
		block-size: auto;
		aspect-ratio: 3 / 2;
		object-fit: cover;
	}
	.unit__caption { margin-block-start: var(--so-space-xs); }
	.unit__facts {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 8.75rem), 1fr));
		gap: var(--so-space-md);
		font-variant-numeric: tabular-nums;
	}
	.unit__item { font-weight: var(--so-text-button-weight); }
	.unit__list { gap: var(--so-space-xs); }
	:where(.unit__subject) + .unit__list { margin-block-start: var(--so-space-md); }

	@media (max-width: 767px) {
		.unit__terms {
			display: flex;
			align-items: baseline;
			flex-wrap: wrap;
			column-gap: var(--so-space-md);
		}
		.unit__ask, .unit__actions { inline-size: 100%; }
		:where(.unit__ask) :global(.unit__action) { inline-size: 100%; }
	}
	@media (min-width: 768px) {
		.unit__paper--detail {
			grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
			column-gap: var(--so-space-lg);
			padding-inline: var(--so-space-md);
		}
		.unit__whole { padding-block-end: var(--so-space-md); }
		/* Cap the picture by reducing its actual width, never letterbox it inside
		   the rectangle the percentage marks are positioned against. */
		:where(.unit__paper--detail) .unit__drawing {
			inline-size: 100%;
			max-inline-size: calc(clamp(27rem, 100svh - 21rem, 39rem) * var(--unit-ratio));
			margin-inline: auto;
		}
		:where(.unit__paper--detail .unit__whole) .unit__key,
		:where(.unit__paper--detail) .unit__name { padding-inline-start: 0; }
		.unit__details {
			padding-block: var(--so-space-lg);
			padding-inline: var(--so-space-xs);
		}
		.unit__detail {
			inline-size: 100%;
			max-inline-size: max(14rem, calc(var(--unit-detail-height) * 1rem * var(--unit-shape)));
			margin-inline: auto;
		}
		.unit__words { padding: var(--so-space-md) 0 0; }
		.unit__tabs { padding-inline: 0; }
		.unit__decision {
			flex-direction: row;
			flex-wrap: wrap;
			column-gap: var(--so-space-lg);
		}
		.unit__key { flex: 1 1 14rem; }
		.unit__terms, .unit__ask { flex: 0 1 auto; }
		.unit__ask { justify-items: end; text-align: end; }
		.unit__account:where(:not(.unit__account--gallery)) { flex-direction: row; }
		:where(.unit__account:not(.unit__account--gallery)) .unit__gallery { flex: var(--unit-split) 1 0; }
		:where(.unit__account:not(.unit__account--gallery)) .unit__copy {
			flex: calc(12 - var(--unit-split)) 1 0;
			min-inline-size: min(16rem, 46%);
		}
		.unit__actions { justify-content: end; }
		.unit__copy:where(:only-child, .unit__account--gallery *) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			column-gap: var(--so-space-2xl);
		}
		:where(.unit__copy:only-child, .unit__account--gallery) .unit__facts { grid-column: 1 / -1; }
	}
	@media (min-width: 1024px) {
		.unit__paper--detail {
			column-gap: var(--so-space-2xl);
			padding-inline: var(--so-space-lg);
		}
		.unit__decision, .unit__account { column-gap: var(--so-space-2xl); }
		.unit__key { align-self: start; }
	}
	.unit__frame {
		overflow: clip;
	}
	:where(.unit--fit) :global(.unit__picture) {
		aspect-ratio: auto;
		max-block-size: 52rem;
		object-fit: contain;
	}
	:where(.unit__account--gallery) .unit__gallery {
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
	}
	:where(.unit--sheet) .unit__details,
	:global(:where(html:not(.so-js))) :where(.unit) .unit__details {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
		gap: var(--so-space-lg);
		padding: var(--so-space-md);
		align-items: start;
	}
	:global(:where(html:not(.so-js))) .unit__paper {
		grid-template-columns: minmax(0, 1fr);
	}
	@media print {
		.unit__paper {
			grid-template-columns: minmax(0, 1fr);
		}
		.unit__details {
			display: grid;
			grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
			gap: var(--so-space-md);
		}
		.unit__detail {
			break-inside: avoid;
		}
	}
	.unit__actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--so-space-xs);
		max-inline-size: 100%;
	}
</style>
