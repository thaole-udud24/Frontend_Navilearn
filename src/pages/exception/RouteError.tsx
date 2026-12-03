import { useNavigate, useRouteError } from 'react-router-dom';
import { TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** Shown instead of react-router's default dev error page when a route throws while rendering.
 * Used as `errorElement` on children of a shell layout, it renders inside the layout's <Outlet>,
 * so the sidebar and header stay and only the broken page is replaced. */
export default function RouteError() {
  const error = useRouteError();
  const navigate = useNavigate();
  // eslint-disable-next-line no-console
  console.error('Route render error', error);

  return (
    <div className="tw-scope mx-auto flex max-w-md flex-col items-center gap-3 py-16 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-soft text-primary">
        <TriangleAlert className="h-7 w-7" />
      </span>
      <h1 className="text-xl font-bold text-foreground">Đã có lỗi xảy ra</h1>
      <p className="text-sm text-muted-foreground">Trang này không hiển thị được. Hãy thử tải lại hoặc quay về trang trước.</p>
      <div className="mt-2 flex gap-2">
        <Button onClick={() => window.location.reload()}>Tải lại trang</Button>
        <Button variant="outline" onClick={() => navigate(-1)}>Quay lại</Button>
      </div>
    </div>
  );
}
