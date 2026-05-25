import Phaser from 'phaser'
import { GameScene } from './scenes/GameScene'

export interface LudoConfig {
  numPlayers: number
  numBots: number
}

export function createLudoGame(
  parent: HTMLElement,
  config: LudoConfig,
  onWin?: (winner: string) => void
): Phaser.Game {
  const game = new Phaser.Game({
    type: Phaser.WEBGL,
    parent,
    width: parent.clientWidth,
    height: parent.clientHeight,
    backgroundColor: '#0d0d1a',
    scene: [new GameScene()],
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    audio: { disableWebAudio: true },
  })

  game.scene.start('GameScene', { config, onWin })
  return game
}
