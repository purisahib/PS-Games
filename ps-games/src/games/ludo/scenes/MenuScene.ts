import Phaser from 'phaser'

export interface LudoConfig {
  numPlayers: number
  numBots: number
}

export class MenuScene extends Phaser.Scene {
  private onStart: (cfg: LudoConfig) => void

  constructor(onStart: (cfg: LudoConfig) => void) {
    super({ key: 'MenuScene' })
    this.onStart = onStart
  }

  create() {
    const { width, height } = this.scale

    this.add.text(width / 2, height * 0.15, 'LUDO', {
      fontSize: '42px',
      fontStyle: 'bold',
      color: '#a855f7',
    }).setOrigin(0.5)

    this.add.text(width / 2, height * 0.25, 'Select Mode', {
      fontSize: '18px',
      color: '#ffffff99',
    }).setOrigin(0.5)

    const modes: { label: string; cfg: LudoConfig }[] = [
      { label: '2 Players (Pass & Play)', cfg: { numPlayers: 2, numBots: 0 } },
      { label: 'vs 1 Bot', cfg: { numPlayers: 2, numBots: 1 } },
      { label: 'vs 3 Bots', cfg: { numPlayers: 4, numBots: 3 } },
      { label: '4 Players (Pass & Play)', cfg: { numPlayers: 4, numBots: 0 } },
    ]

    modes.forEach((m, i) => {
      const y = height * 0.4 + i * 70
      const btn = this.add.rectangle(width / 2, y, width * 0.7, 52, 0x1a1a30)
        .setStrokeStyle(1, 0xa855f7)
        .setInteractive({ useHandCursor: true })

      this.add.text(width / 2, y, m.label, {
        fontSize: '15px',
        color: '#fff',
        fontStyle: 'bold',
      }).setOrigin(0.5)

      btn.on('pointerdown', () => this.onStart(m.cfg))
      btn.on('pointerover', () => { btn.fillColor = 0x2a1a4a })
      btn.on('pointerout', () => { btn.fillColor = 0x1a1a30 })
    })
  }
}
