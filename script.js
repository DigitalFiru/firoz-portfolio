(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const cards = $$('.case-card');
  const modal = $('#case-dialog');
  const body = $('#case-detail');
  let active = -1, filter = 'all', lastFocus = null;
  const applyFilters = () => {
    const q = $('#case-search').value.trim().toLowerCase();
    const industry = $('#industry-filter').value;
    let count = 0;
    cards.forEach(card => {
      const show = (filter === 'all' || card.dataset.platform === filter) && (industry === 'all' || card.dataset.industry === industry) && (!q || card.textContent.toLowerCase().includes(q));
      card.classList.toggle('hidden', !show);
      if (show) count++;
    });
    $('#results-count').textContent = count + ' of ' + cards.length + ' case studies';
    $('#empty-state').style.display = count ? 'none' : 'block';
  };
  $$('.filter').forEach(b => b.addEventListener('click', () => {
    filter = b.dataset.filter;
    $$('.filter').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    applyFilters();
  }));
  $('#case-search').addEventListener('input', applyFilters);
  $('#industry-filter').addEventListener('change', applyFilters);
  $('#clear-filters').addEventListener('click', () => {
    $('#case-search').value = ''; $('#industry-filter').value = 'all';
    $('.filter[data-filter="all"]').click();
  });
  const displayCase = (index) => {
    active = index; const card = cards[index]; const template = document.getElementById('case-template-' + card.dataset.case);
    body.replaceChildren(template.content.cloneNode(true));
    $('#modal-position').textContent = 'Case study ' + card.dataset.case + ' of ' + cards.length;
    $('#prev-case').disabled = index <= 0; $('#next-case').disabled = index >= cards.length - 1;
    modal.scrollTop = 0;
  };
  cards.forEach((card, i) => card.querySelector('.case-open').addEventListener('click', () => {
    lastFocus = document.activeElement;
    displayCase(i);modal.showModal();document.body.style.overflow='hidden';
    $('#close-case').focus();
  }));
  $('#close-case').addEventListener('click', () => modal.close());
  modal.addEventListener('click', e => { if(e.target === modal) modal.close(); });
  modal.addEventListener('close', () => { document.body.style.overflow = ''; if(lastFocus) lastFocus.focus(); });
  $('#prev-case').addEventListener('click', () => displayCase(active - 1));
  $('#next-case').addEventListener('click', () => displayCase(active + 1));
  const themeToggle = $('#theme-toggle');
  let theme = null; try { theme = localStorage.getItem('firoz-theme'); } catch (_) {}
  function setTheme(dark) {document.body.classList.toggle('dark',dark);themeToggle.setAttribute('aria-pressed',String(dark));themeToggle.textContent=dark?'☀':'☾';themeToggle.setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode');}
  setTheme(theme==='dark');
  themeToggle.addEventListener('click', () => {const dark=!document.body.classList.contains('dark');setTheme(dark);try { localStorage.setItem('firoz-theme',dark?'dark':'light'); } catch (_) {}});
  const menu = $('#menu-toggle'), nav=$('#navigation');
  menu.addEventListener('click', () => {const show=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(show));});
  $$('#navigation a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false');}));
  applyFilters();
})();
