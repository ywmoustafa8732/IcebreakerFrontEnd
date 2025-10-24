"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";

export function NotificationPreferences() {
  const { toast } = useToast();
  const [approvals, setApprovals] = useState(true);
  const [sends, setSends] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 400));
      toast({ title: "Notification preferences updated" });
    } catch (error) {
      console.error(error);
      toast({ title: "Update failed", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Notifications</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <label className="flex items-center justify-between gap-4 text-sm">
          <span>Approvals required</span>
          <Switch checked={approvals} onCheckedChange={setApprovals} />
        </label>
        <label className="flex items-center justify-between gap-4 text-sm">
          <span>Email sent confirmations</span>
          <Switch checked={sends} onCheckedChange={setSends} />
        </label>
      </CardContent>
      <CardFooter className="justify-end">
        <Button onClick={handleSave} disabled={saving}>
          {saving ? "Saving…" : "Save preferences"}
        </Button>
      </CardFooter>
    </Card>
  );
}
