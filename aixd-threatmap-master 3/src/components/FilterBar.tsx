"use client";

import { useMemo, useState, useEffect } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MultiSelect } from "@/components/MultiSelect";
import type { FilterState, Item, AspectMap, BenefitTaxonomy, HarmTaxonomy, ItemType } from "@/lib/types";

const TYPE_LABELS: Record<ItemType, string> = {
  "threat-solution": "Threat + Mitigation pairing",
  threat: "Threat",
  "independent-opportunity": "Independent opportunity",
};

type FilterBarProps = {
  items: Item[];
  aspects: AspectMap;
  harmTaxonomy: HarmTaxonomy;
  benefitTaxonomy: BenefitTaxonomy;
  filters: FilterState;
  setFilter: <K extends keyof FilterState>(key: K, value: FilterState[K]) => void;
  resetFilters: () => void;
  activeFilterCount: number;
  onExport: () => void;
  isSticky?: boolean;
};

export const FilterBar = ({
  items,
  aspects,
  harmTaxonomy,
  benefitTaxonomy,
  filters,
  setFilter,
  resetFilters,
  activeFilterCount,
  onExport,
  isSticky = false,
}: FilterBarProps) => {
  const [searchInput, setSearchInput] = useState(filters.search);
  // Phones only: the filter buttons take three rows there, and the bar is
  // sticky, so they stay folded away until asked for.
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setFilter("search", searchInput), 300);
    return () => clearTimeout(timer);
  }, [searchInput, setFilter]);

  useEffect(() => {
    setSearchInput(filters.search);
  }, [filters.search]);

  const aspectOptions = useMemo(() => {
    const sortedAspects = Object.values(aspects).sort((a, b) =>
      a.code.localeCompare(b.code, undefined, { numeric: true })
    );
    return sortedAspects.map((a) => ({
      value: a.code,
      label: `${a.code} ${a.name}`,
      group: a.pillar,
    }));
  }, [aspects]);

  const sourceOptions = useMemo(() => {
    const sources = [...new Set(items.map((i) => i.sourceShort))].sort();
    return sources.map((s) => ({ value: s, label: s }));
  }, [items]);

  const harmOptions = useMemo(
    () =>
      Object.entries(harmTaxonomy.codes)
        .sort((a, b) => a[1].order - b[1].order)
        .map(([code, e]) => ({ value: code, label: `${code} ${e.label}` })),
    [harmTaxonomy]
  );

  const benefitOptions = useMemo(
    () =>
      Object.entries(benefitTaxonomy.codes)
        .sort((a, b) => a[1].order - b[1].order)
        .map(([code, e]) => ({
          value: code,
          label: `${code} ${e.label ?? e.name}`,
        })),
    [benefitTaxonomy]
  );

  const pills = useMemo(() => {
    const result: { key: string; label: string; onRemove: () => void }[] = [];
    if (filters.search) {
      result.push({
        key: "search",
        label: `"${filters.search}"`,
        onRemove: () => { setSearchInput(""); setFilter("search", ""); },
      });
    }
    for (const t of filters.type) {
      result.push({
        key: `type:${t}`,
        label: `Impact type: ${TYPE_LABELS[t] ?? t}`,
        onRemove: () => setFilter("type", filters.type.filter((v) => v !== t) as FilterState["type"]),
      });
    }
    for (const code of filters.aspect) {
      result.push({
        key: `aspect:${code}`,
        label: `${code} ${aspects[code]?.name ?? code}`,
        onRemove: () => setFilter("aspect", filters.aspect.filter((v) => v !== code)),
      });
    }
    for (const s of filters.source) {
      result.push({
        key: `source:${s}`,
        label: `Source: ${s}`,
        onRemove: () => setFilter("source", filters.source.filter((v) => v !== s)),
      });
    }
    for (const c of filters.harm) {
      result.push({
        key: `harm:${c}`,
        label: `Harm: ${harmTaxonomy.codes[c]?.label ?? c}`,
        onRemove: () => setFilter("harm", filters.harm.filter((v) => v !== c)),
      });
    }
    for (const c of filters.benefit) {
      result.push({
        key: `benefit:${c}`,
        label: `Pro-dem activity: ${benefitTaxonomy.codes[c]?.label ?? benefitTaxonomy.codes[c]?.name ?? c}`,
        onRemove: () => setFilter("benefit", filters.benefit.filter((v) => v !== c)),
      });
    }
    return result;
  }, [filters, aspects, harmTaxonomy, benefitTaxonomy, setFilter]);

  return (
    <div
      data-filter-bar
      className={[
        "sticky top-0 z-10 mb-0 bg-card px-4 pb-3 pt-3 [transition:box-shadow_150ms_ease-out,border-radius_200ms_ease-out]",
        isSticky
          ? "border-b border-border/50 shadow-sm"
          : "rounded-t-xl ring-1 ring-foreground/10",
      ].join(" ")}
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-0 flex-1 md:w-72 md:flex-none">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search threats, mitigations..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            // 16px while typing: iOS zooms the page into smaller fields
            className="h-9 pl-9 text-[16px] text-ellipsis placeholder:text-[13.5px] md:placeholder:text-sm"
          />
        </div>

        <Button
          variant="outline"
          size="sm"
          className="h-9 gap-1 md:hidden"
          aria-expanded={showFilters}
          onClick={() => setShowFilters((v) => !v)}
        >
          Filters
          {activeFilterCount > 0 && (
            <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">
              {activeFilterCount}
            </Badge>
          )}
        </Button>

        {/* `contents` keeps the buttons in the row above, as if unwrapped */}
        <div className={showFilters ? "contents" : "hidden md:contents"}>
          {/* Phones: start on a new line, so the search field keeps its width */}
          <div aria-hidden className="basis-full md:hidden" />
          <MultiSelect
            label="Type of effect"
            options={[
              { value: "threat-solution", label: "Threat + Mitigation pairing" },
              { value: "threat", label: "Threat" },
              { value: "independent-opportunity", label: "Independent opportunity" },
            ]}
            selected={filters.type}
            onChange={(v) => setFilter("type", v as FilterState["type"])}
          />

          <MultiSelect
            label="Democracy aspects"
            options={aspectOptions}
            selected={filters.aspect}
            onChange={(v) => setFilter("aspect", v)}
          />

          <MultiSelect
            label="Harm mechanism"
            options={harmOptions}
            selected={filters.harm}
            onChange={(v) => setFilter("harm", v)}
          />

          <MultiSelect
            label="Pro-dem activity"
            options={benefitOptions}
            selected={filters.benefit}
            onChange={(v) => setFilter("benefit", v)}
          />

          {/* Source last – mirrors the table's final column */}
          <MultiSelect
            label="Source"
            options={sourceOptions}
            selected={filters.source}
            onChange={(v) => setFilter("source", v)}
          />

          {activeFilterCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-9 text-xs"
              onClick={resetFilters}
            >
              Clear all
              <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">
                {activeFilterCount}
              </Badge>
            </Button>
          )}

          <div className="ml-auto">
            <Button variant="outline" size="sm" className="h-9" onClick={onExport}>
              ↓ Export CSV
            </Button>
          </div>
        </div>
      </div>

      {pills.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-2">
          {pills.map((pill) => (
            <span
              key={pill.key}
              // The phone list has its own type switch, which already shows this
              className={`h-6 items-center gap-1.5 rounded-full bg-primary/8 px-3 text-xs text-foreground ${
                pill.key.startsWith("type:") ? "hidden md:inline-flex" : "inline-flex"
              }`}
            >
              {pill.label}
              <button
                type="button"
                onClick={pill.onRemove}
                className="flex size-3.5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground"
                aria-label="Remove filter"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};