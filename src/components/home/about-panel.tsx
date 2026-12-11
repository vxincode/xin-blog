import { Greeting } from "./greeting";
import { InlineText } from "./inline-text";

/** About：手写问候语 + 几段自我介绍 */
export function AboutPanel({ intro }: { intro: string[] }) {
  return (
    <section
      data-slot="panel"
      id="hello"
      className="screen-line-top screen-line-bottom border-x screen-line-bottom-border screen-line-bottom-none"
    >
      <header data-slot="panel-header" className="screen-line-bottom px-4">
        <h2 className="sr-only">About</h2>
        <div className="relative inline-flex">
          <Greeting />
        </div>
      </header>

      <div data-slot="panel-body" className="p-4">
        <div className="typeset typeset-description [&_li]:ps-0.5 [&_ul]:ps-3.5">
          {intro.map((paragraph, index) => (
            <p key={index}>
              <InlineText text={paragraph} />
            </p>
          ))}
        </div>
      </div>

      <div className="screen-line-bottom h-px" />
      <div className="h-4" />
      <div className="screen-line-bottom h-px screen-line-bottom-border" />
    </section>
  );
}
