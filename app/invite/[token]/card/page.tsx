import { notFound } from "next/navigation";
import { dbConnect } from "@/lib/mongodb";
import { findGuestByInviteToken } from "@/lib/inviteToken";
import InvitationPageClient from "@/components/invitation/InvitationPageClient";

interface InviteCardPageProps {
  params: Promise<{
    token: string;
  }>;
}

export default async function InviteCardPage({
  params,
}: InviteCardPageProps) {
  const { token } = await params;

  if (token === "preview") {
    return (
      <InvitationPageClient
        guest={{
          name: "",
          token: "preview",
          partySize: 2,
          rsvpStatus: "invited",
          englishGreeting: "None",
          sinhalaGreeting: "None",
          englishName: "",
          sinhalaName: "",
        }}
      />
    );
  }

  await dbConnect();

  const guest = await findGuestByInviteToken(token).lean();

  if (!guest) {
    notFound();
  }

  return (
    <InvitationPageClient
      guest={{
        name: guest.name,
        token: guest.token,
        partySize: guest.partySize,
        rsvpStatus: guest.rsvpStatus,
        englishGreeting: guest.englishGreeting || "None",
        sinhalaGreeting: guest.sinhalaGreeting || "None",
        englishName: guest.englishName || "",
        sinhalaName: (guest.sinhalaName || "").replace(/^සහ\s+([^\s]+)/, 'සහ$1'),
      }}
    />
  );
}