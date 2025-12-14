"use client";

import { useState, useEffect, useCallback } from "react";
import { useFirebaseUser } from "@/providers/firebase-user-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Loader2, RefreshCw, Shield, Users } from "lucide-react";

const ADMIN_EMAILS = ["y.w.moustafa123@gmail.com"];

interface User {
  id: string;
  email: string;
  name: string;
  plan: string;
  emailUsage: number;
}

export default function AdminPage() {
  const { user } = useFirebaseUser();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);

  const isAdmin = user?.email && ADMIN_EMAILS.includes(user.email);

  const fetchUsers = useCallback(async () => {
    if (!user?.email || !isAdmin) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/users?adminEmail=${encodeURIComponent(user.email)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setUsers(data.users || []);
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Failed" });
    } finally {
      setLoading(false);
    }
  }, [user?.email, isAdmin]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const updatePlan = async (userId: string, plan: string) => {
    if (!user?.email) return;
    setUpdating(userId);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminEmail: user.email, userId, plan }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage({ type: "success", text: `Updated to ${plan}` });
      fetchUsers();
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Failed" });
    } finally {
      setUpdating(null);
    }
  };

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Card><CardHeader><CardTitle className="flex gap-2"><Shield className="h-5 w-5 text-destructive" />Access Denied</CardTitle></CardHeader></Card>
      </div>
    );
  }

  return (
    <div className="container max-w-4xl py-8 px-4">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold flex items-center gap-2"><Shield className="h-8 w-8 text-primary" />Admin Panel</h1>
        <Button onClick={fetchUsers} variant="outline" disabled={loading}><RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />Refresh</Button>
      </div>

      {message && (
        <div className={`mb-4 p-4 rounded-lg text-sm ${message.type === "error" ? "bg-destructive/10 text-destructive" : "bg-green-500/10 text-green-600"}`}>
          {message.text}
        </div>
      )}

      <Card>
        <CardHeader><CardTitle className="flex gap-2"><Users className="h-5 w-5" />Users ({users.length})</CardTitle></CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
          ) : (
            <div className="space-y-3">
              {users.map((u) => (
                <div key={u.id} className="flex items-center justify-between p-4 rounded-lg border">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium truncate">{u.name}</p>
                    <p className="text-sm text-muted-foreground truncate">{u.email}</p>
                    <p className="text-xs text-muted-foreground">Emails: {u.emailUsage}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={u.plan === "UNLIMITED" ? "default" : u.plan === "PRO" ? "secondary" : "outline"}>{u.plan}</Badge>
                    <Select value={u.plan} onValueChange={(v) => updatePlan(u.id, v)} disabled={updating === u.id}>
                      <SelectTrigger className="w-32">{updating === u.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <SelectValue />}</SelectTrigger>
                      <SelectContent>
                        <SelectItem value="FREE">FREE</SelectItem>
                        <SelectItem value="PRO">PRO</SelectItem>
                        <SelectItem value="UNLIMITED">UNLIMITED</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
