"use client";

import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";

const institutions = [
  "Massachusetts Institute of Technology",
  "Stanford University",
  "Harvard University",
  "University of Cambridge",
  "ETH Zürich"
];

type InstitutionSelectProps = {
  value: string | undefined;
  onChange: (institution: string) => void;
};

export function InstitutionSelect({ value, onChange }: InstitutionSelectProps) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder="Select institution" />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectLabel>Institutions</SelectLabel>
          {institutions.map((institution) => (
            <SelectItem value={institution} key={institution}>
              {institution}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
