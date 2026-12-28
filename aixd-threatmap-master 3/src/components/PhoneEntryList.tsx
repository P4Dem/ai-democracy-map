"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Row } from "@tanstack/react-table";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "lucide-react";
import { ExpandedRow } from "@/components/ExpandedRow";
import { TypeBadge } from "@/components/TypeBadge";
import { Button } from "@/components/ui/button";
import { getPillarColor } from "@/lib/pillars";
import type { AspectMap, BenefitTaxonomy, HarmTaxonomy, Item, ItemType } from "@/lib/types";

const BATCH_SIZE = 10;

const TYPE_OPTIONS: { type: ItemType; label: string }[] = [
  { type: "threat-solution", label: "Threat + mitigation" },
  { type: "threat", label: "Threat" },
  { type: "independent-opportunity", label: "Opportunity" },
];

type PhoneEntryListProps = {
  // All entries, for the topic counts
  items: Item[];
  // Entries that match the current search and filters, in table order
  rows: Row<Item>[];
  aspects: AspectMap;
  harmTaxonomy: HarmTaxonomy;
  benefitTaxonomy: BenefitTaxonomy;
  isFiltered: boolean;
  // Aspect codes currently filtered by
  activeAspects: string[];
  // Entries that match everything except the type filter, for the type counts
  rowsOfAnyType: Row<Item>[];
  activeTypes: string[];
  onSelectAspect: (code: string) => void;
  onSelectTypes: (types: ItemType[]) => void;
  onResetFilters: () => void;
  // Brings the top of this list below the sticky filter bar
  onScrollToTop: () => void;
  // Bottom edge of the sticky filter bar when it is stuck to the top
  stickyOffset: () => number;
  noResults: ReactNode;
};

const TopicList = ({
  items,
  aspects,
  onSelect,
  onShowAll,
}: {
  items: Item[];
  aspects: AspectMap;
  onSelect: (code: string) => void;
  onShowAll: () => void;
}) => {
  const pillars = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      for (const code of item.aspects) counts.set(code, (counts.get(code) ?? 0) + 1);
    }
    const byPillar = new Map<string, { code: string; name: string; count: number }[]>();
    Object.values(aspects)
      .sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }))
      .forEach(({ code, name, pillar }) => {
        const count = counts.get(code) ?? 0;
        if (count === 0) return;
        byPillar.set(pillar, [...(byPillar.get(pillar) ?? []), { code, name, count }]);
      });
    return [...byPillar];
  }, [items, aspects]);

  return (
    <div className="px-4 pt-4">
      <p className="text-[13px] leading-[1.45] text-muted-foreground">
        Pick a democracy aspect to see its entries. Most entries belong to more than one, so you
        will see some of them again.
      </p>
      {pillars.map(([pillar, topics]) => (
        <section key={pillar} className="pt-5">
          <h3 className="flex items-start gap-2 text-[11px] font-bold uppercase leading-snug tracking-[0.04em] text-muted-foreground">
            <span
              aria-hidden
              className="mt-[3px] size-2 shrink-0 rounded-full"
              style={{ background: getPillarColor(topics[0].code).dialogAccentBar }}
            />
            {pillar}
          </h3>
          <ul className="pt-1">
            {topics.map(({ code, name, count }) => (
              <li key={code} className="border-b last:border-b-0">
                <button
                  type="button"
                  onClick={() => onSelect(code)}
                  className="flex min-h-11 w-full items-center gap-2 py-2 text-left"
                >
                  <span className="min-w-0 flex-1 text-[14px] font-semibold leading-snug">{name}</span>
                  <span className="text-[13px] tabular-nums text-muted-foreground">{count}</span>
                  <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground/60" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <Button variant="outline" className="mt-5 h-11 w-full" onClick={onShowAll}>
        Show all {items.length} entries
      </Button>
    </div>
  );
};

// Unlike the aspects, every entry has exactly one type, so this splits a long
// topic without overlap. It sets the same filter as the bar's "Type of effect".
const TypeSwitch = ({
  rows,
  activeTypes,
  onSelect,
}: {
  rows: Row<Item>[];
  activeTypes: string[];
  onSelect: (types: ItemType[]) => void;
}) => {
  const options = TYPE_OPTIONS.map((option) => ({
    ...option,
    count: rows.filter((row) => row.original.type === option.type).length,
  })).filter(({ type, count }) => count > 0 || activeTypes.includes(type));
  if (options.length < 2 && activeTypes.length === 0) return null;

  const chip = (label: string, count: number, isActive: boolean, onClick: () => void) => (
    <button
      key={label}
      type="button"
      aria-pressed={isActive}
      onClick={onClick}
      className={`min-h-9 rounded-full border px-3 text-[12.5px] font-semibold ${
        isActive ? "border-foreground bg-foreground text-background" : "bg-card text-foreground"
      }`}
    >
      {label}{" "}
      <span className={`font-normal tabular-nums ${isActive ? "text-background/70" : "text-muted-foreground"}`}>
        {count}
      </span>
    </button>
  );

  return (
    <div role="group" aria-label="Type of effect" className="flex flex-wrap gap-1.5 pt-3">
      {chip("All", rows.length, activeTypes.length === 0, () => onSelect([]))}
      {options.map(({ type, label, count }) =>
        chip(label, count, activeTypes.includes(type), () => onSelect([type]))
      )}
    </div>
  );
};

const EntryItem = ({
  row,
  repeatsThreat,
  aspects,
  harmTaxonomy,
  benefitTaxonomy,
  onToggle,
}: {
  row: Row<Item>;
  // Same threat as the entry above, paired with another mitigation strategy
  repeatsThreat: boolean;
  aspects: AspectMap;
  harmTaxonomy: HarmTaxonomy;
  benefitTaxonomy: BenefitTaxonomy;
  onToggle: () => void;
}) => {
  const item = row.original;
  const isExpanded = row.getIsExpanded();
  const Chevron = isExpanded ? ChevronUp : ChevronDown;

  return (
    <li
      className={`border-b border-l-2 ${isExpanded ? "bg-p4d-ecru" : ""} ${
        repeatsThreat ? "border-l-p4d-brick" : "border-l-transparent"
      }`}
    >
      <button
        type="button"
        aria-expanded={isExpanded}
        onClick={onToggle}
        className="flex w-full items-start gap-3 px-4 py-3 text-left"
      >
        <span className="min-w-0 flex-1 space-y-1">
          {repeatsThreat && !isExpanded ? (
            <span className="block text-[11.5px] font-semibold leading-tight text-muted-foreground">
              Same threat, other mitigation
            </span>
          ) : (
            <TypeBadge type={item.type} />
          )}
          {/* The open panel below repeats both texts in full */}
          {!isExpanded && (
            <>
              <span className="line-clamp-2 text-[14px] leading-[1.4] [overflow-wrap:anywhere]">
                {repeatsThreat ? item.solution : item.description}
              </span>
              {item.solution && !repeatsThreat && (
                <span className="line-clamp-1 text-[12.5px] leading-[1.4] text-muted-foreground [overflow-wrap:anywhere]">
                  <span className="font-semibold">Mitigation:</span> {item.solution}
                </span>
              )}
            </>
          )}
        </span>
        <Chevron aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground/60" />
      </button>
      {isExpanded && (
        <>
          <ExpandedRow
            item={item}
            aspects={aspects}
            harmTaxonomy={harmTaxonomy}
            benefitTaxonomy={benefitTaxonomy}
          />
          <button
            type="button"
            onClick={onToggle}
            className="min-h-11 w-full px-4 pb-2 text-left text-[13px] font-semibold underline underline-offset-2"
          >
            Hide details
          </button>
        </>
      )}
    </li>
  );
};

// Phone version of the table. Eight columns can't be read at that width, and
// all entries in one list would be far too long to scroll. So it starts with
// the democracy aspects as topics; picking one sets the regular aspect filter
// (URL and back button work) and lists its entries as short rows that open on
// tap. A search or any other filter goes straight to the rows.
export const PhoneEntryList = ({
  items,
  rows,
  aspects,
  harmTaxonomy,
  benefitTaxonomy,
  isFiltered,
  activeAspects,
  rowsOfAnyType,
  activeTypes,
  onSelectAspect,
  onSelectTypes,
  onResetFilters,
  onScrollToTop,
  stickyOffset,
  noResults,
}: PhoneEntryListProps) => {
  const [showAll, setShowAll] = useState(false);
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
  const listRef = useRef<HTMLUListElement>(null);

  // `rows` only gets a new identity when the search, filters or data change
  const rowKey = useMemo(() => rows.map((r) => r.id).join(), [rows]);
  useEffect(() => setVisibleCount(BATCH_SIZE), [rowKey]);

  // Showing or leaving "all entries" changes no filter, so it has to scroll itself
  const wasShowingAll = useRef(showAll);
  useEffect(() => {
    if (wasShowingAll.current === showAll) return;
    wasShowingAll.current = showAll;
    if (!isFiltered) onScrollToTop();
  }, [showAll, isFiltered, onScrollToTop]);

  if (!isFiltered && !showAll) {
    return (
      <TopicList
        items={items}
        aspects={aspects}
        onSelect={onSelectAspect}
        onShowAll={() => setShowAll(true)}
      />
    );
  }

  const toggle = (row: Row<Item>, index: number) => {
    row.toggleExpanded();
    // Closing a long entry from its end would leave the reader somewhere further
    // down the list, so bring its top back into view.
    requestAnimationFrame(() => {
      const el = listRef.current?.children[index];
      if (!el) return;
      const hidden = el.getBoundingClientRect().top - stickyOffset();
      if (hidden < 0) window.scrollBy({ top: hidden, behavior: "instant" });
    });
  };

  const heading = !isFiltered
    ? "All entries"
    : activeAspects.length === 1
      ? (aspects[activeAspects[0]]?.name ?? activeAspects[0])
      : "Matching entries";
  const remaining = rows.length - visibleCount;

  return (
    <div>
      <div className="border-b px-4 pb-3 pt-1">
        <button
          type="button"
          onClick={() => {
            setShowAll(false);
            if (isFiltered) onResetFilters();
          }}
          className="-ml-1 flex min-h-11 items-center gap-1 text-[13px] font-semibold text-muted-foreground"
        >
          <ChevronLeft aria-hidden className="size-4" />
          All topics
        </button>
        <h3 className="text-[17px] font-bold leading-snug">
          {heading}{" "}
          <span className="font-medium tabular-nums text-muted-foreground">({rows.length})</span>
        </h3>
        <TypeSwitch rows={rowsOfAnyType} activeTypes={activeTypes} onSelect={onSelectTypes} />
      </div>

      {rows.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-center">{noResults}</div>
      ) : (
        <ul ref={listRef}>
          {rows.slice(0, visibleCount).map((row, i) => (
            <EntryItem
              key={row.id}
              row={row}
              repeatsThreat={
                !!row.original.solution &&
                rows[i - 1]?.original.description === row.original.description
              }
              aspects={aspects}
              harmTaxonomy={harmTaxonomy}
              benefitTaxonomy={benefitTaxonomy}
              onToggle={() => toggle(row, i)}
            />
          ))}
        </ul>
      )}

      {remaining > 0 && (
        <div className="px-4 pt-4">
          <Button
            variant="outline"
            className="h-11 w-full"
            onClick={() => setVisibleCount((n) => n + BATCH_SIZE)}
          >
            Show {Math.min(BATCH_SIZE, remaining)} more
            <span className="font-normal text-muted-foreground">
              ({visibleCount} of {rows.length} shown)
            </span>
          </Button>
        </div>
      )}
    </div>
  );
};
