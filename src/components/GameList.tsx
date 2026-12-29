import { GAMES, type GameId } from '../games/registry';

/** Links to each game's page. */
export function GameList({ except }: { except?: GameId }) {
  return (
    <ul className="game-list">
      {GAMES.filter((game) => game.id !== except).map((game) => (
        <li key={game.id}>
          <a href={game.path}>
            <span className="game-name">
              {game.name} <span>{game.year}</span>
            </span>
            <span className="game-summary">{game.summary}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
