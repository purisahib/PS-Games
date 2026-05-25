import Phaser from 'phaser'

const FACE_DOTS: Record<number, [number, number][]> = {
  1: [[0.5, 0.5]],
  2: [[0.25, 0.25], [0.75, 0.75]],
  3: [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]],
  4: [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]],
  5: [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]],
  6: [[0.25, 0.2], [0.75, 0.2], [0.25, 0.5], [0.75, 0.5], [0.25, 0.8], [0.75, 0.8]],
}

export class DiceDisplay extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Graphics
  private dots: Phaser.GameObjects.Graphics
  private size: number
  private _value: number = 1
  private rolling = false

  constructor(scene: Phaser.Scene, x: number, y: number, size = 60) {
    super(scene, x, y)
    this.size = size

    this.bg = scene.add.graphics()
    this.dots = scene.add.graphics()
    this.add([this.bg, this.dots])

    this.drawFace(1)
    scene.add.existing(this)

    this.setInteractive(
      new Phaser.Geom.Rectangle(-size / 2, -size / 2, size, size),
      Phaser.Geom.Rectangle.Contains
    )
  }

  get value() { return this._value }

  drawFace(n: number) {
    const s = this.size
    this.bg.clear()
    this.bg.fillStyle(0xffffff, 0.95)
    this.bg.fillRoundedRect(-s / 2, -s / 2, s, s, 8)
    this.bg.lineStyle(2, 0xa855f7)
    this.bg.strokeRoundedRect(-s / 2, -s / 2, s, s, 8)

    this.dots.clear()
    this.dots.fillStyle(0x1a1a2e)
    const dotR = s * 0.08
    for (const [fx, fy] of FACE_DOTS[n]) {
      this.dots.fillCircle(-s / 2 + fx * s, -s / 2 + fy * s, dotR)
    }
  }

  roll(): Promise<number> {
    if (this.rolling) return Promise.resolve(this._value)
    this.rolling = true
    return new Promise((resolve) => {
      let ticks = 0
      const maxTicks = 14
      const interval = this.scene.time.addEvent({
        delay: 60,
        repeat: maxTicks,
        callback: () => {
          const face = Phaser.Math.Between(1, 6)
          this.drawFace(face)
          ticks++
          if (ticks >= maxTicks) {
            this._value = face
            this.rolling = false
            resolve(face)
          }
        },
      })
      void interval
    })
  }
}
