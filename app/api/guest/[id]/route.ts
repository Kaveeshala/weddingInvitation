import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/mongodb";
import Guest from "@/models/Guest";
import { extractInviteToken } from "@/lib/inviteToken";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await dbConnect();

    const { id } = await params;
    const body = await req.json();
    const { rsvpStatus, name, partySize, side, englishGreeting, sinhalaGreeting, englishName, sinhalaName, category, liquorCount, beerCount, addPreviousLink, removePreviousToken } = body;

    const updateData: any = {};

    if (rsvpStatus !== undefined) {
      if (!["default", "invited", "attending", "declined"].includes(rsvpStatus)) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid RSVP status",
          },
          { status: 400 }
        );
      }
      updateData.rsvpStatus = rsvpStatus;
    }

    if (name !== undefined) updateData.name = name;
    if (partySize !== undefined) updateData.partySize = partySize;
    if (side !== undefined) updateData.side = side;
    if (englishGreeting !== undefined) updateData.englishGreeting = englishGreeting;
    if (sinhalaGreeting !== undefined) updateData.sinhalaGreeting = sinhalaGreeting;
    if (englishName !== undefined) updateData.englishName = englishName;
    if (sinhalaName !== undefined) updateData.sinhalaName = sinhalaName;
    if (category !== undefined) updateData.category = category;
    if (liquorCount !== undefined) updateData.liquorCount = liquorCount;
    if (beerCount !== undefined) updateData.beerCount = beerCount;

    const tokenOps: Record<string, unknown> = {};

    if (addPreviousLink !== undefined) {
      const previousToken = extractInviteToken(String(addPreviousLink));
      if (!previousToken) {
        return NextResponse.json(
          {
            success: false,
            message: "Paste a full old invitation link, or the token from the end of that link.",
          },
          { status: 400 }
        );
      }

      const currentGuest = await Guest.findById(id);
      if (!currentGuest) {
        return NextResponse.json(
          {
            success: false,
            message: "Guest not found",
          },
          { status: 404 }
        );
      }

      if (currentGuest.token === previousToken) {
        return NextResponse.json(
          {
            success: false,
            message: "That link is already this guest's current invitation link.",
          },
          { status: 400 }
        );
      }

      const owner = await Guest.findOne({
        _id: { $ne: id },
        $or: [{ token: previousToken }, { previousTokens: previousToken }],
      });

      if (owner) {
        return NextResponse.json(
          {
            success: false,
            message: `That link already belongs to ${owner.name}.`,
          },
          { status: 409 }
        );
      }

      tokenOps.$addToSet = { previousTokens: previousToken };
    }

    if (removePreviousToken !== undefined) {
      const previousToken = extractInviteToken(String(removePreviousToken));
      if (!previousToken) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid previous link.",
          },
          { status: 400 }
        );
      }
      tokenOps.$pull = { previousTokens: previousToken };
    }

    const updatedGuest = await Guest.findByIdAndUpdate(
      id,
      { ...tokenOps, $set: updateData },
      { new: true, runValidators: true }
    );

    if (!updatedGuest) {
      return NextResponse.json(
        {
          success: false,
          message: "Guest not found",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      guest: updatedGuest,
    });
  } catch (error) {
    console.error("PATCH guest error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to update guest",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await dbConnect();

    const { id } = await params;

    const deletedGuest = await Guest.findByIdAndDelete(id);

    if (!deletedGuest) {
      return NextResponse.json(
        {
          success: false,
          message: "Guest not found",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Guest deleted successfully",
    });
  } catch (error) {
    console.error("DELETE guest error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to delete guest",
      },
      { status: 500 }
    );
  }
}