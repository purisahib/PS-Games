import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import SplashScreen        from './screens/SplashScreen'
import LoginScreen         from './screens/LoginScreen'
import DashboardScreen     from './screens/DashboardScreen'
import LeaderboardScreen   from './screens/LeaderboardScreen'
import MahjongScreen       from './games/mahjong/MahjongScreen'
import ArrowPuzzleScreen   from './games/arrowpuzzle/ArrowPuzzleScreen'
import SudokuScreen        from './games/sudoku/SudokuScreen'
import BubbleShooterScreen from './games/bubbleshooter/BubbleShooterScreen'
import ScrewNutsScreen     from './games/screwnuts/ScrewNutsScreen'
import MusicController     from './components/MusicController'

export default function App() {
  return (
    <HashRouter>
      <MusicController />
      <Routes>
        <Route path="/"                     element={<Navigate to="/splash" replace />} />
        <Route path="/splash"               element={<SplashScreen />} />
        <Route path="/login"                element={<LoginScreen />} />
        <Route path="/dashboard"            element={<DashboardScreen />} />
        <Route path="/leaderboard"          element={<LeaderboardScreen />} />
        <Route path="/play/mahjong"         element={<MahjongScreen />} />
        <Route path="/play/arrowpuzzle"     element={<ArrowPuzzleScreen />} />
        <Route path="/play/sudoku/:variant" element={<SudokuScreen />} />
        <Route path="/play/bubbleshooter"   element={<BubbleShooterScreen />} />
        <Route path="/play/screwnuts"       element={<ScrewNutsScreen />} />
      </Routes>
    </HashRouter>
  )
}
