<script>
	/**
	 * Install hero, for a developer tool: an eyebrow, a heading, supporting copy, then a short note (what the tool
	 * needs, or that the commands are examples) over the install command in one mono bar with a Copy button, and up to
	 * two actions. Several commands (a package manager each, or an operating system)
	 * become a row of tabs over one bar; with one there are no tabs. Beside the copy (below it when centred) an interface
	 * frame shows what the tool prints, as real text in a terminal panel, or else an optional picture of the product.
	 *
	 * Full-width stage puts the copy in a row and the output under it, large, on a dark stage the width of the page:
	 * what the tool prints is the picture.
	 *
	 * Prompt puts the install command itself in display type, with the package choices above it.
	 *
	 * The command is always real, selectable text. The Copy button exists only where the browser can copy (the
	 * Clipboard API, or the textarea fallback), appears after the page's script has run, and says "Copied" only when
	 * the copy actually happened: when it did not, the command is selected for the visitor to copy by hand instead, and
	 * a line under the bar says so (the not-copied message, announced each time).
	 * Tabs follow the WAI-ARIA pattern; a closed tab's panel takes so-state-off, so without scripts every command
	 * shows, each under its label.
	 */
	import { onDestroy, tick } from 'svelte';
	import { activeItem, has, itemKey, tabKey } from '../runtime/util.js';
	import SoIcon from '../runtime/Icon.svelte';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = 'Command line',
		heading = 'Manage team tasks from your terminal',
		headingLevel = 'h1',
		lead = 'Add, assign and review tasks from the command line, next to the code they belong to.',
		primaryLabel = '',
		primaryLink = null,
		secondaryLabel = '',
		secondaryLink = null,
		secondaryPlace = 'beside',
		commands,
		copyLabel = 'Copy',
		copiedLabel = 'Copied',
		copyFailedLabel = 'Not copied: the command is selected, copy it by hand',
		note = 'Requires Node.js 20 or later.',
		output = '',
		stageOutput = 'rows',
		image = { src: null, alt: '' },
		frameTitle = '',
		caption = '',
		variant_tone = 'default',
		variant_layout = 'default',
		so_text,
		so_editing,
		so_o = undefined,
		so_oi = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		so_eager = false,
		class: className = ''
	} = $props();

	const uid = $props.id();
	const shown = $derived((commands ?? []).filter((c) => has(c.command)));
	const several = $derived(shown.length > 1);
	const hasOutput = $derived(has(output));
	const hasImage = $derived(has(image));
	/** Output of several lines is edited in its field, not typed over on the page, where an edit is kept as one line: so it
	 * is drawn in Edit as visitors see it, its verdict and states marked. */
	const typed = $derived(!String(output ?? '').includes('\n'));
	const hasFigure = $derived(hasOutput || hasImage);
	const primary = $derived(has(primaryLabel) && (so_editing || has(primaryLink)));
	const secondary = $derived(has(secondaryLabel) && (so_editing || has(secondaryLink)));
	const overOutput = $derived(secondaryPlace === 'output' && secondary && hasFigure);

	/** The output, each line cut at the words that say a state, so a passing, waiting or failing line can be told apart
	 * at a glance. The words stay as they are written: the colour only repeats them. */
	const STATES = { passing: 'good', ready: 'good', passed: 'good', ok: 'good', safe: 'good', merged: 'go', done: 'good', pending: 'wait', waiting: 'wait', warning: 'wait', protected: 'wait', failing: 'bad', failed: 'bad', error: 'bad' };
	const lines = $derived(
		String(output ?? '')
			.split('\n')
			.map((line) => (/^[$>] /.test(line) ? [{ text: line, state: 'command' }] : worded(line)))
	);
	const worded = (line) => line.split(/(\b[a-z]+\b)/).map((text) => ({ text, state: Object.hasOwn(STATES, text) ? STATES[text] : undefined }));

	/** On the stage, a line the tool prints alone under its command (a blank line after it) is its verdict, set large;
	 * what follows a middle dot qualifies it and stays small under it. The lines after are its evidence, under it. */
	const verdict = $derived.by(() => {
		const text = String(output ?? '').split('\n');
		const i = /^[$>] /.test(text[0]) ? 1 : 0;
		return variant_layout === 'stage' && stageOutput !== 'plain' && text[i]?.trim() && text[i + 1]?.trim() === '' ? i : -1;
	});
	/** Identify columns by gaps shared by every line. Keep the exact spaces between cells so copying the
	 * transcript preserves the command's output. A phone can put the values under the name with their labels. */
	const table = $derived.by(() => {
		if (verdict < 0 || stageOutput !== 'rows') return null;
		const text = String(output).split('\n').slice(verdict + 2);
		if (text.length < 2 || text.some((line) => !line.trim()) || !text.some((line) => /\S {2,}\S/.test(line))) return null;
		const width = text.reduce((n, line) => Math.max(n, line.length), 0);
		const gap = (at) => text.every((line) => (line[at] ?? ' ') === ' ');
		const starts = [];
		for (let i = 0; i < width; i++) {
			if (!gap(i) && (i === 0 || gap(i - 1))) starts.push(i);
		}
		// One value in each column, with a name and a state at the two ends. Leave ordinary prose alone.
		if (starts.length < 3 || text.some((line) => starts.some((start, i) => !line.slice(start, starts[i + 1]).trim()))) return null;
		const last = starts.at(-1);
		const plain = (line) => !/\d/.test(line) && worded(line.slice(last)).every((part) => !part.state);
		const headings = plain(text[0]) && text.slice(1).every((line) => !plain(line));
		return text.map((line, i) => {
			const name = line.slice(0, starts[1]).trimEnd();
			const cells = starts.slice(1, -1).map((start, j) => ({
				label: headings ? text[0].slice(start, starts[j + 2]).trim() : '',
				text: line.slice(start, starts[j + 2])
			}));
			return { name: worded(name), gap: line.slice(name.length, starts[1]), cells, last: worded(line.slice(last)), head: headings && i === 0 };
		});
	});
	/** The verdict's two halves, cut at its first middle dot. */
	const halves = $derived.by(() => {
		const line = lines[verdict] ?? [];
		const at = line.findIndex((part) => part.text.includes(' · '));
		if (at < 0) return [line];
		const [before, ...after] = line[at].text.split(' · ');
		return [[...line.slice(0, at), { text: before }], [{ text: after.join(' · ') }, ...line.slice(at + 1)]];
	});

	/** How many characters the verdict has: it is as large as its line allows. */
	const verdictLength = $derived(halves[0].reduce((sum, part) => sum + part.text.length, 0));

	/** The tab the visitor chose; until then (or once it is removed) the first is open. */
	let chosen = $state(null);
	const open = $derived(activeItem(shown, chosen, 0));
	const tabId = (c) => `${uid}-tab-${itemKey(c.id)}`;
	const panelId = (c) => `${uid}-panel-${itemKey(c.id)}`;
	const tabLabel = (c, i) => (has(c.label) ? c.label : `Command ${i + 1}`);

	// Copying is offered only where it can work; the server and a page without scripts show no button.
	let canCopy = $state(false);
	let copiedId = $state(null);
	let failedId = $state(null);
	/** A refusal is about the open command only: choosing another tab leaves it behind. */
	const refused = $derived(failedId !== null && failedId === open);
	let timer;
	$effect(() => {
		canCopy = typeof navigator !== 'undefined' && (!!navigator.clipboard?.writeText || !!document.queryCommandSupported?.('copy'));
	});
	onDestroy(() => clearTimeout(timer));

	/** Copies `text`; true only when the browser says it did. */
	async function write(text) {
		try {
			if (navigator.clipboard?.writeText) {
				await navigator.clipboard.writeText(text);
				return true;
			}
		} catch {
			// Refused (a frame without permission, an insecure page): fall through to the textarea.
		}
		const was = document.activeElement;
		const area = document.createElement('textarea');
		try {
			area.value = text;
			area.setAttribute('readonly', '');
			area.style.cssText = 'position:fixed;inset-block-start:0;inset-inline-start:0;opacity:0;pointer-events:none';
			document.body.append(area);
			area.select();
			return document.execCommand('copy');
		} catch {
			return false;
		} finally {
			// The textarea took focus to be selected: it goes, and focus goes back to the control that asked.
			area.remove();
			if (was instanceof HTMLElement) was.focus({ preventScroll: true });
		}
	}

	/** Each press is a request; only the latest, on the tab still open, may speak or select. */
	let request = 0;
	const current = (n, c) => n === request && open === c.id;

	async function copy(event, c) {
		const code = event.currentTarget.closest('[data-install-panel]')?.querySelector('[data-install-command]');
		const n = ++request;
		const done = await write(c.command);
		if (!current(n, c)) return;
		if (done) {
			copiedId = c.id;
			failedId = null;
			clearTimeout(timer);
			timer = setTimeout(() => (copiedId = null), 2200);
		} else if (code) {
			// Nothing was copied, so nothing is claimed: the command is selected for the visitor to copy.
			// The message is cleared first, so a second refusal is announced again.
			copiedId = null;
			failedId = null;
			await tick();
			if (!current(n, c)) return;
			getSelection()?.selectAllChildren(code);
			failedId = c.id;
		}
	}
</script>

{#snippet parts(line)}{#each line as part}{#if part.state}<span class={`install__state install__state--${part.state}`}>{part.text}</span>{:else}{part.text}{/if}{/each}{/snippet}
{#snippet rows(some)}{#each some as line, i}{#if i}{'\n'}{/if}{@render parts(line)}{/each}{/snippet}

<!-- Keep the contents of each row adjacent. The pre reads every space between spans. -->
{#snippet outputRow(row, final)}
	<span class={['install__row', row.head && 'install__row--head']}><span class="install__name">{@render parts(row.name)}</span><span class="install__between">{row.gap}</span>{#each row.cells as cell}<span class="install__cell" data-column={cell.label || undefined}>{cell.text}</span>{/each}<span class="install__last">{@render parts(row.last)}</span>{#if !final}<span class="install__end">{'\n'}</span>{/if}</span>
{/snippet}

<!-- The second action: a button beside the first, or a link over what the tool printed. -->
{#snippet second()}
	<SoLink data-so-text={so_text?.('secondaryLabel')} link={secondaryLink} appearance={secondaryPlace === 'beside' ? 'secondary' : 'link'} class={[secondaryPlace === 'beside' ? 'install__action' : 'install__second', so_o?.secondaryAction]}>{secondaryLabel}</SoLink>
{/snippet}

<section
	class={[
		'install',
		'so-section',
		`install--tone-${variant_tone}`,
		`install--layout-${variant_layout}`,
		hasFigure && 'install--has-figure',
		hasFigure && variant_layout === 'stage' && 'install--ends-on-stage',
		so_o?.root,
		className
	]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['install__container', so_o?.container]}>
		<div class={['install__content', so_o?.content]}>
			<!-- The full-width stage's opening row and its two sides; in every other layout they draw no box. -->
			<div class={['install__opening', so_o?.opening]}>
			<div class={['install__intro-side', so_o?.introColumn]}>
			{#if has(eyebrow) || has(heading) || has(lead)}
				<div class={['install__intro', so_o?.intro]}>
					{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['install__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
					{#if has(heading)}
						<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['install__heading', so_o?.heading]}>{heading}</svelte:element>
					{/if}
					{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['install__lead', so_o?.lead]}>{lead}</p>{/if}
				</div>
			{/if}

			</div>
			<div class={['install__side', so_o?.installColumn]}>
			{#if shown.length || has(note)}
				<div class={['install__try', so_o?.install]}>
					{#if has(note)}<p data-so-text={so_text?.('note')} class={['install__note', so_o?.note]}>{note}</p>{/if}
					{#if shown.length}
						<div class={['install__terminal', several && 'install__terminal--tabs', so_o?.terminal]}>
							{#if several}
								<div class={['install__tabs', 'so-tablist', so_o?.tabs]} role="tablist" aria-label={has(heading) ? heading : 'Install'}>
									{#each commands as c, i (c.id)}
										{#if has(c.command)}
											<SoLink
												appearance="plain"
												so_control
												class={['install__tab', so_o?.tab, so_oi?.[c.id]?.tab]}
												role="tab"
												id={tabId(c)}
												aria-selected={open === c.id}
												aria-controls={panelId(c)}
												tabindex={open === c.id ? 0 : -1}
												onclick={() => (chosen = c.id)}
												onkeydown={tabKey}
											>{tabLabel(c, i)}</SoLink>
										{/if}
									{/each}
								</div>
							{/if}
							{#each commands as c, i (c.id)}
								{#if has(c.command)}
									<!-- data-tab-label names the panel where every panel shows at once (in print, and without scripts). -->
									<div
										class={['install__panel', so_o?.panel, so_oi?.[c.id]?.panel, several && open !== c.id && 'so-state-off']}
										id={panelId(c)}
										role={several ? 'tabpanel' : undefined}
										aria-labelledby={several ? tabId(c) : undefined}
										tabindex={several ? 0 : undefined}
										data-tab-label={several ? tabLabel(c, i) : undefined}
										data-install-panel
									>
										{#if variant_layout === 'prompt'}<span class="install__prompt" aria-hidden="true">$</span>{/if}
										<!-- dir="ltr": a command is written left to right on a right-to-left page too. -->
										<code dir="ltr" data-install-command data-so-text={so_text?.('commands.command', c.id)} class={['install__command', so_o?.command, so_oi?.[c.id]?.command]}>{#if variant_layout === 'prompt' && !so_editing}{#each c.command.split(/(?<=\s)(?=-)|(?<=\s-[^\s]*)(?=\s)/) as piece}{#if /^--?[a-zA-Z][^\s]{0,22}$/.test(piece)}<span class="install__option">{piece}</span>{:else}{piece}{/if}{/each}{:else}{c.command}{/if}</code>
										{#if canCopy}
											{@const buttonText = copiedId === c.id && has(copiedLabel) ? copiedLabel : has(copyLabel) ? copyLabel : 'Copy'}
											<button type="button" class={['install__copy', copiedId === c.id && 'install__copy--done', so_o?.copy]} onclick={(e) => copy(e, c)} aria-label={variant_layout === 'prompt' ? `${buttonText}: ${c.command}` : undefined}>
												{#if copiedId === c.id}<SoIcon name="check" class="install__copy-icon" />{/if}
												<span>{buttonText}</span>
											</button>
										{/if}
									</div>
								{/if}
							{/each}
							<!-- The status line: hidden while it only confirms a copy (the button says so), shown when a copy was refused. -->
							<span class={[refused && has(copyFailedLabel) ? 'install__status' : 'so-visually-hidden']} role="status" aria-live="polite">{copiedId && has(copiedLabel) ? copiedLabel : refused && has(copyFailedLabel) ? copyFailedLabel : ''}</span>
						</div>
					{/if}
				</div>
			{/if}

			{#if primary || (secondary && !overOutput)}
				<div class={['install__actions', so_o?.actions]}>
					{#if primary}
						<SoLink data-so-text={so_text?.('primaryLabel')} link={primaryLink} appearance="primary" class={['install__action', so_o?.action]}>{primaryLabel}</SoLink>
					{/if}
					{#if secondary && !overOutput}
						{@render second()}
					{/if}
				</div>
			{/if}
			</div>
			</div>
		</div>

		{#if hasFigure}
			<figure class={['install__figure', so_o?.figure]}>
				<div class={['install__frame', 'so-surface', so_o?.frame]}>
					{#if overOutput}
						<div class="install__bar">
							{#if has(frameTitle)}<p data-so-text={so_text?.('frameTitle')} class={['install__frame-title', so_o?.frameTitle]}>{frameTitle}</p>{/if}
							{@render second()}
						</div>
					{:else if has(frameTitle)}<p data-so-text={so_text?.('frameTitle')} class={['install__frame-title', so_o?.frameTitle]}>{frameTitle}</p>{/if}
					{#if hasOutput}
						<!-- Output reads left to right whatever the page's direction. A line wider than the panel scrolls inside
						     it, so the panel is focusable and named for the keyboard. -->
						<div class="install__screen" dir="ltr" role="region" aria-label={has(frameTitle) ? frameTitle : 'Terminal output'} tabindex="0">
							<pre class={['install__pre', so_o?.screen]}><code data-so-text={typed ? so_text?.('output') : undefined} class={['install__output', so_o?.output]}>{#if so_editing && typed}{output}{:else}{#if verdict < 0}{@render rows(lines)}{:else}<span class="install__result">{#if verdict}<span class="install__asked">{@render rows(lines.slice(0, verdict))}{'\n'}</span>{/if}<span class="install__verdict" style:--verdict-length={verdictLength}>{@render parts(halves[0])}</span>{#if halves[1]}<span class="install__aside"><span class="install__dot">{' · '}</span>{@render parts(halves[1])}</span>{/if}<span class="install__break">{'\n\n'}</span></span><span class="install__evidence">{#if table}{#each table as row, i}{@render outputRow(row, i === table.length - 1)}{/each}{:else}{@render rows(lines.slice(verdict + 2))}{/if}</span>{/if}{/if}</code></pre>
						</div>
					{:else}
						<SoImage {image} eager={so_eager} sizes={variant_layout === 'stage' || variant_layout === 'centered' ? '100vw' : '(min-width: 1024px) 50vw, 100vw'} class={['install__media', so_o?.media]} />
					{/if}
				</div>
				{#if has(caption)}<figcaption data-so-text={so_text?.('caption')} class={['install__caption', so_o?.caption]}>{caption}</figcaption>{/if}
			</figure>
		{/if}
	</div>
</section>

<style>
	/* The tone paints the ground; the terminal bar is dark on every tone, with its own edge so it never vanishes. */
	:where(.install--tone-default) {
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	:where(.install--tone-muted) {
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-text);
	}
	:where(.install--tone-inverse) {
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}

	/* The top inset is the screenshot hero's, so every hero's eyebrow starts at the same height. */
	.install {
		align-content: center;
		padding-block-start: min(var(--so-space-section), var(--so-space-3xl));
		padding-block-end: var(--so-space-section);
		padding-inline: var(--so-container-gutter);
	}

	/* The copy's share of twelve columns beside the picture, from desktop up (a split, docs/SVELTE.md). */
	.install__container {
		--install-split: 6;
		--install-prompt-indent: 100;
		display: flex;
		flex-direction: column;
		row-gap: var(--so-space-xl);
		max-width: var(--so-container-content);
		margin-inline: auto;
	}
	@media (min-width: 1024px) {
		:where(.install--has-figure:not(.install--layout-centered, .install--layout-stage)) .install__container {
			--install-columns: max(2, var(--so-grid-columns));
			--install-span: round(max(1, min(var(--install-columns) - 1, var(--install-columns) * var(--install-split) / 12)), 1);
			--install-line: calc(var(--install-span) + 1);
			display: grid;
			grid-template-columns: repeat(var(--install-columns), minmax(0, 1fr));
			column-gap: var(--so-grid-gutter);
			align-items: center;
		}
		:where(.install--has-figure:not(.install--layout-centered, .install--layout-stage)) .install__content {
			grid-row: 1;
			grid-column: 1 / var(--install-line);
		}
		:where(.install--has-figure:not(.install--layout-centered, .install--layout-stage)) .install__figure {
			grid-row: 1;
			grid-column: var(--install-line) / -1;
		}
	}

	.install__content {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-lg);
		min-width: 0;
	}
	/* Without a picture the copy keeps a reading width instead of spanning an empty half. */
	:where(.install:not(.install--has-figure)) .install__content {
		max-width: 48rem;
	}
	:where(.install--layout-centered) .install__content {
		align-items: center;
		max-width: 48rem;
		margin-inline: auto;
		text-align: center;
	}

	.install__opening {
		--install-intro-split: 7;
	}
	.install__opening,
	.install__intro-side,
	.install__side {
		display: contents;
	}
	.install__intro {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-md);
	}
	:where(.install--layout-centered) .install__intro {
		align-items: center;
	}

	.install__eyebrow {
		display: block;
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
		color: var(--so-color-muted);
	}
	:where(.install--tone-inverse) .install__eyebrow {
		color: var(--so-color-accent);
	}

	.install__heading {
		display: block;
		font-family: var(--so-text-display-family);
		font-size: var(--so-text-display-size);
		line-height: var(--so-text-display-line-height);
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
		text-transform: var(--so-text-display-transform);
		max-width: 16em;
	}

	.install__lead {
		display: block;
		margin-block-start: var(--so-space-xs);
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-lead-weight);
		letter-spacing: var(--so-text-lead-tracking);
		color: var(--so-color-muted);
		max-width: 34em;
	}
	:where(.install--tone-inverse) .install__lead {
		color: color-mix(in srgb, var(--so-color-on-inverse) 78%, var(--so-color-inverse));
	}

	/* The note and its command: one group, close together. The note (what it needs, what it is) is read first. */
	.install__try {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-md);
		width: 100%;
		min-width: 0;
	}
	/* Alone, the bar keeps a command's measure; above the sample output (stacked, before desktop) it takes the output's
	   width, so the two dark blocks share one edge. */
	:where(.install:not(.install--has-figure)) .install__try {
		max-width: 40rem;
	}
	:where(.install--layout-centered) .install__try {
		align-items: center;
	}

	/* A terminal bar: always the inverse ground. Its own ink variables keep the tab bars and focus rings light. */
	.install__terminal {
		display: block;
		--so-surface-ink: var(--so-color-on-inverse);
		--so-surface-ink-text: var(--so-color-inverse);
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 52%, transparent);
		--install-edge: color-mix(in srgb, var(--so-color-on-inverse) 16%, var(--so-color-inverse));
		width: 100%;
		min-width: 0;
		overflow: clip;
		border: 1px solid var(--install-edge);
		border-radius: var(--so-radius-lg);
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
		text-align: start;
	}
	:where(.install--tone-inverse) .install__terminal {
		background: color-mix(in srgb, var(--so-color-on-inverse) 6%, var(--so-color-inverse));
		--install-edge: color-mix(in srgb, var(--so-color-on-inverse) 24%, var(--so-color-inverse));
	}

	.install__tabs {
		display: flex;
		flex-wrap: wrap;
		padding-inline: var(--so-space-xs);
		border-block-end: 1px solid var(--install-edge);
		background: color-mix(in srgb, var(--so-color-on-inverse) 6%, var(--so-color-inverse));
	}
	/* SoLink draws the tab, so its class is reached through :global() from the bar's own scoped element. */
	:where(.install__tabs) :global(.install__tab) {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 44px;
		min-height: 44px;
		font-family: var(--so-font-mono, ui-monospace, monospace);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		color: color-mix(in srgb, var(--so-color-on-inverse) 72%, var(--so-color-inverse));
	}

	.install__panel {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--so-space-md);
		padding-block: var(--so-space-xs);
		padding-inline-start: var(--so-space-md);
		padding-inline-end: var(--so-space-xs);
	}
	/* A tab panel takes focus (its command is plain text), ringed inside the dark bar in the bar's own ink. */
	.install__panel:where(:focus-visible) {
		outline: 2px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: -4px;
		border-radius: var(--so-radius-md);
	}

	/* Wraps rather than scrolls: a long command stays readable on a phone, and selecting it is unaffected. */
	/* Grows from a modest basis, so a command that wraps keeps Copy beside it rather than pushing it to a row of its own. */
	.install__command {
		display: block;
		flex: 1 1 12rem;
		min-width: 0;
		padding-block: var(--so-space-xs);
		font-family: var(--so-font-mono, ui-monospace, monospace);
		font-size: var(--so-text-small-size);
		line-height: 1.55;
		letter-spacing: var(--so-text-small-tracking);
		white-space: pre-wrap;
		overflow-wrap: anywhere;
		/* No ligatures, so a flag such as --dry-run keeps both of its hyphens. */
		font-variant-ligatures: none;
	}
	@media (min-width: 768px) {
		.install__command {
			font-size: var(--so-text-body-size);
		}
	}

	.install__copy {
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		gap: var(--so-space-xs);
		min-width: 44px;
		min-height: 44px;
		margin-inline-start: auto;
		padding-inline: var(--so-space-md);
		border: 1px solid color-mix(in srgb, var(--so-color-on-inverse) 45%, transparent);
		border-radius: var(--so-radius-sm);
		background: transparent;
		color: var(--so-color-on-inverse);
		font-family: var(--so-font-mono, ui-monospace, monospace);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		cursor: pointer;
		transition: background-color 150ms cubic-bezier(0.2, 0, 0, 1), border-color 150ms cubic-bezier(0.2, 0, 0, 1);
	}
	@media (hover: hover) {
		.install__copy:where(:hover) {
			border-color: color-mix(in srgb, var(--so-color-on-inverse) 60%, transparent);
			background: color-mix(in srgb, var(--so-color-on-inverse) 10%, transparent);
		}
	}
	/* Ringed inside its own edge in the terminal's ink: the terminal is dark on any ground, and clips what runs past it. */
	.install__copy:where(:focus-visible) {
		outline: 2px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: -4px;
	}
	.install__copy:where(.install__copy--done) {
		border-color: color-mix(in srgb, var(--so-color-accent) 70%, transparent);
		color: var(--so-color-accent);
	}
	/* Without scripts the button is never drawn, but keep an unstyled one from showing in print. */
	@media print {
		.install__copy {
			display: none;
		}
	}

	/* On a phone, with tabs, Copy sits at the end of the tab row (the tabs leave it room), so the command keeps its line
	   and the output starts a row sooner. Each panel's own button: only the open panel's shows. */
	@media (max-width: 479.98px) {
		.install__terminal:where(.install__terminal--tabs) {
			position: relative;
		}
		:where(.install__terminal--tabs) .install__tabs {
			padding-inline-end: calc(var(--so-space-xl) * 3.5); /* room for Copy and its "Copied" state */
		}
		:where(.install__terminal--tabs) .install__copy {
			position: absolute;
			inset-block-start: 0;
			inset-inline-end: 0;
			min-height: 44px;
			border: 0;
			border-inline-start: 1px solid color-mix(in srgb, var(--so-color-on-inverse) 45%, transparent); /* the button's own edge, at 3:1 on the bar */
			border-radius: 0;
		}
	}

	/* A refused copy, said under the bar on the terminal's own ground. */
	.install__status {
		display: block;
		padding: var(--so-space-xs) var(--so-space-md);
		border-block-start: 1px solid color-mix(in srgb, var(--so-color-on-inverse) 16%, transparent);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: color-mix(in srgb, var(--so-color-on-inverse) 80%, var(--so-color-inverse));
	}

	.install__note {
		display: block;
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-color-muted);
	}
	:where(.install--tone-inverse) .install__note {
		color: color-mix(in srgb, var(--so-color-on-inverse) 72%, var(--so-color-inverse));
	}

	.install__actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--so-space-md);
	}
	:where(.install--layout-centered) .install__actions {
		justify-content: center;
	}
	/* On a phone each action is the row's width, as in the theme's other heroes. */
	@media (max-width: 479.98px) {
		.install__actions {
			flex-direction: column;
			align-items: stretch;
		}
		:where(.install__actions) :global(.install__action) {
			width: 100%;
		}
	}

	/* The picture's frame: a hairline, a title bar in mono (no dots), the picture cropped from its top corner. */
	.install__figure {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-md);
		min-width: 0;
	}
	.install__frame {
		overflow: clip;
		border: 1px solid var(--so-color-border);
		border-radius: var(--so-radius-lg);
		background: var(--so-color-surface);
		color: var(--so-color-text);
		box-shadow: var(--so-shadow-md);
	}
	.install__frame-title {
		padding: var(--so-space-xs) var(--so-space-md);
		border-block-end: 1px solid var(--so-color-border);
		background: var(--so-color-surface-alt);
		font-family: var(--so-font-mono, ui-monospace, monospace);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-color-muted);
	}
	:where(.install__frame) :global(.install__media) {
		width: 100%;
		border: 0;
		aspect-ratio: 16 / 10;
		object-fit: cover;
		object-position: top left;
	}
	/* The terminal panel: the code surface's ground and ink, under the frame's light title bar. Its type fits a
	   40-column line (a terminal sample's width) to the panel, between small and body size, so a phone keeps every
	   column of a table at a readable size; a longer line scrolls inside the panel. */
	.install__screen:where(:not(.install--layout-stage *)) {
		--so-surface-ink: var(--so-color-on-inverse);
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 52%, transparent);
	}
	.install__screen {
		min-height: 44px;
		container-type: inline-size;
		overflow-x: auto;
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
		text-align: start;
	}
	.install__screen:where(:focus-visible) {
		outline: 2px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: -2px;
	}
	.install__pre {
		margin: 0;
		padding: var(--so-space-md);
		font-family: var(--so-font-mono, ui-monospace, monospace);
		font-size: clamp(calc(var(--so-text-small-size) * 0.93), (100cqi - 2 * var(--so-space-md)) / 24, var(--so-text-body-size));
		line-height: 1.6;
		white-space: pre;
		tab-size: 4;
	}
	.install__output {
		font: inherit;
		font-variant-ligatures: none;
	}
	.install__caption {
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--so-color-muted);
	}
	:where(.install--tone-inverse) .install__caption {
		color: color-mix(in srgb, var(--so-color-on-inverse) 72%, var(--so-color-inverse));
	}
	:where(.install--layout-centered) .install__figure {
		width: 100%;
		max-width: 64rem;
		margin-inline: auto;
	}

	/* States in the output, on its dark panel: the word says it, the colour repeats it. */
	.install__state {
		color: var(--so-color-on-inverse);
	}
	.install__state--command {
		font-weight: var(--so-text-h3-weight);
	}
	.install__state--good {
		color: var(--so-color-accent);
	}
	.install__state--wait {
		color: var(--so-color-wait-on-inverse, var(--so-color-on-inverse));
	}
	.install__state--go {
		color: var(--so-color-accent);
	}
	.install__state--bad {
		color: var(--so-color-error-on-inverse);
	}

	/* Full-width stage: the copy in a row of two, then what the tool prints, large, on the stage the width of the
	   page. The output is the picture, so it has no window around it. */
	.install:where(.install--layout-stage.install--has-figure) {
		padding-block-start: min(var(--so-space-section), var(--so-space-2xl));
		padding-block-end: 0;
		overflow-x: clip;
	}
	@media (min-width: 1024px) {
		/* The opening fills a laptop's first screen under the header, the stage taking what the copy leaves. */
		:where(.install--layout-stage.install--has-figure) .install__container {
			min-height: calc(46rem - var(--so-space-xl));
		}
		:where(.install--layout-stage) .install__opening {
			display: grid;
			grid-template-columns: calc((100% - var(--so-space-2xl)) * var(--install-intro-split) / 12) minmax(0, 1fr);
			row-gap: inherit;
			column-gap: var(--so-space-2xl);
			align-items: end;
		}
		:where(.install--layout-stage) .install__intro-side {
			display: block;
			grid-row: 1 / span 2;
			min-width: 0;
		}
		/* The command and its actions stand on the same two rows the introduction spans. */
		:where(.install--layout-stage) .install__side {
			display: grid;
			grid-column: 2;
			grid-row: 1 / span 2;
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: subgrid;
			align-self: stretch;
			align-items: end;
			min-width: 0;
		}
	}
	:where(.install--layout-stage) .install__figure {
		position: relative;
		isolation: isolate;
		flex: 1 0 auto;
		padding-block: var(--so-space-xl);
		color: var(--so-color-on-stage, var(--so-color-on-brand));
	}
	:where(.install--layout-stage) .install__figure::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset-block: 0;
		inset-inline: calc(50% - 50vw);
		background-color: var(--so-color-stage, var(--so-color-brand));
		background-image: repeating-radial-gradient(
			circle at 88% 115%,
			transparent 0 calc(var(--so-space-stage-ring, 72px) - 1.5px),
			var(--so-color-stage-line, transparent) calc(var(--so-space-stage-ring, 72px) - 1px) var(--so-space-stage-ring, 72px)
		);
	}
	:where(.install--layout-stage) .install__frame:where(:has(.install__screen)) {
		/* The frame is transparent here. Its link and the scrolling output both take focus on the stage. */
		--so-surface-ink: var(--so-color-on-stage, var(--so-color-on-brand));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 60%, transparent);
		overflow: visible;
		border: 0;
		border-radius: 0;
		background: none;
		color: inherit;
		box-shadow: none;
	}
	:where(.install--layout-stage) .install__frame-title:where(:has(+ .install__screen)) {
		padding: 0 0 var(--so-space-md);
		border: 0;
		background: none;
		color: color-mix(in srgb, var(--so-color-on-stage, var(--so-color-on-brand)) 84%, var(--so-color-stage, var(--so-color-brand)));
	}
	/* The second action over the output: what it is at the start of the line, where to read about it at the end. */
	.install__bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0 var(--so-space-lg);
		padding-inline: var(--so-space-md);
		border-block-end: 1px solid var(--so-color-border);
		background: var(--so-color-surface-alt);
	}
	.install__frame-title:where(.install__bar *) {
		padding-inline: 0;
		border: 0;
		background: none;
	}
	:where(.install) :global(.install__second) {
		max-width: 100%;
		min-width: 0;
		align-self: center;
		min-height: 44px;
		align-content: center;
		padding-block: max(0.2em, calc((2.75rem - 1lh) / 2));
	}
	/* The bar is clipped to the inside of the window, including its top edge. */
	:where(.install__bar:not(:has(+ .install__screen))) :global(.install__second:where(:focus-visible)) {
		outline-offset: -2px;
	}
	:where(.install__bar) :global(.install__second) {
		margin-inline-start: auto;
		font-family: var(--so-font-mono, ui-monospace, monospace);
		font-size: var(--so-text-small-size);
	}
	:where(.install--layout-stage) .install__bar:where(:has(+ .install__screen)) {
		margin-block-end: var(--so-space-xs);
		padding: 0;
		border: 0;
		background: none;
	}
	:where(.install--layout-stage .install__bar:has(+ .install__screen)) .install__frame-title {
		color: inherit;
	}
	:where(.install--layout-stage .install__bar:has(+ .install__screen)) :global(.install__second) {
		color: inherit;
		font-weight: var(--so-text-h3-weight);
	}
	.install__screen:where(.install--layout-stage *) {
		outline-offset: 3px;
		background: none;
		color: inherit;
	}
	:where(.install--layout-stage) .install__pre {
		padding: 0;
		font-size: clamp(calc(var(--so-text-small-size) * 0.93), 100cqi / 25, calc(var(--so-text-lead-size) * 1.3));
		line-height: 1.3;
	}
	:where(.install--layout-stage) .install__caption {
		color: color-mix(in srgb, var(--so-color-on-stage, var(--so-color-on-brand)) 84%, var(--so-color-stage, var(--so-color-brand)));
	}
	/* On the stage a state is told by weight and a mark in the stage's own ink, which holds on any colour it takes. */
	:where(.install--layout-stage) .install__state {
		color: inherit;
		font-weight: var(--so-text-h3-weight);
	}
	:where(.install--layout-stage) .install__state:where(.install__state--go) {
		box-shadow: -0.25em 0 0 var(--so-color-on-stage, var(--so-color-on-brand)), 0.25em 0 0 var(--so-color-on-stage, var(--so-color-on-brand));
		background: var(--so-color-on-stage, var(--so-color-on-brand));
		color: var(--so-color-stage, var(--so-color-brand));
	}
	/* A state that stops something is underlined: only what is ready to go is a solid tag. */
	:where(.install--layout-stage) .install__state:where(.install__state--wait, .install__state--bad) {
		text-decoration: underline;
		text-decoration-thickness: 0.1em;
		text-underline-offset: 0.2em;
	}
	/* The verdict: what the command found, the largest thing on the stage. */
	.install__verdict {
		display: block;
		font-size: clamp(var(--so-text-lead-size), 100cqi / (var(--verdict-length) * 0.6), calc(var(--so-text-display-size) * 2.6));
		line-height: 1.15;
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h2-tracking);
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	.install__break,
	.install__dot {
		display: none;
	}
	.install__aside {
		display: block;
		white-space: pre-wrap;
	}
	@media (max-width: 1023.98px) {
		.install__evidence {
			display: block;
			margin-block-start: var(--so-space-md);
		}
	}
	/* A wide page: the verdict runs the width of the stage, as large as its characters allow, with the table it is drawn
	   from under it at the end and what qualifies it at the start of the same lines. Beside a table that leaves too little
	   room to read it, the qualifier takes a line of its own, with the table starting under it. Without those lines the
	   verdict is a page's width of one answer, read before anything else. */
	@media (min-width: 1024px) {
		.install__output:where(:has(> .install__evidence)) {
			display: flex;
			flex-wrap: wrap;
			column-gap: var(--so-space-xl);
		}
		.install__result:where(:has(~ .install__evidence)) {
			display: contents;
		}
		.install__asked,
		.install__verdict {
			flex: 0 0 100%;
		}
		.install__verdict {
			margin-block: 0 var(--so-space-md);
			line-height: 1.1;
		}
		.install__aside {
			flex: 1 1 16ch;
			min-width: 0;
			margin-block-end: var(--so-space-md);
		}
		/* Room at the end for a solid mark's edge, which the panel would cut. */
		.install__evidence {
			flex: none;
			padding-inline-end: var(--so-space-xs);
			line-height: 1.4;
		}
		.install__evidence:where(.install__result:not(:has(.install__aside)) ~ *) {
			margin-inline-start: auto;
		}
	}
	/* The stage gives its table room to finish above a laptop's fold. */
	@media (min-width: 1024px) {
		.install:where(.install--layout-stage.install--has-figure) {
			padding-block-start: var(--so-space-xl);
		}
	}

	/* On a phone the actions follow the words, sharing a row while their labels fit, and the stage comes straight after, so
	   the first step and what the tool found are both on the first screen; the command follows. */
	@media (max-width: 767.98px) {
		.install:where(.install--layout-stage.install--has-figure) {
			padding-block-end: var(--so-space-section);
		}
		.install__content:where(.install--layout-stage.install--has-figure *) {
			display: contents;
		}
		.install__container:where(.install--layout-stage.install--has-figure *) {
			row-gap: var(--so-space-lg);
		}
		.install__figure:where(.install--layout-stage *) {
			order: 2;
			padding-block: var(--so-space-lg);
		}
		/* A line for the name, then all its values. A header such as “ahead” travels with each number. */
		.install__between,
		.install__end,
		.install__row--head {
			display: none;
		}
		.install__row:where(:not(.install__row--head)) {
			display: flex;
			flex-wrap: wrap;
			align-items: baseline;
			column-gap: var(--so-space-md);
			margin-block-end: var(--so-space-md);
			white-space: normal;
			overflow-wrap: anywhere;
			font-size: var(--so-text-small-size);
			line-height: var(--so-text-small-line-height);
		}
		.install__name {
			flex: 0 0 100%;
			font-size: clamp(var(--so-text-lead-size), 100cqi / 11.5, calc(var(--so-text-h2-size) * 1.15));
			line-height: 1.25;
		}
		.install__cell:where([data-column])::before {
			content: attr(data-column) ' ';
		}
		.install__last {
			font-weight: var(--so-text-h3-weight);
		}
		.install__try:where(.install--layout-stage.install--has-figure *) {
			order: 3;
		}
		.install__actions:where(.install--layout-stage.install--has-figure *) {
			order: 1;
			flex-flow: row wrap;
		}
		:where(.install--layout-stage.install--has-figure .install__actions) :global(.install__action) {
			flex: 1 1 auto;
			width: auto;
		}
	}

	/* The first prompt. Give the command the width of the page, with the same start edge as
	   the prompts in Code block. On a narrow page it breaks at the space before the package. */
	.install:where(.install--layout-prompt) {
		padding-block-start: var(--so-space-2xl);
	}
	.install__container:where(.install--layout-prompt *) {
		--install-gutter: calc(var(--so-space-2xl) * var(--install-prompt-indent) / 100);
		--install-gap: calc(var(--so-space-lg) * var(--install-prompt-indent) / 100);
		--install-indent: calc(var(--install-gutter) + var(--install-gap));
	}
	:where(.install--layout-prompt) .install__content,
	:where(.install--layout-prompt) .install__try {
		max-width: none;
		gap: var(--so-space-xs);
	}
	:where(.install--layout-prompt) .install__intro,
	:where(.install--layout-prompt) .install__note {
		margin-inline-start: var(--install-indent);
	}
	:where(.install--layout-prompt) .install__heading {
		font-size: var(--so-text-h1-size);
	}
	:where(.install--layout-prompt) .install__lead {
		margin: 0;
		max-width: 30em;
		font-size: var(--so-text-body-size);
	}
	@media (min-width: 1024px) {
		:where(.install--layout-prompt:not(.install--has-figure)) .install__intro {
			flex-direction: row;
			flex-wrap: wrap;
			align-items: center;
			justify-content: space-between;
		}
		:where(.install--layout-prompt) .install__eyebrow {
			flex-basis: 100%;
		}
	}
	:where(.install--layout-prompt) .install__terminal {
		--so-surface-ink: inherit;
		--so-surface-ink-text: inherit;
		--so-surface-ink-secondary: inherit;
		--so-surface-ink-secondary-edge: inherit;
		--install-ink: var(--so-surface-ink, var(--so-color-brand));
		position: relative;
		container-type: inline-size;
		background: none;
		color: inherit;
		border: 0;
		border-radius: 0;
		overflow: visible;
	}
	:where(.install--layout-prompt) .install__tabs {
		padding: 0;
		margin-inline-start: calc(var(--install-indent) - var(--so-space-xs));
		border: 0;
		background: none;
	}
	:where(.install--layout-prompt .install__tabs) :global(.install__tab) {
		color: var(--so-surface-ink, var(--so-color-muted));
	}
	:where(.install--layout-prompt) .install__panel {
		display: grid;
		grid-template-columns: var(--install-gutter) minmax(0, 1fr) fit-content(40%);
		column-gap: var(--install-gap);
		align-items: start;
		padding: var(--so-space-xs) 0 0;
	}
	:where(.install--layout-prompt) .install__panel:where(:focus-visible),
	:where(.install--layout-prompt) .install__copy:where(:focus-visible) {
		outline-offset: 3px;
	}
	/* A line never ends between an option's dash and its letter. */
	.install__option {
		white-space: nowrap;
	}
	.install__prompt,
	:where(.install--layout-prompt) .install__command {
		padding: 0;
		color: var(--install-ink);
		font-family: var(--so-font-mono, ui-monospace, monospace);
		/* Reserve Copy in its wider confirmation state, then fit 32 tracked columns. */
		font-size: clamp(var(--so-text-lead-size), (100cqi - var(--install-indent) - var(--install-gap) - var(--so-text-small-size) * 7) / 17.75, var(--so-text-display-size));
		line-height: 1.22;
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
	}
	.install__prompt {
		text-align: center;
		user-select: none;
	}
	:where(.install--layout-prompt) .install__copy {
		position: static;
		align-self: center;
		/* Its own size before padding, so more padding makes a larger button and takes no room from the label. */
		box-sizing: content-box;
		min-width: calc(11.5ch - 2 * var(--so-space-xs) - 2px);
		min-height: 42px;
		overflow-wrap: anywhere;
		padding-block: 0;
		padding-inline: var(--so-space-xs);
		color: inherit;
		border: 1px solid color-mix(in srgb, currentColor 52%, transparent);
	}
	@media (hover: hover) {
		:where(.install--layout-prompt) .install__copy:where(:hover) {
			color: var(--install-ink);
			background: transparent;
		}
	}
	:where(.install--layout-prompt) .install__copy:where(:active, .install__copy--done) {
		color: var(--so-surface-ink-text, var(--so-color-on-brand));
		background: var(--install-ink);
		border-color: transparent;
	}
	:where(.install--layout-prompt) .install__status {
		margin-inline-start: var(--install-indent);
		padding-inline: 0;
		border: 0;
		color: inherit;
	}
	@media (max-width: 767.98px) {
		.install:where(.install--layout-prompt) {
			padding-block-start: var(--so-space-xl);
		}
		.install__container:where(.install--layout-prompt *) {
			--install-gutter: calc(var(--so-space-lg) * var(--install-prompt-indent) / 100);
			--install-gap: calc(var(--so-space-xs) * var(--install-prompt-indent) / 100);
		}
	}
	/* Leave both lines to the command on phones. Each tab panel keeps its own Copy
	   in the space reserved beside the choices. No tabs means no reserved space. */
	@container (max-width: 600px) {
		:where(.install--layout-prompt .install__terminal--tabs) .install__tabs {
			padding-inline-end: calc(var(--so-text-small-size) * 7.5);
		}
		:where(.install--layout-prompt .install__terminal--tabs) .install__copy {
			position: absolute;
			inset-block-start: 0;
			inset-inline-end: 0;
			max-width: calc(11.5ch - 2 * var(--so-space-xs) - 2px);
		}
		:where(.install--layout-prompt .install__terminal--tabs) .install__command {
			grid-column: 2 / -1;
			text-wrap: balance;
		}
		:where(.install--layout-prompt .install__terminal--tabs) .install__prompt,
		:where(.install--layout-prompt .install__terminal--tabs) .install__command {
			font-size: clamp(var(--so-text-body-size), (100cqi - var(--install-indent)) / 9.5, var(--so-text-h1-size));
		}
	}
</style>
