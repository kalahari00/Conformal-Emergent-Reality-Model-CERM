// Without JavaScript all four short articles remain readable and linkable.
(() => {
  'use strict'
  const one = selector => document.querySelector(selector)
  const all = selector => Array.from(document.querySelectorAll(selector))
  const branches = all('#branches a')
  const topics = all('.reader article')
  const next = one('#next')

  function showTopic(hash, navigate) {
    const index = branches.findIndex(link => link.hash === hash)
    if (index < 0) return
    topics.forEach((topic, i) => {
      topic.hidden = i !== index
      if (i === index) branches[i].setAttribute('aria-current', 'location')
      else branches[i].removeAttribute('aria-current')
    })
    const last = index === topics.length - 1
    next.href = last ? '#slice' : branches[index + 1].hash
    next.textContent = last ? 'Slice the cone ↓' : 'Next idea →'
    if (navigate) {
      const article = topics[index]
      article.focus({preventScroll:true})
      const target = one('.reader')
      const top = target.getBoundingClientRect().top
      if (top < 0 || top > Math.min(150, innerHeight / 4)) target.scrollIntoView()
    }
  }
  one('#guide').classList.add('enhanced')
  one('.advance').hidden = false
  showTopic(branches[0].hash, false)
  showTopic(location.hash, true)
  window.addEventListener('hashchange', () => showTopic(location.hash, true))
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]')
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || event.button !== 0) return
    if (!branches.some(branch => branch.hash === link.hash)) return
    event.preventDefault()
    if (link.hash !== location.hash) history.pushState(null, '', link.hash)
    showTopic(link.hash, true)
  })

  // n is the percentage travelled. The integer expressions keep all displayed
  // values exact for every slider stop, including the two equal endpoints.
  const mix = one('#mix')
  function move() {
    const n = Number(mix.value)
    const x = (50 + n) / 100
    const y = (1800 - 16 * n) / 1000
    const value = (1950000 + 39 * (n - 50) ** 2 / 5) / 100000
    one('#cursor').setAttribute('cx', 53 + 374 * n / 100)
    one('#cursor').setAttribute('cy', 168 - 120 * ((n - 50) / 50) ** 2)
    const fields = one('#values').children
    fields[0].textContent = 'x = ' + x
    fields[1].textContent = 'y = ' + y
    fields[2].textContent = 'Result ' + value
    mix.setAttribute('aria-valuetext', n + '% of the way, x ' + x + ', y ' + y + ', result ' + value)
  }
  mix.addEventListener('input', move)
  move()
  one('#controls').hidden = false

  // Hitting sets of {4,5}, {2,3}, {1,3,5}. Selecting another variable
  // replaces the oldest choice, so pairs can be tested in one click.
  const inputs = all('#variables input')
  const products = all('[data-vars]')
  let selected = inputs.filter(box => box.checked).map(box => box.value)
  function checkPair() {
    inputs.forEach(box => { box.checked = selected.includes(box.value) })
    const remaining = []
    products.forEach(product => {
      const zero = selected.some(v => product.dataset.vars.includes(v))
      product.classList.toggle('zero', zero)
      if (!zero) remaining.push(product.textContent)
    })
    one('#pair-result').textContent = !selected.length ? 'Pick a variable to start.'
      : remaining.length === 0 ? 'All three products vanish. This pair works.'
      : remaining.join(' and ') + (remaining.length === 1 ? ' still needs a zero.' : ' still need a zero.')
  }
  inputs.forEach(box => box.addEventListener('change', () => {
    selected = selected.filter(v => v !== box.value)
    if (box.checked) selected.push(box.value)
    selected = selected.slice(-2)
    checkPair()
  }))
  one('#clear-pair').addEventListener('click', () => {
    selected = []
    checkPair()
  })
  checkPair()
  one('#pair-game').hidden = false

  // For a or b, label 0 means inclusion everywhere. Each nonzero label
  // appears as one mixed degree-two coefficient of the Segre series.
  const a = one('#omit-a')
  const b = one('#omit-b')
  const subscript = '₀₁₂₃'
  function changeFamily() {
    const skipA = Number(a.value)
    const skipB = Number(b.value)
    const products = [1,2,3].map(i => {
      const term = document.createElement('span')
      term.textContent = 'x' + subscript[i] + (i === skipA ? '' : 'a') + (i === skipB ? '' : 'b')
      return term
    })
    const display = one('#new-products')
    display.textContent = ''
    products.forEach(term => display.appendChild(term))
    const explain = (v, i) => i ? v + ' skips product ' + i : v + ' appears in every product'
    one('#explain-choice').textContent = explain('a', skipA) + ' and ' + explain('b', skipB) + '. The numerator stays the same.'
    const terms = []
    if (skipA) terms.push('t' + subscript[skipA] + 't₄')
    if (skipB) terms.push('t' + subscript[skipB] + 't₅')
    one('#mixed').textContent = terms.length
      ? 'The degree-two part of ζ contains ' + terms.join(' and ') + '. Each term pairs a skipped product with the variable it lacks.'
      : 'There are no degree-two terms pairing a private variable with a shared one. Both shared variables occur everywhere.'
    const linear = [skipA ? '' : 't₄', skipB ? '' : 't₅'].filter(Boolean).join(' + ') || 'zero'
    one('#recovery').textContent = 'The linear part of ζ is ' + linear + '. The numerator of 1 − ζ stays the same.'
  }
  a.addEventListener('change', changeFamily)
  b.addEventListener('change', changeFamily)
  all('[data-example]').forEach(button => button.addEventListener('click', () => {
    a.value = button.dataset.example[0]
    b.value = button.dataset.example[1]
    changeFamily()
  }))
  changeFamily()
  one('#family').hidden = false

  // Move a parallel plane through the square cone, scaling from the tip.
  const distance = one('#height')
  const divide = one('#divide')
  function drawCut() {
    const scale = Number(distance.value) / 100
    one('#cut-plane').setAttribute('transform', 'translate(245 22) scale(' + scale + ') translate(-245 -22)')
    one('#cut-diagonal').style.display = divide.checked ? '' : 'none'
    distance.setAttribute('aria-valuetext', distance.value + '% of the starting distance')
  }
  distance.addEventListener('input', drawCut)
  divide.addEventListener('change', drawCut)
  drawCut()
  one('.cut-controls').hidden = false

  // The four cells are ordered as in the paper. Their weights are all one.
  const descriptions = [
    'Piece 1 leaves out the two coordinate rays for 2 and 4. Multiply their labels to get t₂t₄.',
    'Piece 2 leaves out the rays for the first and third products. Their labels are A and C, giving AC.',
    'Piece 3 leaves out the coordinate ray for 2 and the ray for the third product. They give t₂C.',
    'Piece 4 leaves out the coordinate ray for 3 and the ray for the third product. They give t₃C.'
  ]
  const regions = all('[data-region]')
  const terms = all('.sum span')
  const buttons = all('[data-piece]').map((label,i) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.piece = String(i + 1)
    button.setAttribute('aria-pressed','false')
    button.setAttribute('aria-label','Piece ' + (i+1) + ', ' + label.textContent.slice(1).trim())
    while (label.firstChild) button.appendChild(label.firstChild)
    label.parentNode.replaceChild(button, label)
    return button
  })
  const explanation = one('#contribution')
  const initialText = explanation.textContent
  let selection = -1
  function pickPiece(index) {
    selection = index === selection ? -1 : index
    regions.forEach((region, i) => {
      region.classList.toggle('dim', selection !== -1 && i !== selection)
      terms[i].classList.toggle('chosen', i === selection)
      buttons[i].setAttribute('aria-pressed', String(i === selection))
    })
    explanation.textContent = selection < 0 ? initialText : descriptions[selection]
  }
  one('.piece-prompt').textContent = 'Each piece uses six of eight rays. Select a piece to see which two it leaves out. Select it again to reset.'
  regions.forEach((region,i) => {
    region.style.cursor = 'pointer'
    region.addEventListener('click', () => pickPiece(i))
    buttons[i].addEventListener('click', () => pickPiece(i))
  })
})()
