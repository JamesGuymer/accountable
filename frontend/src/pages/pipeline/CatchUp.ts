import { Plugin } from '@dnd-kit/abstract'
import type { DragDropManager } from '@dnd-kit/dom'

/**
 * Looks again at what is under the pointer each time the board has been redrawn. The library ignores a move made
 * during a redraw, so a card stayed a column behind if the pointer then stopped.
 * https://github.com/clauderic/dnd-kit/issues/2198
 */
export class CatchUp extends Plugin<DragDropManager> {
  constructor(manager: DragDropManager) {
    super(manager)
    // The library disables its observer during a redraw. The microtask keeps the effect from running on anything else.
    this.registerEffect(() => {
      if (!manager.collisionObserver.disabled) queueMicrotask(() => this.lookAgain())
    })
  }

  private lookAgain() {
    const { collisionObserver, dragOperation } = this.manager
    if (collisionObserver.collisions[0]?.id !== dragOperation.target?.id) collisionObserver.forceUpdate()
  }
}
