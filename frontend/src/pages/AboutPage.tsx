import { Card } from '@/components/ui';

export const AboutPage = () => {
  return (
    <div className="container-shell py-16">
      <Card title="About BONYAN" description="Commercial product direction for engineering collaboration.">
        <p className="text-slate-600 dark:text-slate-300">
          BONYAN is designed to become a reliable digital marketplace and project coordination layer
          for engineering offices, independent engineers, and clients.
        </p>
      </Card>
    </div>
  );
};
