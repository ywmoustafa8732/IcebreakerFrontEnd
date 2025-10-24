"use client";

import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Candidate = {
  id: string;
  name: string;
  email: string;
  institution: string;
  status: "new" | "approved" | "sent";
};

type CandidateTableProps = {
  candidates: Candidate[];
  onSelect: (candidate: Candidate) => void;
};

const statusMap: Record<Candidate["status"], { label: string; variant: "secondary" | "outline" | "default" }> = {
  new: { label: "New", variant: "secondary" },
  approved: { label: "Approved", variant: "outline" },
  sent: { label: "Sent", variant: "default" }
};

export function CandidateTable({ candidates, onSelect }: CandidateTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Institution</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {candidates.map((candidate) => {
          const status = statusMap[candidate.status];

          return (
            <TableRow key={candidate.id} className="cursor-pointer" onClick={() => onSelect(candidate)}>
              <TableCell className="font-medium">{candidate.name}</TableCell>
              <TableCell>{candidate.email}</TableCell>
              <TableCell>{candidate.institution}</TableCell>
              <TableCell>
                <Badge variant={status.variant}>{status.label}</Badge>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
