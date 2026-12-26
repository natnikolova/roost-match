import { useEffect, useRef, useState } from 'react'
import type { ColumnChoices, FileKind } from '../reading/columnsToPick.ts'
import type { SourceFile } from '../reading/readTable.ts'
import { Dusk } from '../scene/Dusk.tsx'
import { Emergence } from '../scene/Emergence.tsx'
import { OldTree } from '../scene/OldTree.tsx'
import { useBats } from '../scene/useBats.ts'
import { useVisits } from '../scene/useVisits.ts'
import type { ColumnPicking } from './ColumnPicker.tsx'
import { FilePicker } from './FilePicker.tsx'
import { Matching } from './Matching.tsx'
import { Problems } from './Problems.tsx'
import { Review } from './Review.tsx'
import { SaveControls, type OutputChoices } from './SaveControls.tsx'
import { StepHeading } from './Step.tsx'
import { StepsToCome } from './StepsToCome.tsx'
import { useSurvey } from './useSurvey.ts'

export function App() {
  const [trees, setTrees] = useState<SourceFile | null>(null)
  const [prfs, setPrfs] = useState<SourceFile | null>(null)
  const [selected, setSelected] = useState<ColumnChoices>({})
  const [choices, setChoices] = useState<ColumnChoices>({})
  // Kept here so that they outlast the files: the next survey usually goes to the same place.
  const [output, setOutput] = useState<OutputChoices>({ folder: null, format: 'xlsx' })
  const result = useSurvey(trees, prfs, choices)

  const hole = useRef<SVGCircleElement>(null)
  const { woken, flight, hunting, disturb, celebrate, stopHunting, settle } = useBats()
  useEffect(stopHunting, [result, stopHunting])
  const disturbBats = () => {
    if (!owl) disturb()
  }
  // It only comes when there are bats at home to hide from it.
  const [owl] = useVisits({ first: [25, 40], between: [50, 110], lasts: 8.4, welcome: flight === null })

  // The picker goes away while its choices are used, so the keyboard carries on from the result.
  const resultArea = useRef<HTMLDivElement>(null)
  const columnsJustPicked = useRef(false)
  useEffect(() => {
    if (!result || !columnsJustPicked.current) return
    columnsJustPicked.current = false
    resultArea.current?.focus()
  }, [result])

  /** Choices are places in one particular file, so they mean nothing once it is replaced or removed. */
  function forgetChoices(file: FileKind) {
    const withoutFile = (all: ColumnChoices) => ({ ...all, [file]: undefined })
    setSelected(withoutFile)
    setChoices(withoutFile)
  }

  /** Each fresh start gets new file pickers, so that no message about an old file is left behind. */
  const [freshStarts, setFreshStarts] = useState(0)
  const files = useRef<HTMLElement>(null)
  function startAgain() {
    setTrees(null)
    setPrfs(null)
    setSelected({})
    setChoices({})
    setFreshStarts((starts) => starts + 1)
  }
  // Start again goes away once pressed, so the keyboard carries on from the first file.
  useEffect(() => {
    if (freshStarts > 0) files.current?.querySelector<HTMLElement>('.label button')?.focus()
  }, [freshStarts])

  const picking: ColumnPicking = {
    selected,
    onSelect: setSelected,
    onUse: () => {
      columnsJustPicked.current = true
      // A copy, so that the result area is always shown afresh, even when nothing was changed.
      setChoices({ ...selected })
    },
  }

  const canSave = result?.ok === true && result.rows.length > 0

  return (
    <>
      <Dusk colonyOut={hunting} owl={owl} />
      <main className="page">
        <div className="sheets @container mx-auto w-full max-w-[112rem] space-y-5 px-5 pb-10 xl:px-8">
          {canSave && (
            <a
              href="#save"
              className="button button-main fixed top-3 left-3 z-40 not-focus:sr-only"
            >
              Skip to saving
            </a>
          )}
          <header className="max-w-xl pt-6 pb-1">
            <h1 className="font-display text-6xl leading-none font-bold xl:text-7xl">Roost Match</h1>
            <p className="mt-2 text-lg text-balance text-mist">
              Matches surveyed trees to their PRFs in one spreadsheet. Your files stay on this
              device.
            </p>
          </header>
          <section ref={files} aria-labelledby="step-1" className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              <StepHeading number={1} title="Files" />
              {(trees || prfs) && (
                <button
                  type="button"
                  className="cursor-pointer py-1.5 text-lg text-mist transition-colors hover:text-moonlight pointer-coarse:py-2"
                  onClick={startAgain}
                >
                  Start again
                </button>
              )}
            </div>
            <div key={freshStarts} className="grid gap-5 @2xl:grid-cols-2">
              <FilePicker
                label="Select tree data"
                file={trees}
                onSelect={(file) => {
                  setTrees(file)
                  forgetChoices('trees')
                }}
                onRemove={() => {
                  setTrees(null)
                  forgetChoices('trees')
                }}
              />
              <FilePicker
                label="Select PRF data"
                file={prfs}
                onSelect={(file) => {
                  setPrfs(file)
                  forgetChoices('prfs')
                }}
                onRemove={() => {
                  setPrfs(null)
                  forgetChoices('prfs')
                }}
              />
            </div>
          </section>
          {!(trees && prfs) && <StepsToCome />}
          {trees && prfs && !result && <Matching />}
          {result && (
            <div ref={resultArea} tabIndex={-1} role="region" aria-label="Result" className="outline-none">
              {result.ok ? (
                <Review survey={result} picking={picking} />
              ) : (
                <Problems survey={result} picking={picking} />
              )}
            </div>
          )}
        </div>
        <div className="rail">
          <OldTree
            awake={woken}
            flown={flight !== null}
            hiding={owl !== null}
            hole={hole}
            onDisturb={disturbBats}
          />
          <div className="rail-gap" />
          {canSave && (
            <SaveControls
              rows={result.rows}
              output={output}
              onOutputChange={setOutput}
              onSaved={celebrate}
            />
          )}
        </div>
      </main>
      <Emergence flight={flight} hole={hole} onHome={settle} />
    </>
  )
}
