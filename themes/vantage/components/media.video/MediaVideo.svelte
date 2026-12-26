<script>
	/**
	 * Vantage's video: a plain square-cornered frame across the content width, with the heading at the start of the row
	 * above it and a sentence at the row's end, as every Vantage section opens. A short caption sits under the frame in
	 * small print. Text beside video and Video beside text set the introduction in a column of its own; Reading width
	 * keeps the whole section to the measure of an article; Padded frame mounts the player on a mist ground.
	 *
	 * The player shows a YouTube or Vimeo video's Play button, naming the video and its host over the poster, and loads
	 * the host's player only when a visitor presses it; a video file plays in the browser's own player, with controls or
	 * as a muted loop (`playback`). An empty or unsupported address shows no player.
	 */
	import { has } from '../runtime/util.js';
	import VideoPlayer from '../runtime/VideoPlayer.svelte';
	import { parseVideoUrl } from '../runtime/video.js';

	let {
		eyebrow = '',
		heading = '',
		headingLevel = 'h2',
		lead = '',
		title = '',
		url = '',
		poster = { src: null, alt: '' },
		playback = 'controls',
		caption = '',
		inset = false,
		align = 'center',
		variant_layout = 'default',
		variant_tone = 'default',
		so_text,
		so_editing = false,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	// Follow the player's own test. Keep a place to finish the settings in Edit.
	const source = $derived(parseVideoUrl(url));
	const shown = $derived(Boolean(so_editing || so_text || source));
	// A file has no host to name it. Use the visible text when its title is blank.
	const playerTitle = $derived(source?.provider === 'file' && !has(title) ? heading : title);
</script>

{#if shown}
	<section
		class={[
			'video', 'so-section',
			`video--tone-${variant_tone}`,
			`video--layout-${variant_layout}`,
			`video--align-${align}`,
			inset && 'video--inset',
			so_o?.root,
			className
		]}
		id={so_id}
		data-appear={so_appear}
		data-appear-stagger={so_stagger}
	>
		<div class={['video__inner', so_o?.container]}>
			{#if has(eyebrow) || has(heading) || has(lead)}
				<div class={['video__intro', so_o?.intro]}>
					{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['video__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
					{#if has(heading)}
						<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['video__heading', so_o?.heading]}>{heading}</svelte:element>
					{/if}
					{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['video__lead', so_o?.lead]}>{lead}</p>{/if}
				</div>
			{/if}
			<figure class={['video__media', so_o?.media]}>
				<VideoPlayer {url} title={playerTitle} {poster} {playback} class={['video__player', so_o?.player]} />
				{#if has(caption)}<figcaption data-so-text={so_text?.('caption')} class={['video__caption', so_o?.caption]}>{caption}</figcaption>{/if}
			</figure>
		</div>
	</section>
{/if}

<style>
	/* Each tone paints its ground; a padded frame sits on the ground one step away from it. */
	.video {
		--video-ground: var(--so-color-background);
		--video-surround: var(--so-color-surface-alt);
		--video-quiet: var(--so-color-muted);
		--video-mark: var(--so-color-brand);
		background-color: var(--video-ground);
		color: var(--so-color-text);
		padding-block: var(--so-space-section);
	}
	.video:where(.video--tone-muted) { --video-ground: var(--so-color-surface-alt); --video-surround: var(--so-color-background); }
	.video:where(.video--tone-inverse) {
		--video-ground: var(--so-color-inverse);
		--video-surround: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		--video-quiet: color-mix(in srgb, var(--so-color-on-inverse) 78%, transparent);
		--video-mark: var(--so-color-accent);
		color: var(--so-color-on-inverse);
	}
	.video__inner {
		--video-split: 4;
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	:where(.video--layout-reading) .video__inner { max-width: calc(var(--so-container-reading) + 2 * var(--so-container-gutter)); }

	/* The opening: the heading at the start, a sentence at the end of the row. */
	.video__intro { margin-block-end: var(--so-space-2xl); }
	.video__eyebrow { margin: 0 0 var(--so-space-xs); color: var(--video-mark); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); line-height: var(--so-text-eyebrow-line-height); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	.video__heading { margin: 0; max-width: 18em; font-family: var(--so-text-h2-family); font-size: var(--so-text-h2-size); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.video__lead { margin: var(--so-space-md) 0 0; max-width: 34em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }
	.video__lead:where(:first-child) { margin-block-start: 0; }
	@media (min-width: 768px) {
		:where(.video--layout-default) .video__intro { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: var(--so-grid-gutter); align-items: end; }
		:where(.video--layout-default) .video__eyebrow { grid-column: 1 / span 7; }
		:where(.video--layout-default) .video__heading { grid-column: 1 / span 7; }
		:where(.video--layout-default) .video__lead { grid-column: 8 / -1; grid-row: 1 / span 2; margin-block-start: 0; }
		:where(.video--layout-default) .video__heading:where(:only-child) { grid-column: 1 / -1; }
		:where(.video--layout-default) .video__lead:where(:only-child) { grid-column: 1 / -1; grid-row: auto; }
	}
	:where(.video--layout-centered) .video__intro { max-width: 44em; margin-inline: auto; text-align: center; }
	:where(.video--layout-centered) .video__heading { margin-inline: auto; }
	:where(.video--layout-centered) .video__lead { margin-inline: auto; }

	/* The frame: square-cornered, its caption in small print under it. */
	.video__media { --so-radius-lg: var(--so-radius-picture, 0); min-width: 0; margin: 0; }
	:where(.video--inset) .video__media { padding: var(--so-space-md); background: var(--video-surround); }
	@media (min-width: 768px) {
		:where(.video--inset) .video__media { padding: var(--so-space-lg); }
	}
	:global(.video__player) { width: 100%; }
	.video__caption { margin-block-start: var(--so-space-sm); max-width: 44em; color: var(--video-quiet); font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); text-wrap: pretty; }

	/* Beside: the introduction in its own column, at the top, middle or foot of the frame. */
	@media (min-width: 768px) {
		:where(.video--layout-split, .video--layout-media-first) .video__inner { display: flex; align-items: center; gap: var(--so-space-2xl); }
		:where(.video--align-start) .video__inner { align-items: flex-start; }
		:where(.video--align-end) .video__inner { align-items: flex-end; }
		:where(.video--layout-split, .video--layout-media-first) .video__intro { flex: var(--video-split) 1 0; min-width: 0; margin-block-end: 0; }
		:where(.video--layout-split, .video--layout-media-first) .video__media { flex: calc(12 - var(--video-split)) 1 0; }
		:where(.video--layout-media-first) .video__intro { order: 1; }
	}
</style>
