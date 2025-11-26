"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useFirebaseUser } from "@/providers/firebase-user-provider";
import { useToast } from "@/hooks/use-toast";

const PLANS = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    emailLimit: 10,
    features: [
      "10 emails per month",
      "Basic email generation",
      "Resume parsing",
      "Gmail integration",
    ],
    priceId: "price_1SXqUL124PPhBMbEi5zdKhco",
    popular: false,
  },
  {
    name: "Pro",
    price: "$5",
    period: "per month",
    emailLimit: 200,
    features: [
      "200 emails per month",
      "Advanced email generation",
      "Priority support",
      "All Free features",
    ],
    priceId: "price_1SXqUw124PPhBMbEvCiRciCe",
    popular: true,
  },
  {
    name: "Unlimited",
    price: "$15",
    period: "per month",
    emailLimit: "Unlimited",
    features: [
      "Unlimited emails",
      "Advanced email generation",
      "Priority support",
      "All Pro features",
    ],
    priceId: "price_1SXqVM124PPhBMbES92HkVNE",
    popular: false,
  },
];

export default function PricingPage() {
  const router = useRouter();
  const { user } = useFirebaseUser();
  const { toast } = useToast();
  const [loadingPriceId, setLoadingPriceId] = useState<string | null>(null);

  const handleSubscribe = async (priceId: string, planName: string) => {
    if (!user) {
      toast({
        title: "Sign in required",
        description: "Please sign in to subscribe to a plan.",
        variant: "destructive",
      });
      router.push("/");
      return;
    }

    setLoadingPriceId(priceId);
    try {
      const response = await fetch("/api/stripe/create-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.uid,
          priceId,
          planName,
        }),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error || "Failed to create checkout session");
      }

      const { url } = await response.json();
      if (url) {
        window.location.href = url;
      }
    } catch (error) {
      console.error("Checkout error:", error);
      toast({
        title: "Checkout failed",
        description: error instanceof Error ? error.message : "Failed to start checkout. Please try again.",
        variant: "destructive",
      });
      setLoadingPriceId(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/40 py-16">
      <div className="mx-auto w-full max-w-7xl px-6">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold tracking-tight mb-4">Choose Your Plan</h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Select the plan that works best for your outreach needs. All plans include our core features.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-3">
          {PLANS.map((plan) => (
            <Card
              key={plan.name}
              className={`relative ${
                plan.popular
                  ? "border-primary shadow-lg scale-105"
                  : "border-border"
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                  <span className="bg-primary text-primary-foreground px-3 py-1 rounded-full text-sm font-semibold">
                    Most Popular
                  </span>
                </div>
              )}
              <CardHeader>
                <CardTitle className="text-2xl">{plan.name}</CardTitle>
                <CardDescription>
                  <div className="mt-4">
                    <span className="text-4xl font-bold">{plan.price}</span>
                    {plan.period !== "forever" && (
                      <span className="text-muted-foreground">/{plan.period}</span>
                    )}
                  </div>
                  <div className="mt-2 text-sm">
                    {typeof plan.emailLimit === "number"
                      ? `${plan.emailLimit} emails/month`
                      : `${plan.emailLimit} emails`}
                  </div>
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {plan.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                      <span className="text-sm">{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter>
                <Button
                  className="w-full"
                  variant={plan.popular ? "default" : "outline"}
                  onClick={() => handleSubscribe(plan.priceId, plan.name)}
                  disabled={loadingPriceId !== null}
                >
                  {loadingPriceId === plan.priceId ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Processing...
                    </>
                  ) : plan.name === "Free" ? (
                    "Current Plan"
                  ) : (
                    `Subscribe to ${plan.name}`
                  )}
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>

        <div className="mt-12 text-center text-sm text-muted-foreground">
          <p>All plans include a 14-day money-back guarantee.</p>
          <p className="mt-2">Cancel anytime from your account settings.</p>
        </div>
      </div>
    </div>
  );
}

