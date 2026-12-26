import type { Prf } from '../reading/fields.ts'
import { isExcelError, isMissing } from '../reading/readTable.ts'
import { raiseFlag } from './flags.ts'
import type { MatchedTree } from './matchPrfs.ts'
import { dateReaderFor, type DateReader } from './recordedDates.ts'
import { compareFeatureReferences } from './rowOrder.ts'

/**
 * Gives every PRF a letter that is unique within its tree, and flags the ones that change. A tree
 * with repeated letters is re-lettered from a. Otherwise only PRFs without a letter get one.
 */
export function letterPrfs(matchedTrees: MatchedTree[]): void {
  const readDate = dateReaderFor(matchedTrees.flatMap(({ prfs }) => prfs.map((prf) => prf.dateRecorded)))
  for (const { prfs } of matchedTrees) {
    const byLetter = Map.groupBy(prfs, currentLetter)
    const unlettered = inOrderRecorded(byLetter.get(NO_LETTER) ?? [], readDate)
    byLetter.delete(NO_LETTER)
    if ([...byLetter.values()].some((sameLetter) => sameLetter.length > 1)) {
      const lettered = [...byLetter].sort(([one], [other]) => compareFeatureReferences(one, other))
      const inOrder = lettered.flatMap(([, sameLetter]) => inOrderRecorded(sameLetter, readDate))
      giveLetters([...inOrder, ...unlettered], new Set())
    } else {
      giveLetters(unlettered, new Set(byLetter.keys()))
    }
  }
}

const NO_LETTER = ''

/** The letter as it is compared: A and a are the same. */
function currentLetter(prf: Prf): string {
  const { featureReference } = prf
  return isMissing(featureReference) || isExcelError(featureReference) ? NO_LETTER : String(featureReference).trim().toLowerCase()
}

/** Gives each PRF the next letter that isn't taken, starting from a. */
function giveLetters(prfs: Prf[], taken: Set<string>): void {
  let position = 0
  for (const prf of prfs) {
    while (taken.has(letterAt(position))) position++
    changeLetter(prf, letterAt(position++))
  }
}

/** 0 is a, 25 is z, 26 is aa, 27 is ab. */
function letterAt(position: number): string {
  const last = String.fromCharCode('a'.charCodeAt(0) + (position % 26))
  return position < 26 ? last : letterAt(Math.floor(position / 26) - 1) + last
}

function changeLetter(prf: Prf, letter: string): void {
  const original = String(prf.featureReference ?? '').trim()
  if (isMissing(original))
    raiseFlag(prf, 'Feature Reference changed', 'Feature Reference was blank, so a letter was given')
  else if (original !== letter)
    raiseFlag(prf, 'Feature Reference changed', `Feature Reference changed from "${original}"`)
  prf.featureReference = letter
}

/** By date, then OBJECTID. If any of the dates can't be read, OBJECTID alone decides, with a flag. */
function inOrderRecorded(prfs: Prf[], readDate: DateReader): Prf[] {
  const byObjectId = prfs.toSorted((one, other) => compare(objectId(one), objectId(other)))
  const dated = byObjectId.map((prf) => ({ prf, date: readDate(prf.dateRecorded) }))
  if (prfs.length > 1 && dated.some(({ date }) => date === null)) {
    const order = prfs.some((prf) => objectId(prf) < Infinity) ? 'OBJECTID' : 'file'
    for (const prf of prfs)
      raiseFlag(
        prf,
        'Letters not given in date order',
        `Letters given in ${order} order, because a date is missing or can't be read`,
      )
    return byObjectId
  }
  return dated.sort((one, other) => compare(one.date ?? 0, other.date ?? 0)).map(({ prf }) => prf)
}

/** PRFs without a usable OBJECTID go last, in file order. */
function objectId(prf: Prf): number {
  const number = isMissing(prf.prfObjectId) ? NaN : Number(prf.prfObjectId)
  return Number.isNaN(number) ? Infinity : number
}

function compare(one: number, other: number): number {
  return one === other ? 0 : one < other ? -1 : 1
}
