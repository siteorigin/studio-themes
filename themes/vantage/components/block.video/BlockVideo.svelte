<script>
	/**
	 * Vantage's video: one video, square-cornered, and an optional caption in small quiet type below it, above it or
	 * beside it. Plain takes the colours around it; Card sets it on a padded panel of mist, Dark on charcoal.
	 *
	 * The site's runtime VideoPlayer does the playing: a YouTube or Vimeo video waits behind a Play button on its poster
	 * and loads the host's player only once a visitor presses it, and an MP4 or WebM file plays in the browser's own
	 * player, with controls or as a muted loop. With no video, or one it cannot play, nothing shows.
	 */
	import { has } from '../runtime/util.js';
	import VideoPlayer from '../runtime/VideoPlayer.svelte';
	import { parseVideoUrl } from '../runtime/video.js';

	let {
		title = '',
		url = '',
		poster = { src: null, alt: '' },
		playback = 'controls',
		caption = '',
		captionAlign = 'start',
		variant_layout = 'default',
		variant_tone = 'default',
		so_text,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	// Settings with nothing to load show nothing to visitors, caption and tone's box included; Edit keeps the box and its note.
	const source = $derived(parseVideoUrl(url));
	const empty = $derived(!source);
	// A file has no host to name it. Use the visible text when its title is blank.
	const playerTitle = $derived(source?.provider === 'file' && !has(title) ? caption : title);
</script>

<figure
	class={[
		'video-block',
		`video-block--tone-${variant_tone}`,
		`video-block--layout-${variant_layout}`,
		`video-block--align-${captionAlign}`,
		empty && `video-block--empty`,
		so_o?.root,
		className
	]}
	id={so_id}
	data-appear={so_appear}
	data-appear-stagger={so_stagger}
>
	<VideoPlayer {url} title={playerTitle} {poster} {playback} class={['video-block__object', so_o?.player]} />
	{#if has(caption)}<figcaption data-so-text={so_text?.('caption')} class={['video-block__caption', so_o?.caption]}>{caption}</figcaption>{/if}
</figure>

<style>
	/* Plain has no ground of its own: its caption takes the colour of the text around it, so it reads on a dark section
	   as on a light one. Card and Dark paint their own, square-cornered, and set their text. */
	.video-block {
		/* The runtime's frame draws its corners with Large; here they are a photograph's, square. */
		--so-radius-lg: var(--so-radius-picture, 0px);
		display: flex;
		flex-direction: column;
		gap: var(--so-space-sm);
		width: 100%;
		min-width: 0;
		max-width: 100%;
		margin: 0;
	}
	.video-block:where(.video-block--tone-card) {
		padding: var(--so-space-md);
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-text);
	}
	.video-block:where(.video-block--tone-inverse) {
		padding: var(--so-space-md);
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	:where(.video-block) :global(.video-block__object) {
		width: 100%;
		margin-inline: auto;
		border-radius: var(--so-radius-picture, 0);
	}
	/* Beside: the video takes three parts of the row and the caption one, stacking when the row is narrow. */
	.video-block:where(.video-block--layout-beside:has(> .video-block__caption)) {
		flex-flow: row wrap;
		align-items: flex-end;
		gap: var(--so-space-lg);
	}
	:where(.video-block--layout-beside:has(> .video-block__caption)) :global(.video-block__object) {
		flex: 3 1 min(100%, 24rem);
		width: auto;
	}
	:where(.video-block--layout-above) .video-block__caption {
		order: -1;
	}
	.video-block__caption {
		max-width: 40em;
		color: color-mix(in srgb, currentColor 76%, transparent);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
		text-wrap: pretty;
	}
	:where(.video-block--layout-beside) .video-block__caption {
		flex: 1 1 min(100%, 12rem);
		min-width: 0;
		padding-block-start: var(--so-space-sm);
		border-block-start: 2px solid currentColor;
	}
	:where(.video-block--align-center) .video-block__caption {
		margin-inline: auto;
		text-align: center;
	}
	:where(.video-block--align-end) .video-block__caption {
		margin-inline-start: auto;
		text-align: end;
	}
	/* Nothing to show: nothing at all outside Edit, where the box and its note stay for the author. Important, since a
	   placement's own layout would otherwise bring the box back. */
	:global(:where(html:not([data-so-editing]))) .video-block--empty {
		display: none !important;
	}
</style>
