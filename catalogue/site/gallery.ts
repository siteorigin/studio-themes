/**
 * Runs after the gallery. Without it, covers link straight to previews and every theme still has its details and file.
 * Keep catalogue values in escaped HTML, outside this fixed script. The Worker allows only this script's hash.
 */
export const galleryScript = String.raw`
const one = (selector, root = document) => root.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const search = one('input[type=search]');
const clear = one('#clear');
const toggle = one('#toggle');
const types = all('#types input');
const fold = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const viewport = group => one('input[name=' + group + ']:checked').value;
// A picture is { src, srcset }: its full size, and every width it comes in. The sizes go first, so the browser picks
// from the new widths for the place the picture now fills.
function setPicture(img, shot, phone) {
  img.sizes = phone ? img.dataset.phoneSizes : img.dataset.desktopSizes;
  img.srcset = shot.srcset;
  img.src = shot.src;
}

const cards = all('.theme').map(card => {
  const kits = JSON.parse(card.dataset.kits);
  for (const kit of kits) kit.keywords = fold(kit.keywords);
  return { card, kits, more: card.dataset.more, link: one('a.cover', card), text: fold(card.dataset.search) };
});
const view = () => one('input[name=view]:checked')?.value || 'themes';
const kitList = one('.kits');
// Built the first time a visitor browses by kit, so the family view loads no kit's cover.
let kitCards;

// Show a kit's cover in a card, at the chosen screen when the kit has it, and preview that same kit.
function showCover(link, kit, device) {
  const shot = kit?.[device] || kit?.desktop || kit?.phone;
  if (!link || !shot) return;
  const img = one('img', link);
  const phone = shot === kit.phone;
  if (img.getAttribute('src') !== shot.src || img.getAttribute('srcset') !== shot.srcset) setPicture(img, shot, phone);
  img.alt = kit.name + ' home page on ' + (phone ? 'mobile' : 'desktop');
  img.classList.toggle('phone', phone);
  link.href = kit.styles[0]?.[device]?.src || shot.src;
}

// One card for every kit of every theme, in the themes' order and each theme's own order of its kits.
function buildKits() {
  const template = one('#kit-card').content.firstElementChild;
  kitCards = cards.flatMap(entry => entry.kits.map(kit => {
    const card = template.cloneNode(true);
    const theme = one('h2', entry.card).textContent;
    let link = one('a.cover', card);
    one('h2', card).textContent = kit.name;
    one('p', card).textContent = theme + ' theme';
    one('.caption', card).append(one('.download', entry.card).cloneNode(true));
    if (!kit.desktop && !kit.phone) {
      // No cover: the kit's name stands in for it. It still opens a preview of any style it has pictures in.
      const name = document.createElement('b');
      name.textContent = kit.name;
      one('img', link).replaceWith(name);
    }
    const look = kit.styles[0];
    if (look) {
      link.href = (look.desktop || look.phone).src;
      link.setAttribute('aria-label', 'Preview ' + kit.name + ', a site kit in ' + theme);
      preview(link, entry, kit);
    } else {
      const cover = document.createElement('div');
      cover.className = 'cover';
      cover.textContent = kit.name;
      link.replaceWith(cover);
      link = undefined;
    }
    card.hidden = true;
    return { card, kit, entry, link };
  }));
  kitList.replaceChildren(...kitCards.map(k => k.card));
}

function filter() {
  const words = fold(search.value).split(/\s+/).filter(Boolean);
  const selected = types.filter(t => t.checked).map(t => t.value);
  const device = viewport('gallery');
  const byKit = view() === 'kits';
  if (byKit && !kitCards) buildKits();
  let count = 0;
  for (const entry of cards) {
    // Theme tags also include the tags of every kit. Match kit keywords and site type on the same kit.
    const kitWords = words.filter(word => !entry.text.includes(word) || entry.kits.some(k => k.keywords.includes(word)));
    entry.matches = entry.kits.filter(k =>
      (!selected.length || k.types.some(type => selected.includes(type))) && kitWords.every(word => k.keywords.includes(word))
    );
    entry.match = entry.matches[0];
    entry.card.hidden = byKit || (!entry.match && (selected.length > 0 || kitWords.length > 0));
    if (!entry.card.hidden) {
      count++;
      showCover(entry.link, entry.match, device);
    }
  }
  for (const k of kitCards || []) {
    k.card.hidden = !byKit || !k.entry.matches.includes(k.kit);
    if (!k.card.hidden) {
      count++;
      showCover(k.link, k.kit, device);
    }
  }
  const filtered = words.length || selected.length;
  clear.hidden = !search.value;
  one('kbd').hidden = !clear.hidden;
  one('#heading').textContent = filtered ? 'Results' : byKit ? 'All site kits' : 'All themes';
  one('#count').textContent = '(' + count + ')';
  one('.themes').hidden = byKit || count === 0;
  if (kitList) kitList.hidden = !byKit || count === 0;
  one('#empty').hidden = count > 0;
  one('#empty h2').textContent = byKit ? 'No matching site kits' : 'No matching themes';
  one('#empty .reset').textContent = byKit ? 'Show all site kits' : 'Show all themes';
  one('#types .reset').hidden = !selected.length;
  if (toggle) {
    const label = one('span', toggle);
    label.textContent = selected.length ? 'Filters (' + selected.length + ')' : 'Filters';
    label.classList.toggle('active', selected.length > 0);
  }
}

toggle?.addEventListener('click', () => {
  toggle.setAttribute('aria-expanded', toggle.getAttribute('aria-expanded') !== 'true');
});
search.oninput = filter;
types.forEach(t => t.onchange = filter);
for (const input of all('input[name=gallery], input[name=view]')) input.onchange = filter;
clear.onclick = () => {
  search.value = '';
  filter();
  search.focus();
};
one('#types .reset').onclick = () => {
  types.forEach(t => t.checked = false);
  types[0].focus();
  filter();
};
one('#empty .reset').onclick = () => {
  types.forEach(t => t.checked = false);
  clear.click();
};

const dialog = one('dialog');
const kit = one('#kit');
const style = one('#style');
const stage = one('.stage');
let picture = one('#picture');
const status = one('[role=status]', stage);
const notice = one('#ends');
const details = one('#details');
let kits;
// The theme whose preview is open, or was last.
let current;

// A theme's kits come with their covers alone. The rest (each home page whole, and in every style) is asked for when one
// of its previews is opened. The preview waits for it. When it can't be had, the preview shows the covers it has with why
// (showPicture), and asks again the next time it is opened.
function loadMore(entry) {
  if (!entry.more || entry.loading) return;
  entry.problem = '';
  entry.loading = fetch(entry.more, { signal: AbortSignal.timeout(15000) })
    .then(answer => answer.ok ? answer.json() : Promise.reject(answer.status))
    .then(list => {
      for (const kit of entry.kits) kit.styles = list.find(k => k.id === kit.id)?.styles || kit.styles;
      entry.more = '';
    })
    .catch(why => { entry.problem = why === 404 ? replaced : missing; })
    .then(() => {
      entry.loading = undefined;
      if (dialog.open && current === entry) kit.onchange();
    });
}

document.addEventListener('keydown', event => {
  if (dialog.open || event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey || event.target === search) return;
  event.preventDefault();
  search.focus();
});

// How much of its page a picture shows (page.ts renderExtent). A whole page needs no word, nor a render that says
// neither; the others say the page goes on, below the picture and as its description.
const extents = {
  cut: 'Preview ends here. The page continues.',
  cover: 'This preview shows only the first screen.'
};
const missing = 'The full page and other styles could not be loaded. Close this preview and open it again to retry.';
const replaced = 'This theme has changed since you opened this page. Reload the page to see it as it is now.';
function setNotice(text) {
  notice.textContent = text || '';
  notice.hidden = !text;
}

// Each choice gets an image of its own, so a load or an error still on its way for the one it replaced is that
// image's, and changes nothing. Another width of the same picture loading (a resized window) shows it again.
function showPicture() {
  const chosen = kits[kit.selectedIndex];
  const look = chosen.styles[style.selectedIndex];
  const shot = look[viewport('preview')] || look.desktop || look.phone;
  const phone = shot === look.phone;
  // The one it replaces stops loading first, so its copy starts with nothing to load.
  picture.onload = picture.onerror = null;
  picture.removeAttribute('srcset');
  picture.removeAttribute('src');
  const img = picture.cloneNode(false);
  img.hidden = true;
  img.classList.toggle('phone', phone);
  img.classList.remove('cut');
  img.alt = shot.alt || chosen.name + ' home page in ' + look.name + ' on ' + (phone ? 'mobile' : 'desktop');
  img.onload = () => {
    if (img !== picture || !dialog.open) return;
    status.textContent = current.problem || '';
    img.hidden = false;
    img.classList.toggle('cut', shot.extent === 'cut');
    setNotice(extents[shot.extent]);
  };
  img.onerror = () => {
    if (img !== picture || !dialog.open) return;
    img.hidden = true;
    setNotice('');
    status.textContent = ('This preview is unavailable. ' + (current.problem || '')).trim();
  };
  picture.replaceWith(img);
  picture = img;
  setNotice('');
  status.textContent = 'Loading preview…';
  stage.scrollTop = 0;
  // The rest of the theme's pictures are still on their way, and show the one chosen by then (loadMore).
  if (!current.loading) setPicture(img, shot, phone);
}
for (const input of all('input[name=preview]')) input.onchange = showPicture;
style.onchange = showPicture;
kit.onchange = () => {
  const choices = kits[kit.selectedIndex].styles;
  style.replaceChildren(...choices.map(s => new Option(s.name)));
  style.parentElement.hidden = choices.length < 2;
  showPicture();
};

// Preview a theme from its card, or one kit from the kit's card, beginning with the kit in its own style.
function preview(link, entry, chosen) {
  const previews = entry.kits.filter(k => k.styles.length);
  if (!link || !previews.length || !dialog.showModal) return;
  link.setAttribute('aria-haspopup', 'dialog');
  link.onclick = event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const { card } = entry;
    const theme = one('h2', card).textContent;
    kits = previews;
    current = entry;
    opener = link;
    loadMore(entry);
    one('#preview-title').textContent = theme;
    one('#action').replaceChildren(one('.download', card).cloneNode(true));
    one('#installs').textContent = 'The download installs the whole ' + theme + ' theme: ' + one('.caption p', card).textContent.replace(' · ', ' and ') + '.';
    details.replaceChildren(one('summary', details), one('.info', card).cloneNode(true));
    details.open = matchMedia('(min-width: 900px)').matches;
    one('input[name=preview][value=' + viewport('gallery') + ']').checked = true;
    kit.replaceChildren(...kits.map(k => new Option(k.name)));
    kit.selectedIndex = Math.max(0, kits.indexOf(chosen || entry.match));
    kit.onchange();
    dialog.showModal();
  };
}
let opener;
for (const entry of cards) preview(entry.link, entry);
one('#close').onclick = () => dialog.close();
dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
dialog.onclose = () => {
  // A close still queued when the preview was opened again leaves the new one alone.
  if (dialog.open) return;
  setNotice('');
  picture.removeAttribute('src');
  picture.removeAttribute('srcset');
  // Back to the card the preview was opened from, whichever way it was closed.
  opener?.focus();
};

document.documentElement.classList.add('js');
filter();
`;
