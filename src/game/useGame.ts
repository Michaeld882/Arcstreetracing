import { useCallback, useEffect, useRef, useState } from 'react'
import { isLevelUnlocked, levelById, MAX_UPGRADE, nextLevelOf, UPGRADE_COSTS } from './data'
import { Engine } from './engine'
import { bestTimesOf, loadSave, writeSave } from './save'
import type { ControlName } from './input'
import type { GyroStatus, HudState, RaceResult, SaveData, Settings, TrackId, UpgradeKey } from './types'

export type Screen = 'loading' | 'menu' | 'levels' | 'garage' | 'settings' | 'howto' | 'about' | 'race'

export interface LoadState {
  progress: number
  label: string
}

export function useGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const engineRef = useRef<Engine | null>(null)
  const [save, setSave] = useState<SaveData>(() => loadSave())
  const saveRef = useRef(save)
  useEffect(() => {
    saveRef.current = save
  }, [save])
  const [screen, setScreen] = useState<Screen>('loading')
  const screenRef = useRef<Screen>('loading')
  const [load, setLoad] = useState<LoadState>({ progress: 0, label: 'Starting engine' })
  const [raceLoading, setRaceLoading] = useState<LoadState | null>(null)
  const [hud, setHud] = useState<HudState | null>(null)
  const [result, setResult] = useState<RaceResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [unlockedNext, setUnlockedNext] = useState<TrackId | null>(null)
  const [gyroStatus, setGyroStatus] = useState<GyroStatus>('idle')

  const go = useCallback((next: Screen) => {
    const engine = engineRef.current
    const prev = screenRef.current
    screenRef.current = next
    setScreen(next)
    if (!engine) return
    if (next === 'garage') engine.showGarage()
    else if (prev === 'garage') engine.showMenu()
  }, [])

  // engine lifecycle
  useEffect(() => {
    const holder: { engine: Engine | null; observer: ResizeObserver | null } = { engine: null, observer: null }
    const timer = setTimeout(() => {
      const canvas = canvasRef.current
      const stage = stageRef.current
      if (!canvas || !stage) return
      const s = saveRef.current
      try {
        holder.engine = new Engine(
          canvas,
          {
            onHud: (h) => setHud(h),
            onGyro: (st) => setGyroStatus(st),
            onResult: (r) => {
              setResult(r)
              const nextLevel = nextLevelOf(levelById(r.track))
              const first = r.won && !saveRef.current.levels[r.track]
              setUnlockedNext(first && nextLevel ? nextLevel.id : null)
              setSave((prev) => {
                const next: SaveData = { ...prev, coins: prev.coins + r.coins, levels: { ...prev.levels } }
                if (r.won) {
                  const old = prev.levels[r.track]
                  next.levels[r.track] = {
                    time: old ? Math.min(old.time, r.time) : r.time,
                    score: old ? Math.max(old.score, r.score) : r.score,
                    stars: old ? Math.max(old.stars, r.stars) : r.stars,
                    coins: old ? Math.max(old.coins, r.usdcCoins) : r.usdcCoins,
                  }
                }
                return next
              })
            },
          },
          s.settings,
          { carId: s.selectedCar, color: s.colors[s.selectedCar], upgrades: s.upgrades[s.selectedCar] },
          bestTimesOf(s.levels),
        )
      } catch (e) {
        setError(e instanceof Error ? e.message : 'WebGL is not available on this device.')
        return
      }
      const engine = holder.engine
      engineRef.current = engine
      const fit = () => engine.resize(stage.clientWidth, stage.clientHeight)
      fit()
      holder.observer = new ResizeObserver(fit)
      holder.observer.observe(stage)
      engine
        .init((progress, label) => setLoad({ progress, label }))
        .then(() => {
          screenRef.current = 'menu'
          setScreen('menu')
        })
        .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Failed to load the game.'))
    }, 0)
    return () => {
      clearTimeout(timer)
      holder.observer?.disconnect()
      holder.engine?.dispose()
      engineRef.current = null
    }
  }, [])

  // persist and sync with engine
  useEffect(() => {
    writeSave(save)
    const engine = engineRef.current
    if (!engine) return
    engine.setSettings(save.settings)
    engine.setBestTimes(bestTimesOf(save.levels))
    engine.setLoadout({
      carId: save.selectedCar,
      color: save.colors[save.selectedCar],
      upgrades: save.upgrades[save.selectedCar],
    })
  }, [save])

  const unlockAudio = useCallback(() => engineRef.current?.audio.unlock(), [])

  const runRace = useCallback(async (track: TrackId) => {
    const engine = engineRef.current
    if (!engine) return
    if (!isLevelUnlocked(saveRef.current.levels, levelById(track).level)) return
    setSave((s) => (s.selectedTrack === track ? s : { ...s, selectedTrack: track }))
    setUnlockedNext(null)
    // must run inside the tap that started the race so iOS can show its motion prompt
    if (saveRef.current.settings.steering === 'tilt') void engine.enableTilt()
    setResult(null)
    setHud(null)
    screenRef.current = 'race'
    setScreen('race')
    setRaceLoading({ progress: 0, label: 'Loading track' })
    try {
      await engine.startRace(track, (progress, label) => setRaceLoading({ progress, label }))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load the track.')
    }
    setRaceLoading(null)
  }, [])

  const restart = useCallback(() => {
    setResult(null)
    engineRef.current?.restart()
  }, [])

  const enableTilt = useCallback(() => {
    void engineRef.current?.enableTilt()
  }, [])

  const calibrate = useCallback(() => {
    const engine = engineRef.current
    if (!engine) return
    const n = engine.calibrateTilt()
    if (n !== null) setSave((s) => ({ ...s, settings: { ...s.settings, tiltNeutral: n } }))
  }, [])

  const getTilt = useCallback(() => engineRef.current?.getTilt() ?? { angle: 0, steer: 0 }, [])

  const setControl = useCallback((name: ControlName, down: boolean) => {
    engineRef.current?.input.setButton(name, down)
  }, [])

  const pause = useCallback(() => engineRef.current?.pause(), [])
  const resume = useCallback(() => engineRef.current?.resume(), [])

  const toMenu = useCallback(() => {
    engineRef.current?.quitToMenu()
    setResult(null)
    setHud(null)
    screenRef.current = 'menu'
    setScreen('menu')
  }, [])

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSave((s) => ({ ...s, settings: { ...s.settings, ...patch } }))
  }, [])

  const selectTrack = useCallback((id: TrackId) => setSave((s) => ({ ...s, selectedTrack: id })), [])
  const selectCar = useCallback((id: SaveData['selectedCar']) => setSave((s) => ({ ...s, selectedCar: id })), [])
  const setColor = useCallback(
    (hex: string) => setSave((s) => ({ ...s, colors: { ...s.colors, [s.selectedCar]: hex } })),
    [],
  )

  const buyUpgrade = useCallback((key: UpgradeKey) => {
    setSave((s) => {
      const lvl = s.upgrades[s.selectedCar][key]
      const cost = UPGRADE_COSTS[lvl]
      if (lvl >= MAX_UPGRADE || cost === undefined || s.coins < cost) return s
      return {
        ...s,
        coins: s.coins - cost,
        upgrades: { ...s.upgrades, [s.selectedCar]: { ...s.upgrades[s.selectedCar], [key]: lvl + 1 } },
      }
    })
  }, [])

  return {
    canvasRef,
    stageRef,
    setControl,
    gyroStatus,
    enableTilt,
    calibrate,
    getTilt,
    startRace: (track: TrackId) => {
      void runRace(track)
    },
    nextLevel: () => {
      const cur = levelById(saveRef.current.selectedTrack)
      const next = nextLevelOf(cur)
      if (next) void runRace(next.id)
    },
    toLevels: () => {
      engineRef.current?.quitToMenu()
      setResult(null)
      setHud(null)
      screenRef.current = 'levels'
      setScreen('levels')
    },
    save,
    screen,
    load,
    raceLoading,
    hud,
    result,
    unlockedNext,
    error,
    go,
    unlockAudio,
    restart,
    pause,
    resume,
    toMenu,
    updateSettings,
    selectTrack,
    selectCar,
    setColor,
    buyUpgrade,
  }
}

export type Game = ReturnType<typeof useGame>
