import Phaser from 'phaser'
import type { PlayerColor } from '../logic/LudoRules'
import { trackIndexToPixel, homeBasePixel, CELL } from './Board'

const TOKEN_COLORS: Record<PlayerColor, number> = {
  red: 0xe74c3c,
  blue: 0x3498db,
  yellow: 0xf1c40f,
  green: 0x2ecc71,
}

export class TokenSprite extends Phaser.GameObjects.Container {
  private circle: Phaser.GameObjects.Graphics
  private label: Phaser.GameObjects.Text
  readonly color: PlayerColor
  readonly tokenId: number
  tokenPosition: number = -1
  private highlighted = false

  constructor(scene: Phaser.Scene, color: PlayerColor, tokenId: number) {
    const pos = homeBasePixel(color, tokenId)
    super(scene, pos.x, pos.y)
    this.color = color
    this.tokenId = tokenId

    const r = CELL * 0.35
    this.circle = scene.add.graphics()
    this.drawCircle(r, false)

    this.label = scene.add.text(0, 0, String(tokenId + 1), {
      fontSize: '10px',
      color: '#fff',
      fontStyle: 'bold',
    }).setOrigin(0.5)

    this.add([this.circle, this.label])
    scene.add.existing(this)

    this.setInteractive(new Phaser.Geom.Circle(0, 0, r), Phaser.Geom.Circle.Contains)
    this.setSize(r * 2, r * 2)
  }

  private drawCircle(r: number, isHighlighted: boolean) {
    this.circle.clear()
    const col = TOKEN_COLORS[this.color]
    if (isHighlighted) {
      this.circle.fillStyle(0xffffff, 0.4)
      this.circle.fillCircle(0, 0, r + 4)
    }
    this.circle.fillStyle(col)
    this.circle.fillCircle(0, 0, r)
    this.circle.lineStyle(2, 0xffffff, 0.8)
    this.circle.strokeCircle(0, 0, r)
  }

  setHighlight(on: boolean) {
    if (this.highlighted === on) return
    this.highlighted = on
    this.drawCircle(CELL * 0.35, on)
    if (on) {
      this.scene.tweens.add({ targets: this, scaleX: 1.15, scaleY: 1.15, yoyo: true, repeat: -1, duration: 400 })
    } else {
      this.scene.tweens.killTweensOf(this)
      this.setScale(1)
    }
  }

  moveToPosition(position: number): Promise<void> {
    this.tokenPosition = position
    let dest: { x: number; y: number }

    if (position === -1) {
      dest = homeBasePixel(this.color, this.tokenId)
    } else {
      dest = trackIndexToPixel(position, this.color)
    }

    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: this,
        x: dest.x,
        y: dest.y,
        duration: 250,
        ease: 'Power2',
        onComplete: () => resolve(),
      })
    })
  }
}
