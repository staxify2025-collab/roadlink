
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { BookOpenText, Calculator, FlaskConical, ClipboardEdit, LayoutDashboard, ListChecks, Ruler, Car, Video, ScanLine, Search, ImageIcon } from 'lucide-react';
import AppLayout from '@/components/layout/AppLayout';

const features = [
  {
    title: 'Project Dashboard',
    description: 'View all forms and photos, organized by project name.',
    href: '/dashboard',
    icon: <LayoutDashboard className="h-8 w-8 text-primary" />,
  },
  {
    title: 'Pavement Analysis',
    description: 'Capture and analyze pavement defects with your device camera and GPS.',
    href: '/patrol-mode',
    icon: <Car className="h-8 w-8 text-primary" />,
  },
  {
    title: 'Road Condition Assessment',
    description: 'Upload dashcam video for AI-powered pavement analysis.',
    href: '/road-assessment',
    icon: <Search className="h-8 w-8 text-primary" />,
  },
  {
    title: 'OCR Field Book Scanner',
    description: 'Scan handwritten field notes to create a digital report.',
    href: '/reports',
    icon: <ScanLine className="h-8 w-8 text-primary" />,
  },
  {
    title: 'Project Photos',
    description: 'Upload and manage photos for any project.',
    href: '/dashboard', // Links to dashboard where photo management is initiated
    icon: <ImageIcon className="h-8 w-8 text-primary" />,
  },
  {
    title: 'Video Project Report',
    description: 'Record video with audio narration for AI-powered report generation.',
    href: '/video-report',
    icon: <Video className="h-8 w-8 text-primary" />,
  },
  {
    title: 'Field Book',
    description: 'Mobile-friendly fillable field notes. Save to cloud & export to CSV.',
    href: '/field-book',
    icon: <BookOpenText className="h-8 w-8 text-primary" />,
  },
  {
    title: 'Field Book (5-Ticket Summary)',
    description: 'Field notes with automatic 5-ticket summary calculations.',
    href: '/field-book-summary',
    icon: <ListChecks className="h-8 w-8 text-primary" />,
  },
  {
    title: 'Stripe Quantities',
    description: 'Calculate stripe quantities from station numbers.',
    href: '/stripe-quantities',
    icon: <Ruler className="h-8 w-8 text-primary" />,
  },
  {
    title: 'Tonnage Calculator',
    description: 'Calculate asphalt tonnage needed.',
    href: '/tonnage-calculator',
    icon: <Calculator className="h-8 w-8 text-primary" />,
  },
  {
    title: 'Asphalt Volume Correction',
    description: 'Correct liquid asphalt volume to 60°F.',
    href: '/asphalt-volume-correction',
    icon: <FlaskConical className="h-8 w-8 text-primary" />,
  },
  {
    title: 'Inspector Daily Report',
    description: 'Fillable ALDOT Construction Form BC-101. Save to cloud & download JSON.',
    href: '/aldot-bc-101',
    icon: <ClipboardEdit className="h-8 w-8 text-primary" />,
  },
];

export default function HomePage() {
  return (
    <AppLayout>
      <div className="text-center mb-12">
        <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl font-headline">
          Welcome to RoadLink 2400
        </h2>
        <p className="mt-4 text-lg leading-8 text-muted-foreground">
          Your comprehensive toolkit for road paving project inspection and management.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((feature) => (
          <Link href={feature.href} key={feature.title} className="group">
            <Card className="h-full hover:shadow-lg transition-shadow duration-300 ease-in-out hover:border-primary">
              <CardHeader className="flex flex-row items-center gap-4 pb-2">
                {feature.icon}
                <CardTitle className="text-xl font-semibold group-hover:text-primary transition-colors">{feature.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base">{feature.description}</CardDescription>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </AppLayout>
  );
}
