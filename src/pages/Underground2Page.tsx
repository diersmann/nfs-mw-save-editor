import { GameList } from '../components/GameList';
import { Landing, WhereToFind } from '../components/Landing';
import { useEditor } from '../state/EditorContext';

export function Underground2Page() {
  const { loadDemo } = useEditor();
  return (
    <Landing
      title={'NFS Underground\u00a02 save editor'}
      intro="Change your cash, career stage and performance parts, then export a new copy. Free, for the PC version."
      aside={
        <section aria-labelledby="edit-h" className="launch-facts">
          <h2 id="edit-h">What you can change</h2>
          <dl>
            <div>
              <dt>Cash and driver name</dt>
              <dd>Set your bank to any amount up to 999,999,999, or rename your driver.</dd>
            </div>
            <div>
              <dt>Career stage</dt>
              <dd>Move to any stage from the prologue to the end of the career.</dd>
            </div>
            <div>
              <dt>Performance parts</dt>
              <dd>Set each category to stock, street, pro or extreme, with the parts the game would fit.</dd>
            </div>
            <div>
              <dt>Unique parts</dt>
              <dd>Fit or remove the unique upgrade in all nine performance categories.</dd>
            </div>
          </dl>
        </section>
      }
      onDemo={() => void loadDemo('underground-2')}
      help={
        <WhereToFind>
          Press Win + R and open %LOCALAPPDATA%\<wbr />NFS Underground 2. The save is in the folder named after your driver, and has the same name and no file extension.
        </WhereToFind>
      }
    >
      <div className="guide">
        <section aria-labelledby="how-h">
          <h2 id="how-h">How to edit your save</h2>
          <ol>
            <li>Close the game and make a backup of your save folder.</li>
            <li>Open the save file here, make your changes and export the new copy.</li>
            <li>Replace the file in the save folder. The file and its folder must both have the same name as your driver.</li>
          </ol>
        </section>

        <section aria-labelledby="questions-h">
          <h2 id="questions-h">Common questions</h2>
          <div className="questions">
            <div>
              <h3>Can I add or swap cars?</h3>
              <p>Not yet. You can see all five career slots and edit the cars you own.</p>
            </div>
            <div>
              <h3>Does changing the stage win the earlier races?</h3>
              <p>No. Only the current stage changes. Races, sponsors and magazine covers stay as they were.</p>
            </div>
            <div>
              <h3>Which versions work?</h3>
              <p>Saves from the PC version. Console saves use a different format and won’t open.</p>
            </div>
            <div>
              <h3>Is my save uploaded?</h3>
              <p>No. The editor runs in your browser and the file stays on your device. There is no account.</p>
            </div>
          </div>
        </section>

        <section aria-labelledby="more-h">
          <h2 id="more-h">Other games</h2>
          <GameList except="underground-2" />
        </section>

        <footer>
          <p>Unofficial fan project. Not affiliated with or endorsed by EA.</p>
          <p>
            Save format research by{' '}
            <a href="https://github.com/hackch/NFSU2-Savegame-Editor">hackch</a>
          </p>
        </footer>
      </div>
    </Landing>
  );
}
