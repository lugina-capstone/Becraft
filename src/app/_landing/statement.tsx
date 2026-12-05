import { cn } from "@/lib/utils";

import { CHIPS, STATEMENT, TONE_CLASS } from "./content";
import { LandingObject } from "./objects";

export function LandingStatement() {
  const words = STATEMENT.split(" ");
  return (
    <>
      <section className="say">
        <div className="wrap">
          <p>
            {words.map((word, i) => (
              <span key={i}>
                <span className="w">{word}</span>{" "}
              </span>
            ))}
          </p>
        </div>
      </section>
      <p className="cap">Satu tempat untuk seluruh perjalanan belajar</p>
      <div className="mq">
        <div className="mq-t">
          {[0, 1].map((copy) =>
            CHIPS.map((chip) => (
              <div
                key={`${copy}-${chip.title}`}
                className="chip"
                aria-hidden={copy === 1 || undefined}
              >
                <span className={cn(TONE_CLASS[chip.tone])}>
                  <LandingObject name={chip.object} />
                </span>
                <div>
                  {chip.title}
                  <small>{chip.note}</small>
                </div>
              </div>
            )),
          )}
        </div>
      </div>
    </>
  );
}
