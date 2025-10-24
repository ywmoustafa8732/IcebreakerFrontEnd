"use client";

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export type DraftCardProps = {
  id: string;
  subject: string;
  recipient: string;
  status: "pending" | "approved" | "sent";
  updatedAt: string;
  onApprove?: (id: string) => void;
  onSend?: (id: string) => void;
};

const statusCopy: Record<DraftCardProps["status"], string> = {
  pending: "Awaiting review",
  approved: "Ready to send",
  sent: "Delivered"
};

export function DraftCard({ id, subject, recipient, status, updatedAt, onApprove, onSend }: DraftCardProps) {
  const approveDisabled = status !== "pending";
  const sendDisabled = status !== "approved";

  return (
    <Card>
      <CardHeader>
        <CardTitle>{subject}</CardTitle>
        <CardDescription>{recipient}</CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        <p>Status: {statusCopy[status]}</p>
        <p>Last updated: {updatedAt}</p>
      </CardContent>
      <CardFooter className="flex gap-2">
        <Button variant="outline" disabled={approveDisabled} onClick={() => onApprove?.(id)}>
          Approve
        </Button>
        <Button disabled={sendDisabled} onClick={() => onSend?.(id)}>
          Send
        </Button>
      </CardFooter>
    </Card>
  );
}
