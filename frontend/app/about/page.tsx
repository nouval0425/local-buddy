import cards from "../cards.json";
export default function About() {
  return (
    <main className="grid gap-6 px-5 text-body-md">
      <h1 className="font-display text-display-lg-mobile">About Local-Buddy</h1>
      <p>
        This Central Java pilot connects two cultural stories with English and
        Indonesian conversation.
      </p>
      <section className="panel">
        <h2 className="text-title-lg">What can I scan?</h2>
        <p>
          Try the exterior of Lawang Sewu or a hand using a canting on cloth.
          Recognition can be wrong. It cannot tell where a photo was taken or
          where a textile came from.
        </p>
      </section>
      <h2 className="text-title-lg">Privacy</h2>
      <p>
        In live mode, Analyze Photo sends your selected image for temporary
        processing. Stopping a recording or reaching 15 seconds sends audio.
        Cancel discards it. Typed messages go to the translation service.
        Leaving Talk clears your conversation. Your browser may use an online
        voice for playback.
      </p>
      <h2 className="text-title-lg">Sources</h2>
      <p>
        Sample content, phrases and browser voices await local review. Talk uses
        the Stitch illustration. The other four illustrations are AI-generated
        stand-ins pending access to the originals.
      </p>
      {Object.values(cards).map((c) => (
        <a key={c.url} href={c.url} className="link">
          {c.source}
        </a>
      ))}
      <a className="action" href="/explore">
        Explore Central Java
      </a>
    </main>
  );
}
