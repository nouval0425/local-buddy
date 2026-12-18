import { cookies } from "next/headers";
import { Collection } from "./collection";
import { Welcome } from "./welcome";

export default async function Home() {
  const hasVisited =
    (await cookies()).get("localbuddy-welcome")?.value === "done";
  return hasVisited ? (
    <Guide />
  ) : (
    <Welcome>
      <Guide />
    </Welcome>
  );
}

function Guide() {
  return (
    <main>
      <section className="cover">
        <img
          src="/sewu-04.jpg"
          alt="The arched galleries of Lawang Sewu"
          fetchPriority="high"
          width="960"
          height="640"
        />
        <div className="cover-copy">
          <h1 tabIndex={-1}>
            Explore <em>Central Java</em>
          </h1>
          <p>
            Identify a landmark or craft from a photo, or translate a
            conversation between English and Indonesian.
          </p>
          <div className="cover-tools">
            <a href="/scan" className="action">
              <span aria-hidden className="material-symbols-outlined">
                photo_camera
              </span>
              Scan a photo
            </a>
            <a href="/talk" className="action">
              <span aria-hidden className="material-symbols-outlined">
                translate
              </span>
              Start talking
            </a>
          </div>
        </div>
        <a className="caption" href="/culture/lawang-sewu">
          <span aria-hidden className="material-symbols-outlined">
            location_on
          </span>
          Lawang Sewu, Semarang
        </a>
      </section>
      <section>
        <div className="collection-heading">
          <h2>Local stories</h2>
          <a href="/explore" className="link">
            View collection
            <span className="material-symbols-outlined" aria-hidden>
              arrow_forward
            </span>
          </a>
        </div>
        <Collection />
      </section>
    </main>
  );
}
