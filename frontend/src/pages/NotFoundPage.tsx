import { Link } from 'react-router-dom';
import { Button, Card } from '@/components/ui';
import { ROUTES } from '@/constants/routes';

export const NotFoundPage = () => {
  return (
    <div className="container-shell flex min-h-[70vh] items-center justify-center py-16">
      <Card title="404" description="The page you requested does not exist.">
        <Link to={ROUTES.home}>
          <Button>Return home</Button>
        </Link>
      </Card>
    </div>
  );
};
