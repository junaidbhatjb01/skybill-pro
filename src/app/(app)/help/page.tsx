import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Mail, Phone } from 'lucide-react';

export default function HelpPage() {
  return (
    <div>
      <PageHeader title="Help & Support" description="Get help with your account or contact support." />
      <Card className="max-w-md">
        <CardHeader>
          <CardTitle>Contact Information</CardTitle>
          <CardDescription>Reach out to us for any assistance.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <Mail className="h-5 w-5 text-muted-foreground" />
            <a href="mailto:junaidbhat00011@gmail.com" className="font-medium hover:underline">
              junaidbhat00011@gmail.com
            </a>
          </div>
          <div className="flex items-center gap-4">
            <Phone className="h-5 w-5 text-muted-foreground" />
            <a href="tel:+919596095740" className="font-medium hover:underline">
              +91 9596095740
            </a>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
