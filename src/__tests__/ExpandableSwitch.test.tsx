import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ZoomableVideo } from '../ZoomableVideo'

/**
 * 使う側が、動画を作り直さずに、ふつうの表示（expandable）と画面いっぱいの表示（expandable なし）を切り替える。
 * 枠の大きさが変わったあと、中身がずれた位置に残らないこと。
 */
describe('expandable を、あとから切り替える', () => {
  let resize: (() => void) | undefined
  let rect = { width: 390, height: 219 }

  beforeEach(() => {
    resize = undefined
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb: () => void) {
          resize = cb
        }
        observe() {}
        disconnect() {}
      },
    )
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      () => ({ x: 0, y: 0, left: 0, top: 0, right: rect.width, bottom: rect.height, ...rect, toJSON() {} }) as DOMRect,
    )
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  const content = () => screen.getByTestId('zoomable-video').querySelector('.video-zoom__content') as HTMLElement
  /** 中身を下へずらしている量（px） */
  const offsetY = () => {
    const m = /translate\(([-\d.]+)px(?:, ([-\d.]+)px)?\)/.exec(content().style.transform)
    return Number(m?.[2] ?? 0)
  }

  it('ふつう → 画面いっぱい（縦長の枠）: 中身は枠の上から、枠いっぱいに置く（下にずれない）', () => {
    const { rerender } = render(
      <ZoomableVideo expandable>
        <video />
      </ZoomableVideo>,
    )
    expect(offsetY()).toBe(0)

    // 縦長の画面で、画面いっぱいの表示にする
    rect = { width: 390, height: 844 }
    rerender(
      <ZoomableVideo>
        <video />
      </ZoomableVideo>,
    )
    act(() => resize?.())
    expect(offsetY()).toBe(0)
  })

  it('枠の大きさが変わらなくても、expandable が変わったら位置を直す', () => {
    rect = { width: 390, height: 844 }
    const { rerender } = render(
      <ZoomableVideo>
        <video />
      </ZoomableVideo>,
    )
    expect(offsetY()).toBe(0)
    rerender(
      <ZoomableVideo expandable>
        <video />
      </ZoomableVideo>,
    )
    // 16:9 の中身（219px）を、縦長の枠（844px）のまん中に置く
    expect(offsetY()).toBeCloseTo((844 - (390 * 9) / 16) / 2)
  })
})
