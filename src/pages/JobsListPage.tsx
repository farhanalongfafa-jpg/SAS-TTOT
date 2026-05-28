import { JobsSidebar } from '../components/jobs/JobsSidebar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, SectionHeader } from '../ui';

export function JobsListPage() {
  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <JobsSidebar />
      <div className="flex-1 space-y-6">
        <SectionHeader
          title="Jobs Overview"
          subtitle="Filter and select a job from the left panel to drill into coordinator controls."
        />
        <Card className="h-full min-h-[420px]">
          <CardHeader>
            <CardTitle>Choose a job</CardTitle>
            <CardDescription>Pick a mission from the left to view details.</CardDescription>
          </CardHeader>
          <CardContent className="flex h-full items-center justify-center text-muted">
            Nothing selected yet.
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
