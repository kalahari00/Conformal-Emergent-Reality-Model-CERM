// The static page is a linked reading list. Enhance it into a one-branch map.
(() => {
  const map = document.querySelector('.map');
  const reader = document.querySelector('.reader');
  const branches = [...map.querySelectorAll('.branch')];
  const groups = [...map.querySelectorAll('.leaves')];
  const articles = [...reader.querySelectorAll('article')];
  const leaves = groups.flatMap(group => [...group.querySelectorAll('a')]);
  const wires = map.querySelector('.wires');
  const root = map.querySelector('.origin');
  const linkFor = hash => leaves.find(link => link.hash === hash);
  const compact = matchMedia('(max-width: 960px)');
  let current;

  function draw() {
    const box = map.getBoundingClientRect();
    const edge = (node, side) => {
      const r = node.getBoundingClientRect();
      return [r[side] - box.left, r.top + r.height / 2 - box.top];
    };
    const lines = [];
    function connect([x,y], [u,v], color, active) {
      const mid = (x + u) / 2;
      lines.push(`<path d="M${x},${y} C${mid},${y} ${mid},${v} ${u},${v}" stroke="${color}" stroke-opacity="${active ? .95 : .45}" stroke-width="${active ? 2 : 1.25}"/>`);
    }
    branches.forEach((branch, i) => {
      const active = !groups[i].hidden;
      const color = getComputedStyle(branch).getPropertyValue('--tone');
      if (root.offsetWidth) connect(edge(root,'right'), edge(branch,'left'),color,active);
      if (active) {
        for (const link of groups[i].querySelectorAll('a')) {
          connect(edge(branch,'right'), edge(link,'left'),color,link === current);
        }
      }
    });
    wires.innerHTML = lines.join('');
  }

  function show(hash, source) {
    const math = document.getElementById(hash.slice(1))?.closest('details');
    current = linkFor(math ? '#' + math.closest('article').id : hash) || leaves[0];
    const article = document.getElementById(current.hash.slice(1));
    const group = current.parentElement;
    groups.forEach((g,i) => {
      g.hidden = g !== group;
      branches[i].setAttribute('aria-expanded',String(!g.hidden));
    });
    leaves.forEach(link => {
      if (link === current) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
    articles.forEach(a => {
      a.hidden = a !== article;
      if (a.hidden) a.querySelector('details').open = false;
    });
    document.title = current.textContent.trim() + ' · Explore CERM';
    draw();
    const heading = article.querySelector('h2');
    if (math) {
      math.open = true;
      const summary = math.querySelector('summary');
      summary.focus({preventScroll:true});
      summary.scrollIntoView({block:'start'});
    } else if (source === 'branch') {
      if (compact.matches) map.scrollIntoView({block:'nearest'});
      else if (reader.getBoundingClientRect().top < 0) reader.scrollIntoView({block:'start'});
    } else if (source === 'topic' || source === 'related' || (source === 'start' && hash && compact.matches)) {
      heading.focus({preventScroll:true});
      if (compact.matches || reader.getBoundingClientRect().top < 0) {
        reader.scrollIntoView({block:'start'});
      }
    }
  }
  document.documentElement.classList.add('interactive');
  show(location.hash, 'start');
  document.addEventListener('click', e => {
    const link = e.target.closest('a');
    if (!link || e.button || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    if (link.matches('.return, .back-map')) {
      e.preventDefault();
      current.focus({preventScroll:true});
      map.scrollIntoView({block:'nearest'});
      return;
    }
    if (!link.getAttribute('href').startsWith('#')) return;
    if (!linkFor(link.hash) && !document.getElementById(link.hash.slice(1))?.closest('details')) return;
    e.preventDefault();
    const branch = link.matches('.branch');
    const target = branch && link.getAttribute('aria-expanded') === 'true' ? current.hash : link.hash;
    if (location.hash !== target) history.pushState(null, '', target);
    show(target, branch ? 'branch' : map.contains(link) ? 'topic' : 'related');
  });
  window.addEventListener('hashchange', () => show(location.hash, 'history'));
  if (window.ResizeObserver) new ResizeObserver(draw).observe(map);
  window.addEventListener('resize',draw);
  document.fonts.ready.then(draw);

  const trial = document.querySelector('.chronos-trial');
  if (trial) {
    const middleCurvature = trial.querySelector('select');
    function updateChronosTrial() {
      const middle = Number(middleCurvature.value);
      const totals = [10, 11, 11 + middle, 11 + 2 * middle, 12 + 2 * middle];
      const gap = totals[4] - 14;
      trial.querySelector('.chronos-totals').textContent = totals.join(' → ');
      trial.querySelector('.chronos-difference').textContent = gap === 0
        ? 'Both histories finish at 14.'
        : `Orange finishes ${Math.abs(gap)} ${Math.abs(gap) === 1 ? 'unit' : 'units'} ${gap > 0 ? 'higher' : 'lower'}.`;
    }
    middleCurvature.addEventListener('change', updateChronosTrial);
    updateChronosTrial();
    trial.hidden = false;
  }
})();
