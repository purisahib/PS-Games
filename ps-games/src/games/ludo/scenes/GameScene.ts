import Phaser from 'phaser'
import type { LudoConfig } from '../LudoGame'
import type { Player, Token, PlayerColor } from '../logic/LudoRules'
import {
  createPlayers, getValidMoves, advanceToken,
  getCaptureTargets, checkWin,
} from '../logic/LudoRules'
import { aiChooseToken } from '../logic/AIPlayer'
import { drawBoard, BOARD_SIZE } from '../objects/Board'
import { TokenSprite } from '../objects/Token'

type Phase = 'roll' | 'move' | 'bot' | 'win'

export interface LudoStateUpdate {
  currentColor: PlayerColor
  phase: Phase
  lastRoll: number
  players: Array<{
    color: PlayerColor
    isBot: boolean
    finished: boolean
    tokenPositions: number[]
  }>
  winner?: PlayerColor
}

export class GameScene extends Phaser.Scene {
  private cfg!: LudoConfig
  private players!: Player[]
  private tokenSprites!: Map<string, TokenSprite>
  private currentIdx = 0
  private phase: Phase = 'roll'
  private lastRoll = 0
  private onWin?: (winner: string) => void

  constructor() {
    super({ key: 'GameScene' })
  }

  init(data: { config: LudoConfig; onWin?: (winner: string) => void }) {
    this.cfg = data.config
    this.onWin = data.onWin
  }

  create() {
    const { width, height } = this.scale
    // Board is square, centered
    const boardSize = Math.min(width, height)
    const scale = boardSize / BOARD_SIZE
    const boardX = (width - boardSize) / 2
    const boardY = (height - boardSize) / 2

    const boardGraphics = this.add.graphics()
    drawBoard(boardGraphics)
    boardGraphics.setScale(scale)
    boardGraphics.setPosition(boardX, boardY)

    this.players = createPlayers(
      this.cfg.numPlayers - this.cfg.numBots,
      this.cfg.numPlayers
    )
    this.tokenSprites = new Map()

    for (const player of this.players) {
      for (const token of player.tokens) {
        const sprite = new TokenSprite(this, player.color, token.id)
        sprite.setPosition(
          boardX + sprite.x * scale,
          boardY + sprite.y * scale
        )
        sprite.setScale(scale)
        this.tokenSprites.set(`${player.color}-${token.id}`, sprite)
        sprite.on('pointerdown', () => this.onTokenTap(player.color, token.id))
      }
    }

    // Listen for React → Phaser events
    this.game.events.on('ludo:roll', this.onDiceTap, this)
    this.game.events.on('ludo:token-tap', (data: { color: PlayerColor; tokenId: number }) => {
      this.onTokenTap(data.color, data.tokenId)
    }, this)

    this.emitState()
    this.checkBotTurn()
  }

  private get currentPlayer(): Player {
    return this.players[this.currentIdx]
  }

  private emitState(winner?: PlayerColor) {
    const state: LudoStateUpdate = {
      currentColor: this.currentPlayer.color,
      phase: this.phase,
      lastRoll: this.lastRoll,
      players: this.players.map((p) => ({
        color: p.color,
        isBot: p.isBot,
        finished: p.finished,
        tokenPositions: p.tokens.map((t) => t.position),
      })),
      winner,
    }
    this.game.events.emit('ludo:state-update', state)
  }

  async onDiceTap() {
    if (this.phase !== 'roll') return
    this.phase = 'bot'
    this.emitState()

    // Animate a random roll via state updates
    const rolled = Phaser.Math.Between(1, 6)
    // Quick flash animation via rapid state updates
    for (let i = 0; i < 8; i++) {
      await this.delay(60)
      this.lastRoll = Phaser.Math.Between(1, 6)
      this.emitState()
    }
    this.lastRoll = rolled
    await this.delay(80)
    this.afterRoll(rolled)
  }

  afterRoll(rolled: number) {
    const p = this.currentPlayer
    const valid = getValidMoves(p, rolled)

    if (valid.length === 0) {
      this.emitState()
      this.time.delayedCall(900, () => this.endTurn(rolled))
      return
    }

    if (valid.length === 1) {
      this.doMove(p, valid[0], rolled)
      return
    }

    this.phase = 'move'
    for (const t of valid) {
      this.tokenSprites.get(`${p.color}-${t.id}`)?.setHighlight(true)
    }
    this.emitState()
  }

  onTokenTap(color: PlayerColor, tokenId: number) {
    if (this.phase !== 'move') return
    if (color !== this.currentPlayer.color) return

    const p = this.currentPlayer
    const valid = getValidMoves(p, this.lastRoll)
    const token = p.tokens.find((t) => t.id === tokenId)
    if (!token || !valid.some((t) => t.id === tokenId)) return

    for (const t of p.tokens) {
      this.tokenSprites.get(`${p.color}-${t.id}`)?.setHighlight(false)
    }
    this.doMove(p, token, this.lastRoll)
  }

  async doMove(player: Player, token: Token, rolled: number) {
    this.phase = 'bot'
    let newPos: number

    if (token.position === -1 && rolled === 6) {
      const starts: Record<PlayerColor, number> = { red: 0, blue: 13, yellow: 26, green: 39 }
      newPos = starts[player.color]
    } else {
      newPos = advanceToken(token, rolled, player.color)
    }

    token.position = newPos
    await this.tokenSprites.get(`${player.color}-${token.id}`)?.moveToPosition(newPos)
    this.emitState()

    if (newPos >= 0 && newPos < 52) {
      const captures = getCaptureTargets(newPos, player.color, this.players)
      for (const { token: ct, player: cp } of captures) {
        ct.position = -1
        await this.tokenSprites.get(`${cp.color}-${ct.id}`)?.moveToPosition(-1)
        await this.delay(400)
        this.emitState()
      }
    }

    if (newPos === 57 && checkWin(player)) {
      player.finished = true
      this.phase = 'win'
      this.emitState(player.color)
      this.time.delayedCall(800, () => {
        if (this.onWin) this.onWin(player.color)
      })
      return
    }

    this.endTurn(rolled)
  }

  endTurn(rolled: number) {
    if (rolled !== 6) {
      do {
        this.currentIdx = (this.currentIdx + 1) % this.players.length
      } while (this.players[this.currentIdx].finished)
    }
    this.phase = 'roll'
    this.emitState()
    this.checkBotTurn()
  }

  checkBotTurn() {
    if (this.currentPlayer.isBot) {
      this.phase = 'bot'
      this.emitState()
      this.time.delayedCall(900, () => this.doBotTurn())
    }
  }

  async doBotTurn() {
    const rolled = Phaser.Math.Between(1, 6)
    for (let i = 0; i < 6; i++) {
      await this.delay(70)
      this.lastRoll = Phaser.Math.Between(1, 6)
      this.emitState()
    }
    this.lastRoll = rolled
    await this.delay(80)

    const p = this.currentPlayer
    const chosen = aiChooseToken(p, rolled, this.players)
    if (!chosen) {
      await this.delay(500)
      this.endTurn(rolled)
      return
    }
    this.doMove(p, chosen, rolled)
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => this.time.delayedCall(ms, resolve))
  }

  shutdown() {
    this.game.events.off('ludo:roll', this.onDiceTap, this)
    this.game.events.off('ludo:token-tap', undefined, this)
  }
}
