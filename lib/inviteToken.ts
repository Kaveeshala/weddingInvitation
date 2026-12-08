import Guest from "@/models/Guest";

export function extractInviteToken(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const fromPath = trimmed.match(/\/invite\/([^/?#]+)/i);
  const raw = fromPath ? decodeURIComponent(fromPath[1]) : trimmed;

  if (!raw || raw === "preview" || raw === "card") return null;
  if (!/^[A-Za-z0-9_-]{8,80}$/.test(raw)) return null;

  return raw;
}

export function guestByInviteTokenQuery(token: string) {
  return {
    $or: [{ token }, { previousTokens: token }],
  };
}

export function findGuestByInviteToken(token: string) {
  return Guest.findOne(guestByInviteTokenQuery(token));
}
