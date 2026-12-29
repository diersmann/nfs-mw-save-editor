import { GameList } from '../components/GameList';
import { Landing } from '../components/Landing';

export function HomePage() {
  return (
    <Landing
      title="Save editor for classic NFS games"
      intro="Open a PC save and the editor works out which game it is from. Make your changes, check them, and export a new copy."
      aside={
        <nav aria-label="Games" className="launch-games">
          <GameList />
        </nav>
      }
      help={
        <p className="mt-7 text-sm leading-relaxed text-mute">
          Files stay on your device. Export downloads a copy. Pick a game to see where its saves are, or to try a demo.
        </p>
      }
    >
      <div className="guide">
        <footer>
          <p>Unofficial fan project. Not affiliated with or endorsed by EA.</p>
        </footer>
      </div>
    </Landing>
  );
}
