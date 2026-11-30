import { Hocuspocus } from "@hocuspocus/server";

export function createCollabServer(): Hocuspocus {
  return new Hocuspocus({
    quiet: true,
  });
}
