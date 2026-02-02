"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/40">
      {/* Navigation */}
      <nav className="container mx-auto px-6 py-6">
        <Link 
          href="/" 
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
      </nav>
      
      <div className="mx-auto w-full max-w-4xl px-6 pb-16">
        <header className="mb-12 text-center">
          <h1 className="text-4xl font-bold tracking-tight mb-4">Terms of Service</h1>
          <p className="text-muted-foreground">Last updated: {new Date().toLocaleDateString()}</p>
        </header>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>1. Acceptance of Terms</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
              <p>
                By accessing or using IceBreaker ("Service"), you agree to be bound by these Terms of Service ("Terms"). If you do not agree to these Terms, please do not use the Service.
              </p>
              <p>
                We reserve the right to update these Terms at any time. Continued use of the Service after changes constitutes acceptance of the modified Terms.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>2. Description of Service</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
              <p>
                IceBreaker is an automated academic outreach platform that helps users create and send personalized emails to professors and researchers. The Service includes:
              </p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>Resume parsing and analysis</li>
                <li>AI-powered email generation</li>
                <li>Professor and researcher discovery</li>
                <li>Gmail integration for sending emails</li>
                <li>Email tracking and management</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>3. User Accounts</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
              <p>To use certain features, you must create an account using Google authentication. You agree to:</p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>Provide accurate and complete information</li>
                <li>Maintain the security of your account credentials</li>
                <li>Notify us immediately of any unauthorized access</li>
                <li>Be responsible for all activities under your account</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>4. Acceptable Use</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
              <p>You agree NOT to use the Service to:</p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>Send spam, unsolicited bulk emails, or harassing content</li>
                <li>Impersonate others or provide false information</li>
                <li>Violate any applicable laws or regulations</li>
                <li>Infringe on intellectual property rights</li>
                <li>Interfere with or disrupt the Service</li>
                <li>Attempt to gain unauthorized access to our systems</li>
                <li>Use the Service for any illegal or harmful purpose</li>
                <li>Send emails that violate CAN-SPAM or similar laws</li>
              </ul>
              <p>
                We reserve the right to suspend or terminate accounts that violate these terms.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>5. Subscriptions and Payments</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
              <p>
                Some features require a paid subscription. By subscribing, you agree to:
              </p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>Pay all applicable fees as described at the time of purchase</li>
                <li>Provide valid payment information</li>
                <li>Accept automatic renewal unless cancelled before the billing date</li>
              </ul>
              <p>
                Payments are processed securely through Stripe. Refunds are handled on a case-by-case basis.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>6. Gmail Integration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
              <p>
                When you connect your Gmail account, you authorize us to send emails on your behalf. You understand that:
              </p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>Emails are sent from your personal Gmail account</li>
                <li>You are responsible for the content of emails you send</li>
                <li>We do not read, store, or access your inbox or existing emails</li>
                <li>You can disconnect Gmail integration at any time from Settings</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>7. Intellectual Property</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
              <p>
                The Service, including its design, features, and content, is owned by IceBreaker and protected by intellectual property laws. You retain ownership of content you upload (such as resumes), but grant us a license to use it to provide the Service.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>8. Disclaimer of Warranties</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
              <p>
                THE SERVICE IS PROVIDED "AS IS" WITHOUT WARRANTIES OF ANY KIND. WE DO NOT GUARANTEE:
              </p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>That the Service will be uninterrupted or error-free</li>
                <li>The accuracy of AI-generated content</li>
                <li>Specific outcomes or responses from email recipients</li>
                <li>Compatibility with all systems or devices</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>9. Limitation of Liability</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
              <p>
                TO THE MAXIMUM EXTENT PERMITTED BY LAW, ICEBREAKER SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, INCLUDING LOSS OF PROFITS, DATA, OR OPPORTUNITIES, ARISING FROM YOUR USE OF THE SERVICE.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>10. Indemnification</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
              <p>
                You agree to indemnify and hold harmless IceBreaker and its team from any claims, damages, or expenses arising from your use of the Service, violation of these Terms, or infringement of any rights.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>11. Termination</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
              <p>
                We may suspend or terminate your access to the Service at any time for violations of these Terms or for any other reason. You may also terminate your account at any time through your account settings.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>12. Governing Law</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
              <p>
                These Terms shall be governed by and construed in accordance with the laws of the United States, without regard to conflict of law principles.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>13. Contact</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
              <p>
                If you have questions about these Terms, please contact us through your account settings or reach out to our support team.
              </p>
              <p className="mt-4">
                See also our{" "}
                <Link href="/privacy" className="text-primary hover:underline">
                  Privacy Policy
                </Link>
                .
              </p>
            </CardContent>
          </Card>
        </div>

        <footer className="mt-16 border-t border-border pt-6 text-center text-sm text-muted-foreground space-y-2">
          <p>&copy; {new Date().getFullYear()} IceBreaker. All rights reserved.</p>
          <p>
            <Link href="/" className="hover:text-foreground">Home</Link>
            {" · "}
            <Link href="/privacy" className="hover:text-foreground">Privacy Policy</Link>
          </p>
        </footer>
      </div>
    </div>
  );
}
