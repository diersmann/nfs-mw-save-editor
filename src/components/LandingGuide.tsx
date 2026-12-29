/** What the editor does and how to use it, for people (and search engines) new to the page. */
export function LandingGuide() {
  return (
    <div className="guide">
      <section aria-labelledby="edit-h">
        <h2 id="edit-h">What you can change</h2>
        <dl>
          <div>
            <dt>Cash and alias</dt>
            <dd>Set your money to any amount up to 999,999,999, or change your driver name.</dd>
          </div>
          <div>
            <dt>Cars</dt>
            <dd>Add a car, swap one for another model, and set its parts. Or max out every car at once.</dd>
          </div>
          <div>
            <dt>Bounty and heat</dt>
            <dd>Edit each car’s bounty, heat level, impound strikes, escapes and busts.</dd>
          </div>
          <div>
            <dt>Junkman parts and markers</dt>
            <dd>Stock the backroom with Junkman parts, visual parts and Get Out of Jail Free markers.</dd>
          </div>
          <div>
            <dt>Blacklist</dt>
            <dd>Choose your current rival, from #15 to #1, and set your race wins and milestones for each of them.</dd>
          </div>
          <div>
            <dt>Every change, before you export</dt>
            <dd>See the old and new value of each edit, down to the byte if you want to check.</dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="how-h">
        <h2 id="how-h">How to edit your save</h2>
        <ol>
          <li>Close the game and make a backup of your save folder.</li>
          <li>Open the save file here. It is in Documents\<wbr />NFS Most Wanted, in the folder named after your alias.</li>
          <li>Make your changes and export the new copy.</li>
          <li>Replace the file in the save folder. The file and its folder must both have the same name as your alias.</li>
        </ol>
      </section>

      <section aria-labelledby="questions-h">
        <h2 id="questions-h">Common questions</h2>
        <div className="questions">
          <div>
            <h3>Can it fix a corrupted save?</h3>
            <p>
              Yes, if the cause is a wrong checksum, which happens when a save is edited without updating it. Open the save, then choose Repair and export. It can’t recover data that is missing or overwritten.
            </p>
          </div>
          <div>
            <h3>Can I edit an Underground 2 save?</h3>
            <p>
              Yes. Open it the same way and the editor for that game appears. You can change your cash, driver name, career stage, performance parts and unique parts.
            </p>
          </div>
          <div>
            <h3>Which versions work?</h3>
            <p>
              PC saves from Most Wanted v1.3 and Black Edition, and from Underground 2. Console saves and the 2012 Most Wanted use different files and won’t open.
            </p>
          </div>
          <div>
            <h3>Is my save uploaded?</h3>
            <p>No. The editor runs in your browser and the file stays on your device. There is no account.</p>
          </div>
        </div>
      </section>

      <footer>
        <p>Unofficial fan project. Not affiliated with or endorsed by EA or BMW.</p>
        <p>
          3D car by{' '}
          <a href="https://sketchfab.com/3d-models/bmw-m3-gtr-nfs-mw-d90658fa572a48d7b4fff084f354bbde">Q.SARDOR</a>,{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, <a href="/model-credits.txt">modified</a>
        </p>
        <p>
          Underground 2 save format research by{' '}
          <a href="https://github.com/hackch/NFSU2-Savegame-Editor">hackch</a>
        </p>
      </footer>
    </div>
  );
}
