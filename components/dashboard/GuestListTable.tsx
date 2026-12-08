"use client";

import React, { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";

export type RsvpStatus = "default" | "invited" | "attending" | "declined";

export type Guest = {
  _id: string;
  name: string;
  token: string;
  previousTokens?: string[];
  partySize?: number;
  side?: "bride" | "groom" | "both" | "abroad";
  rsvpStatus?: RsvpStatus;
  englishGreeting?: string;
  sinhalaGreeting?: string;
  englishName?: string;
  sinhalaName?: string;
  category?: string;
  liquorCount?: number;
  beerCount?: number;
};

type GuestListTableProps = {
  guests: Guest[];
  loading?: boolean;
  onAddGuest: () => void;
  onDeleteGuest: (guestId: string) => Promise<void> | void;
  onDeleteMultipleGuests?: (guestIds: string[]) => Promise<void> | void;
  onRenameCategory?: (oldCategory: string, newCategory: string) => Promise<void> | void;
  onUpdateStatus: (
    guestId: string,
    status: RsvpStatus
  ) => Promise<void> | void;
  onUpdateMultipleStatuses?: (
    guestIds: string[],
    status: RsvpStatus
  ) => Promise<void> | void;
  onEditGuest: (guest: Guest) => void;
  onEditDrinks: (guest: Guest) => void;
  onErrorMessage?: (message: string) => void;
};

export default function GuestListTable({
  guests,
  loading = false,
  onAddGuest,
  onDeleteGuest,
  onDeleteMultipleGuests,
  onRenameCategory,
  onUpdateStatus,
  onUpdateMultipleStatuses,
  onEditGuest,
  onEditDrinks,
  onErrorMessage,
}: GuestListTableProps) {
  const [search, setSearch] = useState("");
  const [sideFilter, setSideFilter] = useState<"all" | "bride" | "groom" | "both" | "abroad">(
    "all"
  );
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | RsvpStatus>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [selectedGuests, setSelectedGuests] = useState<Set<string>>(new Set());
  const [isDeletingMultiple, setIsDeletingMultiple] = useState(false);
  const [isUpdatingMultiple, setIsUpdatingMultiple] = useState(false);

  const uniqueCategories = useMemo(() => {
    const categories = new Set<string>();
    guests.forEach((guest) => {
      if (guest.category && guest.category !== "Uncategorized") {
        categories.add(guest.category);
      }
    });
    return Array.from(categories).sort();
  }, [guests]);

  const filteredGuests = useMemo(() => {
    const q = search.trim().toLowerCase();

    return guests.filter((guest) => {
      const matchesSide =
        sideFilter === "all" ? true : guest.side === sideFilter;

      const matchesCategory =
        categoryFilter === "all"
          ? true
          : categoryFilter === "Uncategorized"
          ? !guest.category || guest.category === "Uncategorized"
          : guest.category === categoryFilter;

      const guestStatus: RsvpStatus = guest.rsvpStatus || "default";
      const matchesStatus =
        statusFilter === "all" ? true : guestStatus === statusFilter;

      const matchesSearch =
        !q ||
        guest.name?.toLowerCase().includes(q) ||
        guest.token?.toLowerCase().includes(q) ||
        guest.side?.toLowerCase().includes(q) ||
        guest.category?.toLowerCase().includes(q);

      return matchesSide && matchesCategory && matchesStatus && matchesSearch;
    });
  }, [guests, search, sideFilter, categoryFilter, statusFilter]);

  const groupedGuests = useMemo(() => {
    const groups: Record<string, Guest[]> = {};
    filteredGuests.forEach((guest) => {
      const cat = guest.category || "Uncategorized";
      if (!groups[cat]) {
        groups[cat] = [];
      }
      groups[cat].push(guest);
    });
    return groups;
  }, [filteredGuests]);

  const getInviteLink = (token: string) => {
    if (typeof window !== "undefined") {
      return `${window.location.origin}/invite/${token}`;
    }

    return `/invite/${token}`;
  };

  const copyInviteLink = async (token: string, guestId: string) => {
    try {
      const link = getInviteLink(token);
      await navigator.clipboard.writeText(link);
      setCopiedId(guestId);
      setTimeout(() => setCopiedId(null), 1800);
    } catch (error) {
      console.error(error);
      onErrorMessage?.("Failed to copy invitation link.");
    }
  };

  const handleDelete = async (guestId: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this guest?"
    );
    if (!confirmed) return;

    try {
      setDeletingId(guestId);
      await onDeleteGuest(guestId);
      
      if (selectedGuests.has(guestId)) {
        const newSet = new Set(selectedGuests);
        newSet.delete(guestId);
        setSelectedGuests(newSet);
      }
    } catch (error) {
      console.error(error);
      onErrorMessage?.("Failed to delete guest.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      const allIds = filteredGuests.map((g) => g._id);
      setSelectedGuests(new Set(allIds));
    } else {
      setSelectedGuests(new Set());
    }
  };

  const handleSelectGuest = (guestId: string, checked: boolean) => {
    const newSet = new Set(selectedGuests);
    if (checked) {
      newSet.add(guestId);
    } else {
      newSet.delete(guestId);
    }
    setSelectedGuests(newSet);
  };

  const handleDeleteSelected = async () => {
    if (selectedGuests.size === 0) return;
    
    const confirmed = window.confirm(
      `Are you sure you want to delete ${selectedGuests.size} selected guest(s)?`
    );
    if (!confirmed) return;

    try {
      setIsDeletingMultiple(true);
      if (onDeleteMultipleGuests) {
         await onDeleteMultipleGuests(Array.from(selectedGuests));
      } else {
         // Fallback if not provided, delete one by one
         for (const id of Array.from(selectedGuests)) {
            await onDeleteGuest(id);
         }
      }
      setSelectedGuests(new Set());
    } catch (error) {
      console.error(error);
      onErrorMessage?.("Failed to delete selected guests.");
    } finally {
      setIsDeletingMultiple(false);
    }
  };

  const updateSelectedStatuses = async (status: RsvpStatus) => {
    if (selectedGuests.size === 0) return;

    const targetIds = Array.from(selectedGuests);
    try {
      setIsUpdatingMultiple(true);
      if (onUpdateMultipleStatuses) {
        await onUpdateMultipleStatuses(targetIds, status);
      } else {
        for (const id of targetIds) {
          await onUpdateStatus(id, status);
        }
      }
      setSelectedGuests(new Set());
    } catch (error) {
      console.error(error);
      onErrorMessage?.("Failed to update RSVP status for selected guests.");
    } finally {
      setIsUpdatingMultiple(false);
    }
  };

  const handleStatusChange = async (
    guestId: string,
    status: RsvpStatus
  ) => {
    if (selectedGuests.has(guestId) && selectedGuests.size > 1) {
      await updateSelectedStatuses(status);
      return;
    }

    try {
      setUpdatingId(guestId);
      await onUpdateStatus(guestId, status);
    } catch (error) {
      console.error(error);
      onErrorMessage?.("Failed to update RSVP status.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="rounded-[1.75rem] border border-[#eadfce] bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant={sideFilter === "all" ? "default" : "outline"}
            onClick={() => setSideFilter("all")}
            className="cursor-pointer px-5 py-3 h-auto text-sm"
          >
            All
          </Button>

          <Button
            type="button"
            variant={sideFilter === "bride" ? "default" : "outline"}
            onClick={() => setSideFilter("bride")}
            className="cursor-pointer px-5 py-3 h-auto text-sm"
          >
            Bride Side
          </Button>

          <Button
            type="button"
            variant={sideFilter === "groom" ? "default" : "outline"}
            onClick={() => setSideFilter("groom")}
            className="cursor-pointer px-5 py-3 h-auto text-sm"
          >
            Groom Side
          </Button>

          <Button
            type="button"
            variant={sideFilter === "both" ? "default" : "outline"}
            onClick={() => setSideFilter("both")}
            className="cursor-pointer px-5 py-3 h-auto text-sm"
          >
            Both Sides
          </Button>

          <Button
            type="button"
            variant={sideFilter === "abroad" ? "default" : "outline"}
            onClick={() => setSideFilter("abroad")}
            className="cursor-pointer px-5 py-3 h-auto text-sm"
          >
            Abroad
          </Button>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="cursor-pointer rounded-full border border-[#e7d9c8] bg-[#fffdfa] px-5 py-3 text-sm text-[#2f2a24] outline-none transition focus:border-[#b08d57]"
          >
            <option value="all">All Categories</option>
            {uniqueCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
            <option value="Uncategorized">Uncategorized</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "all" | RsvpStatus)}
            aria-label="Filter guests by RSVP status"
            className="cursor-pointer rounded-full border border-[#e7d9c8] bg-[#fffdfa] px-5 py-3 text-sm text-[#2f2a24] outline-none transition focus:border-[#b08d57]"
          >
            <option value="all">All RSVPs</option>
            <option value="default">Default</option>
            <option value="invited">Invited</option>
            <option value="attending">Attending</option>
            <option value="declined">Declined</option>
          </select>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="text"
            placeholder="Search by name, token, or side"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full max-w-sm rounded-full border border-[#e7d9c8] bg-[#fffdfa] px-4 py-3 text-sm text-[#2f2a24] outline-none transition focus:border-[#b08d57]"
          />

          {selectedGuests.size > 0 && (
            <>
              <select
                value=""
                onChange={(e) => {
                  const val = e.target.value as RsvpStatus | "";
                  if (val) {
                    void updateSelectedStatuses(val);
                  }
                }}
                disabled={isUpdatingMultiple || isDeletingMultiple}
                aria-label="Update RSVP status for selected guests"
                className="cursor-pointer rounded-full border border-[#e7d9c8] bg-[#fffdfa] px-4 py-3 text-sm text-[#2f2a24] outline-none transition focus:border-[#b08d57] disabled:opacity-50"
              >
                <option value="" disabled>
                  {isUpdatingMultiple
                    ? "Updating..."
                    : `Set RSVP (${selectedGuests.size})`}
                </option>
                <option value="default">Default</option>
                <option value="invited">Invited</option>
                <option value="attending">Attending</option>
                <option value="declined">Declined</option>
              </select>

              <Button
                type="button"
                variant="destructive"
                onClick={handleDeleteSelected}
                disabled={isDeletingMultiple || isUpdatingMultiple}
                className="cursor-pointer px-6 py-3 h-auto text-base"
              >
                {isDeletingMultiple ? "Deleting..." : `Delete Selected (${selectedGuests.size})`}
              </Button>
            </>
          )}

          <Button type="button" onClick={onAddGuest} className="cursor-pointer px-6 py-3 h-auto text-base">
            Add Guest
          </Button>
        </div>
      </div>

      {/* Desktop Table View */}
      <div className="mt-6 hidden lg:block overflow-hidden rounded-[1.5rem] border border-[#efe3d4]">
        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse bg-white">
            <thead className="bg-white">
              <tr className="text-left border-b border-[#f1e7da]">
                <th className="px-4 py-4 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={filteredGuests.length > 0 && selectedGuests.size === filteredGuests.length}
                    onChange={handleSelectAll}
                    className="cursor-pointer w-4 h-4 rounded border-[#e7d9c8] text-[#b08d57] focus:ring-[#b08d57]"
                  />
                </th>
                <th className="px-4 py-4 text-sm font-bold text-[#77685a]">
                  Category
                </th>
                <th className="px-4 py-4 text-sm font-bold text-[#77685a]">
                  Name
                </th>
                <th className="px-4 py-4 text-sm font-bold text-[#77685a]">
                  Side
                </th>
                <th className="px-4 py-4 text-sm font-bold text-[#77685a]">
                  Count
                </th>
                <th className="px-4 py-4 text-sm font-bold text-[#77685a]">
                  Drinks
                </th>
                <th className="px-4 py-4 text-sm font-bold text-[#77685a]">
                  RSVP
                </th>
                <th className="px-4 py-4 text-sm font-bold text-[#77685a]">
                  Invitation Link
                </th>
                <th className="px-4 py-4 text-sm font-bold text-[#77685a]">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-10 text-center text-sm text-[#8a7a6a]"
                  >
                    Loading guests...
                  </td>
                </tr>
              ) : filteredGuests.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-10 text-center text-sm text-[#8a7a6a]"
                  >
                    No guests found.
                  </td>
                </tr>
              ) : (
                Object.entries(groupedGuests).map(([category, guestsInGroup]) => (
                  <React.Fragment key={category}>
                    {guestsInGroup.map((guest, index) => (
                      <tr
                        key={guest._id}
                        className="border-t border-[#f1e7da] align-top"
                      >
                        {index === 0 && (
                          <td
                            rowSpan={guestsInGroup.length}
                            className="px-4 py-4 text-sm font-semibold text-[#5f5246] border-r border-[#f1e7da] bg-white align-top group"
                          >
                            <div className="flex items-center gap-2">
                              <span>{category}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  const newName = window.prompt("Enter new category name:", category);
                                  if (newName && newName.trim() !== "" && newName.trim() !== category) {
                                    onRenameCategory?.(category, newName.trim());
                                  }
                                }}
                                className="opacity-0 group-hover:opacity-100 transition-opacity text-[#b08d57] hover:text-[#9a7847] cursor-pointer"
                                title="Rename category"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path></svg>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm(`Are you sure you want to delete the category "${category}" and ALL its ${guestsInGroup.length} guest(s)?`)) {
                                     if (onDeleteMultipleGuests) {
                                        onDeleteMultipleGuests(guestsInGroup.map(g => g._id));
                                     }
                                  }
                                }}
                                className="opacity-0 group-hover:opacity-100 transition-opacity text-red-400 hover:text-red-600 ml-1 cursor-pointer"
                                title="Delete category and all guests inside it"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                              </button>
                            </div>
                            <div className="mt-1 text-xs font-normal text-[#8a7a6a]">
                              {guestsInGroup.reduce((acc, g) => acc + (g.partySize ?? 1), 0)} guests
                            </div>
                          </td>
                        )}
                        <td className="px-4 py-4 w-10 text-center">
                          <input
                            type="checkbox"
                            checked={selectedGuests.has(guest._id)}
                            onChange={(e) => handleSelectGuest(guest._id, e.target.checked)}
                            className="cursor-pointer w-4 h-4 rounded border-[#e7d9c8] text-[#b08d57] focus:ring-[#b08d57]"
                          />
                        </td>
                        <td className="px-4 py-4 text-sm font-medium text-[#2f2a24]">
                      <div>{guest.name}</div>
                      {guest.sinhalaName && (
                        <div className="text-xs text-[#5f5246] font-normal mt-0.5">{guest.sinhalaName}</div>
                      )}
                    </td>

                    <td className="px-4 py-4 text-sm text-[#5f5246] capitalize">
                      {guest.side || "-"}
                    </td>

                    <td className="px-4 py-4 text-sm text-[#5f5246]">
                      {guest.partySize ?? 1}
                    </td>

                    <td className="px-4 py-4 text-sm text-[#5f5246]">
                      <div className="flex flex-col gap-0.5">
                        {guest.liquorCount ? <span>Liquor: {guest.liquorCount}</span> : null}
                        {guest.beerCount ? <span>Beer: {guest.beerCount}</span> : null}
                        {!guest.liquorCount && !guest.beerCount ? <span>-</span> : null}
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <select
                        value={guest.rsvpStatus || "default"}
                        onChange={(e) =>
                          handleStatusChange(
                            guest._id,
                            e.target.value as RsvpStatus
                          )
                        }
                        disabled={
                          updatingId === guest._id ||
                          (isUpdatingMultiple && selectedGuests.has(guest._id))
                        }
                        className={`cursor-pointer rounded-xl border bg-[#fffdfa] px-4 py-2 text-sm outline-none transition focus:border-[#b08d57] ${
                          guest.rsvpStatus === "attending"
                            ? "text-green-600 border-green-600 font-medium"
                            : guest.rsvpStatus === "declined"
                            ? "text-red-600 border-red-600 font-medium"
                            : guest.rsvpStatus === "invited"
                            ? "text-blue-600 border-blue-600 font-medium"
                            : "text-[#2f2a24] border-[#e7d9c8]"
                        }`}
                      >
                        <option value="default">Default</option>
                        <option value="invited">Invited</option>
                        <option value="attending">Attending</option>
                        <option value="declined">Declined</option>
                      </select>
                    </td>

                    <td className="px-4 py-4">
                      <div className="max-w-[260px]">
                        <p className="truncate text-sm text-[#5f5246]">
                          {getInviteLink(guest.token)}
                        </p>
                        {guest.previousTokens?.length ? (
                          <p className="mt-1 text-xs text-[#8a7a6a]">
                            {guest.previousTokens.length} old link
                            {guest.previousTokens.length === 1 ? "" : "s"} still work
                          </p>
                        ) : null}
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => copyInviteLink(guest.token, guest._id)}
                          className="cursor-pointer px-4 py-2 h-auto"
                        >
                          {copiedId === guest._id ? "Copied" : "Copy Link"}
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => window.open(`/invite/${guest.token}/card`, "_blank")}
                          className="cursor-pointer px-4 py-2 h-auto"
                        >
                          Preview
                        </Button>

                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => onEditDrinks(guest)}
                          className="cursor-pointer px-4 py-2 h-auto"
                        >
                          Drinks
                        </Button>

                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => onEditGuest(guest)}
                          className="cursor-pointer px-4 py-2 h-auto"
                        >
                          Edit
                        </Button>

                        <Button
                          type="button"
                          variant="destructive"
                          onClick={() => handleDelete(guest._id)}
                          disabled={deletingId === guest._id}
                          className="cursor-pointer px-4 py-2 h-auto"
                        >
                          {deletingId === guest._id ? "Deleting..." : "Delete"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                    ))}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Card View */}
      <div className="mt-6 flex flex-col gap-4 lg:hidden">
        {loading ? (
          <div className="rounded-[1.5rem] border border-[#efe3d4] bg-white px-4 py-10 text-center text-sm text-[#8a7a6a]">
            Loading guests...
          </div>
        ) : filteredGuests.length === 0 ? (
          <div className="rounded-[1.5rem] border border-[#efe3d4] bg-white px-4 py-10 text-center text-sm text-[#8a7a6a]">
            No guests found.
          </div>
        ) : (
          Object.entries(groupedGuests).map(([category, guestsInGroup]) => (
            <div key={category} className="flex flex-col gap-4">
              <h3 className="mt-2 flex items-center justify-between text-lg font-semibold text-[#5f5246]">
                <div className="flex items-center gap-2">
                  <span>{category}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const newName = window.prompt("Enter new category name:", category);
                      if (newName && newName.trim() !== "" && newName.trim() !== category) {
                        onRenameCategory?.(category, newName.trim());
                      }
                    }}
                    className="text-[#b08d57] hover:text-[#9a7847] cursor-pointer"
                    title="Rename category"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path></svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Are you sure you want to delete the category "${category}" and ALL its ${guestsInGroup.length} guest(s)?`)) {
                         if (onDeleteMultipleGuests) {
                            onDeleteMultipleGuests(guestsInGroup.map(g => g._id));
                         }
                      }
                    }}
                    className="text-red-400 hover:text-red-600 ml-1 cursor-pointer"
                    title="Delete category and all guests inside it"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                  </button>
                </div>
                <span className="text-sm font-normal text-[#8a7a6a]">
                  {guestsInGroup.reduce((acc, g) => acc + (g.partySize ?? 1), 0)} guests
                </span>
              </h3>
              {guestsInGroup.map((guest) => (
                <div
                  key={guest._id}
                  className="rounded-[1.5rem] border border-[#efe3d4] bg-white p-5 shadow-sm flex flex-col gap-4"
                >
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex gap-3">
                      <div className="pt-1">
                        <input
                          type="checkbox"
                          checked={selectedGuests.has(guest._id)}
                          onChange={(e) => handleSelectGuest(guest._id, e.target.checked)}
                          className="cursor-pointer w-5 h-5 rounded border-[#e7d9c8] text-[#b08d57] focus:ring-[#b08d57]"
                        />
                      </div>
                      <div>
                        <h4 className="font-medium text-[#2f2a24] text-lg">
                          {guest.name}
                        </h4>
                      {guest.sinhalaName && (
                        <p className="text-sm text-[#5f5246] mt-0.5 font-normal">{guest.sinhalaName}</p>
                      )}
                      <p className="text-sm text-[#5f5246] capitalize mt-0.5">
                        {guest.side === "abroad" ? "Abroad" : guest.side === "both" ? "Both Sides" : `${guest.side || "-"} Side`} • {guest.partySize ?? 1} Guests
                      </p>
                      {(guest.liquorCount || guest.beerCount) ? (
                        <p className="text-sm text-[#5f5246] mt-0.5">
                          {guest.liquorCount ? `Liquor: ${guest.liquorCount}` : ""} 
                          {guest.liquorCount && guest.beerCount ? " • " : ""}
                          {guest.beerCount ? `Beer: ${guest.beerCount}` : ""}
                        </p>
                      ) : null}
                    </div>
                    </div>
                    <select
                      value={guest.rsvpStatus || "default"}
                      onChange={(e) =>
                        handleStatusChange(
                          guest._id,
                          e.target.value as RsvpStatus
                        )
                      }
                      disabled={
                        updatingId === guest._id ||
                        (isUpdatingMultiple && selectedGuests.has(guest._id))
                      }
                      className={`cursor-pointer rounded-xl border bg-[#fffdfa] px-3 py-1.5 text-sm outline-none transition focus:border-[#b08d57] ${
                        guest.rsvpStatus === "attending"
                          ? "text-green-600 border-green-600 font-medium"
                          : guest.rsvpStatus === "declined"
                          ? "text-red-600 border-red-600 font-medium"
                          : guest.rsvpStatus === "invited"
                          ? "text-blue-600 border-blue-600 font-medium"
                          : "text-[#2f2a24] border-[#e7d9c8]"
                      }`}
                    >
                      <option value="default">Default</option>
                      <option value="invited">Invited</option>
                      <option value="attending">Attending</option>
                      <option value="declined">Declined</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-medium text-[#8a7a6a] uppercase tracking-wider">
                      Invite Link
                    </span>
                    <p className="truncate text-sm text-[#5f5246] bg-[#fcf7f0] p-2 rounded-lg border border-[#f1e7da]">
                      {getInviteLink(guest.token)}
                    </p>
                    {guest.previousTokens?.length ? (
                      <p className="text-xs text-[#8a7a6a]">
                        {guest.previousTokens.length} old link
                        {guest.previousTokens.length === 1 ? "" : "s"} still work
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-[#f1e7da]">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => copyInviteLink(guest.token, guest._id)}
                      className="cursor-pointer px-4 py-2 h-auto flex-1 text-sm"
                    >
                      {copiedId === guest._id ? "Copied" : "Copy"}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => window.open(`/invite/${guest.token}/card`, "_blank")}
                      className="cursor-pointer px-4 py-2 h-auto flex-1 text-sm"
                    >
                      Preview
                    </Button>

                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => onEditDrinks(guest)}
                      className="cursor-pointer px-4 py-2 h-auto flex-1 text-sm"
                    >
                      Drinks
                    </Button>

                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => onEditGuest(guest)}
                      className="cursor-pointer px-4 py-2 h-auto flex-1 text-sm"
                    >
                      Edit
                    </Button>

                    <Button
                      type="button"
                      variant="destructive"
                      onClick={() => handleDelete(guest._id)}
                      disabled={deletingId === guest._id}
                      className="cursor-pointer px-4 py-2 h-auto flex-1 text-sm"
                    >
                      {deletingId === guest._id ? "..." : "Delete"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ))
        )}
      </div>
    </div>
  );
}