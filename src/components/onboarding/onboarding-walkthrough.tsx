"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useOnboarding } from "@/providers/onboarding-provider";
import { usePathname, useRouter } from "next/navigation";

type TourStep = {
  path: string;
  title: string;
  description: string;
  action?: string;
  actionPath?: string;
  selector?: string; // CSS selector for the element to highlight
  position?: "top" | "bottom" | "left" | "right" | "center"; // Position of tooltip relative to element
};

const tourSteps: TourStep[] = [
  {
    path: "/dashboard",
    title: "Welcome to IceBreaker! 👋",
    description: "This is your dashboard - your command center for managing outreach campaigns. Let's explore the key features together.",
    position: "center"
  },
  {
    path: "/dashboard",
    title: "Create Your First Campaign",
    description: "Click the 'New Run' button in the top right to start creating personalized outreach emails. Let's go there now!",
    action: "Go to New Run",
    actionPath: "/new",
    selector: 'a[href="/new"]',
    position: "bottom"
  },
  {
    path: "/new",
    title: "Step-by-Step Campaign Creation",
    description: "Follow these 4 steps: Upload Resume → Choose Audience → Review Email → Launch. Each step is designed to be simple and guided.",
    position: "center"
  },
  {
    path: "/drafts",
    title: "Review & Approve Your Drafts",
    description: "Here you can review AI-generated emails, make edits, and approve them before sending. Take your time to customize each message.",
    position: "center"
  },
  {
    path: "/settings",
    title: "Customize Your Experience",
    description: "Adjust theme, notifications, and settings to your preference. Try switching between light and dark modes!",
    position: "center"
  },
  {
    path: "/dashboard",
    title: "You're All Set! 🎉",
    description: "You now know the basics of IceBreaker. Start creating your first outreach campaign when you're ready!",
    position: "center"
  }
];

export function OnboardingWalkthrough() {
  const { hasCompletedOnboarding, completeOnboarding, isOnboarding, startOnboarding } = useOnboarding();
  const pathname = usePathname();
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [tourActive, setTourActive] = useState(false);
  const [elementBounds, setElementBounds] = useState<DOMRect | null>(null);

  // Update element bounds and handle highlighting
  useEffect(() => {
    if (tourActive && showModal) {
      const step = tourSteps[currentStep];
      if (step.selector) {
        const element = document.querySelector(step.selector);
        if (element) {
          const bounds = element.getBoundingClientRect();
          setElementBounds(bounds);
        } else {
          setElementBounds(null);
        }
      } else {
        setElementBounds(null);
      }
    }
  }, [tourActive, showModal, currentStep]);

  // Auto-start onboarding when user first logs in
  useEffect(() => {
    if (!hasCompletedOnboarding && isOnboarding && pathname === "/dashboard" && !tourActive) {
      const timer = setTimeout(() => {
        setShowModal(true);
        setCurrentStep(0);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [hasCompletedOnboarding, isOnboarding, pathname, tourActive]);

  // Handle window resize
  useEffect(() => {
    if (!tourActive || !showModal) return;

    const handleResize = () => {
      const step = tourSteps[currentStep];
      if (step.selector) {
        const element = document.querySelector(step.selector);
        if (element) {
          const bounds = element.getBoundingClientRect();
          setElementBounds(bounds);
        }
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [tourActive, showModal, currentStep]);

  const handleStartTour = () => {
    setShowModal(false);
    setTourActive(true);
    startOnboarding();
    
    // Show first real step
    setTimeout(() => {
      const nextStep = 1;
      const nextTourStep = tourSteps[nextStep];
      if (nextTourStep.path !== pathname) {
        router.push(nextTourStep.path);
        setTimeout(() => {
          setCurrentStep(nextStep);
          setShowModal(true);
        }, 600);
      } else {
        setCurrentStep(nextStep);
        setShowModal(true);
      }
    }, 300);
  };

  const handleNext = () => {
    const nextStep = currentStep + 1;
    if (nextStep >= tourSteps.length) {
      handleComplete();
      return;
    }

    const nextTourStep = tourSteps[nextStep];
    
    // Navigate if needed
    if (nextTourStep.path !== pathname) {
      setShowModal(false);
      setElementBounds(null);
      router.push(nextTourStep.path);
      setTimeout(() => {
        setCurrentStep(nextStep);
        setShowModal(true);
      }, 600);
    } else {
      setCurrentStep(nextStep);
    }
  };

  const handleAction = () => {
    const step = tourSteps[currentStep];
    if (step.actionPath) {
      setShowModal(false);
      setElementBounds(null);
      router.push(step.actionPath);
      setTimeout(() => {
        setCurrentStep(currentStep + 1);
        setShowModal(true);
      }, 600);
    } else {
      handleNext();
    }
  };

  const handleComplete = () => {
    setShowModal(false);
    setTourActive(false);
    setElementBounds(null);
    completeOnboarding();
  };

  const handleSkip = () => {
    setShowModal(false);
    setTourActive(false);
    setElementBounds(null);
    completeOnboarding();
  };

  // Welcome modal (first interaction)
  if (!tourActive && showModal && currentStep === 0) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-6">
        <Card className="w-full max-w-lg border-primary/30 bg-card shadow-2xl">
          <CardHeader className="space-y-4 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-2xl">
                👋
              </div>
              <CardTitle className="text-2xl text-primary">Welcome to IceBreaker!</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">
              Let's take a quick tour of your dashboard. This is your command center for managing outreach campaigns.
            </p>
            <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 space-y-2">
              <p className="text-sm font-medium">You'll learn:</p>
              <ul className="text-sm text-muted-foreground space-y-1 ml-4 list-disc">
                <li>How to create your first campaign</li>
                <li>How to review and approve drafts</li>
                <li>Where to customize settings</li>
              </ul>
            </div>
            <div className="flex gap-2 pt-2">
              <Button onClick={handleStartTour} className="flex-1">
                Start Tour
              </Button>
              <Button onClick={handleSkip} variant="outline">
                Maybe Later
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Tour modals (after starting)
  if (!tourActive || !showModal) {
    return null;
  }

  const step = tourSteps[currentStep];
  const isLastStep = currentStep === tourSteps.length - 1;

  // Calculate tooltip position with bounds checking
  let tooltipStyle: React.CSSProperties = {};
  let useAbsolutePosition = false;
  
  if (elementBounds && step.position && typeof window !== 'undefined') {
    const padding = 20;
    const modalWidth = 512; // max-w-lg = 32rem = 512px
    const modalHeight = 300; // estimated modal height
    const halfModal = modalWidth / 2;
    
    switch (step.position) {
      case "bottom":
        const bottomX = elementBounds.left + (elementBounds.width / 2);
        const spaceBelow = window.innerHeight - elementBounds.bottom - padding;
        if (spaceBelow >= modalHeight) {
          // Check if modal would overflow screen bounds
          const minX = padding + halfModal;
          const maxX = window.innerWidth - padding - halfModal;
          const clampedX = Math.max(minX, Math.min(maxX, bottomX));
          
          tooltipStyle = {
            top: `${elementBounds.bottom + padding}px`,
            left: `${clampedX}px`,
            transform: "translateX(-50%)",
            maxWidth: "calc(100vw - 2rem)",
          };
          useAbsolutePosition = true;
        }
        break;
      case "top":
        const topX = elementBounds.left + (elementBounds.width / 2);
        const spaceAbove = elementBounds.top - padding;
        if (spaceAbove >= modalHeight) {
          const minX = padding + halfModal;
          const maxX = window.innerWidth - padding - halfModal;
          const clampedX = Math.max(minX, Math.min(maxX, topX));
          
          tooltipStyle = {
            bottom: `${window.innerHeight - elementBounds.top + padding}px`,
            left: `${clampedX}px`,
            transform: "translateX(-50%)",
            maxWidth: "calc(100vw - 2rem)",
          };
          useAbsolutePosition = true;
        }
        break;
      case "right":
        const spaceRight = window.innerWidth - elementBounds.right - padding;
        if (spaceRight >= modalWidth) {
          const halfModalY = modalHeight / 2;
          const minY = padding + halfModalY;
          const maxY = window.innerHeight - padding - halfModalY;
          const clampedY = Math.max(minY, Math.min(maxY, elementBounds.top + (elementBounds.height / 2)));
          
          tooltipStyle = {
            top: `${clampedY}px`,
            left: `${elementBounds.right + padding}px`,
            transform: "translateY(-50%)",
            maxWidth: "calc(100vw - 2rem)",
          };
          useAbsolutePosition = true;
        }
        break;
      case "left":
        const spaceLeft = elementBounds.left - padding;
        if (spaceLeft >= modalWidth) {
          const halfModalY = modalHeight / 2;
          const minY = padding + halfModalY;
          const maxY = window.innerHeight - padding - halfModalY;
          const clampedY = Math.max(minY, Math.min(maxY, elementBounds.top + (elementBounds.height / 2)));
          
          tooltipStyle = {
            top: `${clampedY}px`,
            right: `${window.innerWidth - elementBounds.left + padding}px`,
            transform: "translateY(-50%)",
            maxWidth: "calc(100vw - 2rem)",
          };
          useAbsolutePosition = true;
        }
        break;
    }
  }

  return (
    <>
      {/* Highlight overlay */}
      {elementBounds && (
        <div
          className="fixed z-[45] pointer-events-none"
          style={{
            top: `${elementBounds.top - 4}px`,
            left: `${elementBounds.left - 4}px`,
            width: `${elementBounds.width + 8}px`,
            height: `${elementBounds.height + 8}px`,
            boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.5), 0 0 0 4px hsl(var(--primary))",
            borderRadius: "8px",
          }}
        />
      )}
      
      {/* Modal */}
      <div 
        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm pointer-events-none"
      >
        <div className="flex h-full w-full items-center justify-center p-4 md:p-6 pointer-events-auto overflow-auto" style={useAbsolutePosition ? { alignItems: "flex-start", justifyContent: "flex-start" } : undefined}>
          <Card 
            className="w-full max-w-lg border-primary/30 bg-card shadow-2xl mx-auto"
            style={useAbsolutePosition ? { ...tooltipStyle, position: "absolute" } : { position: "relative" }}
          >
            <CardHeader className="space-y-4 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-2xl">
                  {step.title.includes("Welcome") ? "👋" : step.title.includes("Set") ? "🎉" : "📍"}
                </div>
                <CardTitle className="text-xl text-primary">{step.title}</CardTitle>
              </div>
              <div className="flex gap-2">
                {tourSteps.map((_, i) => (
                  <div
                    key={i}
                    className={`h-2 flex-1 rounded-full transition-colors ${
                      i <= currentStep ? "bg-primary" : "bg-muted"
                    }`}
                  />
                ))}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-muted-foreground leading-relaxed break-words">
                {step.description}
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                {step.action ? (
                  <>
                    <Button onClick={handleAction} className="flex-1">
                      {step.action} →
                    </Button>
                    <Button onClick={handleSkip} variant="outline">
                      Skip
                    </Button>
                  </>
                ) : isLastStep ? (
                  <Button onClick={handleComplete} className="w-full">
                    Got It!
                  </Button>
                ) : (
                  <>
                    <Button onClick={handleNext} className="flex-1">
                      Next →
                    </Button>
                    <Button onClick={handleSkip} variant="outline">
                      Skip
                    </Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
