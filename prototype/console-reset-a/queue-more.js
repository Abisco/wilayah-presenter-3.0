(() => {
  const q = [...document.querySelectorAll('section')].find((s) =>
    s.querySelector('h2')?.innerText.startsWith('Queue'),
  )
  const entries = [...q.querySelectorAll('[data-entry]')]
  let scroller = entries[0]

  while (scroller && getComputedStyle(scroller).overflowY !== 'auto') {
    scroller = scroller.parentElement
  }

  const box = scroller.getBoundingClientRect()
  const fullyVisible = entries.filter((entry) => {
    const b = entry.getBoundingClientRect()

    return b.top >= box.top - 1 && b.bottom <= box.bottom + 1
  }).length

  return JSON.stringify({
    queueHeight: Math.round(q.getBoundingClientRect().height),
    entries: entries.length,
    fullyVisible,
    startVisible: [...q.querySelectorAll('button')].some((b) =>
      /^(Start|Stop|Resume)/.test(b.innerText.trim()),
    ),
  })
})()
