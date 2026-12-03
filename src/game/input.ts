export type ControlName = 'left' | 'right' | 'brake' | 'nitro'

/** Shared control state fed by on-screen buttons and the keyboard. */
export class Input {
  private buttons: Record<ControlName, boolean> = { left: false, right: false, brake: false, nitro: false }
  private keys: Record<ControlName, boolean> = { left: false, right: false, brake: false, nitro: false }
  onPauseKey: (() => void) | null = null
  /** Analog steering from the on-screen wheel, -1..1. Keyboard keys override it while pressed. */
  analog = 0

  get steer(): number {
    const digital = (this.right ? 1 : 0) - (this.left ? 1 : 0)
    return digital !== 0 ? digital : this.analog
  }
  get left(): boolean {
    return this.buttons.left || this.keys.left
  }
  get right(): boolean {
    return this.buttons.right || this.keys.right
  }
  get brake(): boolean {
    return this.buttons.brake || this.keys.brake
  }
  get nitro(): boolean {
    return this.buttons.nitro || this.keys.nitro
  }

  setButton(name: ControlName, down: boolean) {
    this.buttons[name] = down
  }

  releaseAll() {
    this.analog = 0
    for (const k of Object.keys(this.buttons) as ControlName[]) {
      this.buttons[k] = false
      this.keys[k] = false
    }
  }

  private mapKey(code: string): ControlName | null {
    switch (code) {
      case 'ArrowLeft':
      case 'KeyA':
        return 'left'
      case 'ArrowRight':
      case 'KeyD':
        return 'right'
      case 'ArrowDown':
      case 'KeyS':
        return 'brake'
      case 'Space':
      case 'ArrowUp':
      case 'KeyW':
      case 'ShiftLeft':
      case 'ShiftRight':
        return 'nitro'
      default:
        return null
    }
  }

  private handleDown = (e: KeyboardEvent) => {
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (!e.repeat) this.onPauseKey?.()
      return
    }
    const name = this.mapKey(e.code)
    if (name) {
      this.keys[name] = true
      e.preventDefault()
    }
  }

  private handleUp = (e: KeyboardEvent) => {
    const name = this.mapKey(e.code)
    if (name) {
      this.keys[name] = false
      e.preventDefault()
    }
  }

  private handleBlur = () => this.releaseAll()

  attach() {
    window.addEventListener('keydown', this.handleDown)
    window.addEventListener('keyup', this.handleUp)
    window.addEventListener('blur', this.handleBlur)
  }

  detach() {
    window.removeEventListener('keydown', this.handleDown)
    window.removeEventListener('keyup', this.handleUp)
    window.removeEventListener('blur', this.handleBlur)
  }
}
