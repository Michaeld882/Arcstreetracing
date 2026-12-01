import { Controls } from '@/components/Controls'
import { Garage } from '@/components/Garage'
import { Hud } from '@/components/Hud'
import { AboutScreen, HowToPlayScreen, SettingsScreen } from '@/components/InfoScreens'
import { MainMenu } from '@/components/MainMenu'
import { LoadingScreen, PauseMenu, ResultScreen } from '@/components/Overlays'
import { LevelSelect } from '@/components/LevelSelect'
import { Btn } from '@/components/ui'
import { levelById, nextLevelOf } from '@/game/data'
import { useGame } from '@/game/useGame'

export default function App() {
  const { canvasRef, stageRef, ...g } = useGame()
  const { screen, hud, result, save } = g
  const racing = screen === 'race' && !g.raceLoading
  const driving = hud?.phase === 'racing' || hud?.phase === 'countdown'
  const tiltActive = save.settings.steering === 'tilt' && g.gyroStatus === 'active'

  return (
    <div ref={stageRef} className="fixed inset-0 overflow-hidden bg-[#0b1530]" onPointerDown={g.unlockAudio}>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none" />

      {screen === 'menu' && <MainMenu save={save} go={g.go} />}
      {screen === 'levels' && <LevelSelect save={save} go={g.go} selectTrack={g.selectTrack} start={g.startRace} />}
      {screen === 'garage' && (
        <Garage save={save} go={g.go} selectCar={g.selectCar} setColor={g.setColor} buyUpgrade={g.buyUpgrade} />
      )}
      {screen === 'settings' && <SettingsScreen
          settings={save.settings}
          update={g.updateSettings}
          go={g.go}
          gyroStatus={g.gyroStatus}
          enableTilt={g.enableTilt}
          calibrate={g.calibrate}
          getTilt={g.getTilt}
        />}
      {screen === 'howto' && <HowToPlayScreen go={g.go} />}
      {screen === 'about' && <AboutScreen go={g.go} />}

      {racing && hud && <Hud hud={hud} units={save.settings.units} tilt={tiltActive} onPause={g.pause} />}
      {racing && driving && hud && (
        <Controls setControl={g.setControl} showSteer={!tiltActive} nitroReady={hud.nitro > 0.05} boosting={hud.boosting} />
      )}
      {racing && hud?.phase === 'paused' && <PauseMenu onResume={g.resume} onRestart={g.restart} onMenu={g.toMenu} onCalibrate={tiltActive ? g.calibrate : null} />}
      {racing && result && (
        <ResultScreen
          result={result}
          units={save.settings.units}
          nextName={nextLevelOf(levelById(result.track))?.name ?? null}
          unlockedNext={g.unlockedNext !== null}
          onNext={g.nextLevel}
          onRestart={g.restart}
          onLevels={g.toLevels}
          onMenu={g.toMenu}
        />
      )}

      {g.raceLoading && (
        <LoadingScreen title={levelById(save.selectedTrack).name} progress={g.raceLoading.progress} label={g.raceLoading.label} />
      )}
      {screen === 'loading' && !g.error && <LoadingScreen progress={g.load.progress} label={g.load.label} />}

      {g.error && (
        <div className="safe-pad absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-[#0b1530] text-center">
          <h2 className="font-display text-2xl font-bold">The game could not start</h2>
          <p className="max-w-sm text-sm text-white/70">{g.error}</p>
          <Btn variant="primary" onClick={() => window.location.reload()}>
            Reload
          </Btn>
        </div>
      )}
    </div>
  )
}
