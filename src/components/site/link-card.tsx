import type { Link } from "@/server/db/schema";
import { Avatar } from "./avatar";

export function LinkCard({ link }: { link: Link }) {
  return (
    <a
      href={link.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-start gap-3 p-4 transition-colors hover:bg-accent-muted"
    >
      <Avatar src={link.avatar} name={link.name} className="size-9 text-sm" />
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-medium group-hover:underline">{link.name}</h3>
        {link.description ? (
          <p className="mt-1 line-clamp-2 text-sm/relaxed text-muted-foreground">
            {link.description}
          </p>
        ) : null}
      </div>
    </a>
  );
}
