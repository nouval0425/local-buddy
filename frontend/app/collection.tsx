import Image from "next/image";
import cards from "./cards.json";

export function Collection({ filter = "All" }: { filter?: string }) {
  return (
    <div className="collection">
      {Object.entries(cards).map(([id, card]) => {
        const category = id === "lawang-sewu" ? "Landmarks" : "Crafts";
        if (filter !== "All" && filter !== category) return null;
        return (
          <a className="collection-card" key={id} href={"/culture/" + id}>
            <div className="photo">
              <Image
                src={card.image}
                alt={card.alt}
                fill
                loading="eager"
                sizes="(max-width: 619px) 92vw, (min-width: 1280px) 568px, 46vw"
              />
            </div>
            <div>
              <h3>{card.title}</h3>
              <p>{card.location}</p>
            </div>
            <span className="material-symbols-outlined" aria-hidden>
              chevron_right
            </span>
          </a>
        );
      })}
    </div>
  );
}
