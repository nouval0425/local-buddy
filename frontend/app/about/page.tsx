import cards from "../cards.json";

export default function About() {
  return (
    <main className="reading">
      <h1>About Local-Buddy</h1>
      <p>
        This Central Java pilot connects two cultural stories with English and
        Indonesian conversation.
      </p>
      <section>
        <h2>What can I scan?</h2>
        <p>
          Try the exterior of Lawang Sewu or a hand using a canting on cloth.
          Recognition can be wrong. It cannot tell where a photo was taken or
          where a textile came from.
        </p>
      </section>
      <section>
        <h2>Privacy</h2>
        <p>
          In live mode, Analyze Photo sends your selected image for temporary
          processing. Stopping a recording or reaching 15 seconds sends audio.
          Cancel discards it. Typed messages go to the translation service.
          Leaving Talk clears your conversation. Your browser may use an online
          voice for playback.
        </p>
      </section>
      <section>
        <h2>Sources</h2>
        <p>Sample content, phrases and browser voices await local review.</p>
        {Object.values(cards).map((c) => (
          <div key={c.url}>
            <a href={c.url} className="link">
              {c.source}
            </a>
          </div>
        ))}
      </section>
      <section>
        <h2>Photography</h2>
        <p>Photos from Wikimedia Commons. Cropping varies by screen size.</p>
        <ul>
          <li>
            <a
              className="link"
              href="https://commons.wikimedia.org/wiki/File:Lawang_Sewu_Semarang_Indonesia_1.jpg"
            >
              Lawang Sewu Semarang Indonesia 1
            </a>
            {" by Philip Nalangan · "}
            <a
              className="link"
              href="https://creativecommons.org/licenses/by/4.0/"
            >
              CC BY 4.0
            </a>
          </li>
          <li>
            <a
              className="link"
              href="https://commons.wikimedia.org/wiki/File:Lawang_sewu.jpg"
            >
              Lawang sewu
            </a>
            {" by PL09Puryono · "}
            <a
              className="link"
              href="https://creativecommons.org/licenses/by-sa/3.0/"
            >
              CC BY-SA 3.0
            </a>
          </li>
          <li>
            <a
              className="link"
              href="https://commons.wikimedia.org/wiki/File:The_Batik_Art_%2827436265701%29.jpg"
            >
              The Batik Art
            </a>
            {" by Alessandro Pellegrini · "}
            <a
              className="link"
              href="https://creativecommons.org/licenses/by/2.0/"
            >
              CC BY 2.0
            </a>
          </li>
        </ul>
      </section>
      <a className="action" href="/explore">
        Explore Central Java
      </a>
    </main>
  );
}
