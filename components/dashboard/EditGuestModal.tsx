"use client";

import { FormEvent, useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Guest } from "./GuestListTable";

type EditGuestModalProps = {
  open: boolean;
  guest: Guest | null;
  onClose: () => void;
  onGuestUpdated?: () => Promise<void> | void;
  onSuccessMessage?: (message: string) => void;
  onErrorMessage?: (message: string) => void;
  existingCategories?: string[];
};

type UpdateGuestResponse = {
  success: boolean;
  message?: string;
};

export default function EditGuestModal({
  open,
  guest,
  onClose,
  onGuestUpdated,
  onSuccessMessage,
  onErrorMessage,
  existingCategories = [],
}: EditGuestModalProps) {
  const [form, setForm] = useState({
    name: "",
    partySize: 1,
    side: "bride" as "bride" | "groom" | "both" | "abroad",
    englishGreeting: "None",
    sinhalaGreeting: "None",
    englishTitle1: "",
    englishName1: "",
    showSecondName: false,
    englishTitle2: "",
    englishName2: "",
    sinhalaName1: "",
    sinhalaTitle1: "",
    showSecondSinhalaName: false,
    sinhalaName2: "",
    sinhalaTitle2: "",
    category: "Uncategorized",
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [oldLink, setOldLink] = useState("");
  const [previousTokens, setPreviousTokens] = useState<string[]>([]);
  const [linkError, setLinkError] = useState("");
  const [savingLink, setSavingLink] = useState(false);

  useEffect(() => {
    if (open && guest) {
      let title1 = "";
      let name1 = "";
      let showSecond = false;
      let title2 = "";
      let name2 = "";

      if (guest.englishName) {
        let englishNameStr = guest.englishName.replace(/Mr\s*&\s*Mrs/gi, 'Mr_AND_Mrs');
        const parts = englishNameStr.split("&").map((s) => s.trim().replace(/Mr_AND_Mrs/g, 'Mr & Mrs'));
        if (parts.length > 0 && parts[0]) {
          const p1 = parts[0];
          const match1 = p1.match(/^(Mr & Mrs|Mr\.?|Mrs\.?|Miss|Ms\.?)\s+(.*)/i);
          if (match1) {
            const rawTitle = match1[1];
            if (/^mr & mrs$/i.test(rawTitle)) {
              title1 = "Mr & Mrs";
            } else if (/^mr\.?$/i.test(rawTitle)) {
              title1 = "Mr.";
            } else if (/^mrs\.?$/i.test(rawTitle)) {
              title1 = "Mrs.";
            } else if (/^miss$/i.test(rawTitle)) {
              title1 = "Miss";
            } else if (/^ms\.?$/i.test(rawTitle)) {
              title1 = "Ms.";
            } else {
              title1 = "";
            }
            name1 = match1[2].trim();
          } else {
            title1 = "";
            name1 = p1.trim();
          }
        }

        if (parts.length > 1 && parts[1]) {
          showSecond = true;
          const p2 = parts[1];
          if (p2.toLowerCase() === "family") {
            title2 = "Family";
          } else {
            const match2 = p2.match(/^(Mr & Mrs|Mr\.?|Mrs\.?|Miss|Ms\.?)\s+(.*)/i);
            if (match2) {
              const rawTitle = match2[1];
              if (/^mr & mrs$/i.test(rawTitle)) {
                title2 = "Mr & Mrs";
              } else if (/^mr\.?$/i.test(rawTitle)) {
                title2 = "Mr.";
              } else if (/^mrs\.?$/i.test(rawTitle)) {
                title2 = "Mrs.";
              } else if (/^miss$/i.test(rawTitle)) {
                title2 = "Miss";
              } else if (/^ms\.?$/i.test(rawTitle)) {
                title2 = "Ms.";
              } else {
                title2 = "";
              }
              name2 = match2[2].trim();
            } else {
              title2 = "";
              name2 = p2.trim();
            }
          }
        }
      }

      let sTitle1 = "";
      let sName1 = "";
      let sShowSecond = false;
      let sTitle2 = "";
      let sName2 = "";

      if (guest.sinhalaName) {
        let cleanSinhalaName = guest.sinhalaName.trim();
        // Heal previously corrupted names starting with "සහ " (e.g. "සහ න්" -> "සහන්")
        cleanSinhalaName = cleanSinhalaName.replace(/^සහ\s+([^\s]+)/, 'සහ$1');

        // Check if the entire name has a combined couple title at the end:
        // e.g. "සහන් මහතා සහ මහත්මිය", "සහන් මහත්මිය සහ මහතා", "සහන් සහ මහත්මිය"
        const coupleMatch = cleanSinhalaName.match(/^(.*?)\s+(මහතා සහ මහත්මිය|මහත්මිය සහ මහතා|සහ මහත්මිය)$/);
        if (coupleMatch) {
          sName1 = coupleMatch[1].trim();
          sTitle1 = coupleMatch[2] === "සහ මහත්මිය" ? "මහතා සහ මහත්මිය" : coupleMatch[2];
          sShowSecond = false;
        } else {
          // Otherwise split by the standalone conjunction word " සහ " (surrounded by whitespace)
          const parts = cleanSinhalaName.split(/\s+සහ\s+/).map((s) => s.trim());
          if (parts.length > 0 && parts[0]) {
            const p1 = parts[0];
            const titleMatch = p1.match(/(මහතා සහ මහත්මිය|මහත්මිය සහ මහතා|සහ මහත්මිය|මයා|මිය|මහත්මිය|මෙනවිය|මහතා|දෙපළ|යුවළ)$/);
            if (titleMatch) {
              sTitle1 = titleMatch[1] === "යුවළ" ? "දෙපළ" : (titleMatch[1] === "සහ මහත්මිය" ? "මහතා සහ මහත්මිය" : titleMatch[1]);
              sName1 = p1.slice(0, -titleMatch[1].length).trim();
            } else {
              sTitle1 = "";
              sName1 = p1.trim();
            }
          }
          
          if (parts.length > 1 && parts[1]) {
            const p2 = parts[1];
            if (p2 === "දෙපළ" || p2 === "යුවළ") {
              sShowSecond = true;
              sTitle2 = "දෙපළ";
            } else if (p2 === "මහත්මිය" || p2 === "සහ මහත්මිය" || p2 === "මහතා සහ මහත්මිය") {
              if (!sTitle1) {
                sTitle1 = "මහතා සහ මහත්මිය";
                sShowSecond = false;
              } else {
                sShowSecond = true;
                sTitle2 = "මහතා සහ මහත්මිය";
                sName2 = "";
              }
            } else if (p2 === "මහත්මිය සහ මහතා") {
              if (!sTitle1) {
                sTitle1 = "මහත්මිය සහ මහතා";
                sShowSecond = false;
              } else {
                sShowSecond = true;
                sTitle2 = "මහත්මිය සහ මහතා";
                sName2 = "";
              }
            } else {
              sShowSecond = true;
              const titleMatch = p2.match(/(මහතා සහ මහත්මිය|මහත්මිය සහ මහතා|සහ මහත්මිය|මයා|මිය|මහත්මිය|මෙනවිය|මහතා|දෙපළ|යුවළ)$/);
              if (titleMatch) {
                sTitle2 = titleMatch[1] === "යුවළ" ? "දෙපළ" : (titleMatch[1] === "සහ මහත්මිය" ? "මහතා සහ මහත්මිය" : titleMatch[1]);
                sName2 = p2.slice(0, -titleMatch[1].length).trim();
              } else {
                sTitle2 = "";
                sName2 = p2.trim();
              }
            }
          }
        }
      }

      setForm({
        name: guest.name,
        partySize: guest.partySize || 1,
        side: guest.side || "bride",
        englishGreeting: guest.englishGreeting || "None",
        sinhalaGreeting: guest.sinhalaGreeting || "None",
        englishTitle1: title1,
        englishName1: name1,
        showSecondName: showSecond,
        englishTitle2: title2,
        englishName2: name2,
        sinhalaName1: sName1,
        sinhalaTitle1: sTitle1,
        showSecondSinhalaName: sShowSecond,
        sinhalaName2: sName2,
        sinhalaTitle2: sTitle2,
        category: guest.category === "Uncategorized" ? "" : (guest.category || ""),
      });
      setPreviousTokens(guest.previousTokens || []);
      setOldLink("");
      setLinkError("");
    }
  }, [guest, open]);

  if (!open || !guest) return null;

  const savePreviousLink = async (body: { addPreviousLink?: string; removePreviousToken?: string }) => {
    setLinkError("");
    setSavingLink(true);
    try {
      const res = await fetch(`/api/guest/${guest._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to save the old link");
      }
      setPreviousTokens(data.guest?.previousTokens || []);
      setOldLink("");
      await onGuestUpdated?.();
    } catch (error) {
      setLinkError(error instanceof Error ? error.message : "Failed to save the old link");
    } finally {
      setSavingLink(false);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError("");
    setSubmitting(true);

    const name = form.name.trim();
    const partySize = Number(form.partySize);

    if (!name || !form.side || !partySize || partySize < 1) {
      setFormError("Please fill all fields correctly.");
      setSubmitting(false);
      return;
    }

    try {
      let constructedEnglishName = "";
      if (form.englishName1.trim()) {
        const title1 = form.englishTitle1 ? `${form.englishTitle1} ` : "";
        constructedEnglishName = `${title1}${form.englishName1.trim()}`.trim();
        if (form.showSecondName) {
          if (form.englishTitle2 === "Family") {
            constructedEnglishName += " & Family";
          } else if (form.englishName2.trim()) {
            const title2 = form.englishTitle2 ? `${form.englishTitle2} ` : "";
            const part2 = `${title2}${form.englishName2.trim()}`.trim();
            constructedEnglishName += ` & ${part2}`;
          }
        }
      }

      let constructedSinhalaName = "";
      if (form.sinhalaName1.trim()) {
        const title1 = form.sinhalaTitle1 ? ` ${form.sinhalaTitle1}` : "";
        constructedSinhalaName = `${form.sinhalaName1.trim()}${title1}`.trim();
        if (form.showSecondSinhalaName) {
          if (form.sinhalaTitle2 === "දෙපළ") {
            constructedSinhalaName += " සහ දෙපළ";
          } else if (form.sinhalaTitle2 === "මහතා සහ මහත්මිය" || form.sinhalaTitle2 === "සහ මහත්මිය") {
            constructedSinhalaName += form.sinhalaTitle1 === "මහතා" ? " සහ මහත්මිය" : " මහතා සහ මහත්මිය";
          } else if (form.sinhalaTitle2 === "මහත්මිය සහ මහතා") {
            constructedSinhalaName += form.sinhalaTitle1 === "මහත්මිය" ? " සහ මහතා" : " මහත්මිය සහ මහතා";
          } else if (form.sinhalaName2.trim()) {
            const title2 = form.sinhalaTitle2 ? ` ${form.sinhalaTitle2}` : "";
            const part2 = `${form.sinhalaName2.trim()}${title2}`.trim();
            constructedSinhalaName += ` සහ ${part2}`;
          } else if (form.sinhalaTitle2) {
            constructedSinhalaName += ` සහ ${form.sinhalaTitle2}`;
          }
        }
      }

      const rawCategory = form.category.trim() || "Uncategorized";
      const finalCategory = rawCategory.charAt(0).toUpperCase() + rawCategory.slice(1);

      const payload = {
        name,
        partySize,
        side: form.side,
        englishGreeting: form.englishGreeting,
        sinhalaGreeting: form.sinhalaGreeting,
        englishName: constructedEnglishName.replace(/([^\s])&/g, '$1 &').replace(/&([^\s])/g, '& $1'),
        sinhalaName: constructedSinhalaName.replace(/\s+/g, ' ').trim(),
        category: finalCategory,
      };

      const res = await fetch(`/api/guest/${guest._id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data: UpdateGuestResponse = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to update guest");
      }

      onSuccessMessage?.("Guest updated successfully.");
      await onGuestUpdated?.();
      onClose();
    } catch (error) {
      console.error(error);
      onErrorMessage?.("Failed to update guest.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/35 px-4">
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-[2rem] border border-[#eadfce] bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-[#b08d57]">
              Edit Guest
            </p>
            <h3 className="mt-2 text-2xl font-semibold text-[#2f2a24]">
              Update guest details
            </h3>
          </div>

          <Button type="button" variant="outline" onClick={onClose} className="cursor-pointer px-5 py-3 h-auto">
            Close
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="edit-name"
              className="mb-2 block text-sm font-medium text-[#5f5246]"
            >
              Reference Name (For dashboard)
            </label>
            <input
              id="edit-name"
              type="text"
              value={form.name}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder="Mr & Mrs Fernando"
              className="w-full rounded-2xl border border-[#e7d9c8] bg-[#fffdfa] px-4 py-3 text-sm text-[#2f2a24] outline-none transition focus:border-[#b08d57]"
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-[#5f5246]">
              English Display Name (Optional)
            </label>
            <div className="flex flex-col gap-3">
              <div className="flex gap-2 items-center">
                <select
                  value={form.englishTitle1}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, englishTitle1: e.target.value }))
                  }
                  className="cursor-pointer rounded-2xl border border-[#e7d9c8] bg-[#fffdfa] px-4 py-3 text-sm text-[#2f2a24] outline-none transition focus:border-[#b08d57] w-28"
                >
                  <option value="">None</option>
                  <option value="Mr.">Mr.</option>
                  <option value="Mrs.">Mrs.</option>
                  <option value="Mr & Mrs">Mr & Mrs</option>
                  <option value="Miss">Miss</option>
                  <option value="Ms.">Ms.</option>
                </select>
                <input
                  type="text"
                  value={form.englishName1}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, englishName1: e.target.value }))
                  }
                  placeholder="First Name"
                  className="flex-1 rounded-2xl border border-[#e7d9c8] bg-[#fffdfa] px-4 py-3 text-sm text-[#2f2a24] outline-none transition focus:border-[#b08d57]"
                />
              </div>

              {!form.showSecondName ? (
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({ ...prev, showSecondName: true }))
                  }
                  className="cursor-pointer text-sm text-[#b08d57] font-medium text-left hover:underline w-fit"
                >
                  + Add another name
                </button>
              ) : (
                <div className="flex gap-2 items-center">
                  <select
                    value={form.englishTitle2}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, englishTitle2: e.target.value }))
                    }
                    className="cursor-pointer rounded-2xl border border-[#e7d9c8] bg-[#fffdfa] px-4 py-3 text-sm text-[#2f2a24] outline-none transition focus:border-[#b08d57] w-28"
                  >
                    <option value="">None</option>
                    <option value="Mr.">Mr.</option>
                    <option value="Mrs.">Mrs.</option>
                    <option value="Miss">Miss</option>
                    <option value="Ms.">Ms.</option>
                    <option value="Family">Family</option>
                  </select>
                  {form.englishTitle2 !== "Family" && (
                    <input
                      type="text"
                      value={form.englishName2}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, englishName2: e.target.value }))
                      }
                      placeholder="Second Name"
                      className="flex-1 rounded-2xl border border-[#e7d9c8] bg-[#fffdfa] px-4 py-3 text-sm text-[#2f2a24] outline-none transition focus:border-[#b08d57]"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        showSecondName: false,
                        englishName2: "",
                        englishTitle2: "",
                      }))
                    }
                    className="cursor-pointer text-sm text-red-500 hover:underline px-2"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-[#5f5246]">
              Sinhala Display Name (Optional)
            </label>
            <div className="flex flex-col gap-3">
              <div className="flex gap-2 items-center">
                <input
                  type="text"
                  value={form.sinhalaName1}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, sinhalaName1: e.target.value }))
                  }
                  placeholder="First Name"
                  className="flex-1 rounded-2xl border border-[#e7d9c8] bg-[#fffdfa] px-4 py-3 text-sm text-[#2f2a24] outline-none transition focus:border-[#b08d57]"
                />
                <select
                  value={form.sinhalaTitle1}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, sinhalaTitle1: e.target.value }))
                  }
                  className="cursor-pointer rounded-2xl border border-[#e7d9c8] bg-[#fffdfa] px-3 sm:px-4 py-3 text-xs sm:text-sm text-[#2f2a24] outline-none transition focus:border-[#b08d57] w-44 sm:w-48"
                >
                  <option value="">None</option>
                  <option value="මහතා">මහතා</option>
                  <option value="මයා">මයා</option>
                  <option value="මහත්මිය">මහත්මිය</option>
                  <option value="මෙනවිය">මෙනවිය</option>
                  <option value="මහතා සහ මහත්මිය">මහතා සහ මහත්මිය</option>
                  <option value="මහත්මිය සහ මහතා">මහත්මිය සහ මහතා</option>
                  <option value="දෙපළ">දෙපළ</option>
                </select>
              </div>

              {!form.showSecondSinhalaName ? (
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({ ...prev, showSecondSinhalaName: true }))
                  }
                  className="cursor-pointer text-sm text-[#b08d57] font-medium text-left hover:underline w-fit"
                >
                  + Add another name
                </button>
              ) : (
                <div className="flex gap-2 items-center">
                  <span className="text-[#5f5246] text-sm">සහ</span>
                  {form.sinhalaTitle2 !== "දෙපළ" &&
                    form.sinhalaTitle2 !== "මහතා සහ මහත්මිය" &&
                    form.sinhalaTitle2 !== "මහත්මිය සහ මහතා" &&
                    form.sinhalaTitle2 !== "සහ මහත්මිය" && (
                    <input
                      type="text"
                      value={form.sinhalaName2}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, sinhalaName2: e.target.value }))
                      }
                      placeholder="Second Name"
                      className="flex-1 rounded-2xl border border-[#e7d9c8] bg-[#fffdfa] px-4 py-3 text-sm text-[#2f2a24] outline-none transition focus:border-[#b08d57]"
                    />
                  )}
                  <select
                    value={form.sinhalaTitle2}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, sinhalaTitle2: e.target.value }))
                    }
                    className="cursor-pointer rounded-2xl border border-[#e7d9c8] bg-[#fffdfa] px-3 sm:px-4 py-3 text-xs sm:text-sm text-[#2f2a24] outline-none transition focus:border-[#b08d57] w-44 sm:w-48"
                  >
                    <option value="">None</option>
                    <option value="මහතා">මහතා</option>
                    <option value="මයා">මයා</option>
                    <option value="මහත්මිය">මහත්මිය</option>
                    <option value="මෙනවිය">මෙනවිය</option>
                    <option value="මහතා සහ මහත්මිය">මහතා සහ මහත්මිය</option>
                    <option value="මහත්මිය සහ මහතා">මහත්මිය සහ මහතා</option>
                    <option value="දෙපළ">දෙපළ</option>
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        showSecondSinhalaName: false,
                        sinhalaName2: "",
                        sinhalaTitle2: "",
                      }))
                    }
                    className="cursor-pointer text-sm text-red-500 hover:underline px-2"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="edit-category"
              className="mb-2 block text-sm font-medium text-[#5f5246]"
            >
              Category (e.g., Family, Friends)
            </label>
            <input
              id="edit-category"
              list="edit-category-options"
              type="text"
              autoComplete="off"
              value={form.category}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, category: e.target.value }))
              }
              placeholder={existingCategories.find(c => c !== "Uncategorized") || "e.g. Family, Friends"}
              className="w-full rounded-2xl border border-[#e7d9c8] bg-[#fffdfa] px-4 py-3 text-sm text-[#2f2a24] outline-none transition focus:border-[#b08d57]"
            />
            <datalist id="edit-category-options">
              {existingCategories.map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
          </div>

          <div>
            <label
              htmlFor="edit-side"
              className="mb-2 block text-sm font-medium text-[#5f5246]"
            >
              Guest side
            </label>
            <select
              id="edit-side"
              value={form.side}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  side: e.target.value as "bride" | "groom" | "both" | "abroad",
                }))
              }
              className="cursor-pointer w-full rounded-2xl border border-[#e7d9c8] bg-[#fffdfa] px-4 py-3 text-sm text-[#2f2a24] outline-none transition focus:border-[#b08d57]"
              required
            >
              <option value="bride">Bride Side</option>
              <option value="groom">Groom Side</option>
              <option value="both">Both Sides</option>
              <option value="abroad">Abroad</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="edit-partySize"
              className="mb-2 block text-sm font-medium text-[#5f5246]"
            >
              Party size
            </label>
            <input
              id="edit-partySize"
              type="number"
              min={1}
              value={form.partySize}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  partySize: Number(e.target.value) || 1,
                }))
              }
              className="w-full rounded-2xl border border-[#e7d9c8] bg-[#fffdfa] px-4 py-3 text-sm text-[#2f2a24] outline-none transition focus:border-[#b08d57]"
              required
            />
          </div>



          <div>
            <label
              htmlFor="edit-sinhalaGreeting"
              className="mb-2 block text-sm font-medium text-[#5f5246]"
            >
              Sinhala Greeting
            </label>
            <select
              id="edit-sinhalaGreeting"
              value={form.sinhalaGreeting}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  sinhalaGreeting: e.target.value,
                }))
              }
              className="cursor-pointer w-full rounded-2xl border border-[#e7d9c8] bg-[#fffdfa] px-4 py-3 text-sm text-[#2f2a24] outline-none transition focus:border-[#b08d57]"
              required
            >
              <option value="None">None</option>
              <option value="ඔබට">ඔබට</option>
              <option value="ඔබතුමාට">ඔබතුමාට</option>
              <option value="ඔබතුමියට">ඔබතුමියට</option>
              <option value="ඔබ දෙපලට">ඔබ දෙපලට</option>
              <option value="ඇතුළු පවුලේ සැමට">ඇතුළු පවුලේ සැමට</option>
            </select>
          </div>

          <div className="rounded-2xl border border-[#eadfce] bg-[#fffdfa] p-4">
            <p className="text-sm font-medium text-[#5f5246]">
              Old link you already sent
            </p>
            <p className="mt-1 text-xs leading-5 text-[#8a7a6a]">
              Paste the invitation link this guest already has. That old link will open this same invitation. The current link stays as it is.
            </p>
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={oldLink}
                onChange={(e) => setOldLink(e.target.value)}
                placeholder="https://.../invite/old-token"
                className="min-w-0 flex-1 rounded-2xl border border-[#e7d9c8] bg-white px-4 py-3 text-sm text-[#2f2a24] outline-none transition focus:border-[#b08d57]"
              />
              <Button
                type="button"
                disabled={savingLink || !oldLink.trim()}
                onClick={() => savePreviousLink({ addPreviousLink: oldLink })}
                className="cursor-pointer px-4 py-3 h-auto"
              >
                {savingLink ? "Saving..." : "Attach"}
              </Button>
            </div>
            {previousTokens.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {previousTokens.map((token) => (
                  <li key={token} className="flex items-center justify-between gap-3 text-xs text-[#5f5246]">
                    <span className="truncate">/invite/{token}</span>
                    <button
                      type="button"
                      disabled={savingLink}
                      onClick={() => savePreviousLink({ removePreviousToken: token })}
                      className="shrink-0 cursor-pointer text-red-600"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            {linkError ? <p className="mt-2 text-sm text-red-600">{linkError}</p> : null}
          </div>

          {formError ? (
            <p className="text-sm text-red-600">{formError}</p>
          ) : null}

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onClose} className="cursor-pointer px-5 py-3 h-auto">
              Cancel
            </Button>

            <Button type="submit" disabled={submitting} className="cursor-pointer px-5 py-3 h-auto">
              {submitting ? "Updating..." : "Update Guest"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
