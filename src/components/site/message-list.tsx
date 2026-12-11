import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";
import type { MessageNode, PublicMessage } from "@/server/services/messages";
import { Avatar } from "./avatar";
import { RichText } from "./rich-text";

function Author({ message }: { message: PublicMessage }) {
  return message.website ? (
    <a
      href={message.website}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className="text-sm font-medium hover:underline"
    >
      {message.nickname}
    </a>
  ) : (
    <span className="text-sm font-medium">{message.nickname}</span>
  );
}

function MessageItem({ message }: { message: MessageNode }) {
  return (
    <article id={`message-${message.id}`} className="screen-line-bottom px-4 py-4">
      <div className="flex items-start gap-3">
        <Avatar src={message.avatar} name={message.nickname} className="size-8 text-xs" />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Author message={message} />
            {message.isAdmin ? <Badge variant="secondary">博主</Badge> : null}
            <time
              dateTime={message.createdAt.toISOString()}
              className="font-mono text-xs text-muted-foreground"
            >
              {formatDateTime(message.createdAt)}
            </time>
          </div>

          <p className="mt-1.5 text-sm/relaxed whitespace-pre-wrap break-words">
            <RichText text={message.content} />
          </p>

          {message.replies.length > 0 ? (
            <div className="mt-3 space-y-3 border-l border-dashed border-line pl-3">
              {message.replies.map((reply) => (
                <div key={reply.id}>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <Author message={reply} />
                    {reply.isAdmin ? <Badge variant="secondary">博主</Badge> : null}
                    <time
                      dateTime={reply.createdAt.toISOString()}
                      className="font-mono text-xs text-muted-foreground"
                    >
                      {formatDateTime(reply.createdAt)}
                    </time>
                  </div>
                  <p className="mt-1 text-sm/relaxed whitespace-pre-wrap break-words">
                    <RichText text={reply.content} />
                  </p>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function MessageList({
  messages,
  emptyText = "还没有留言，来写第一条吧",
}: {
  messages: MessageNode[];
  emptyText?: string;
}) {
  if (messages.length === 0) {
    return <p className="px-4 py-12 text-center text-sm text-muted-foreground">{emptyText}</p>;
  }
  return (
    <div>
      {messages.map((message) => (
        <MessageItem key={message.id} message={message} />
      ))}
    </div>
  );
}
