import type { DragDropManager } from '@dnd-kit/dom'
import { useDragDropManager } from '@dnd-kit/react'
import { act } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { aDeal, show } from '../../testTools'
import { Board } from './Board'
import { columnsOf } from './boardState'

let manager: DragDropManager
vi.mock('./Column', () => ({
  Column: () => {
    manager = useDragDropManager()!
    return null
  },
}))

test('a card let go before its last step is drawn still lands under the pointer', () => {
  const columns = columnsOf(
    [aDeal(), aDeal({ id: 2, stage: 'qualified' }), aDeal({ id: 3, stage: 'won', closed_on: '2026-12-26' })],
    '2026-12-26',
  )
  const onMove = vi.fn()
  show(<Board columns={columns} onMove={onMove} onAdd={() => {}} />)
  const source = { id: 1, manager: { dragOperation: { position: { current: { x: 0, y: 0 } } } } }
  const happens = (name: string, target?: number) =>
    manager.monitor.dispatch(name as 'dragover', { operation: { source, target: { id: target } } } as never)
  act(() => {
    happens('dragstart')
    happens('dragover', 2)
    happens('dragover', 3)
    happens('dragend')
  })
  expect(onMove).toHaveBeenCalledWith({ id: 1, stage: 'won', before_id: 3 })
})
