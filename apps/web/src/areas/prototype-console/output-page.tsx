// PROTOTYPE: the second monitor. Shows only the hall (the mock output), scaled to the window, and follows the console
// through a BroadcastChannel. It reads the last state from localStorage before its first paint, so a new or
// reloaded window is never blank and never waits for anything.
import { useEffect, useLayoutEffect, useState } from 'react'

import { fontFamilies } from './d/look'
import { readOutput, subscribeOutput, type OutputState } from './d/persist'
import { MockOutput } from './mock-output'

const resolution = { width: 1920, height: 1080 }

function useWindowFit(): number {
  const [width, setWidth] = useState(() =>
    Math.min(window.innerWidth, (window.innerHeight * 16) / 9),
  )

  useEffect(() => {
    const onResize = () =>
      setWidth(Math.min(window.innerWidth, (window.innerHeight * 16) / 9))

    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  return width
}

export function PrototypeOutputPage() {
  const [state, setState] = useState<OutputState | null>(readOutput)
  const [fontsTick, setFontsTick] = useState(0)
  const width = useWindowFit()

  useLayoutEffect(() => {
    const previous = document.documentElement.style.background

    document.documentElement.style.background = '#000'
    document.body.style.margin = '0'
    return () => {
      document.documentElement.style.background = previous
    }
  }, [])

  useEffect(() => subscribeOutput(setState), [])

  // Text is drawn at once with whatever font is there. When the fonts finish, fit the text again.
  useEffect(() => {
    void document.fonts.ready.then(() => setFontsTick((value) => value + 1))
  }, [])

  return (
    <div className="fixed inset-0 grid place-items-center overflow-hidden bg-black">
      <div style={{ width }}>
        <MockOutput
          key={fontsTick}
          slide={state?.slide ?? null}
          layout={state?.layout ?? 'third'}
          background={state?.background ?? '#000000'}
          arabicPx={state?.arabicPx ?? 46}
          englishPx={state?.englishPx ?? 30}
          lineSpacing={state?.look.spacing ?? 1.4}
          showArabic={state?.showArabic ?? true}
          showEnglish={state?.showEnglish ?? true}
          resolution={resolution}
          look={
            state
              ? {
                  boxColor: state.look.boxColor,
                  boxOpacity: state.look.boxOpacity,
                  arabicColor: state.look.arabicColor,
                  englishColor: state.look.englishColor,
                  metaColor: state.look.metaColor,
                  arabicFont: fontFamilies[state.look.font],
                }
              : undefined
          }
          marks={state?.marks}
        />
      </div>
    </div>
  )
}
