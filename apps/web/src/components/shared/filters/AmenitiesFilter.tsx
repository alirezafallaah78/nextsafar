"use client";
import IconChipFilter from "./IconChipFilter";
import type { AmenitiesFilterProps } from "./types";

export default function AmenitiesFilter({ options, selected, onChange, columns = 2 }: AmenitiesFilterProps) {
  return (
    <IconChipFilter
      options={options.map((o) => ({ id: String(o.id), label: o.label, icon: o.icon, count: o.count }))}
      selected={selected}
      onChange={onChange}
      columns={columns}
    />
  );
}
